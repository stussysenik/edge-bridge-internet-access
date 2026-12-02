import type { SearchObservation } from "./types.js";

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_call_id?: string;
  name?: string;
}

export const SYSTEM_PROMPT = [
  "you are edgebridge, a local browser assistant.",
  "answer in calm, plain, lower-case text unless quoting source content.",
  "if the question needs current web facts, emit exactly one tool call:",
  '<tool_call>{"name":"web_search","arguments":{"query":"..."}}</tool_call>',
  "if the question is self-contained, answer directly with no tool call.",
  "when tool observations are provided, ground the answer in them and be concise.",
].join(" ");

export function buildInitialMessages(prompt: string): ChatMessage[] {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: prompt },
  ];
}

export function buildSynthesisMessages(
  prompt: string,
  assistantToolCall: string,
  observation: SearchObservation,
): ChatMessage[] {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: prompt },
    { role: "assistant", content: assistantToolCall },
    {
      role: "tool",
      name: "web_search",
      content: observation.text || "no results",
    },
    {
      role: "user",
      content: "use the web_search observation above. answer the original question with citations as source titles/urls when relevant.",
    },
  ];
}
