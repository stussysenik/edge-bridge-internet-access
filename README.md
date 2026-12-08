# edgebridge

local browser llm, live web search relay, visible proof.

- **live demo:** https://edgebridge-senik.vercel.app
- **repo:** https://github.com/stussysenik/edge-bridge-internet-access

edgebridge runs a small model in the browser (webgpu, wasm fallback). when a question needs live facts, the model emits a structured `web_search` tool call, a narrow edge relay fetches results with server-side keys, and the model answers with sources and telemetry.

## why

- **local-first inference.** tokens generate on-device. zero gpu bill, private by default.
- **live when needed.** structured tool call -> edge relay -> grounded answer.
- **honest by design.** backend, cache, load time, tool roundtrip, tok/s, and sources are visible. no unproven cost claims.

## what's in the demo

- in-browser model load/ask (WebLLM, WebGPU preferred, WASM fallback), model catalog (6 models), live trace, metrics, sources
- real-time live signals (no key): Open-Meteo weather, CoinGecko prices, Hacker News top story
- relay tool path (`POST /v1/tools/search`): Brave when `BRAVE_API_KEY` is set; free live fallback (Open-Meteo/CoinGecko/Wikipedia) when no key

## layout

- `packages/sdk` — runtime state machine + pure domain + webllm/http adapters
- `apps/relay` — cloudflare worker/hono search relay, Brave + no-key live fallback
- `apps/landing` — deployed product + interactive demo (Vercel)
- `apps/store` — experience shelf: small local-model products ("the model comes with them")
- `apps/smoke` — local smoke demo
- `docs/roadmap.md` — bets, missing pieces, next slices
- `docs/demo.md` — e2e proof and how to run
- `openspec/changes/edgebridge-thin-vertical/` — spec, design, tasks, decision log

## quick start

```bash
pnpm install
cp apps/relay/.dev.vars.example apps/relay/.dev.vars # optional: BRAVE_API_KEY (relay also serves free live weather/crypto/wiki without a key)
pnpm dev:relay
pnpm dev:landing
pnpm dev:store
```

landing: `http://localhost:4321` · store: `http://localhost:4322` · relay: `http://localhost:8787/v1/tools/search` · smoke: `pnpm dev:smoke` (`http://localhost:5173`)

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

## status

v0.1 thin vertical (2026-12-05).

- proven: typecheck + sdk tests (6/6) + relay tests (5/5) + builds green; Vercel landing deployed; Chrome DevTools e2e shows WebGPU model load/inference, live data cards (Open-Meteo/CoinGecko/HN), and browser→relay→Open-Meteo real-time result (`relayLatencyMs 723`, CORS ok)
- not proven: 1.5B in-browser tool-call completion in this run (0.5B skipped tool), Cloudflare relay public deploy (wrangler unauthenticated), Brave-keyed full web search, npm publish, CI, streaming/cancel

see [`docs/roadmap.md`](docs/roadmap.md) and [`docs/demo.md`](docs/demo.md).
