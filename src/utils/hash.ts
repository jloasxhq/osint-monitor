import { createHash } from "node:crypto";

/** Generate a SHA-256 hash of a string, returned as hex */
export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

/** Generate a deterministic event ID from source, URL, and title */
export function eventId(sourceId: string, url: string, title: string): string {
  return sha256(`${sourceId}|${url}|${title}`).slice(0, 16);
}
