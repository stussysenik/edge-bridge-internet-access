import type { ToolCall } from "./types.js";

const TOOL_CALL_RE = /<tool_call>\s*([\s\S]*?)\s*<\/tool_call>/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readQuery(args: unknown): string | null {
  if (!isRecord(args)) return null;
  const query = args.query;
  if (typeof query !== "string") return null;
  const trimmed = query.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parseToolCall(rawText: string): ToolCall | null {
  const xmlMatch = TOOL_CALL_RE.exec(rawText);
  const candidate = xmlMatch?.[1] ?? rawText.trim();
  if (!candidate) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;

  if (parsed.name === "web_search") {
    const query = readQuery(parsed.arguments);
    return query ? { name: "web_search", query } : null;
  }

  // OpenAI-compatible shape fallback: {"type":"function","function":{"name":"web_search","arguments":"{...}"}}
  if (isRecord(parsed.function) && parsed.function.name === "web_search") {
    const rawArgs = parsed.function.arguments;
    if (typeof rawArgs === "string") {
      try {
        const query = readQuery(JSON.parse(rawArgs));
        return query ? { name: "web_search", query } : null;
      } catch {
        return null;
      }
    }
    const query = readQuery(rawArgs);
    return query ? { name: "web_search", query } : null;
  }

  return null;
}
