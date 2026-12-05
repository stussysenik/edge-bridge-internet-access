# edgebridge

local browser llm, live web search relay, visible proof.

edgebridge runs a small model in the browser (webgpu, wasm fallback). when a question needs live facts, the model emits a structured `web_search` tool call, a narrow edge relay fetches results with server-side keys, and the model answers with sources and telemetry.

## why

- **local-first inference.** tokens generate on-device. zero gpu bill, private by default.
- **live when needed.** structured tool call -> edge relay -> grounded answer.
- **honest by design.** backend, cache, load time, tool roundtrip, tok/s, and sources are visible. no unproven cost claims.

## layout

- `packages/sdk` — runtime state machine + pure domain + webllm/http adapters
- `apps/relay` — cloudflare worker search relay (`POST /v1/tools/search`), Brave when keyed + free live sources (weather/crypto/wiki) with no key
- `apps/smoke` — browser demo with telemetry
- `apps/landing` — product page
- `docs/roadmap.md` — bets, missing pieces, next slices
- `openspec/changes/edgebridge-thin-vertical/` — spec, design, tasks, decision log

## quick start

```bash
pnpm install
cp apps/relay/.dev.vars.example apps/relay/.dev.vars # optional: BRAVE_API_KEY (relay also serves free live weather/crypto/wiki without a key)
pnpm dev:relay
pnpm dev:smoke
pnpm dev:landing
```

smoke: `http://localhost:5173` · relay: `http://localhost:8787/v1/tools/search` · landing: `http://localhost:4321`

## use the sdk

```ts
import { EdgeBridgeRuntime, HttpRelayAdapter, WebLlmAdapter } from "@edgebridge/sdk";

const runtime = new EdgeBridgeRuntime(
  { modelId: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC", relayUrl: "http://localhost:8787/v1/tools/search" },
  { inference: new WebLlmAdapter("Qwen2.5-1.5B-Instruct-q4f16_1-MLC"), relay: new HttpRelayAdapter("http://localhost:8787/v1/tools/search") },
);

await runtime.init();
const result = await runtime.ask("what is the current temperature in prague?");
console.log(result.answer, result.sources, result.metrics);
```

## checks

```bash
pnpm -r --if-present run typecheck
pnpm -r --if-present run test
pnpm -r --if-present run build
```

## bets

- inference belongs on the device; the network is for live facts.
- structured tool calls beat prompt-stuffing.
- a small ts edge stack (vite + hono + cloudflare) keeps the contract shared and deployable.
- proof over pitch: measured telemetry, explicit fallback.

see [`docs/roadmap.md`](docs/roadmap.md) for what's missing and the next slices.

## status

v0.1 thin vertical. typecheck/tests/build green. live browser+brave proof is the next manual gate (needs webgpu/wasm browser + `BRAVE_API_KEY`).
