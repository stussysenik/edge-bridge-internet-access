# JOURNAL

## 2026-12-02 — Bootstrap

- **Context**: Empty repo with `IDEA.md`, `IDEA2.md` pitch notes; owner asked to grill, apply obra/superpowers + constrained-todo + Scandinavian design, then write OpenSpecs.
- **Did**: Initialized git; captured baseline files; started grill interview before implementation.
- **Open**: Scope, artifact format ("OpenSpecs"), constrained-todo/design-system source, and MVP slice unresolved.

## 2026-12-02 — EdgeBridge thin-vertical OpenSpec (Option A/D)

- **Context**: Owner requested grill-first, Fission-AI/OpenSpec, constrained-todo (Option B), Scandinavian design, specs before code.
- **Proof checked**: WebLLM has `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` (1.6GB/4K); R2 has free egress/CORS support; Brave $5/1k+$5/mo, Tavily $0.008 credit; WebGPU in Chrome/Edge 113+ but Intel UHD 620 support uneven → wasm fallback required.
- **Did**: Added `openspec/changes/edgebridge-thin-vertical/` with `.openspec.yaml`, `proposal.md`, `design.md`, `tasks.md`, `decision-log.md`, and 3 delta specs (`browser-runtime`, `edge-relay`, `smoke-surface`).
- **Verification**: `openspec status --change edgebridge-thin-vertical` → 4/4 complete; `openspec validate edgebridge-thin-vertical` → valid.
- **Blocked**: Phase B smoke artifact/code pending explicit owner approval.

## 2026-12-02 — Phase B scaffold/build

- **Did**: Scaffolded pnpm workspace (`packages/sdk`, `apps/relay`, `apps/smoke`), strict TS base, gitignore, env examples, README.
- **SDK**: Added `RuntimeState` machine, pure domain (`parseToolCall`, `budgetSearchResults`, `validateSearchQuery`, messages), ports (`InferencePort`, `RelayPort`), adapters (`WebLlmAdapter` webgpu-preferred/wasm-fallback, `HttpRelayAdapter`), runtime orchestration. Unit tests: 6 passing.
- **Relay**: Added Hono/Cloudflare Worker `POST/OPTIONS /v1/tools/search`, CORS, pure query validation, `SearchPort` + `BraveSearchAdapter` default, normalized 400/502 errors. Tests: 3 passing.
- **Smoke**: Added token-only/lowercase/accessible Vite smoke UI with live telemetry (backend/cache/model/tool/total/tok/s/sources). Build passes; JS chunk large due WebLLM.
- **Verification**: `pnpm -r --if-present run typecheck` pass; `sdk` 6 tests pass; `relay` 3 tests pass; `smoke` build pass; `pnpm -r --if-present run check` pass.
- **Not proven here**: Real browser WebGPU/Wasm model download, Brave key live query, T480s tok/s, Playwright E2E. Requires local browser + API key run.

## 2026-12-02 — Landing page

- **Did**: Added `apps/landing` (Vite+TS, tokenized Scandinavian layout, animated SVG flow, proof/constraints/build sections, reduced-motion support).
- **Verification**: `pnpm --filter @edgebridge/landing check` pass; `pnpm -r --if-present run check` pass.
- **Next**: create/push git repo; live smoke proof still needs browser + Brave key.

## 2026-12-03 — Minimum demo doc

- **Did**: Added `docs/minimum-good-demo.md` capturing PoC scope, gateway contrast, target UX, and narrative.
- **Verification**: file written; git status/push pending.

## 2026-12-05 — Product surface and deploy

- **Context**: Owner asked to finish the idea, establish infrastructure/landing, define roadmap+bets, deploy landing to Vercel, and update GitHub description.
- **Did**: Added `docs/roadmap.md` (bets, missing pieces, next slices). Rewrote `README.md` as product/DX entry. Expanded `apps/landing` with SDK DX and roadmap sections; made `apps/landing/tsconfig.json` standalone for isolated deploy. Built landing locally (`vite build` pass).
- **Deployed**: Vercel production `https://edgebridge-senik.vercel.app` (prebuilt `apps/landing/dist`, project `edgebridge`).
- **GitHub**: set repo description/homepage/topics on `stussysenik/edge-bridge-internet-access`.
- **Verification**: `pnpm -r --if-present run typecheck` pass; `sdk` 6 tests + `relay` 3 tests pass; `landing` build pass; deployment HTTP 200.
- **Open**: live browser+Brave smoke proof not captured in this session (needs running browser + `BRAVE_API_KEY`); relay not deployed to Cloudflare; npm publish/CI/streaming still missing.

## 2026-12-05 — Interactive demo on landing

