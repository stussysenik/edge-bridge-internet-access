import type { RelayPort, RelaySearchResponse } from "../ports/RelayPort.js";
import type { SearchResult } from "../domain/index.js";

function isSearchResult(value: unknown): value is SearchResult {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;
  return typeof r.title === "string" && typeof r.url === "string" && typeof r.snippet === "string";
}

export class HttpRelayAdapter implements RelayPort {
  constructor(private readonly relayUrl: string, private readonly fetchImpl: typeof fetch = fetch) {}

  async search(query: string): Promise<RelaySearchResponse> {
    const startedAt = performance.now();
    const response = await this.fetchImpl(this.relayUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query }),
    });
    const relayLatencyMs = Math.round(performance.now() - startedAt);

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`relay failed: ${response.status} ${body}`.trim());
    }

    const json: unknown = await response.json();
    if (typeof json !== "object" || json === null) throw new Error("relay returned invalid json");
    const obj = json as Record<string, unknown>;
    const rawResults = Array.isArray(obj.results) ? obj.results : [];
    const results = rawResults.filter(isSearchResult);
    const reportedLatency = typeof obj.relayLatencyMs === "number" ? obj.relayLatencyMs : relayLatencyMs;
    return { results, relayLatencyMs: reportedLatency };
  }
}
