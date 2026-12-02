export const MAX_QUERY_CHARS = 200;
export const MAX_RESULTS = 3;
export const UPSTREAM_TIMEOUT_MS = 5000;

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface SearchPort {
  search(query: string, limit: number, signal: AbortSignal): Promise<SearchResult[]>;
}

export function validateQuery(query: unknown): { ok: true; value: string } | { ok: false; message: string } {
  if (typeof query !== "string") return { ok: false, message: "query must be 1..200 chars" };
  const value = query.trim();
  if (value.length < 1 || value.length > MAX_QUERY_CHARS) {
    return { ok: false, message: `query must be 1..${MAX_QUERY_CHARS} chars` };
  }
  return { ok: true, value };
}

export function normalizeResults(results: SearchResult[], limit: number): SearchResult[] {
  return results.slice(0, limit).map((r) => ({
    title: r.title.trim(),
    url: r.url.trim(),
    snippet: r.snippet.trim(),
  }));
}
