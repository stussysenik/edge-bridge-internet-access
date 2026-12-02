import { describe, expect, it } from "vitest";
import { EdgeBridgeRuntime } from "../src/runtime.js";
import type { InferencePort } from "../src/ports/InferencePort.js";
import type { RelayPort } from "../src/ports/RelayPort.js";
import type { ChatMessage } from "../src/domain/index.js";

class FakeInference implements InferencePort {
  calls: ChatMessage[][] = [];
  constructor(private readonly outputs: string[]) {}
  async init() {
    return { backend: "wasm" as const, fromCache: false, modelLoadMs: 12 };
  }
  async generate(messages: ChatMessage[]) {
    this.calls.push(messages);
    return { text: this.outputs[this.calls.length - 1] ?? "fallback", tokensPerSec: 10 };
  }
}

class FakeRelay implements RelayPort {
  queries: string[] = [];
  async search(query: string) {
    this.queries.push(query);
    return {
      results: [{ title: "prague weather", url: "https://example.com/weather", snippet: "4°C and cloudy" }],
      relayLatencyMs: 30,
    };
  }
}

describe("EdgeBridgeRuntime", () => {
  it("runs tool path and returns grounded result", async () => {
    const inference = new FakeInference([
      '<tool_call>{"name":"web_search","arguments":{"query":"prague weather now"}}</tool_call>',
      "it is 4°c and cloudy in prague [prague weather](https://example.com/weather)",
    ]);
    const relay = new FakeRelay();
    const rt = new EdgeBridgeRuntime({ preferredBackend: "wasm", allowWasmFallback: true }, { inference, relay });
    await rt.init();
    const result = await rt.ask("what is the current temperature in prague?");
    expect(result.usedTool).toBe(true);
    expect(result.toolQuery).toBe("prague weather now");
    expect(result.sources[0]?.url).toBe("https://example.com/weather");
    expect(relay.queries).toEqual(["prague weather now"]);
    expect(inference.calls.length).toBe(2);
  });

  it("bypasses tool for static prompt", async () => {
    const inference = new FakeInference(["http 404 means resource not found."]);
    const relay = new FakeRelay();
    const rt = new EdgeBridgeRuntime({ preferredBackend: "wasm" }, { inference, relay });
    await rt.init();
    const result = await rt.ask("summarize: http 404 means resource not found");
    expect(result.usedTool).toBe(false);
    expect(relay.queries).toEqual([]);
  });
});
