import type { SearchResult } from "../domain/index.js";

export interface RelaySearchResponse {
  results: SearchResult[];
  relayLatencyMs: number;
}

export interface RelayPort {
  search(query: string): Promise<RelaySearchResponse>;
}
