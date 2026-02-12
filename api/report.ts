import type { VercelRequest, VercelResponse } from "@vercel/node";
import { runIngestionCycle } from "../src/ingestion/index.js";
import { generateReport } from "../src/reports/index.js";
import type { ReportType, OutputFormat } from "../src/types/report.js";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    const type = (req.query.type as ReportType) || "sitrep";
    const period = (req.query.period as string) || "24h";
    const format = (req.query.format as string) || "html";

    // Ingest fresh data first
    await runIngestionCycle();

    // Parse time range
    const periodMs = parsePeriod(period);
    const now = new Date();
    const timeRange = {
      start: new Date(now.getTime() - periodMs),
      end: now,
    };

    const outputFormats = format.split(",") as OutputFormat[];

    const report = await generateReport({
      type,
      timeRange,
      outputFormats,
      region: req.query.region as string | undefined,
      topic: req.query.topic as string | undefined,
    });

    // Return HTML directly if only format, otherwise JSON
    if (outputFormats.length === 1 && outputFormats[0] === "html" && report.files.html) {
      res.setHeader("Content-Type", "text/html");
      res.status(200).send(report.files.html);
    } else {
      res.status(200).json({
        id: report.id,
        type: report.type,
        generatedAt: report.generatedAt,
        eventCount: report.eventCount,
        sourceCount: report.sourceCount,
        files: report.files,
      });
    }
  } catch (err) {
    res.status(500).json({
      status: "error",
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}

function parsePeriod(period: string): number {
  const match = period.match(/^(\d+)(h|d|m)$/);
  if (!match) return 24 * 60 * 60 * 1000;
  const value = parseInt(match[1]);
  switch (match[2]) {
    case "m": return value * 60 * 1000;
    case "h": return value * 60 * 60 * 1000;
    case "d": return value * 24 * 60 * 60 * 1000;
    default: return 24 * 60 * 60 * 1000;
  }
}
