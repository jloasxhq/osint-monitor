import type { FeedConfig } from "../types/source.js";

/**
 * Curated RSS feed list organized by tier (reliability) and category.
 *
 * Tier 1: Wire services, primary sources (AP, Reuters, AFP, government)
 * Tier 2: Major international outlets (BBC, Guardian, Al Jazeera)
 * Tier 3: Regional/specialty outlets (defense, cyber, think tanks)
 * Tier 4: Aggregators, blogs, niche sources
 *
 * 105 feeds across 6 regions and 12+ categories.
 */
export const RSS_FEEDS: FeedConfig[] = [
  // ========================================
  // TIER 1: Wire Services & Primary Sources
  // ========================================
  { url: "https://www.reutersagency.com/feed/", name: "Reuters Agency", tier: 1, category: "world", region: "global" },
  { url: "https://rsshub.app/apnews/topics/world-news", name: "AP News World", tier: 1, category: "world", region: "global" },
  { url: "https://news.un.org/feed/subscribe/en/news/topic/peace-and-security/feed/rss.xml", name: "UN Peace & Security", tier: 1, category: "diplomatic", region: "global" },
  { url: "https://news.un.org/feed/subscribe/en/news/topic/humanitarian-aid/feed/rss.xml", name: "UN Humanitarian", tier: 1, category: "diplomatic", region: "global" },
  { url: "https://www.who.int/rss-feeds/news-english.xml", name: "WHO News", tier: 1, category: "health", region: "global" },
  { url: "https://www.federalreserve.gov/feeds/press_all.xml", name: "Federal Reserve", tier: 1, category: "economic", region: "north-america" },
  { url: "https://www.state.gov/rss-feed/press-releases/feed/", name: "US State Dept", tier: 1, category: "diplomatic", region: "north-america" },
  { url: "https://www.defense.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=945", name: "US DoD News", tier: 1, category: "military", region: "north-america" },
  { url: "https://www.ecb.europa.eu/rss/press.html", name: "ECB Press", tier: 1, category: "economic", region: "europe" },
  { url: "https://www.iaea.org/feeds/press-releases", name: "IAEA Press", tier: 1, category: "nuclear", region: "global" },

  // ========================================
  // TIER 2: Major International Outlets
  // ========================================

  // --- Global / Multi-region ---
  { url: "https://feeds.bbci.co.uk/news/world/rss.xml", name: "BBC World", tier: 2, category: "world", region: "global" },
  { url: "https://feeds.bbci.co.uk/news/world/africa/rss.xml", name: "BBC Africa", tier: 2, category: "world", region: "africa" },
  { url: "https://feeds.bbci.co.uk/news/world/asia/rss.xml", name: "BBC Asia", tier: 2, category: "world", region: "asia-pacific" },
  { url: "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml", name: "BBC Middle East", tier: 2, category: "world", region: "middle-east" },
  { url: "https://feeds.bbci.co.uk/news/world/europe/rss.xml", name: "BBC Europe", tier: 2, category: "world", region: "europe" },
  { url: "https://feeds.bbci.co.uk/news/world/latin_america/rss.xml", name: "BBC Latin America", tier: 2, category: "world", region: "latin-america" },
  { url: "https://www.theguardian.com/world/rss", name: "Guardian World", tier: 2, category: "world", region: "global" },
  { url: "https://www.aljazeera.com/xml/rss/all.xml", name: "Al Jazeera", tier: 2, category: "world", region: "global" },

  // --- North America ---
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml", name: "NYT World", tier: 2, category: "world", region: "north-america" },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml", name: "NYT Politics", tier: 2, category: "political", region: "north-america" },
  { url: "https://feeds.washingtonpost.com/rss/world", name: "Washington Post World", tier: 2, category: "world", region: "north-america" },
  { url: "https://feeds.npr.org/1004/rss.xml", name: "NPR World", tier: 2, category: "world", region: "north-america" },
  { url: "https://feeds.npr.org/1014/rss.xml", name: "NPR Politics", tier: 2, category: "political", region: "north-america" },

  // --- Europe ---
  { url: "https://rss.dw.com/rdf/rss-en-all", name: "Deutsche Welle", tier: 2, category: "world", region: "europe" },
  { url: "https://www.france24.com/en/rss", name: "France 24", tier: 2, category: "world", region: "europe" },
  { url: "https://www.euronews.com/rss", name: "Euronews", tier: 2, category: "world", region: "europe" },
  { url: "https://www.ft.com/rss/home", name: "Financial Times", tier: 2, category: "economic", region: "europe" },
  { url: "https://www.spiegel.de/international/index.rss", name: "Der Spiegel Intl", tier: 2, category: "world", region: "europe" },
  { url: "https://www.thelocal.de/feeds/rss.php", name: "The Local Germany", tier: 2, category: "world", region: "europe" },

  // --- Asia-Pacific ---
  { url: "https://www.scmp.com/rss/91/feed", name: "South China Morning Post", tier: 2, category: "world", region: "asia-pacific" },
  { url: "https://www.japantimes.co.jp/feed/", name: "Japan Times", tier: 2, category: "world", region: "asia-pacific" },
  { url: "https://timesofindia.indiatimes.com/rssfeeds/296589292.cms", name: "Times of India World", tier: 2, category: "world", region: "asia-pacific" },
  { url: "https://www.straitstimes.com/news/asia/rss.xml", name: "Straits Times Asia", tier: 2, category: "world", region: "asia-pacific" },
  { url: "https://www.abc.net.au/news/feed/2942460/rss.xml", name: "ABC Australia World", tier: 2, category: "world", region: "asia-pacific" },
  { url: "https://en.yna.co.kr/RSS/news.xml", name: "Yonhap Korea", tier: 2, category: "world", region: "asia-pacific" },

  // --- Middle East / North Africa ---
  { url: "https://www.middleeasteye.net/rss", name: "Middle East Eye", tier: 2, category: "world", region: "middle-east" },
  { url: "https://english.alarabiya.net/tools/rss", name: "Al Arabiya English", tier: 2, category: "world", region: "middle-east" },
  { url: "https://www.timesofisrael.com/feed/", name: "Times of Israel", tier: 2, category: "world", region: "middle-east" },
  { url: "https://www.jpost.com/rss/rssfeedsfrontpage.aspx", name: "Jerusalem Post", tier: 2, category: "world", region: "middle-east" },

  // --- Africa ---
  { url: "https://www.africanews.com/feed/", name: "Africanews", tier: 2, category: "world", region: "africa" },
  { url: "https://mg.co.za/feed/", name: "Mail & Guardian SA", tier: 2, category: "world", region: "africa" },

  // --- Latin America ---
  { url: "https://www.batimes.com.ar/feed", name: "Buenos Aires Times", tier: 2, category: "world", region: "latin-america" },
  { url: "https://www.reuters.com/arc/outboundfeeds/v3/all/rss.xml?outputType=xml&_gl=latam", name: "Reuters LatAm", tier: 2, category: "world", region: "latin-america" },

  // ========================================
  // TIER 3: Specialty / Defense / OSINT / Think Tanks
  // ========================================

  // --- Military & Defense ---
  { url: "https://breakingdefense.com/feed/", name: "Breaking Defense", tier: 3, category: "military", region: "global" },
  { url: "https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml", name: "Defense News", tier: 3, category: "military", region: "global" },
  { url: "https://www.militarytimes.com/arc/outboundfeeds/rss/?outputType=xml", name: "Military Times", tier: 3, category: "military", region: "north-america" },
  { url: "https://www.janes.com/feeds/news", name: "Janes Defence", tier: 3, category: "military", region: "global" },
  { url: "https://warontherocks.com/feed/", name: "War on the Rocks", tier: 3, category: "military", region: "global" },

  // --- Conflict & OSINT ---
  { url: "https://www.bellingcat.com/feed/", name: "Bellingcat", tier: 3, category: "conflict", region: "global" },
  { url: "https://www.crisisgroup.org/latest-updates/rss", name: "Intl Crisis Group", tier: 3, category: "conflict", region: "global" },
  { url: "https://reliefweb.int/updates/rss.xml", name: "ReliefWeb", tier: 3, category: "disaster", region: "global" },

  // --- Cybersecurity ---
  { url: "https://krebsonsecurity.com/feed/", name: "Krebs on Security", tier: 3, category: "cyber", region: "global" },
  { url: "https://www.bleepingcomputer.com/feed/", name: "BleepingComputer", tier: 3, category: "cyber", region: "global" },
  { url: "https://www.darkreading.com/rss.xml", name: "Dark Reading", tier: 3, category: "cyber", region: "global" },
  { url: "https://feeds.feedburner.com/TheHackersNews", name: "The Hacker News", tier: 3, category: "cyber", region: "global" },
  { url: "https://www.cisa.gov/cybersecurity-advisories/all.xml", name: "CISA Advisories", tier: 3, category: "cyber", region: "north-america" },
  { url: "https://blog.talosintelligence.com/rss/", name: "Cisco Talos", tier: 3, category: "cyber", region: "global" },
  { url: "https://securelist.com/feed/", name: "Kaspersky Securelist", tier: 3, category: "cyber", region: "global" },

  // --- Think Tanks & Foreign Policy ---
  { url: "https://foreignpolicy.com/feed/", name: "Foreign Policy", tier: 3, category: "diplomatic", region: "global" },
  { url: "https://www.politico.eu/feed/", name: "Politico EU", tier: 3, category: "political", region: "europe" },
  { url: "https://www.brookings.edu/feed/", name: "Brookings Institution", tier: 3, category: "diplomatic", region: "global" },
  { url: "https://carnegieendowment.org/rss/solr.xml", name: "Carnegie Endowment", tier: 3, category: "diplomatic", region: "global" },
  { url: "https://www.csis.org/analysis/feed", name: "CSIS Analysis", tier: 3, category: "diplomatic", region: "global" },
  { url: "https://www.chathamhouse.org/rss.xml", name: "Chatham House", tier: 3, category: "diplomatic", region: "europe" },
  { url: "https://rusi.org/rss.xml", name: "RUSI", tier: 3, category: "military", region: "europe" },

  // --- Energy & Environment ---
  { url: "https://www.eia.gov/rss/todayinenergy.xml", name: "EIA Today in Energy", tier: 3, category: "economic", region: "global" },
  { url: "https://oilprice.com/rss/main", name: "OilPrice.com", tier: 3, category: "economic", region: "global" },

  // --- Nuclear / Arms Control ---
  { url: "https://thebulletin.org/feed/", name: "Bulletin of Atomic Scientists", tier: 3, category: "nuclear", region: "global" },
  { url: "https://www.armscontrol.org/rss.xml", name: "Arms Control Assoc", tier: 3, category: "nuclear", region: "global" },

  // --- Health / Pandemic ---
  { url: "https://www.cidrap.umn.edu/rss.xml", name: "CIDRAP", tier: 3, category: "health", region: "global" },
  { url: "https://promedmail.org/feed/", name: "ProMED", tier: 3, category: "health", region: "global" },

  // --- Technology ---
  { url: "https://arstechnica.com/feed/", name: "Ars Technica", tier: 3, category: "technology", region: "global" },
  { url: "https://www.wired.com/feed/rss", name: "Wired", tier: 3, category: "technology", region: "global" },
  { url: "https://feeds.feedburner.com/TechCrunch/", name: "TechCrunch", tier: 3, category: "technology", region: "global" },
  { url: "https://www.technologyreview.com/feed/", name: "MIT Tech Review", tier: 3, category: "technology", region: "global" },

  // --- Space ---
  { url: "https://spacenews.com/feed/", name: "SpaceNews", tier: 3, category: "technology", region: "global" },
  { url: "https://www.nasaspaceflight.com/feed/", name: "NASASpaceFlight", tier: 3, category: "technology", region: "global" },

  // ========================================
  // TIER 4: Aggregators, Niche, Regional Blogs
  // ========================================

  // --- Aggregators ---
  { url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRFp0Y1RjU0FtVnVHZ0pWVXlnQVAB", name: "Google News World", tier: 4, category: "world", region: "global" },
  { url: "https://news.google.com/rss/search?q=geopolitics+conflict&hl=en-US&gl=US&ceid=US:en", name: "Google News Geopolitics", tier: 4, category: "conflict", region: "global" },
  { url: "https://news.google.com/rss/search?q=cybersecurity+breach&hl=en-US&gl=US&ceid=US:en", name: "Google News Cyber", tier: 4, category: "cyber", region: "global" },

  // --- Finance & Markets ---
  { url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", name: "CNBC World", tier: 4, category: "economic", region: "global" },
  { url: "https://feeds.marketwatch.com/marketwatch/topstories/", name: "MarketWatch", tier: 4, category: "economic", region: "global" },
  { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", name: "CoinDesk", tier: 4, category: "economic", region: "global" },
  { url: "https://cointelegraph.com/rss", name: "Cointelegraph", tier: 4, category: "economic", region: "global" },

  // --- Multi-perspective / Bias-aware ---
  { url: "https://www.foxnews.com/about/rss/", name: "Fox News", tier: 4, category: "political", region: "north-america", bias: "right" },
  { url: "https://feeds.nbcnews.com/nbcnews/public/world", name: "NBC News World", tier: 4, category: "world", region: "north-america", bias: "center-left" },
  { url: "https://feeds.skynews.com/feeds/rss/world.xml", name: "Sky News World", tier: 4, category: "world", region: "europe" },

  // --- State-affiliated (flagged for bias awareness) ---
  { url: "https://tass.com/rss/v2.xml", name: "TASS", tier: 4, category: "world", region: "europe", stateAffiliated: true },
  { url: "http://en.people.cn/rss/World.xml", name: "People's Daily", tier: 4, category: "world", region: "asia-pacific", stateAffiliated: true },
  { url: "https://www3.nhk.or.jp/nhkworld/en/news/feeds/", name: "NHK World", tier: 4, category: "world", region: "asia-pacific" },
  { url: "https://en.yna.co.kr/RSS/news.xml", name: "Yonhap English", tier: 4, category: "world", region: "asia-pacific" },

  // --- Niche OSINT & Analysis ---
  { url: "https://www.lawfaremedia.org/feed", name: "Lawfare", tier: 4, category: "political", region: "global" },
  { url: "https://theintercept.com/feed/?rss", name: "The Intercept", tier: 4, category: "political", region: "global" },
  { url: "https://www.globalvoices.org/feed/", name: "Global Voices", tier: 4, category: "world", region: "global" },
  { url: "https://www.devex.com/news/rss", name: "Devex", tier: 4, category: "diplomatic", region: "global" },
  { url: "https://www.amnesty.org/en/latest/rss.xml", name: "Amnesty International", tier: 4, category: "diplomatic", region: "global" },
  { url: "https://www.hrw.org/rss.xml", name: "Human Rights Watch", tier: 4, category: "diplomatic", region: "global" },

  // --- Science / Climate ---
  { url: "https://www.nature.com/nature.rss", name: "Nature", tier: 4, category: "environment", region: "global" },
  { url: "https://www.science.org/action/showFeed?type=etoc&feed=rss&jc=science", name: "Science Magazine", tier: 4, category: "environment", region: "global" },
  { url: "https://www.newscientist.com/feed/home/", name: "New Scientist", tier: 4, category: "environment", region: "global" },
  { url: "https://phys.org/rss-feed/", name: "Phys.org", tier: 4, category: "environment", region: "global" },
];

export function getFeedsByTier(tier: 1 | 2 | 3 | 4): FeedConfig[] {
  return RSS_FEEDS.filter((f) => f.tier === tier);
}

export function getFeedsByCategory(category: string): FeedConfig[] {
  return RSS_FEEDS.filter((f) => f.category === category);
}

export function getFeedsByRegion(region: string): FeedConfig[] {
  return RSS_FEEDS.filter((f) => f.region === region);
}

export function getFeedCount(): {
  total: number;
  byTier: Record<number, number>;
  byRegion: Record<string, number>;
  byCategory: Record<string, number>;
} {
  const byTier: Record<number, number> = {};
  const byRegion: Record<string, number> = {};
  const byCategory: Record<string, number> = {};

  for (const feed of RSS_FEEDS) {
    byTier[feed.tier] = (byTier[feed.tier] || 0) + 1;
    byRegion[feed.region] = (byRegion[feed.region] || 0) + 1;
    byCategory[feed.category] = (byCategory[feed.category] || 0) + 1;
  }

  return { total: RSS_FEEDS.length, byTier, byRegion, byCategory };
}
