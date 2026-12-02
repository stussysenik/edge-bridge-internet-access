import { DEFAULT_MAX_QUERY_CHARS } from "./types.js";

export type ValidationResult =
  | { ok: true; value: string }
  | { ok: false; code: "invalid_query"; message: string };

export function validateSearchQuery(
  query: unknown,
  maxChars = DEFAULT_MAX_QUERY_CHARS,
): ValidationResult {
  if (typeof query !== "string") {
    return { ok: false, code: "invalid_query", message: "query must be a string" };
  }
  const value = query.trim();
  if (value.length < 1 || value.length > maxChars) {
    return {
      ok: false,
      code: "invalid_query",
      message: `query must be 1..${maxChars} chars`,
    };
  }
  return { ok: true, value };
}
