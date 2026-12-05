# demo / e2e proof

Live demo: https://edgebridge-senik.vercel.app
Repo: https://github.com/stussysenik/edge-bridge-internet-access

## what the demo shows

- local in-browser LLM (WebLLM, WebGPU preferred, WASM fallback)
- model catalog (6 models) with load progress and warm-cache state
- prompt → answer with visible metrics (backend, load ms, tool ms, total ms, tok/s, used-tool)
- live trace and sources
- real-time live signals (no key): Open-Meteo weather, CoinGecko BTC/ETH price, Hacker News top story
- relay tool endpoint: `POST /v1/tools/search` (Brave when `BRAVE_API_KEY` set; no-key fallback: Open-Meteo/CoinGecko/Wikipedia)

## run locally

```bash
pnpm install
cp apps/relay/.dev.vars.example apps/relay/.dev.vars # optional: BRAVE_API_KEY
pnpm dev:relay
pnpm dev:landing
```

- landing: http://localhost:4321
- relay: http://localhost:8787/v1/tools/search
- smoke: `pnpm dev:smoke` (http://localhost:5173)

Local prompt flow: pick a model → load model → ask. For live web-search tool calls, set relay URL to `http://localhost:8787/v1/tools/search` (default on localhost) and use a tool-capable model (Qwen2.5 1.5B recommended).

## e2e proof (2026-12-05, Chrome DevTools MCP)

Environment: Chrome DevTools MCP against deployed page + local relay/landing.

- deployed page load: https://edgebridge-senik.vercel.app returned HTTP 200; demo UI rendered (model selector, load/ask, trace, metrics, models/capabilities sections)
- WebGPU: `webgpu: available` detected in browser
- live data cards (real, no key): Prague `-2°C · fog` (Open-Meteo, observed `2026-12-05T19:15`), BTC/ETH prices (CoinGecko), HN top story (Hacker News API)
- model load/inference (real): Qwen2.5 0.5B Instruct loaded on WebGPU to ready (100%); prompt answered with metrics (`backend webgpu`, `total 3373 ms`, tool not used)
- browser → relay → real-time (real): page `fetch` POST to local relay returned Open-Meteo weather for Prague (`-2°C`, fog, observed `2026-12-05T19:15`, `relayLatencyMs 723`, CORS ok)

## automated checks (2026-12-05)

```bash
pnpm -r --if-present run typecheck   # pass
pnpm -r --if-present run test        # sdk 6/6, relay 5/5 pass
pnpm --filter @edgebridge/landing build  # pass
```

## not proven / next

- Qwen2.5 1.5B in-browser tool-call e2e not fully captured in this run (0.5B skipped tool; 1.5B load interrupted during HMR)
- relay not deployed to Cloudflare Workers (wrangler not authenticated in this environment)
- Brave-keyed full web search not exercised (no `BRAVE_API_KEY`); no-key fallback covers weather/crypto/wiki
- npm publish, CI, streaming/cancel not shipped

## deploy relay (next)

```bash
cd apps/relay
npx wrangler login   # or set CLOUDFLARE_API_TOKEN
npx wrangler secret put BRAVE_API_KEY   # optional, enables full web search
npx wrangler deploy
```

Then set the deployed worker URL as the landing demo relay default/public config.
