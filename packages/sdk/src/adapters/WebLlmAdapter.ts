import type { InferencePort, InferenceInitResult, InferenceProgress } from "../ports/InferencePort.js";
import type { Backend, ChatMessage } from "../domain/index.js";
import { CreateMLCEngine } from "@mlc-ai/web-llm";

type InitProgressReport = { progress?: number; text?: string };

interface WebLlmEngine {
  chat: { completions: { create(input: unknown): Promise<unknown> } };
}

interface WebLlmLike {
  CreateMLCEngine(
    modelId: string,
    engineConfig?: unknown,
    chatOpts?: unknown,
  ): Promise<WebLlmEngine>;
}

function toProgress(progress: number | undefined, backend: Backend): InferenceProgress {
  const pct = Math.max(0, Math.min(100, Math.round((progress ?? 0) * 100)));
  return { backend, progressPct: pct };
}

function hasWebGpu(): boolean {
  return typeof navigator !== "undefined" && "gpu" in navigator;
}

function parseStats(statsText: string): { tokensPerSec: number } {
  const match = statsText.match(/([\d.]+)\s*(?:tokens\/s|token\/s)/i);
  const tokensPerSec = match?.[1] ? Number.parseFloat(match[1]) : 0;
  return { tokensPerSec: Number.isFinite(tokensPerSec) ? tokensPerSec : 0 };
}

export class WebLlmAdapter implements InferencePort {
  private engine: WebLlmEngine | null = null;
  private activeBackend: Backend = "wasm";

  constructor(
    private readonly modelId: string,
    private readonly webllm: WebLlmLike = { CreateMLCEngine },
  ) {}

  async init(
    preferred: Backend,
    allowWasmFallback: boolean,
    onProgress: (progress: InferenceProgress) => void,
  ): Promise<InferenceInitResult> {
    const startedAt = performance.now();
    let backend: Backend = preferred;

    if (preferred === "webgpu" && !hasWebGpu()) {
      if (!allowWasmFallback) throw new Error("webgpu unavailable and wasm fallback disabled");
      backend = "wasm";
    }

    const makeConfig = (b: Backend): unknown => ({
      initProgressCallback: (report: InitProgressReport) => {
        onProgress(toProgress(report.progress, b));
      },
      ...(b === "wasm" ? { appConfig: { useWebGPU: false } } : {}),
    });

    try {
      const engine = await this.webllm.CreateMLCEngine(this.modelId, makeConfig(backend));
      this.engine = engine;
      this.activeBackend = backend;
    } catch (error) {
      if (preferred === "webgpu" && allowWasmFallback && backend === "webgpu") {
        backend = "wasm";
        const engine = await this.webllm.CreateMLCEngine(this.modelId, makeConfig(backend));
        this.engine = engine;
        this.activeBackend = backend;
      } else {
        throw error;
      }
    }

    return {
      backend: this.activeBackend,
      fromCache: false,
      modelLoadMs: Math.round(performance.now() - startedAt),
    };
  }

  async generate(messages: ChatMessage[]): Promise<{ text: string; tokensPerSec: number }> {
    if (!this.engine) throw new Error("runtime not initialized");
    const response = (await this.engine.chat.completions.create({
      messages: messages.map((m) => ({ role: m.role, content: m.content, ...(m.name ? { name: m.name } : {}) })),
      temperature: 0.2,
      max_tokens: 256,
    })) as { choices?: Array<{ message?: { content?: string } }>; usage?: { extra?: { stats?: string } } };

    const text = response.choices?.[0]?.message?.content ?? "";
    const stats = parseStats(response.usage?.extra?.stats ?? "");
    return { text, tokensPerSec: stats.tokensPerSec };
  }
}
