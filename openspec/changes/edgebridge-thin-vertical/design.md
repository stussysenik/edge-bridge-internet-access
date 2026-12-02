# design: edgebridge-thin-vertical

## context

This is an option d thin vertical, option a delivery: specs and verification plan only. The proof target is a local-first browser llm that can ask a relay for live web facts without exposing secrets or hitting browser cors limits.

The design borrows constrained-todo discipline: small product, strict engineering. Interaction state is explicit, domain rules are pure, persistence/runtime/network boundaries are ports, ui is token-driven and calm.

## goals

- prove the end-to-end claim with immediate, measurable acceptance criteria.
- make risky hardware/model behavior honest: webgpu preferred, wasm allowed.
- keep the smoke surface minimal but accessible and observable.
- produce implementation-ready contracts without writing phase b code.

## non-goals

- full edgebridge product, sdk packaging polish, or dashboard.
- performance claims beyond measured local baseline.
- vendor-specific search contract leakage into sdk.

## architecture

```mermaid
flowchart LR
  U[smoke ui] --> SDK[@edgebridge/sdk]
  SDK --> SM[RuntimeState machine]
  SDK --> IP[InferencePort]
  SDK --> RP[RelayPort]
  IP --> WLLM[WebLLM adapter\nwebgpu preferred / wasm fallback]
  RP --> WRK[cloudflare worker /v1/tools/search]
  WRK --> SP[SearchPort]
  SP --> BRV[BraveSearchAdapter default]
  BRV --> WEB[live web results]
  WEB --> WRK --> RP --> SDK --> U
```

## runtime state machine

`RuntimeState` is a discriminated union; illegal combinations are unrepresentable.

| state | fields | meaning |
| --- | --- | --- |
| `idle` | - | not initialized |
| `probing` | - | checking webgpu/wasm capability |
| `loading_model` | `backend`, `progressPct` | downloading/initializing model |
| `ready` | `backend`, `modelLoadMs`, `fromCache` | ready for prompt |
| `inferring` | `backend`, `phase: initial|synthesis` | generating tokens |
| `calling_tool` | `backend`, `toolName: web_search`, `query` | waiting for relay |
| `error` | `code`, `message`, `recoverable` | explicit failure with recovery path |

forbidden: `isLoading && isReady`, `isSearching && !isInferring`, untyped booleans.

## boundaries

### pure domain (no dom/network/io)

- `parseToolCall(rawText): ToolCall | null`
- `budgetSearchResults(results, maxItems, maxChars): SearchObservation`
- `validateSearchQuery(query): Result<string, ValidationError>`
- `buildSynthesisMessages(prompt, observation): ChatMessage[]`

### ports

- `InferencePort`: init/load/generate/chat-with-tools abstraction over webllm.
- `RelayPort`: browser-to-relay search call; no upstream keys.
- `SearchPort` (worker): provider-agnostic search; brave default adapter.

## key decisions

| id | decision | rationale |
| --- | --- | --- |
| adr-001 | option d thin vertical | proves riskiest integration first. |
| adr-002 | `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` default | present in WebLLM; small, tool-capable candidate; 4k context. |
| adr-003 | webgpu preferred, wasm allowed | makes uhd 620 uncertainty honest; fallback is explicit state, not hidden failure. |
| adr-004 | provider-agnostic `SearchPort`, brave default | keeps contract stable; brave has simple pricing/free monthly credit. |
| adr-005 | cap tool observation to 3 results / 1200 chars | protects tiny-model context and latency. |
| adr-006 | no "90% cut" claim in v0.1 pass criteria | cost claim needs baseline workload; unproven marketing is not a proof. |

## verification strategy

- static: spec format, required sections, decision log, task coverage.
- contract: curl/options + json payload shape for relay.
- runtime (phase b): playwright/web smoke with webgpu flags; record backend, cache, tok/s, relay ms.
- honesty: any failed criterion is reported as fail, not deferred as pass.

## risks

- tiny-model tool-call inconsistency: mitigate with strict schema, retry budget, measured ac.
- webgpu instability on intel uhd 620: mitigate with wasm fallback and backend telemetry.
- search api variability/rate limits: mitigate with timeout, normalized errors, provider port.
- first-load size: mitigate by reporting cold/warm metrics; background load is phase b ux work.
