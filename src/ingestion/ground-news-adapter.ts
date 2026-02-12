import type { NormalizedEvent, SourceType } from "../types/index.js";
import { eventId } from "../utils/hash.js";
import { BaseAdapter } from "./base-adapter.js";

const GROUND_NEWS_CATEGORIES = [
  { slug: "world", name: "World" },
  { slug: "politics", name: "Politics" },
  { slug: "science", name: "Science" },
  { slug: "technology", name: "Technology" },
];

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

interface ScrapedHeadline {
  title: string;
  url: string;
  category: string;
}

/**
 * Ground News adapter - scrapes public trending headline pages.
 *
 * This does NOT extract full articles (requires subscription).
 * Headlines are used for:
 * 1. Detecting stories we may be missing from our RSS corpus
 * 2. Supplementary headline-level events with lower tier rating
 */
export class GroundNewsAdapter extends BaseAdapter {
  readonly sourceId = "ground-news";
  readonly sourceName = "Ground News (Headlines)";
  readonly sourceType: SourceType = "scraper";
  readonly sourceTier = 4 as const;
  readonly intervalMs = 30 * 60 * 1000; // 30 min (don't hit too often)

  protected override readonly timeoutMs = 20000;
  protected override readonly maxRetries = 1;

  protected async fetchRaw(): Promise<ScrapedHeadline[]> {
    const headlines: ScrapedHeadline[] = [];

    for (const cat of GROUND_NEWS_CATEGORIES) {
      try {
        const url = `https://ground.news/interest/${cat.slug}`;
        const response = await fetch(url, {
          headers: {
            "User-Agent": CHROME_UA,
            Accept: "text/html",
          },
        });

        if (!response.ok) {
          this.log.warn(
            `Ground News ${cat.slug} returned ${response.status}`
          );
          continue;
        }

        const html = await response.text();
        const extracted = extractHeadlines(html, cat.slug);
        headlines.push(...extracted);
      } catch (err) {
        this.log.warn(
          `Ground News ${cat.slug} scrape failed: ${err instanceof Error ? err.message : err}`
        );
      }
    }

    return headlines;
  }

  protected async normalize(raw: unknown): Promise<NormalizedEvent[]> {
    const headlines = raw as ScrapedHeadline[];
    const now = new Date();

    return headlines
      .filter((h) => h.title && h.url)
      .map((h) => ({
        id: eventId("ground-news", h.url, h.title),
        sourceId: "ground-news",
        sourceType: "scraper" as const,
        sourceTier: 4 as const,
        title: h.title,
        summary: `Trending on Ground News (${h.category})`,
        url: h.url.startsWith("http")
          ? h.url
          : `https://ground.news${h.url}`,
        publishedAt: now, // Ground News doesn't expose timestamps in HTML
        fetchedAt: now,
        meta: {
          groundNewsCategory: h.category,
          isHeadlineOnly: true,
        },
      }));
  }
}

/**
 * Extract headlines from Ground News HTML.
 * This is a simple regex-based extraction targeting <a> tags with story titles.
 * Fragile by nature (HTML structure can change), hence low tier rating.
 */
function extractHeadlines(html: string, category: string): ScrapedHeadline[] {
  const headlines: ScrapedHeadline[] = [];

  // Look for story links - Ground News renders story cards with title text
  // Pattern: links to /article/ paths with title text content
  const articleLinkPattern =
    /<a[^>]*href="(\/article\/[^"]+)"[^>]*>([^<]{10,})<\/a>/gi;

  let match;
  while ((match = articleLinkPattern.exec(html)) !== null) {
    const url = match[1];
    const title = match[2].trim();

    // Skip navigation/UI text
    if (
      title.length < 15 ||
      title.includes("Sign") ||
      title.includes("Log in")
    ) {
      continue;
    }

    headlines.push({ title, url, category });
  }

  // Also try extracting from JSON-LD or meta tags if available
  const jsonLdPattern = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  while ((match = jsonLdPattern.exec(html)) !== null) {
    try {
      const data = JSON.parse(match[1]);
      if (Array.isArray(data)) {
        for (const item of data) {
          if (item.headline && item.url) {
            headlines.push({
              title: item.headline,
              url: item.url,
              category,
            });
          }
        }
      }
    } catch {
      // JSON parse failed, skip
    }
  }

  return headlines;
}
