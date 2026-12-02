import { budgetSearchResults } from "./domain/budgetSearchResults.js";
import { buildInitialMessages, buildSynthesisMessages } from "./domain/messages.js";
import { parseToolCall } from "./domain/parseToolCall.js";
import { validateSearchQuery } from "./domain/validateSearchQuery.js";
import {
  DEFAULT_MAX_OBSERVATION_CHARS,
  DEFAULT_MAX_QUERY_CHARS,
  DEFAULT_MAX_SEARCH_RESULTS,
  DEFAULT_MODEL_ID,
  type AskResult,
  type Backend,
  type EdgeBridgeConfig,
  type RuntimeState,
} from "./domain/types.js";
import type { InferencePort } from "./ports/InferencePort.js";
import type { RelayPort } from "./ports/RelayPort.js";

export type RuntimeListener = (state: RuntimeState) => void;

export interface EdgeBridgeRuntimeDeps {
  inference: InferencePort;
  relay: RelayPort;
}

function defaultConfig(config: Partial<EdgeBridgeConfig>): EdgeBridgeConfig {
  return {
    modelId: config.modelId ?? DEFAULT_MODEL_ID,
    relayUrl: config.relayUrl ?? "http://localhost:8787/v1/tools/search",
    maxSearchResults: config.maxSearchResults ?? DEFAULT_MAX_SEARCH_RESULTS,
    maxObservationChars: config.maxObservationChars ?? DEFAULT_MAX_OBSERVATION_CHARS,
    maxQueryChars: config.maxQueryChars ?? DEFAULT_MAX_QUERY_CHARS,
    preferredBackend: config.preferredBackend ?? "webgpu",
    allowWasmFallback: config.allowWasmFallback ?? true,
  };
}

export class EdgeBridgeRuntime {
  private state: RuntimeState = { status: "idle" };
  private listeners = new Set<RuntimeListener>();
  private backend: Backend = "wasm";
  private modelLoadMs = 0;
  private readonly config: EdgeBridgeConfig;

  constructor(config: Partial<EdgeBridgeConfig>, private readonly deps: EdgeBridgeRuntimeDeps) {
    this.config = defaultConfig(config);
  }

  getState(): RuntimeState {
    return this.state;
  }

  getConfig(): EdgeBridgeConfig {
    return this.config;
  }

  subscribe(listener: RuntimeListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private setState(next: RuntimeState): void {
    this.state = next;
    for (const listener of this.listeners) listener(next);
  }

  async init(): Promise<void> {
    this.setState({ status: "probing" });
    try {
      const result = await this.deps.inference.init(
        this.config.preferredBackend,
        this.config.allowWasmFallback,
        (progress) => {
          this.setState({ status: "loading_model", backend: progress.backend, progressPct: progress.progressPct });
        },
      );
      this.backend = result.backend;
      this.modelLoadMs = result.modelLoadMs;
      this.setState({
        status: "ready",
        backend: result.backend,
        modelLoadMs: result.modelLoadMs,
        fromCache: result.fromCache,
      });
    } catch (error) {
      this.setState({
        status: "error",
        code: "model_load_failed",
        message: error instanceof Error ? error.message : "model load failed",
        recoverable: true,
      });
      throw error;
    }
  }

  async ask(prompt: string): Promise<AskResult> {
    if (this.state.status !== "ready" && this.state.status !== "error") {
      throw new Error(`runtime not ready: ${this.state.status}`);
    }
    if (this.state.status === "error" && !this.state.recoverable) {
      throw new Error(this.state.message);
    }

    const totalStarted = performance.now();
    this.setState({ status: "inferring", backend: this.backend, phase: "initial" });
    const initialMessages = buildInitialMessages(prompt);
    const first = await this.deps.inference.generate(initialMessages);
    const toolCall = parseToolCall(first.text);

    if (!toolCall) {
      const totalLatencyMs = Math.round(performance.now() - totalStarted);
      this.setState({ status: "ready", backend: this.backend, modelLoadMs: this.modelLoadMs, fromCache: true });
      return {
        answer: first.text.trim(),
        usedTool: false,
        sources: [],
        backend: this.backend,
        metrics: {
          modelLoadMs: this.modelLoadMs,
          toolRoundtripMs: 0,
          totalLatencyMs,
          tokensPerSec: first.tokensPerSec,
        },
      };
    }

    const validation = validateSearchQuery(toolCall.query, this.config.maxQueryChars);
    if (!validation.ok) {
      this.setState({ status: "error", code: validation.code, message: validation.message, recoverable: true });
      throw new Error(validation.message);
    }

    this.setState({ status: "calling_tool", backend: this.backend, toolName: "web_search", query: validation.value });
    const relayStarted = performance.now();
    const relay = await this.deps.relay.search(validation.value);
    const toolRoundtripMs = Math.round(performance.now() - relayStarted);
    const observation = budgetSearchResults(relay.results, this.config.maxSearchResults, this.config.maxObservationChars);

    this.setState({ status: "inferring", backend: this.backend, phase: "synthesis" });
    const synthesis = await this.deps.inference.generate(
      buildSynthesisMessages(prompt, first.text, observation),
    );
    const totalLatencyMs = Math.round(performance.now() - totalStarted);
    this.setState({ status: "ready", backend: this.backend, modelLoadMs: this.modelLoadMs, fromCache: true });

    return {
      answer: synthesis.text.trim(),
      usedTool: true,
      toolQuery: validation.value,
      sources: observation.results,
      backend: this.backend,
      metrics: {
        modelLoadMs: this.modelLoadMs,
        toolRoundtripMs,
        totalLatencyMs,
        tokensPerSec: synthesis.tokensPerSec || first.tokensPerSec,
      },
    };
  }
}
