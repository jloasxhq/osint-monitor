import RssParser from "rss-parser";
import type { NormalizedEvent, SourceType } from "../types/index.js";
import type { FeedConfig } from "../types/source.js";
import { eventId } from "../utils/hash.js";
import { BaseAdapter } from "./base-adapter.js";

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const parser = new RssParser({
  timeout: 10000,
  headers: { "User-Agent": CHROME_UA },
  maxRedirects: 3,
});

export class RssAdapter extends BaseAdapter {
  readonly sourceType: SourceType = "rss";
  readonly intervalMs = 15 * 60 * 1000; // 15 min

  readonly sourceId: string;
  readonly sourceName: string;
  readonly sourceTier: 1 | 2 | 3 | 4;

  private readonly feed: FeedConfig;

  constructor(feed: FeedConfig) {
    super();
    this.feed = feed;
    this.sourceId = `rss:${feed.name.toLowerCase().replace(/\s+/g, "-")}`;
    this.sourceName = feed.name;
    this.sourceTier = feed.tier;
  }

  protected async fetchRaw(): Promise<RssParser.Output<Record<string, unknown>>> {
    return parser.parseURL(this.feed.url);
  }

  protected async normalize(
    raw: unknown
  ): Promise<NormalizedEvent[]> {
    const feed = raw as RssParser.Output<Record<string, unknown>>;
    const now = new Date();

    return (feed.items || [])
      .filter((item) => item.title && item.link)
      .map((item) => {
        const title = (item.title || "").trim();
        const url = (item.link || "").trim();
        const summary = stripHtml(
          item.contentSnippet || item.content || item.summary || ""
        ).slice(0, 500);

        const publishedAt = item.pubDate
          ? new Date(item.pubDate)
          : item.isoDate
            ? new Date(item.isoDate)
            : now;

        return {
          id: eventId(this.sourceId, url, title),
          sourceId: this.sourceId,
          sourceType: this.sourceType,
          sourceTier: this.sourceTier,
          title,
          summary,
          url,
          imageUrl: extractImageUrl(item),
          publishedAt,
          fetchedAt: now,
          meta: {
            feedCategory: this.feed.category,
            feedRegion: this.feed.region,
            feedBias: this.feed.bias,
          },
        };
      });
  }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

function extractImageUrl(
  item: RssParser.Item & Record<string, unknown>
): string | undefined {
  // Try common RSS image fields
  if (typeof item.enclosure === "object" && item.enclosure) {
    const enc = item.enclosure as { url?: string; type?: string };
    if (enc.url && enc.type?.startsWith("image/")) {
      return enc.url;
    }
  }
  // Try media:content
  const media = item["media:content"] as
    | { $?: { url?: string } }
    | undefined;
  if (media?.$?.url) {
    return media.$.url;
  }
  return undefined;
}
