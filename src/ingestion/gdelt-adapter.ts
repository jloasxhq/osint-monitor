import type { NormalizedEvent, SourceType } from "../types/index.js";
import { eventId } from "../utils/hash.js";
import { BaseAdapter } from "./base-adapter.js";

const GDELT_DOC_API = "https://api.gdeltproject.org/api/v2/doc/doc";

interface GdeltArticle {
  url: string;
  title: string;
  seendate: string;
  socialimage: string;
  domain: string;
  language: string;
  sourcecountry: string;
  tone: number;
}

interface GdeltResponse {
  articles: GdeltArticle[];
}

export class GdeltAdapter extends BaseAdapter {
  readonly sourceId = "gdelt";
  readonly sourceName = "GDELT Project";
  readonly sourceType: SourceType = "api";
  readonly sourceTier = 2 as const;
  readonly intervalMs = 10 * 60 * 1000; // 10 min

  private readonly queries = [
    "conflict OR war OR military",
    "protest OR unrest OR riot",
    "earthquake OR tsunami OR disaster",
    "nuclear OR missile OR sanctions",
    "cyber attack OR data breach",
  ];

  protected async fetchRaw(): Promise<GdeltResponse[]> {
    const results: GdeltResponse[] = [];

    for (const query of this.queries) {
      const params = new URLSearchParams({
        query,
        mode: "ArtList",
        maxrecords: "30",
        timespan: "24h",
        format: "json",
        sort: "DateDesc",
      });

      const response = await fetch(`${GDELT_DOC_API}?${params}`);
      if (!response.ok) {
        this.log.warn(`GDELT query "${query}" returned ${response.status}`);
        continue;
      }

      const data = (await response.json()) as GdeltResponse;
      if (data.articles) {
        results.push(data);
      }
    }

    return results;
  }

  protected async normalize(raw: unknown): Promise<NormalizedEvent[]> {
    const responses = raw as GdeltResponse[];
    const now = new Date();
    const events: NormalizedEvent[] = [];

    for (const response of responses) {
      for (const article of response.articles || []) {
        if (!article.title || !article.url) continue;

        // GDELT seendate format: "20260211T143000Z"
        const publishedAt = parseGdeltDate(article.seendate) || now;

        // GDELT tone ranges from -100 to 100, normalize to -1 to 1
        const sentiment =
          typeof article.tone === "number"
            ? Math.max(-1, Math.min(1, article.tone / 100))
            : undefined;

        events.push({
          id: eventId("gdelt", article.url, article.title),
          sourceId: "gdelt",
          sourceType: "api",
          sourceTier: 2,
          title: article.title.trim(),
          summary: "", // GDELT DOC API doesn't return summaries
          url: article.url,
          imageUrl: article.socialimage || undefined,
          publishedAt,
          fetchedAt: now,
          sentiment,
          meta: {
            domain: article.domain,
            language: article.language,
            sourceCountry: article.sourcecountry,
            gdeltTone: article.tone,
          },
        });
      }
    }

    return events;
  }
}

function parseGdeltDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  try {
    // Format: "20260211T143000Z" or "20260211143000"
    const clean = dateStr.replace(/[^0-9]/g, "");
    if (clean.length >= 14) {
      const year = clean.slice(0, 4);
      const month = clean.slice(4, 6);
      const day = clean.slice(6, 8);
      const hour = clean.slice(8, 10);
      const min = clean.slice(10, 12);
      const sec = clean.slice(12, 14);
      return new Date(`${year}-${month}-${day}T${hour}:${min}:${sec}Z`);
    }
    return new Date(dateStr);
  } catch {
    return null;
  }
}
