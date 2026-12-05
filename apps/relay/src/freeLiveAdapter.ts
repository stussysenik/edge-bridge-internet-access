import type { SearchPort, SearchResult } from "./domain.js";

type GeoResult = { name: string; country?: string; latitude: number; longitude: number; admin1?: string };
type GeoResponse = { results?: GeoResult[] };

type ForecastResponse = {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  current_units?: { temperature_2m?: string; wind_speed_10m?: string; precipitation?: string };
};

const WEATHER_WORDS = /\b(weather|temperature|temp|forecast|rain|snow|wind|humid|hot|cold|degrees|celsius|fahrenheit)\b/i;
const CRYPTO_WORDS = /\b(bitcoin|btc|ethereum|eth|solana|sol|dogecoin|doge|crypto|coin price|price of)\b/i;
const FX_WORDS = /\b(usd|eur|czk|gbp|jpy|exchange rate|fx rate|currency)\b/i;

const COINS: Record<string, { id: string; name: string; symbol: string }> = {
  bitcoin: { id: "bitcoin", name: "Bitcoin", symbol: "BTC" },
  btc: { id: "bitcoin", name: "Bitcoin", symbol: "BTC" },
  ethereum: { id: "ethereum", name: "Ethereum", symbol: "ETH" },
  eth: { id: "ethereum", name: "Ethereum", symbol: "ETH" },
  solana: { id: "solana", name: "Solana", symbol: "SOL" },
  sol: { id: "solana", name: "Solana", symbol: "SOL" },
  dogecoin: { id: "dogecoin", name: "Dogecoin", symbol: "DOGE" },
  doge: { id: "dogecoin", name: "Dogecoin", symbol: "DOGE" },
};

function weatherCodeLabel(code: number | undefined): string {
  if (code === undefined) return "unknown";
  if (code === 0) return "clear sky";
  if (code <= 3) return "partly cloudy";
  if (code <= 48) return "fog";
  if (code <= 57) return "drizzle";
  if (code <= 67) return "rain";
  if (code <= 77) return "snow";
  if (code <= 82) return "rain showers";
  if (code <= 86) return "snow showers";
  if (code >= 95) return "thunderstorm";
  return "mixed conditions";
}

