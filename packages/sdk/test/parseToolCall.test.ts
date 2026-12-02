import { describe, expect, it } from "vitest";
import { parseToolCall } from "../src/domain/parseToolCall.js";

describe("parseToolCall", () => {
  it("parses xml tool_call payload", () => {
    const raw = '<tool_call>{"name":"web_search","arguments":{"query":"prague weather"}}</tool_call>';
    expect(parseToolCall(raw)).toEqual({ name: "web_search", query: "prague weather" });
  });

  it("parses openai function shape", () => {
    const raw = JSON.stringify({
      type: "function",
      function: { name: "web_search", arguments: "{\"query\":\"latest node lts\"}" },
    });
    expect(parseToolCall(raw)).toEqual({ name: "web_search", query: "latest node lts" });
  });

  it("returns null for non-tool text", () => {
    expect(parseToolCall("http 404 means not found")).toBeNull();
  });
});
