import type { NormalizedEvent, SourceType } from "../types/index.js";
import { eventId } from "../utils/hash.js";
import { BaseAdapter } from "./base-adapter.js";

const USGS_SIGNIFICANT_WEEK =
  "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson";

interface UsgsFeature {
  type: "Feature";
  properties: {
    mag: number;
    place: string;
    time: number;
    updated: number;
    url: string;
    detail: string;
    felt: number | null;
    tsunami: number;
    title: string;
    alert: string | null;
    status: string;
    type: string;
  };
  geometry: {
    type: "Point";
    coordinates: [number, number, number]; // [lng, lat, depth]
  };
  id: string;
}

interface UsgsResponse {
  type: "FeatureCollection";
  features: UsgsFeature[];
  metadata: {
    generated: number;
    url: string;
    title: string;
    count: number;
  };
}

export class UsgsAdapter extends BaseAdapter {
  readonly sourceId = "usgs";
  readonly sourceName = "USGS Earthquakes";
  readonly sourceType: SourceType = "api";
  readonly sourceTier = 1 as const;
  readonly intervalMs = 15 * 60 * 1000; // 15 min

  protected async fetchRaw(): Promise<UsgsResponse> {
    const response = await fetch(USGS_SIGNIFICANT_WEEK);
    if (!response.ok) {
      throw new Error(`USGS returned ${response.status}`);
    }
    return (await response.json()) as UsgsResponse;
  }

  protected async normalize(raw: unknown): Promise<NormalizedEvent[]> {
    const data = raw as UsgsResponse;
    const now = new Date();

    return data.features.map((feature) => {
      const { properties: p, geometry: g } = feature;
      const [lng, lat, depth] = g.coordinates;

      const threatLevel = magnitudeToThreat(p.mag);

      return {
        id: eventId("usgs", p.url, p.title),
        sourceId: "usgs",
        sourceType: "api" as const,
        sourceTier: 1 as const,
        title: p.title,
        summary: `Magnitude ${p.mag} earthquake at depth ${depth.toFixed(1)}km. ${p.felt ? `Felt by ${p.felt} people.` : ""} ${p.tsunami ? "Tsunami warning issued." : ""}`.trim(),
        url: p.url,
        publishedAt: new Date(p.time),
        fetchedAt: now,
        category: "disaster" as const,
        threatLevel,
        location: {
          name: p.place || "Unknown",
          lat,
          lng,
        },
        meta: {
          magnitude: p.mag,
          depth,
          felt: p.felt,
          tsunami: p.tsunami,
          alert: p.alert,
          usgsId: feature.id,
        },
      };
    });
  }
}

function magnitudeToThreat(
  mag: number
): "critical" | "high" | "medium" | "low" | "info" {
  if (mag >= 7.0) return "critical";
  if (mag >= 6.0) return "high";
  if (mag >= 5.0) return "medium";
  if (mag >= 4.5) return "low";
  return "info";
}
