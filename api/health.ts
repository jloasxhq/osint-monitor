import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getSourceHealth } from "../src/ingestion/index.js";

export default function handler(_req: VercelRequest, res: VercelResponse) {
  const health = getSourceHealth();

  const summary = {
    status: "ok",
    timestamp: new Date().toISOString(),
    sources: health.length,
    healthy: health.filter((h) => h.status === "healthy").length,
    degraded: health.filter((h) => h.status === "degraded").length,
    down: health.filter((h) => h.status === "down").length,
    details: health,
  };

  res.status(200).json(summary);
}
