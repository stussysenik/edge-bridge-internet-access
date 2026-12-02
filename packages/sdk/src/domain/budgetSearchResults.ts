import type { SearchObservation, SearchResult } from "./types.js";

function clean(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function formatResult(result: SearchResult): string {
  return `[${clean(result.title)}](${clean(result.url)}): ${clean(result.snippet)}`;
}

export function budgetSearchResults(
  results: SearchResult[],
  maxItems: number,
  maxChars: number,
): SearchObservation {
  const selected: SearchResult[] = [];
  const lines: string[] = [];
  let used = 0;

  for (const result of results.slice(0, maxItems)) {
    const line = formatResult(result);
    const separator = lines.length > 0 ? 1 : 0;
    if (used + separator + line.length > maxChars) {
      const remaining = maxChars - used - separator;
      if (remaining > 20) {
        const clipped = `${line.slice(0, remaining - 1).trimEnd()}…`;
        selected.push(result);
        lines.push(clipped);
        used += separator + clipped.length;
      }
      return { results: selected, text: lines.join("\n"), truncated: true };
    }
    selected.push(result);
    lines.push(line);
    used += separator + line.length;
  }

  return {
    results: selected,
    text: lines.join("\n"),
    truncated: results.length > selected.length,
  };
}
