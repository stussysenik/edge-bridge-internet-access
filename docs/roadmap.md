# roadmap

## the bet

edgebridge bets that the default place for small-model inference is the user's device, and the network is only for live facts.

- **local-first inference.** tokens generate on-device (webgpu, wasm fallback). zero gpu bill, data stays local by default. tradeoff: first download, device variance, small-model quality ceiling.
- **the web is a tool.** the model emits a structured `web_search` call; a narrow relay executes it. no prompt-stuffing, no browser key leaks, no cors hacks in app code.
- **one ts contract.** sdk + relay + demo share types. deploy the relay at the edge (cloudflare workers), ship the sdk as a package, keep the surface small.
- **proof over pitch.** telemetry is visible (backend, cache, load ms, tool ms, total ms, tok/s, sources). claims are labeled measured or deferred.

## what exists (v0.1)

- `packages/sdk` — runtime state machine, pure domain (parse/validate/budget/messages), `WebLlmAdapter` (webgpu preferred, wasm fallback), `HttpRelayAdapter`.
- `apps/relay` — hono/cloudflare worker `POST /v1/tools/search`, cors, validation, timeout, brave adapter behind `SearchPort`.
- `apps/smoke` — local demo with live telemetry and sources.
- `apps/landing` — product page.
- proof: typecheck + unit tests + builds green; live browser+brave proof is the next manual gate.

## missing to feel real

- **live proof capture.** real browser run (webgpu and wasm), brave key, recorded metrics and a short clip/gif.
- **streaming.** token stream + abort/cancel; progress that feels alive.
- **model registry.** device-aware model pick (small/medium), warm-cache UX, download progress.
- **cloud fallback.** opt-in server inference when the device can't run the model (the hybrid wedge).
- **managed relay.** per-project keys, rate limits, allowed origins, usage analytics, provider routing.
- **packaging.** publish `@edgebridge/sdk`, quickstart, api docs, react/vue hooks.
- **deploy story.** landing on vercel, relay on cloudflare, smoke demo public, one-command local dev.
- **ci.** typecheck/test/build on push; preview deploys.

## next slices

1. **prove it live** — run smoke against real brave key, capture numbers, pin the evidence.
2. **ship the dx** — publishable sdk, streaming, react hook, one-command `dev`.
3. **managed edge** — auth + quotas + analytics on the relay, hosted demo.
4. **hybrid** — cloud fallback + model routing by capability.
