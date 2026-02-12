import type { NormalizedEvent } from "../../types/index.js";

export function briefSystemPrompt(reportType: string): string {
  return `You are an intelligence analyst writing a ${reportType} brief. Your output should be:
- Concise and factual
- Written in third person, formal tone
- Organized by significance (most critical first)
- Include geographic context where relevant
- Avoid speculation - only state what the data shows
- Use bullet points for key findings
- Keep the executive summary under 200 words`;
}

export function briefUserPrompt(
  events: NormalizedEvent[],
  timeRange: { start: Date; end: Date }
): string {
  const eventSummaries = events
    .slice(0, 30) // Cap to avoid token limits
    .map((e) => {
      const parts = [
        `- [${e.sourceId}] ${e.title}`,
        e.category ? `  Category: ${e.category}` : "",
        e.threatLevel ? `  Threat: ${e.threatLevel}` : "",
        e.location?.name ? `  Location: ${e.location.name}` : "",
        e.summary ? `  Summary: ${e.summary.slice(0, 150)}` : "",
      ];
      return parts.filter(Boolean).join("\n");
    })
    .join("\n\n");

  return `Generate an executive summary and analysis for the following ${events.length} intelligence events from ${timeRange.start.toISOString()} to ${timeRange.end.toISOString()}.

Events:
${eventSummaries}

Provide:
1. Executive Summary (3-5 sentences highlighting the most significant developments)
2. Key Findings (bullet points)
3. Areas of Concern (any patterns or escalations)
4. Outlook (brief forward-looking assessment)`;
}

export function sectionSynthesisPrompt(
  category: string,
  events: NormalizedEvent[]
): string {
  const summaries = events
    .slice(0, 15)
    .map((e) => `- ${e.title} [${e.sourceId}]${e.location?.name ? ` (${e.location.name})` : ""}`)
    .join("\n");

  return `Synthesize the following ${events.length} ${category} events into a brief analytical paragraph (100-150 words). Focus on patterns, significance, and implications.

Events:
${summaries}`;
}
