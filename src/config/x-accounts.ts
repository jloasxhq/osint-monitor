export interface XWatchConfig {
  handle: string;
  category: string;
  description: string;
}

/** Curated list of X/Twitter accounts to monitor for OSINT */
export const OSINT_ACCOUNTS: XWatchConfig[] = [
  // OSINT Analysts
  { handle: "IntelCrab", category: "osint", description: "Conflict intelligence aggregator" },
  { handle: "sentdefender", category: "osint", description: "Global security event tracker" },
  { handle: "Osinttechnical", category: "osint", description: "Technical OSINT analysis" },
  { handle: "ELINTNews", category: "osint", description: "Electronic intelligence news" },
  { handle: "GeoConfirmed", category: "osint", description: "Geolocation confirmation" },

  // Institutions
  { handle: "UN", category: "institutional", description: "United Nations" },
  { handle: "NATO", category: "institutional", description: "NATO" },
  { handle: "WHO", category: "health", description: "World Health Organization" },
  { handle: "ABORINT", category: "osint", description: "OSINT aggregation" },

  // Wire services
  { handle: "Reuters", category: "news", description: "Reuters wire service" },
  { handle: "AP", category: "news", description: "Associated Press" },
  { handle: "AFP", category: "news", description: "Agence France-Presse" },

  // Conflict monitoring
  { handle: "TheStudyofWar", category: "conflict", description: "Conflict analysis" },
  { handle: "RALee85", category: "conflict", description: "Russia/Eurasia military analyst" },
  { handle: "WarMonitor3", category: "conflict", description: "War monitoring" },

  // Disaster / Science
  { handle: "ABORINT", category: "disaster", description: "OSINT disaster tracking" },
  { handle: "ABORINT", category: "science", description: "Space and science OSINT" },
];

/** Get accounts by category */
export function getAccountsByCategory(category: string): XWatchConfig[] {
  return OSINT_ACCOUNTS.filter((a) => a.category === category);
}
