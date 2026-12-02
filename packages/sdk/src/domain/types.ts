export const DEFAULT_MODEL_ID = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
export const DEFAULT_MAX_SEARCH_RESULTS = 3;
export const DEFAULT_MAX_OBSERVATION_CHARS = 1200;
export const DEFAULT_MAX_QUERY_CHARS = 200;

export type Backend = "webgpu" | "wasm";
export type InferencePhase = "initial" | "synthesis";

export type RuntimeState =
  | { status: "idle" }
  | { status: "probing" }
  | { status: "loading_model"; backend: Backend; progressPct: number }
  | { status: "ready"; backend: Backend; modelLoadMs: number; fromCache: boolean }
  | { status: "inferring"; backend: Backend; phase: InferencePhase }
  | { status: "calling_tool"; backend: Backend; toolName: "web_search"; query: string }
  | { status: "error"; code: EdgeBridgeErrorCode; message: string; recoverable: boolean };

export type EdgeBridgeErrorCode =
  | "runtime_unavailable"
  | "model_load_failed"
  | "tool_parse_failed"
  | "relay_failed"
  | "invalid_query";

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface ToolCall {
  name: "web_search";
  query: string;
}

export interface AskMetrics {
  modelLoadMs: number;
  toolRoundtripMs: number;
  totalLatencyMs: number;
  tokensPerSec: number;
}

export interface AskResult {
  answer: string;
  usedTool: boolean;
  toolQuery?: string;
  sources: SearchResult[];
  backend: Backend;
  metrics: AskMetrics;
}

export interface EdgeBridgeConfig {
  modelId: string;
  relayUrl: string;
  maxSearchResults: number;
  maxObservationChars: number;
  maxQueryChars: number;
  preferredBackend: "webgpu" | "wasm";
  allowWasmFallback: boolean;
}

export interface SearchObservation {
  results: SearchResult[];
  text: string;
  truncated: boolean;
}
