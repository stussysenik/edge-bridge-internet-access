# minimum good demo

## demo

- One screen, two prompts, visible proof.
- Static prompt: local answer, no tool call.
- Live prompt: `web_search` tool call, relay fetch, grounded cited answer.
- On-screen telemetry: backend `webgpu|wasm`, cache/cold load, model load ms, tool roundtrip ms, total latency, tok/s, sources.

## success bar

- Real browser run on modest hardware.
- Tool trigger/bypass is reliable.
- No API key in browser; CORS handled by relay.
- Claims labeled measured/deferred; no unproven “90% cost cut”.

## why not just a gateway

- Vercel AI SDK gateway: app/server calls gateway, gateway holds provider keys, central per-token/inference bill.
- EdgeBridge: inference runs on user device, zero your GPU/token bill; relay handles only live web/tool I/O and secret isolation.
- Tradeoff: local is not free - first model download, device variance, smaller-model quality; search API/relay ops still cost.

## target ux

- Install: `pnpm add @edgebridge/sdk`; managed relay or self-host `@edgebridge/relay`.
- Local dev: `edgebridge dev` boots relay + demo with env key.
- App code: `createEdgeBridge({ model, relayUrl })` / framework hook; SDK handles probe/load/cache/tool loop/fallback.
- Deploy: `edgebridge deploy relay`; managed dashboard for keys, quotas, allowed origins, analytics.

## narrative

- “Private/local by default, live when needed.”
- Show local answer, then live cited fact; end with boundary: tokens on device, only search requests metered.
