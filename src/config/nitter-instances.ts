export type ProxyType = "xrss" | "rsshub" | "nitter" | "rssbridge";

export interface XProxyInstance {
  id: string;
  baseUrl: string;
  type: ProxyType;
  priority: number; // Lower = preferred
  enabled: boolean;
}

/**
 * Pool of X/Twitter RSS proxy instances.
 * Ordered by priority. Self-hosted instances should be highest priority.
 * Public instances are unreliable and serve as last resort.
 */
export const X_PROXY_INSTANCES: XProxyInstance[] = [
  // Priority 1: Self-hosted XRSS (most reliable if running)
  {
    id: "xrss-local",
    baseUrl: process.env.XRSS_BASE_URL || "http://localhost:8000",
    type: "xrss",
    priority: 1,
    enabled: !!process.env.XRSS_BASE_URL,
  },

  // Priority 2: Self-hosted RSSHub
  {
    id: "rsshub-local",
    baseUrl: process.env.RSSHUB_BASE_URL || "http://localhost:1200",
    type: "rsshub",
    priority: 2,
    enabled: !!process.env.RSSHUB_BASE_URL,
  },

  // Priority 3: Public RSSHub instance
  {
    id: "rsshub-public",
    baseUrl: "https://rsshub.app",
    type: "rsshub",
    priority: 3,
    enabled: true,
  },

  // Priority 10+: Public Nitter instances (unreliable, last resort)
  {
    id: "nitter-1",
    baseUrl: "https://nitter.poast.org",
    type: "nitter",
    priority: 10,
    enabled: true,
  },
  {
    id: "nitter-2",
    baseUrl: "https://nitter.privacydev.net",
    type: "nitter",
    priority: 11,
    enabled: true,
  },
];

/** Build the feed URL for a given instance and handle */
export function buildXFeedUrl(
  instance: XProxyInstance,
  handle: string
): string {
  switch (instance.type) {
    case "xrss":
      return `${instance.baseUrl}/feed.xml?usernames=${handle}`;
    case "rsshub":
      return `${instance.baseUrl}/twitter/user/${handle}`;
    case "nitter":
      return `${instance.baseUrl}/${handle}/rss`;
    case "rssbridge":
      return `${instance.baseUrl}/?action=display&bridge=TwitterBridge&u=${handle}&format=Atom`;
  }
}
