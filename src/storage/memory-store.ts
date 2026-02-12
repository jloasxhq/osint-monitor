import type { NormalizedEvent } from "../types/index.js";

/** Simple in-memory LRU cache for events and arbitrary data */
export class MemoryStore {
  private events: Map<string, NormalizedEvent> = new Map();
  private cache: Map<string, { value: unknown; expiresAt: number }> =
    new Map();
  private readonly maxEvents: number;

  constructor(maxEvents = 5000) {
    this.maxEvents = maxEvents;
  }

  // --- Event storage ---

  storeEvents(events: NormalizedEvent[]): void {
    for (const event of events) {
      if (this.events.size >= this.maxEvents) {
        // Evict oldest by fetchedAt
        const oldest = this.findOldestKey();
        if (oldest) this.events.delete(oldest);
      }
      this.events.set(event.id, event);
    }
  }

  getEvent(id: string): NormalizedEvent | undefined {
    return this.events.get(id);
  }

  queryEvents(opts: {
    since?: Date;
    until?: Date;
    sourceId?: string;
    category?: string;
    region?: string;
    limit?: number;
  }): NormalizedEvent[] {
    let results = Array.from(this.events.values());

    if (opts.since) {
      results = results.filter((e) => e.publishedAt >= opts.since!);
    }
    if (opts.until) {
      results = results.filter((e) => e.publishedAt <= opts.until!);
    }
    if (opts.sourceId) {
      results = results.filter((e) => e.sourceId === opts.sourceId);
    }
    if (opts.category) {
      results = results.filter((e) => e.category === opts.category);
    }
    if (opts.region) {
      results = results.filter((e) => e.location?.region === opts.region);
    }

    results.sort(
      (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()
    );

    if (opts.limit) {
      results = results.slice(0, opts.limit);
    }

    return results;
  }

  getAllEvents(): NormalizedEvent[] {
    return Array.from(this.events.values());
  }

  get eventCount(): number {
    return this.events.size;
  }

  // --- Generic cache ---

  set(key: string, value: unknown, ttlSeconds: number): void {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  get<T>(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return undefined;
    }
    return entry.value as T;
  }

  // --- Internal ---

  private findOldestKey(): string | undefined {
    let oldestKey: string | undefined;
    let oldestTime = Infinity;

    for (const [key, event] of this.events) {
      const time = event.fetchedAt.getTime();
      if (time < oldestTime) {
        oldestTime = time;
        oldestKey = key;
      }
    }
    return oldestKey;
  }
}

// Singleton store instance
export const memoryStore = new MemoryStore();
