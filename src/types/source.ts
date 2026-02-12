import type { SourceType } from "./event.js";

export interface FeedConfig {
  url: string;
  name: string;
  tier: 1 | 2 | 3 | 4;
  category: string;
  region: string;
  /** Optional bias label for multi-perspective clustering */
  bias?: "left" | "center-left" | "center" | "center-right" | "right";
  /** State-affiliated flag */
  stateAffiliated?: boolean;
}

export interface SourceConfig {
  id: string;
  name: string;
  type: SourceType;
  /** Polling interval in milliseconds */
  intervalMs: number;
  /** Whether this source requires API keys */
  requiresAuth: boolean;
  /** Environment variable names for auth */
  authEnvVars?: string[];
  enabled: boolean;
}

export interface SourceHealth {
  sourceId: string;
  status: "healthy" | "degraded" | "down";
  lastSuccess: Date | null;
  lastFailure: Date | null;
  latencyMs: number;
  errorRate: number;
  consecutiveFailures: number;
}
