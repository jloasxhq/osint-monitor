import type { NormalizedEvent, SourceType } from "../types/index.js";
import { CircuitBreaker } from "../utils/circuit-breaker.js";
import { createChildLogger } from "../utils/logger.js";
import { withRetry, withTimeout } from "../utils/retry.js";
import { memoryStore } from "../storage/memory-store.js";

export abstract class BaseAdapter {
  abstract readonly sourceId: string;
  abstract readonly sourceName: string;
  abstract readonly sourceType: SourceType;
  abstract readonly sourceTier: 1 | 2 | 3 | 4;

  /** Default polling interval in ms */
  abstract readonly intervalMs: number;

  /** Fetch timeout per request in ms */
  protected readonly timeoutMs: number = 15000;

  /** Max retries per fetch cycle */
  protected readonly maxRetries: number = 2;

  protected readonly log = createChildLogger(this.constructor.name);

  private readonly breaker: CircuitBreaker;

  constructor() {
    this.breaker = new CircuitBreaker({
      failureThreshold: 3,
      cooldownMs: 300_000, // 5 min
      name: this.constructor.name,
    });
  }

  /** Template method: fetch → normalize → cache, with circuit breaker */
  async fetch(): Promise<NormalizedEvent[]> {
    if (!this.breaker.canExecute()) {
      this.log.warn(
        `Circuit open for ${this.sourceId}, returning cached events`
      );
      return this.getCachedEvents();
    }

    try {
      const raw = await withRetry(
        () => withTimeout(this.fetchRaw(), this.timeoutMs, this.sourceId),
        this.sourceId,
        { maxRetries: this.maxRetries }
      );

      const events = await this.normalize(raw);
      this.breaker.recordSuccess();
      this.cacheEvents(events);

      this.log.info(
        `${this.sourceId}: fetched ${events.length} events`
      );
      return events;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.breaker.recordFailure(error);
      this.log.error(
        `${this.sourceId} fetch failed: ${error.message}`
      );
      return this.getCachedEvents();
    }
  }

  /** Subclass: fetch raw data from source */
  protected abstract fetchRaw(): Promise<unknown>;

  /** Subclass: transform raw data to NormalizedEvent[] */
  protected abstract normalize(raw: unknown): Promise<NormalizedEvent[]>;

  /** Check if the adapter is configured and ready */
  isAvailable(): boolean {
    return true;
  }

  private cacheEvents(events: NormalizedEvent[]): void {
    memoryStore.set(`adapter:${this.sourceId}`, events, this.intervalMs / 1000);
    memoryStore.storeEvents(events);
  }

  private getCachedEvents(): NormalizedEvent[] {
    return memoryStore.get<NormalizedEvent[]>(`adapter:${this.sourceId}`) ?? [];
  }
}