- **Context**: Owner asked for a real interactive demo on the deployed site, with model list and capabilities, focused on what the web app + runtime can do.
- **Did**: Rebuilt `apps/landing` into a product+demo page: in-browser WebLLM runtime (model load/init/ask), relay URL config, live trace, metrics, sources. Added curated model catalog (6 WebLLM models: Qwen 0.5B/1.5B, Llama 3.2 1B/3B, Phi-3.5 Mini, Gemma 2 2B) with size/context/tool-use/device guidance. Added capability grid and "what we can build next" slice.
- **Perf/DX**: dynamic-imported SDK/webllm so the 6MB WebLLM chunk loads only on "load model"; local-only prompts work without relay, relay URL persisted in localStorage.
- **Verification**: `pnpm -r --if-present run typecheck` pass; landing build pass (`vite build`, webllm chunk split). Deployed to Vercel prod https://edgebridge-senik.vercel.app (HTTP 200, new content live).
- **Open**: live web-search path needs a deployed relay with `BRAVE_API_KEY` (relay URL configurable in demo); real WebGPU model-load proof depends on user's browser/hardware.

## 2026-12-05 — Real-time sources and e2e proof

- **Context**: Owner asked to connect real-time data sources, showcase what can be built, and end-to-end test with Chrome DevTools.
- **Did**: Added `apps/relay/src/freeLiveAdapter.ts` (no-key real-time sources: Open-Meteo weather, CoinGecko prices, Wikipedia fallback) wired into relay when no `BRAVE_API_KEY` (`apps/relay/src/index.ts`). Added live-data cards on landing (weather/BTC/HN) fetched client-side from public APIs. Added relay tests (`apps/relay/test/freeLiveAdapter.test.ts`).
- **E2E proof (Chrome DevTools MCP, local + deployed)**:
  - Deployed page https://edgebridge-senik.vercel.app loads; WebGPU detected; 6-model catalog rendered; live data cards show real values (Prague -2°C fog / BTC $43,991 / HN top story).
  - Browser model load: Qwen2.5 0.5B loaded on WebGPU to ready (100%) in deployed context.
  - Local inference: prompt "explain in two sentences what webgpu is" / weather prompt returned answer with metrics (webgpu, 3373 ms total) (0.5B did not emit tool call; marked basic).
  - Browser->relay->real-time: page fetched `POST http://localhost:8787/v1/tools/search` (CORS ok) and received real Open-Meteo weather for Prague (temperature -2°C, observed 2026-12-05T19:15, relayLatencyMs 723). Relay unit tests 5/5 pass.
- **Open**: 0.5B tool-call compliance flaky (expected per catalog); 1.5B tool-path not fully captured in-browser this run (page reloaded during HMR). Relay not deployed to Cloudflare (wrangler unauthenticated). BRAVE_API_KEY still needed for full web search beyond free sources.

## 2026-12-05 — Docs sync and push

- **Context**: Owner asked to push to remote and document everything in markdown.
- **Did**: Updated `README.md` (live demo URL, real-time sources, current proven status). Updated `docs/roadmap.md` (what exists now, next slices including relay deploy). Added `docs/demo.md` (run steps, Chrome DevTools e2e proof, automated checks, known gaps, relay deploy command).
- **Verification**: `git status` clean before commit; pushed `master` and confirmed `git ls-remote origin refs/heads/master` matches local HEAD.

## 2026-12-08 — Store shelf: private doc Q&A

- **Context**: Owner asked for a Lovable/v0-style product for useful AI-interface experiences, powered by baked-in local models, with a quick working demo of the storefront idea.
- **Did**: New `apps/store` Vite app (`@edgebridge/store`, port 4322) reusing `@edgebridge/sdk` + `WebLlmAdapter`: experience shelf (one live unit, three "soon"), model select (Qwen 0.5B/1.5B), document paste, ask flow, cited passages, metrics. Retrieval in `apps/store/src/retrieval.ts` (paragraph chunks, stopword-filtered keyword ranking). Root script `dev:store`.
- **E2E proof (Chrome DevTools MCP, localhost:4322)**: WebGPU available; Qwen 0.5B loaded on WebGPU (~31s); pasted 2,038-char sample lease; "can i keep a dog?" answered citing `[3] 5. Pets and smoking.` (load 31,012 ms, answer 3,548 ms); Qwen 1.5B loaded (~82s); compound question "can i keep a dog, and what happens if i'm late with rent?" retrieved `[2]`/`[1]` (missed pets) and answered "you don't know." (answer 2,550 ms).
- **Verification**: `pnpm --filter @edgebridge/store run typecheck && build` pass; webllm split into its own lazy 6.1 MB chunk; README layout/ports synced.
- **Open**: compound-question retrieval misses one topic; 1.5B answer quality weak on this prompt; tok/s metric renders "-" (not populated); two commits on `master` not pushed.
