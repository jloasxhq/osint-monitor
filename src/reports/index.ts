import type {
  NormalizedEvent,
  ReportRequest,
  ReportOutput,
  ReportSection,
  ReportSynthesis,
} from "../types/index.js";
import { createChildLogger } from "../utils/logger.js";
import { sha256 } from "../utils/hash.js";
import { memoryStore } from "../storage/memory-store.js";
import { getAIProvider, type AICompletionRequest } from "../ai/index.js";
import {
  briefSystemPrompt,
  briefUserPrompt,
  sectionSynthesisPrompt,
} from "../ai/prompts/brief.js";
import { generatePdf } from "./formatters/pdf-formatter.js";

const log = createChildLogger("reports");

/** Generate an intelligence report from stored events */
export async function generateReport(
  request: ReportRequest
): Promise<ReportOutput> {
  const startTime = Date.now();

  // 1. Query events
  const events = memoryStore.queryEvents({
    since: request.timeRange.start,
    until: request.timeRange.end,
    category: request.topic,
    region: request.region,
    limit: request.maxEvents || 200,
  });

  log.info(
    `Report generation: ${events.length} events for ${request.type} (${request.timeRange.start.toISOString()} to ${request.timeRange.end.toISOString()})`
  );

  if (events.length === 0) {
    return emptyReport(request);
  }

  // 2. Group by category
  const grouped = groupByCategory(events);

  // 3. Synthesize with AI
  const synthesis = await synthesizeReport(request, events, grouped);

  // 4. Format outputs
  const files: ReportOutput["files"] = {};

  if (request.outputFormats.includes("markdown")) {
    files.markdown = renderMarkdown(request, synthesis, events);
  }
  if (request.outputFormats.includes("html")) {
    files.html = renderHtml(request, synthesis, events);
  }
  if (request.outputFormats.includes("pdf")) {
    try {
      const htmlForPdf = files.html || renderHtml(request, synthesis, events);
      const pdfBuffer = await generatePdf(htmlForPdf);
      files.pdf = pdfBuffer.toString("base64");
    } catch (err) {
      log.warn(`PDF generation failed: ${err}`);
    }
  }

  const uniqueSources = new Set(events.map((e) => e.sourceId));

  const reportId = sha256(
    `${request.type}:${request.timeRange.start.toISOString()}:${Date.now()}`
  ).slice(0, 12);

  log.info(`Report ${reportId} generated in ${Date.now() - startTime}ms`);

  return {
    id: reportId,
    type: request.type,
    generatedAt: new Date(),
    timeRange: request.timeRange,
    synthesis,
    eventCount: events.length,
    sourceCount: uniqueSources.size,
    files,
  };
}

async function synthesizeReport(
  request: ReportRequest,
  allEvents: NormalizedEvent[],
  grouped: Map<string, NormalizedEvent[]>
): Promise<ReportSynthesis> {
  const ai = getAIProvider();

  // Executive summary
  let executiveSummary: string;
  try {
    executiveSummary = await ai.complete({
      system: briefSystemPrompt(request.type),
      user: briefUserPrompt(allEvents, request.timeRange),
      temperature: 0.3,
      maxTokens: 600,
    });
  } catch (err) {
    log.warn(`AI synthesis failed, using fallback: ${err}`);
    executiveSummary = generateFallbackSummary(allEvents, request);
  }

  // Per-category sections
  const sections: ReportSection[] = [];
  for (const [category, events] of grouped) {
    let content: string;
    try {
      content = await ai.complete({
        system:
          "You are an intelligence analyst. Write a brief analytical paragraph about the following events.",
        user: sectionSynthesisPrompt(category, events),
        temperature: 0.3,
        maxTokens: 300,
      });
    } catch {
      content = events
        .slice(0, 5)
        .map((e) => `- ${e.title}`)
        .join("\n");
    }

    sections.push({
      title: formatCategoryTitle(category),
      content,
      events,
      significance: calculateSignificance(events),
    });
  }

  // Sort sections by significance
  sections.sort((a, b) => b.significance - a.significance);

  // Outlook
  let outlook: string;
  try {
    outlook = await ai.complete({
      system:
        "You are a geopolitical analyst. Provide a brief forward-looking assessment based on current events. Be measured and avoid speculation.",
      user: `Based on these ${allEvents.length} events from the last ${getHoursDiff(request.timeRange)}h, provide a 2-3 sentence outlook on key developments to watch.`,
      temperature: 0.4,
      maxTokens: 200,
    });
  } catch {
    outlook = "Outlook unavailable - configure an AI provider for analysis.";
  }

  return { executiveSummary, sections, outlook };
}

function renderMarkdown(
  request: ReportRequest,
  synthesis: ReportSynthesis,
  events: NormalizedEvent[]
): string {
  const uniqueSources = new Set(events.map((e) => e.sourceId));
  const lines: string[] = [];

  lines.push(`# OSINT ${formatReportType(request.type)}`);
  lines.push(
    `**Period:** ${request.timeRange.start.toISOString()} to ${request.timeRange.end.toISOString()}`
  );
  lines.push(`**Generated:** ${new Date().toISOString()}`);
  lines.push(
    `**Events:** ${events.length} from ${uniqueSources.size} sources`
  );
  lines.push("");

  lines.push("## Executive Summary");
  lines.push(synthesis.executiveSummary);
  lines.push("");

  for (const section of synthesis.sections) {
    lines.push(`## ${section.title}`);
    lines.push(section.content);
    lines.push("");

    // List top events in this section
    if (section.events.length > 0) {
      lines.push("**Key Events:**");
      for (const e of section.events.slice(0, 5)) {
        lines.push(`- [${e.title}](${e.url}) — ${e.sourceId}`);
      }
      lines.push("");
    }
  }

  lines.push("## Outlook");
  lines.push(synthesis.outlook);
  lines.push("");

  lines.push("---");
  lines.push(
    `*Generated by OSINT Monitor | ${uniqueSources.size} sources | ${events.length} events*`
  );

  return lines.join("\n");
}

