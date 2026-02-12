import type { NormalizedEvent } from "./event.js";

export type ReportType =
  | "sitrep"
  | "daily-brief"
  | "regional-focus"
  | "topic-brief"
  | "flash";

export type OutputFormat = "markdown" | "html" | "pdf";

export interface ReportRequest {
  type: ReportType;
  timeRange: { start: Date; end: Date };
  region?: string;
  topic?: string;
  maxEvents?: number;
  outputFormats: OutputFormat[];
}

export interface ReportSection {
  title: string;
  content: string;
  events: NormalizedEvent[];
  significance: number;
  chartImage?: string; // base64 PNG
}

export interface ReportSynthesis {
  executiveSummary: string;
  sections: ReportSection[];
  outlook: string;
}

export interface ReportOutput {
  id: string;
  type: ReportType;
  generatedAt: Date;
  timeRange: { start: Date; end: Date };
  synthesis: ReportSynthesis;
  eventCount: number;
  sourceCount: number;
  files: {
    markdown?: string; // file path or content
    html?: string;
    pdf?: string;
  };
}
