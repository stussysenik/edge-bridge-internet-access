# edgebridge thin vertical

spec-first proof for local browser llm + edge web-search relay.

## what we are building

EdgeBridge is a thin vertical proof: a small browser-local llm handles normal language, but when a question needs live facts it emits a structured `web_search` tool call. The browser sends that call to a narrow edge relay, the relay fetches web results with server-side keys, and the model synthesizes a grounded answer with visible telemetry.

The landing page breaks this down step by step with an animated flow diagram, proof matrix, constrained-todo/scandinavian constraints, and run commands.

## what this proves

- browser runtime state machine with webgpu-preferred / wasm-allowed fallback
- structured tool-call parsing and context budgeting
- cors-safe relay contract with provider-agnostic `SearchPort` (brave default)
- minimal tokenized, accessible smoke ui with visible telemetry

## layout

- `openspec/changes/edgebridge-thin-vertical/` - spec, design, tasks, decision log, delta specs
- `packages/sdk/` - runtime/domain/ports/adapters
- `apps/relay/` - cloudflare worker search relay
- `apps/smoke/` - vite smoke surface
- `apps/landing/` - scandinavian explanatory landing page

## quick start

```bash
pnpm install
cp apps/relay/.dev.vars.example apps/relay/.dev.vars # set BRAVE_API_KEY
pnpm dev:relay
pnpm dev:smoke
pnpm dev:landing
```

smoke ui: `http://localhost:5173`  
relay: `http://localhost:8787/v1/tools/search`

## checks

```bash
pnpm -r --if-present run typecheck
pnpm -r --if-present run test
pnpm -r --if-present run build
```

## verification notes

- relay contract: `curl -i -X OPTIONS http://localhost:8787/v1/tools/search -H "Origin: http://localhost:5173"`
- live smoke requires browser WebGPU/Wasm support and model download; first run may be large.
- no "90% cost cut" claim is asserted; this repo records measured vertical proof only.
