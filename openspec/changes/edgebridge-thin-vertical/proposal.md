# change: edgebridge-thin-vertical

## why

EdgeBridge claims a web app can run a tiny quantized llm locally in the browser, detect live-data needs, emit a structured tool call, resolve it through a lightweight edge relay, and return a grounded answer with zero gpu servers and no browser cors/api-key exposure. Before building multi-model routing, billing, or cloud fallback, this change proves the smallest end-to-end vertical on modest hardware.

## what changes

- add `browser-runtime` capability: explicit runtime state machine, webgpu-preferred/wasm-allowed inference port, indexeddb cache semantics, pure tool-call parsing, and context budgeting.
- add `edge-relay` capability: stateless `POST /v1/tools/search` relay with cors, input validation, secret isolation, and provider-agnostic `SearchPort` defaulting to brave search.
- add `smoke-surface` capability: minimal token-only, accessible, calm-lowercase smoke ui that exposes backend, state, metrics, and citations.

## claim evaluation

| claim | v0.1 status | proof mechanism |
| --- | --- | --- |
| browser-local tiny llm | direct | cold load + warm indexeddb reload in edge/chrome |
| webgpu on thinkpad t480s uhd 620 | fallback-aware | probe webgpu first; wasm allowed fallback; record backend used |
| tool calling from tiny model | direct, measured | >=4/5 live prompts trigger tool; >=4/5 static prompts bypass |
| edge relay solves cors/keys | direct | browser origin calls worker; upstream key stays server-side |
| zero gpu server cost | architectural | token generation runs on client; relay does i/o only |
| "90% cost cut" | deferred | requires workload baseline; v0.1 records unit counts only |

## out of scope

- cloud fallback inference for weak/mobile devices.
- multi-turn memory, auth, billing, quotas, kv search cache.
- custom per-tenant cors allowlists.
- production sla, multi-provider routing, or model auto-selection.

## constraints applied (constrained-todo + scandinavian)

- explicit state machines; no contradictory booleans.
- pure domain rules; side effects behind ports/adapters.
- strict typescript; no `any`, no unchecked external casts.
- tokens-only ui values; calm, lower-case copy; minimal surface.
- accessibility is part of component contract (keyboard, focus, aria, contrast).
- verification gate required before done claim; journal/decision log updated in same change.
