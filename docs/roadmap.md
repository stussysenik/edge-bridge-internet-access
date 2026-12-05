# roadmap

## the bet

edgebridge bets that the default place for small-model inference is the user's device, and the network is only for live facts.

- **local-first inference.** tokens generate on-device (webgpu, wasm fallback). zero gpu bill, data stays local by default. tradeoff: first download, device variance, small-model quality ceiling.
- **the web is a tool.** the model emits a structured `web_search` call; a narrow relay executes it. no prompt-stuffing, no browser key leaks, no cors hacks in app code.
- **one ts contract.** sdk + relay + demo share types. deploy the relay at the edge (cloudflare workers), ship the sdk as a package, keep the surface small.
- **proof over pitch.** telemetry is visible (backend, cache, load ms, tool ms, total ms, tok/s, sources). claims are labeled measured or deferred.

## what exists (v0.1, 2026-12-05)

- `packages/sdk` — runtime state machine, pure domain (parse/validate/budget/messages), `WebLlmAdapter` (webgpu preferred, wasm fallback), `HttpRelayAdapter`.
- `apps/relay` — hono/cloudflare worker `POST /v1/tools/search`, cors, validation, timeout, `BraveSearchAdapter` when keyed; `FreeLiveAdapter` fallback (Open-Meteo weather, CoinGecko price, Wikipedia) when no key.
- `apps/landing` — deployed product + interactive demo (Vercel): model picker/load/ask, live trace, metrics, sources, 6-model catalog, capabilities, live real-time data cards.
- `apps/smoke` — local smoke demo with telemetry.
- deployed: https://edgebridge-senik.vercel.app (Vercel prod). GitHub repo metadata set.
- proof (Chrome DevTools e2e): WebGPU model load/inference in browser; live data cards show real Open-Meteo/CoinGecko/HN values; browser→local relay returned real Open-Meteo weather (`relayLatencyMs 723`).

## missing to feel real

- **public relay deploy.** deploy relay to Cloudflare Workers, set public relay URL as demo default; add `BRAVE_API_KEY` secret for full web search.
- **tool-call proof on stronger model.** capture 1.5B in-browser tool-call e2e against deployed/public relay (0.5B tool use is flaky by design).
- **streaming.** token stream + abort/cancel; progress that feels alive.
- **model registry.** device-aware model pick (small/medium), warm-cache UX, download progress.
- **cloud fallback.** opt-in server inference when the device can't run the model (the hybrid wedge).
- **managed relay.** per-project keys, rate limits, allowed origins, usage analytics, provider routing.
- **packaging.** publish `@edgebridge/sdk`, quickstart, api docs, react/vue hooks.
- **ci.** typecheck/test/build on push; preview deploys.

## next slices

1. **deploy relay** — `cd apps/relay && npx wrangler deploy`; wire public URL into landing demo; verify browser→public-relay tool call.
2. **prove 1.5B tool path** — run Qwen2.5 1.5B in-browser e2e with live search, record metrics/screenshot in `docs/demo.md`.
3. **ship the dx** — streaming/cancel, device-aware model registry, publishable sdk, react hook.
4. **managed edge** — auth + quotas + analytics on the relay, hosted demo.
5. **hybrid** — cloud fallback + model routing by capability.
