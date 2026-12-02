import type { SearchPort, SearchResult } from "./domain.js";

interface BraveWebResult {
  title?: string;
  url?: string;
  description?: string;
}

interface BraveResponse {
  web?: { results?: BraveWebResult[] };
}

export class BraveSearchAdapter implements SearchPort {
  constructor(private readonly apiKey: string, private readonly fetchImpl: typeof fetch = fetch) {}

  async search(query: string, limit: number, signal: AbortSignal): Promise<SearchResult[]> {
    const url = new URL("https://api.search.brave.com/res/v1/web/search");
    url.searchParams.set("q", query);
    url.searchParams.set("count", String(limit));
    const response = await this.fetchImpl(url, {
      headers: {
        Accept: "application/json",
        "X-Subscription-Token": this.apiKey,
      },
      signal,
    });
    if (!response.ok) {
      throw new Error(`brave upstream ${response.status}`);
    }
    const data = (await response.json()) as BraveResponse;
    const results = data.web?.results ?? [];
    return results
      .filter((r): r is Required<Pick<BraveWebResult, "title" | "url">> & BraveWebResult =>
        typeof r.title === "string" && typeof r.url === "string",
      )
      .map((r) => ({ title: r.title, url: r.url, snippet: r.description ?? "" }));
  }
}