function renderHtml(
  request: ReportRequest,
  synthesis: ReportSynthesis,
  events: NormalizedEvent[]
): string {
  const uniqueSources = new Set(events.map((e) => e.sourceId));

  const sectionsHtml = synthesis.sections
    .map(
      (s) => `
    <div class="section">
      <h2>${escapeHtml(s.title)}</h2>
      <p>${escapeHtml(s.content)}</p>
      ${s.events.length > 0 ? `<ul class="events">${s.events.slice(0, 5).map((e) => `<li><a href="${escapeHtml(e.url)}">${escapeHtml(e.title)}</a> <span class="source">${escapeHtml(e.sourceId)}</span></li>`).join("")}</ul>` : ""}
    </div>`
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OSINT ${formatReportType(request.type)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Inter', -apple-system, sans-serif; max-width: 900px; margin: 0 auto; padding: 2rem; color: #1e293b; line-height: 1.6; }
    .header { background: #0f172a; color: #f8fafc; padding: 2rem; border-radius: 8px; margin-bottom: 2rem; }
    .header h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
    .header .meta { font-size: 0.85rem; color: #94a3b8; }
    .summary { background: #f0f9ff; border-left: 4px solid #0284c7; padding: 1.5rem; margin: 1.5rem 0; border-radius: 0 8px 8px 0; }
    .section { margin: 2rem 0; padding-bottom: 1.5rem; border-bottom: 1px solid #e2e8f0; }
    .section h2 { color: #0f172a; font-size: 1.2rem; margin-bottom: 0.75rem; }
    .section p { color: #475569; }
    .events { list-style: none; margin-top: 1rem; }
    .events li { padding: 0.5rem 0; border-bottom: 1px solid #f1f5f9; }
    .events a { color: #0284c7; text-decoration: none; }
    .events a:hover { text-decoration: underline; }
    .source { font-size: 0.75rem; color: #94a3b8; margin-left: 0.5rem; }
    .outlook { background: #fefce8; border-left: 4px solid #ca8a04; padding: 1.5rem; margin: 1.5rem 0; border-radius: 0 8px 8px 0; }
    .footer { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; font-size: 0.8rem; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="header">
    <h1>OSINT ${escapeHtml(formatReportType(request.type))}</h1>
    <div class="meta">
      ${request.timeRange.start.toISOString()} to ${request.timeRange.end.toISOString()}<br>
      Generated: ${new Date().toISOString()} | ${events.length} events from ${uniqueSources.size} sources
    </div>
  </div>

  <div class="summary">
    <h2>Executive Summary</h2>
    <p>${escapeHtml(synthesis.executiveSummary)}</p>
  </div>

  ${sectionsHtml}

  <div class="outlook">
    <h2>Outlook</h2>
    <p>${escapeHtml(synthesis.outlook)}</p>
  </div>

  <div class="footer">
    Generated by OSINT Monitor | ${uniqueSources.size} sources | ${events.length} events
  </div>
</body>
</html>`;
}

// --- Helpers ---

function groupByCategory(
  events: NormalizedEvent[]
): Map<string, NormalizedEvent[]> {
  const groups = new Map<string, NormalizedEvent[]>();

  for (const event of events) {
    // Use feed category from meta, or event category, or "uncategorized"
    const cat =
      event.category ||
      (event.meta?.feedCategory as string) ||
      "uncategorized";
    const list = groups.get(cat) || [];
    list.push(event);
    groups.set(cat, list);
  }

  return groups;
}

function calculateSignificance(events: NormalizedEvent[]): number {
  let score = events.length; // Base: count

  for (const e of events) {
    if (e.threatLevel === "critical") score += 10;
    else if (e.threatLevel === "high") score += 5;
    else if (e.threatLevel === "medium") score += 2;

    // Higher tier sources = more significant
    if (e.sourceTier === 1) score += 3;
    else if (e.sourceTier === 2) score += 2;
  }

  return score;
}

function generateFallbackSummary(
  events: NormalizedEvent[],
  request: ReportRequest
): string {
  const uniqueSources = new Set(events.map((e) => e.sourceId)).size;
  const topEvents = events.slice(0, 5).map((e) => `- ${e.title}`);

  return `This ${request.type} covers ${events.length} events from ${uniqueSources} sources over the reporting period.\n\nTop stories:\n${topEvents.join("\n")}\n\n[AI analysis unavailable - configure GROQ_API_KEY for full synthesis]`;
}

function formatReportType(type: string): string {
  const names: Record<string, string> = {
    sitrep: "Situation Report",
    "daily-brief": "Daily Intelligence Brief",
    "regional-focus": "Regional Focus Report",
    "topic-brief": "Topic Brief",
    flash: "Flash Report",
  };
  return names[type] || type;
}

function formatCategoryTitle(category: string): string {
  return category
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getHoursDiff(range: { start: Date; end: Date }): number {
  return Math.round(
    (range.end.getTime() - range.start.getTime()) / (1000 * 60 * 60)
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function emptyReport(request: ReportRequest): ReportOutput {
  return {
    id: "empty",
    type: request.type,
    generatedAt: new Date(),
    timeRange: request.timeRange,
    synthesis: {
      executiveSummary: "No events found for the specified time range and filters.",
      sections: [],
      outlook: "N/A",
    },
    eventCount: 0,
    sourceCount: 0,
    files: {},
  };
}