function pickCity(query: string): string {
  const cleaned = query
    .replace(/[?!.]/g, " ")
    .replace(WEATHER_WORDS, " ")
    .replace(/\b(what|is|the|current|in|at|now|today|please|tell|me|of|for)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || "Prague";
}

function pickCoin(query: string): { id: string; name: string; symbol: string } | null {
  const lower = query.toLowerCase();
  for (const [key, coin] of Object.entries(COINS)) {
    if (new RegExp(`\\b${key}\\b`, "i").test(lower)) return coin;
  }
  return null;
}

async function searchWeather(query: string, limit: number, signal: AbortSignal, fetchImpl: typeof fetch): Promise<SearchResult[]> {
  const city = pickCity(query);
  const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
  geoUrl.searchParams.set("name", city);
  geoUrl.searchParams.set("count", "1");
  geoUrl.searchParams.set("language", "en");
  geoUrl.searchParams.set("format", "json");
  const geoRes = await fetchImpl(geoUrl, { signal, headers: { Accept: "application/json" } });
  if (!geoRes.ok) throw new Error(`geocoding ${geoRes.status}`);
  const geo = (await geoRes.json()) as GeoResponse;
  const place = geo.results?.[0];
  if (!place) return [{ title: `No location found for "${city}"`, url: "https://open-meteo.com/", snippet: "Try a city name like Prague, London, Tokyo." }];

  const wxUrl = new URL("https://api.open-meteo.com/v1/forecast");
  wxUrl.searchParams.set("latitude", String(place.latitude));
  wxUrl.searchParams.set("longitude", String(place.longitude));
  wxUrl.searchParams.set("current", "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m");
  wxUrl.searchParams.set("timezone", "auto");
  const wxRes = await fetchImpl(wxUrl, { signal, headers: { Accept: "application/json" } });
  if (!wxRes.ok) throw new Error(`weather ${wxRes.status}`);
  const wx = (await wxRes.json()) as ForecastResponse;
  const c = wx.current;
  const units = wx.current_units;
  const placeName = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
  const temp = c?.temperature_2m;
  const feels = c?.apparent_temperature;
  const wind = c?.wind_speed_10m;
  const hum = c?.relative_humidity_2m;
  const precip = c?.precipitation;
  const code = c?.weather_code;
  const snippet = [
    temp !== undefined ? `temperature: ${temp}${units?.temperature_2m ?? "°C"}` : null,
    feels !== undefined ? `feels like: ${feels}${units?.temperature_2m ?? "°C"}` : null,
    `conditions: ${weatherCodeLabel(code)}`,
    hum !== undefined ? `humidity: ${hum}%` : null,
    wind !== undefined ? `wind: ${wind} ${units?.wind_speed_10m ?? "km/h"}` : null,
    precip !== undefined ? `precipitation: ${precip} ${units?.precipitation ?? "mm"}` : null,
    c?.time ? `observed: ${c.time}` : null,
  ].filter(Boolean).join(" · ");

  return [{
    title: `Current weather in ${placeName}`,
    url: `https://open-meteo.com/en/docs#latitude=${place.latitude}&longitude=${place.longitude}`,
    snippet,
  }].slice(0, limit);
}

async function searchCrypto(query: string, limit: number, signal: AbortSignal, fetchImpl: typeof fetch): Promise<SearchResult[]> {
  const coin = pickCoin(query) ?? { id: "bitcoin", name: "Bitcoin", symbol: "BTC" };
  const url = new URL("https://api.coingecko.com/api/v3/simple/price");
  url.searchParams.set("ids", coin.id);
  url.searchParams.set("vs_currencies", "usd,eur");
  url.searchParams.set("include_24hr_change", "true");
  url.searchParams.set("include_last_updated_at", "true");
  const res = await fetchImpl(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`coingecko ${res.status}`);
  const data = (await res.json()) as Record<string, { usd?: number; eur?: number; usd_24h_change?: number; last_updated_at?: number }>;
  const row = data[coin.id];
  const usd = row?.usd;
  const eur = row?.eur;
  const change = row?.usd_24h_change;
  const updated = row?.last_updated_at ? new Date(row.last_updated_at * 1000).toISOString() : undefined;
  const snippet = [
    usd !== undefined ? `usd: ${usd}` : null,
    eur !== undefined ? `eur: ${eur}` : null,
    change !== undefined ? `24h: ${change.toFixed(2)}%` : null,
    updated ? `updated: ${updated}` : null,
  ].filter(Boolean).join(" · ");
  return [{
    title: `${coin.name} (${coin.symbol}) live price`,
    url: `https://www.coingecko.com/en/coins/${coin.id}`,
    snippet: snippet || "no price data",
  }].slice(0, limit);
}

async function searchWikipedia(query: string, limit: number, signal: AbortSignal, fetchImpl: typeof fetch): Promise<SearchResult[]> {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("action", "opensearch");
  url.searchParams.set("search", query);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("namespace", "0");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");
  const res = await fetchImpl(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`wikipedia ${res.status}`);
  const data = (await res.json()) as [string, string[], string[], string[]];
  const titles = data[1] ?? [];
  const snippets = data[2] ?? [];
  const urls = data[3] ?? [];
  const out: SearchResult[] = [];
  for (let i = 0; i < titles.length && out.length < limit; i++) {
    const title = titles[i];
    const link = urls[i];
    if (!title || !link) continue;
    out.push({ title, url: link, snippet: snippets[i] ?? "" });
  }
  return out;
}

export class FreeLiveAdapter implements SearchPort {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async search(query: string, limit: number, signal: AbortSignal): Promise<SearchResult[]> {
    if (WEATHER_WORDS.test(query)) return searchWeather(query, limit, signal, this.fetchImpl);
    if (CRYPTO_WORDS.test(query)) return searchCrypto(query, limit, signal, this.fetchImpl);
    // fallback: try wikipedia for a grounded real-time-ish reference
    const wiki = await searchWikipedia(query, limit, signal, this.fetchImpl);
    if (wiki.length > 0) return wiki;
    return [{ title: "No live source matched", url: "https://open-meteo.com/", snippet: `No free live source matched "${query}". Configure BRAVE_API_KEY for full web search.` }];
  }
}
