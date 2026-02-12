import type { NormalizedEvent } from "../types/index.js";
import { createChildLogger } from "../utils/logger.js";

const log = createChildLogger("deduplicator");

/**
 * Deduplicate events by:
 * 1. Exact URL match
 * 2. Fuzzy title similarity (Jaccard on word-level bigrams)
 *
 * When duplicates are found, keeps the version from the highest-tier source.
 */
export function deduplicateEvents(
  events: NormalizedEvent[]
): NormalizedEvent[] {
  const seenUrls = new Map<string, NormalizedEvent>();
  const titleIndex: { event: NormalizedEvent; bigrams: Set<string> }[] = [];
  const results: NormalizedEvent[] = [];

  for (const event of events) {
    // 1. Exact URL dedup
    const normalizedUrl = normalizeUrl(event.url);
    const existing = seenUrls.get(normalizedUrl);
    if (existing) {
      // Keep higher-tier source
      if (event.sourceTier < existing.sourceTier) {
        seenUrls.set(normalizedUrl, event);
        replaceInResults(results, existing.id, event);
      }
      continue;
    }

    // 2. Fuzzy title dedup
    const eventBigrams = wordBigrams(event.title);
    let isDuplicate = false;

    for (const indexed of titleIndex) {
      const similarity = jaccardSimilarity(eventBigrams, indexed.bigrams);
      if (similarity > 0.6) {
        // Same story from different source
        if (event.sourceTier < indexed.event.sourceTier) {
          replaceInResults(results, indexed.event.id, event);
          indexed.event = event;
          indexed.bigrams = eventBigrams;
        }
        isDuplicate = true;
        break;
      }
    }

    if (!isDuplicate) {
      seenUrls.set(normalizedUrl, event);
      titleIndex.push({ event, bigrams: eventBigrams });
      results.push(event);
    }
  }

  const removed = events.length - results.length;
  if (removed > 0) {
    log.info(`Deduplication: ${events.length} → ${results.length} (${removed} duplicates removed)`);
  }

  return results;
}

function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    // Remove tracking params
    u.searchParams.delete("utm_source");
    u.searchParams.delete("utm_medium");
    u.searchParams.delete("utm_campaign");
    u.searchParams.delete("utm_content");
    u.searchParams.delete("utm_term");
    // Remove hash
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return url.toLowerCase().trim();
  }
}

function wordBigrams(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2); // Skip short words

  const bigrams = new Set<string>();
  for (let i = 0; i < words.length - 1; i++) {
    bigrams.add(`${words[i]} ${words[i + 1]}`);
  }
  return bigrams;
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;

  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function replaceInResults(
  results: NormalizedEvent[],
  oldId: string,
  newEvent: NormalizedEvent
): void {
  const idx = results.findIndex((e) => e.id === oldId);
  if (idx !== -1) {
    results[idx] = newEvent;
  }
}
