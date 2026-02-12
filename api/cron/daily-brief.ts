import type { VercelRequest, VercelResponse } from "@vercel/node";
import { runIngestionCycle } from "../../src/ingestion/index.js";
import { generateReport } from "../../src/reports/index.js";

export default async function handler(
  _req: VercelRequest,
  res: VercelResponse
) {
  try {
    // Ingest fresh data first
    await runIngestionCycle();

    // Generate daily brief covering the last 24 hours
    const now = new Date();
    const report = await generateReport({
      type: "daily-brief",
      timeRange: {
        start: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        end: now,
      },
      outputFormats: ["html", "markdown"],
    });

    res.status(200).json({
      status: "ok",
      cron: "daily-brief",
      reportId: report.id,
      type: report.type,
      generatedAt: report.generatedAt,
      eventCount: report.eventCount,
      sourceCount: report.sourceCount,
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      cron: "daily-brief",
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
