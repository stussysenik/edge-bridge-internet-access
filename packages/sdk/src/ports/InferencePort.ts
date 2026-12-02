import type { Backend, ChatMessage } from "../domain/index.js";

export interface InferenceInitResult {
  backend: Backend;
  fromCache: boolean;
  modelLoadMs: number;
}

export interface InferenceProgress {
  backend: Backend;
  progressPct: number;
}

export interface GenerateResult {
  text: string;
  tokensPerSec: number;
}

export interface InferencePort {
  init(
    preferred: Backend,
    allowWasmFallback: boolean,
    onProgress: (progress: InferenceProgress) => void,
  ): Promise<InferenceInitResult>;
  generate(messages: ChatMessage[]): Promise<GenerateResult>;
}
