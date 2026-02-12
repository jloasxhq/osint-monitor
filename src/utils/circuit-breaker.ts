import { createChildLogger } from "./logger.js";

const log = createChildLogger("circuit-breaker");

export interface CircuitBreakerOptions {
  /** Number of failures before opening the circuit */
  failureThreshold: number;
  /** Milliseconds to wait before trying again after circuit opens */
  cooldownMs: number;
  /** Name for logging */
  name: string;
}

export class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private isOpen = false;

  constructor(private readonly options: CircuitBreakerOptions) {}

  get state(): "closed" | "open" | "half-open" {
    if (!this.isOpen) return "closed";
    if (Date.now() - this.lastFailureTime > this.options.cooldownMs) {
      return "half-open";
    }
    return "open";
  }

  canExecute(): boolean {
    const state = this.state;
    if (state === "closed") return true;
    if (state === "half-open") {
      log.info(`Circuit half-open for ${this.options.name}, allowing probe`);
      return true;
    }
    return false;
  }

  recordSuccess(): void {
    this.failures = 0;
    this.isOpen = false;
  }

  recordFailure(error?: Error): void {
    this.failures++;
    this.lastFailureTime = Date.now();

    if (this.failures >= this.options.failureThreshold) {
      this.isOpen = true;
      log.warn(
        `Circuit opened for ${this.options.name} after ${this.failures} failures: ${error?.message}`
      );
    }
  }

  reset(): void {
    this.failures = 0;
    this.lastFailureTime = 0;
    this.isOpen = false;
  }
}
