import type { NormalizedEvent } from "../types/index.js";
import type { SourceHealth } from "../types/source.js";
import { createChildLogger } from "../utils/logger.js";
import { withTimeout } from "../utils/retry.js";
import { deduplicateEvents } from "../processing/deduplicator.js";
import { memoryStore } from "../storage/memory-store.js";
import { BaseAdapter } from "./base-adapter.js";
import { RssAdapter } from "./rss-adapter.js";
import { GdeltAdapter } from "./gdelt-adapter.js";
import { UsgsAdapter } from "./usgs-adapter.js";
import { EonetAdapter } from "./eonet-adapter.js";
import { XAdapter } from "./x-adapter.js";
import { GroundNewsAdapter } from "./ground-news-adapter.js";
import { RSS_FEEDS } from "../config/feeds.js";

const log = createChildLogger("ingestion");

export interface IngestionResult {
  totalFetched: number;
  afterDedup: number;
  sourceResults: {
    sourceId: string;
    status: "ok" | "error";
    count: number;
    error?: string;
  }[];
  duration: number;
}

/** Create all available adapters */
function createAdapters(): BaseAdapter[] {
  const adapters: BaseAdapter[] = [];

  // RSS feed adapters
  for (const feed of RSS_FEEDS) {
    adapters.push(new RssAdapter(feed));
  }

  // OSINT API adapters
  adapters.push(new GdeltAdapter());
  adapters.push(new UsgsAdapter());
  adapters.push(new EonetAdapter());
  adapters.push(new XAdapter());
  adapters.push(new GroundNewsAdapter());

  return adapters.filter((a) => a.isAvailable());
}

/** Run a full ingestion cycle across all sources */
export async function runIngestionCycle(): Promise<IngestionResult> {
  const startTime = Date.now();
  const adapters = createAdapters();

  log.info(`Starting ingestion cycle with ${adapters.length} adapters`);

  // Run all adapters concurrently with per-adapter timeouts
  const settledResults = await Promise.allSettled(
    adapters.map((adapter) =>
      withTimeout(adapter.fetch(), 30000, adapter.sourceId).then(
        (events) => ({ sourceId: adapter.sourceId, events }),
        (err) => {
          throw { sourceId: adapter.sourceId, error: err };
        }
      )
    )
  );

  // Collect results
  const allEvents: NormalizedEvent[] = [];
  const sourceResults: IngestionResult["sourceResults"] = [];

  for (let i = 0; i < settledResults.length; i++) {
    const result = settledResults[i];
    const adapterId = adapters[i].sourceId;

    if (result.status === "fulfilled") {
      allEvents.push(...result.value.events);
      sourceResults.push({
        sourceId: adapterId,
        status: "ok",
        count: result.value.events.length,
      });
    } else {
      const reason = result.reason as { sourceId?: string; error?: Error };
      sourceResults.push({
        sourceId: adapterId,
        status: "error",
        count: 0,
        error: reason?.error?.message || "Unknown error",
      });
    }
  }

  // Deduplicate
  const deduplicated = deduplicateEvents(allEvents);

  // Store
  memoryStore.storeEvents(deduplicated);

  const duration = Date.now() - startTime;

  log.info(
    `Ingestion complete: ${allEvents.length} total → ${deduplicated.length} after dedup (${duration}ms)`
  );

  return {
    totalFetched: allEvents.length,
    afterDedup: deduplicated.length,
    sourceResults,
    duration,
  };
}

/** Get health summary for all sources */
export function getSourceHealth(): SourceHealth[] {
  // For now, return basic health from cached data
  const adapters = createAdapters();
  return adapters.map((a) => ({
    sourceId: a.sourceId,
    status: "healthy" as const,
    lastSuccess: null,
    lastFailure: null,
    latencyMs: 0,
    errorRate: 0,
    consecutiveFailures: 0,
  }));
}
