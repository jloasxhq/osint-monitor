import RssParser from "rss-parser";
import type { NormalizedEvent, SourceType } from "../types/index.js";
import { eventId } from "../utils/hash.js";
import { createChildLogger } from "../utils/logger.js";
import { BaseAdapter } from "./base-adapter.js";
import {
  OSINT_ACCOUNTS,
  type XWatchConfig,
} from "../config/x-accounts.js";
import {
  X_PROXY_INSTANCES,
  buildXFeedUrl,
  type XProxyInstance,
} from "../config/nitter-instances.js";

const log = createChildLogger("x-adapter");

const parser = new RssParser({ timeout: 10000 });

/** Health stats per proxy instance */
interface InstanceStats {
  successCount: number;
  failCount: number;
  lastSuccess: number;
  lastFailure: number;
}

const instanceHealth = new Map<string, InstanceStats>();

export class XAdapter extends BaseAdapter {
  readonly sourceId = "x-twitter";
  readonly sourceName = "X/Twitter via Proxy";
  readonly sourceType: SourceType = "social";
  readonly sourceTier = 3 as const;
  readonly intervalMs = 10 * 60 * 1000; // 10 min

  isAvailable(): boolean {
    return getHealthyInstances().length > 0;
  }

  protected async fetchRaw(): Promise<
    { handle: string; items: RssParser.Item[] }[]
  > {
    const results: { handle: string; items: RssParser.Item[] }[] = [];

    // Deduplicate handles
    const uniqueHandles = [
      ...new Set(OSINT_ACCOUNTS.map((a) => a.handle)),
    ];

    for (const handle of uniqueHandles) {
      const items = await this.fetchAccountWithFallback(handle);
      if (items.length > 0) {
        results.push({ handle, items });
      }
    }

    return results;
  }

  protected async normalize(raw: unknown): Promise<NormalizedEvent[]> {
    const data = raw as { handle: string; items: RssParser.Item[] }[];
    const now = new Date();
    const events: NormalizedEvent[] = [];

    for (const { handle, items } of data) {
      const account = OSINT_ACCOUNTS.find((a) => a.handle === handle);

      for (const item of items) {
        const title = (item.title || item.contentSnippet || "").trim();
        const url = (item.link || "").trim();
        if (!title || !url) continue;

        const publishedAt = item.pubDate
          ? new Date(item.pubDate)
          : item.isoDate
            ? new Date(item.isoDate)
            : now;

        events.push({
          id: eventId("x-twitter", url, title),
          sourceId: "x-twitter",
          sourceType: "social",
          sourceTier: 3,
          title: title.length > 200 ? title.slice(0, 200) + "..." : title,
          summary: (item.contentSnippet || item.content || "")
            .replace(/<[^>]*>/g, "")
            .slice(0, 500),
          url,
          publishedAt,
          fetchedAt: now,
          meta: {
            handle,
            category: account?.category,
            accountDescription: account?.description,
          },
        });
      }
    }

    return events;
  }

  private async fetchAccountWithFallback(
    handle: string
  ): Promise<RssParser.Item[]> {
    const instances = getHealthyInstances();

    for (const instance of instances) {
      try {
        const url = buildXFeedUrl(instance, handle);
        const feed = await parser.parseURL(url);
        recordSuccess(instance.id);
        return feed.items || [];
      } catch (err) {
        recordFailure(instance.id);
        log.debug(
          `Instance ${instance.id} failed for @${handle}: ${err instanceof Error ? err.message : err}`
        );
        continue;
      }
    }

    log.warn(`All proxy instances failed for @${handle}`);
    return [];
  }
}

function getHealthyInstances(): XProxyInstance[] {
  return X_PROXY_INSTANCES.filter((instance) => {
    if (!instance.enabled) return false;

    const stats = instanceHealth.get(instance.id);
    if (!stats) return true; // Unknown = try it

    const total = stats.successCount + stats.failCount;
    if (total < 5) return true; // Not enough data

    const errorRate = stats.failCount / total;
    const recentFailure = Date.now() - stats.lastFailure < 60_000;

    return errorRate < 0.8 && !recentFailure;
  }).sort((a, b) => a.priority - b.priority);
}

function recordSuccess(instanceId: string): void {
  const stats = instanceHealth.get(instanceId) || {
    successCount: 0,
    failCount: 0,
    lastSuccess: 0,
    lastFailure: 0,
  };
  stats.successCount++;
  stats.lastSuccess = Date.now();
  instanceHealth.set(instanceId, stats);
}

function recordFailure(instanceId: string): void {
  const stats = instanceHealth.get(instanceId) || {
    successCount: 0,
    failCount: 0,
    lastSuccess: 0,
    lastFailure: 0,
  };
  stats.failCount++;
  stats.lastFailure = Date.now();
  instanceHealth.set(instanceId, stats);
}
