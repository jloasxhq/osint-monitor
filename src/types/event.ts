import { z } from "zod/v4";

export const SourceType = z.enum(["rss", "api", "scraper", "social"]);
export type SourceType = z.infer<typeof SourceType>;

export const EventCategory = z.enum([
  "conflict",
  "protest",
  "disaster",
  "diplomatic",
  "economic",
  "cyber",
  "military",
  "health",
  "environment",
  "political",
  "nuclear",
  "terrorism",
  "other",
]);
export type EventCategory = z.infer<typeof EventCategory>;

export const ThreatLevel = z.enum([
  "critical",
  "high",
  "medium",
  "low",
  "info",
]);
export type ThreatLevel = z.infer<typeof ThreatLevel>;

export const ExtractedEntity = z.object({
  name: z.string(),
  type: z.enum(["person", "organization", "location", "event"]),
  confidence: z.number().min(0).max(1),
});
export type ExtractedEntity = z.infer<typeof ExtractedEntity>;

export const GeoLocation = z.object({
  name: z.string(),
  country: z.string().optional(),
  region: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});
export type GeoLocation = z.infer<typeof GeoLocation>;

export const NormalizedEvent = z.object({
  id: z.string(),
  sourceId: z.string(),
  sourceType: SourceType,
  sourceTier: z.number().int().min(1).max(4),

  title: z.string(),
  summary: z.string(),
  url: z.string().url(),
  imageUrl: z.string().url().optional(),

  publishedAt: z.date(),
  fetchedAt: z.date(),

  // Classification (filled by processing pipeline)
  category: EventCategory.optional(),
  threatLevel: ThreatLevel.optional(),
  sentiment: z.number().min(-1).max(1).optional(),

  // Geographic
  location: GeoLocation.optional(),

  // Entity extraction
  entities: z.array(ExtractedEntity).optional(),

  // Clustering
  clusterId: z.string().optional(),

  // Source-specific metadata
  meta: z.record(z.string(), z.unknown()).optional(),
});
export type NormalizedEvent = z.infer<typeof NormalizedEvent>;
