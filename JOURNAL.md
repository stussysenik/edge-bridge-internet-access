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
