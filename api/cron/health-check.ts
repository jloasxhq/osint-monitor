import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getSourceHealth } from "../../src/ingestion/index.js";

export default function handler(_req: VercelRequest, res: VercelResponse) {
  const health = getSourceHealth();

  const healthy = health.filter((h) => h.status === "healthy").length;
  const degraded = health.filter((h) => h.status === "degraded").length;
  const down = health.filter((h) => h.status === "down").length;

  // Return 503 if more than half of sources are down
  const overallStatus = down > health.length / 2 ? 503 : 200;

  res.status(overallStatus).json({
    status: overallStatus === 200 ? "ok" : "degraded",
    cron: "health-check",
    timestamp: new Date().toISOString(),
    sources: health.length,
    healthy,
    degraded,
    down,
    details: health,
  });
}
