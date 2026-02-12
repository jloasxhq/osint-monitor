import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config(); // also load .env as fallback
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { runIngestionCycle } from "../src/ingestion/index.js";
import { generateReport } from "../src/reports/index.js";
import type { ReportType, OutputFormat } from "../src/types/report.js";

async function main() {
  // Parse CLI args
  const args = process.argv.slice(2);
  const type = (getArg(args, "--type") ?? "sitrep") as ReportType;
  const period = getArg(args, "--period") ?? "24h";
  const format = getArg(args, "--format") ?? "markdown,html";
  const region = getArg(args, "--region");
  const topic = getArg(args, "--topic");
  const skipIngest = args.includes("--skip-ingest");

  const outputFormats = format.split(",").map((f) => f.trim()) as OutputFormat[];

  console.log("=== OSINT Monitor - Report Generation ===\n");
  console.log(`Type:    ${type}`);
  console.log(`Period:  ${period}`);
  console.log(`Formats: ${outputFormats.join(", ")}`);
  if (region) console.log(`Region:  ${region}`);
  if (topic) console.log(`Topic:   ${topic}`);
  console.log();

  // Step 1: Ingest fresh data (unless --skip-ingest)
  if (!skipIngest) {
    console.log("--- Ingesting fresh data ---");
    const ingestResult = await runIngestionCycle();
    console.log(
      `Ingested ${ingestResult.afterDedup} events from ${ingestResult.sourceResults.filter((s) => s.status === "ok").length} sources\n`
    );
  }

  // Step 2: Calculate time range
  const periodMs = parsePeriod(period);
  const now = new Date();
  const timeRange = {
    start: new Date(now.getTime() - periodMs),
    end: now,
  };

  // Step 3: Generate report
  console.log("--- Generating report ---");
  const report = await generateReport({
    type,
    timeRange,
    outputFormats,
    region,
    topic,
  });

  console.log(`Report ID: ${report.id}`);
  console.log(`Events:    ${report.eventCount}`);
  console.log(`Sources:   ${report.sourceCount}`);
  console.log();

  // Step 4: Save output files
  const outputDir = join(process.cwd(), "reports", "output");
  mkdirSync(outputDir, { recursive: true });

  const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);

  if (report.files.markdown) {
    const path = join(outputDir, `${type}-${timestamp}.md`);
    writeFileSync(path, report.files.markdown, "utf-8");
    console.log(`Markdown: ${path}`);
  }

  if (report.files.html) {
    const path = join(outputDir, `${type}-${timestamp}.html`);
    writeFileSync(path, report.files.html, "utf-8");
    console.log(`HTML:     ${path}`);
  }

  if (report.files.pdf) {
    const path = join(outputDir, `${type}-${timestamp}.pdf`);
    writeFileSync(path, Buffer.from(report.files.pdf, "base64"));
    console.log(`PDF:      ${path}`);
  }

  console.log("\nDone.");
}

function getArg(
  args: string[],
  flag: string
): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  // Also try --flag=value syntax
  const match = args.find((a) => a.startsWith(`${flag}=`));
  if (match) return match.split("=")[1];
  return undefined;
}

function parsePeriod(period: string): number {
  const match = period.match(/^(\d+)(h|d|m)$/);
  if (!match) return 24 * 60 * 60 * 1000; // default 24h

  const value = parseInt(match[1]);
  switch (match[2]) {
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    case "d":
      return value * 24 * 60 * 60 * 1000;
    default:
      return 24 * 60 * 60 * 1000;
  }
}

main().catch((err) => {
  console.error("Report generation failed:", err);
  process.exit(1);
});
