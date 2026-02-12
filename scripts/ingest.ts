import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config(); // also load .env as fallback
import { runIngestionCycle } from "../src/ingestion/index.js";
import { memoryStore } from "../src/storage/memory-store.js";

async function main() {
  console.log("=== OSINT Monitor - Ingestion Cycle ===\n");

  const result = await runIngestionCycle();

  // Summary
  console.log("\n--- Results ---");
  console.log(`Total fetched:  ${result.totalFetched}`);
  console.log(`After dedup:    ${result.afterDedup}`);
  console.log(`Duration:       ${result.duration}ms`);

  // Source breakdown
  console.log("\n--- Source Breakdown ---");
  const ok = result.sourceResults.filter((s) => s.status === "ok");
  const failed = result.sourceResults.filter((s) => s.status === "error");

  console.log(`Sources OK:     ${ok.length}`);
  console.log(`Sources Failed: ${failed.length}`);

  if (ok.length > 0) {
    console.log("\nSuccessful sources:");
    for (const s of ok.sort((a, b) => b.count - a.count)) {
      console.log(`  ${s.sourceId}: ${s.count} events`);
    }
  }

  if (failed.length > 0) {
    console.log("\nFailed sources:");
    for (const s of failed) {
      console.log(`  ${s.sourceId}: ${s.error}`);
    }
  }

  // Sample events
  const events = memoryStore
    .queryEvents({ limit: 5 })
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());

  if (events.length > 0) {
    console.log("\n--- Latest Events (top 5) ---");
    for (const e of events) {
      const age = timeSince(e.publishedAt);
      console.log(`  [${e.sourceId}] ${e.title}`);
      console.log(`    ${age} | ${e.url}`);
      console.log();
    }
  }
}

function timeSince(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

main().catch((err) => {
  console.error("Ingestion failed:", err);
  process.exit(1);
});
