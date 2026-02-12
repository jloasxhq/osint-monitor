import type { NormalizedEvent, SourceType } from "../types/index.js";
import { eventId } from "../utils/hash.js";
import { BaseAdapter } from "./base-adapter.js";

const EONET_API = "https://eonet.gsfc.nasa.gov/api/v3/events";

interface EonetGeometry {
  magnitudeValue: number | null;
  magnitudeUnit: string | null;
  date: string;
  type: string;
  coordinates: [number, number];
}

interface EonetEvent {
  id: string;
  title: string;
  description: string | null;
  link: string;
  closed: string | null;
  categories: { id: string; title: string }[];
  geometry: EonetGeometry[];
}

interface EonetResponse {
  title: string;
  events: EonetEvent[];
}

export class EonetAdapter extends BaseAdapter {
  readonly sourceId = "eonet";
  readonly sourceName = "NASA EONET";
  readonly sourceType: SourceType = "api";
  readonly sourceTier = 1 as const;
  readonly intervalMs = 30 * 60 * 1000; // 30 min

  protected async fetchRaw(): Promise<EonetResponse> {
    const params = new URLSearchParams({
      status: "open",
      limit: "50",
    });
    const response = await fetch(`${EONET_API}?${params}`);
    if (!response.ok) {
      throw new Error(`EONET returned ${response.status}`);
    }
    return (await response.json()) as EonetResponse;
  }

  protected async normalize(raw: unknown): Promise<NormalizedEvent[]> {
    const data = raw as EonetResponse;
    const now = new Date();

    return data.events.map((event) => {
      const latestGeometry = event.geometry[event.geometry.length - 1];
      const [lng, lat] = latestGeometry?.coordinates || [0, 0];

      const category = mapEonetCategory(event.categories[0]?.id);
      const publishedAt = latestGeometry?.date
        ? new Date(latestGeometry.date)
        : now;

      const magnitude = latestGeometry?.magnitudeValue;
      const unit = latestGeometry?.magnitudeUnit || "";

      return {
        id: eventId("eonet", event.link, event.title),
        sourceId: "eonet",
        sourceType: "api" as const,
        sourceTier: 1 as const,
        title: event.title,
        summary:
          event.description ||
          `${event.categories[0]?.title || "Natural event"}${magnitude ? ` (${magnitude} ${unit})` : ""}`,
        url: event.link,
        publishedAt,
        fetchedAt: now,
        category,
        location: {
          name: event.title,
          lat,
          lng,
        },
        meta: {
          eonetId: event.id,
          eonetCategories: event.categories.map((c) => c.title),
          magnitude,
          magnitudeUnit: unit,
          isClosed: event.closed !== null,
        },
      };
    });
  }
}

function mapEonetCategory(
  eonetId: string | undefined
): "disaster" | "environment" | "other" {
  switch (eonetId) {
    case "wildfires":
    case "severeStorms":
    case "volcanoes":
    case "floods":
    case "earthquakes":
    case "drought":
    case "landslides":
      return "disaster";
    case "seaLakeIce":
    case "snow":
    case "dustHaze":
    case "tempExtremes":
      return "environment";
    default:
      return "other";
  }
}
