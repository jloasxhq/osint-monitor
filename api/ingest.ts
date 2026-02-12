import type { VercelRequest, VercelResponse } from "@vercel/node";
import { runIngestionCycle } from "../src/ingestion/index.js";

export default async function handler(
  _req: VercelRequest,
  res: VercelResponse
) {
  try {
    const result = await runIngestionCycle();

    res.status(200).json({
      status: "ok",
      totalFetched: result.totalFetched,
      afterDedup: result.afterDedup,
      duration: result.duration,
      sources: result.sourceResults,
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
