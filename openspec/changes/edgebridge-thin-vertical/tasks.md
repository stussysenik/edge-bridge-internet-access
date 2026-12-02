# tasks: edgebridge-thin-vertical

## 0. spec phase (this change, option a)

- [x] 0.1 capture idea baseline and initialize git/journal.
- [x] 0.2 identify constraints: fission-ai/openspec format, constrained-todo rules, scandinavian design, grill-first.
- [x] 0.3 evaluate claims with web proof (WebLLM, WebGPU, R2, Brave/Tavily).
- [x] 0.4 write openspec change artifacts: proposal, design, delta specs, decision log, tasks.
- [ ] 0.5 owner review/approval of spec bundle.
- [ ] 0.6 resolve any spec deltas from review.

## 1. phase b — workspace/gates (blocked until explicit approval)

- [ ] 1.1 scaffold workspace: `packages/sdk`, `apps/relay`, `apps/smoke`.
- [ ] 1.2 configure strict ts, lint, test, build; single `npm run check`.
- [ ] 1.3 add ci/local script for deterministic checks.

## 2. phase b — sdk/domain

- [ ] 2.1 implement `RuntimeState` discriminated union and transition guards.
- [ ] 2.2 implement pure `parseToolCall`, `validateSearchQuery`, `budgetSearchResults`, `buildSynthesisMessages`.
- [ ] 2.3 add unit tests for state transitions, parser, budgeting, validation.

## 3. phase b — runtime/relay adapters

- [ ] 3.1 implement `WebLlmAdapter` with webgpu probe + wasm fallback.
- [ ] 3.2 implement `HttpRelayAdapter` and `RelayPort` contract.
- [ ] 3.3 implement worker `SearchPort` + `BraveSearchAdapter` default; timeout/error normalization.
- [ ] 3.4 add relay contract tests (options/post/validation/upstream timeout).

## 4. phase b — smoke surface

- [ ] 4.1 build token-only, accessible smoke ui with calm lowercase copy.
- [ ] 4.2 wire telemetry: backend, cache, model load ms, relay ms, tok/s, sources.
- [ ] 4.3 run manual + scripted e2e; record evidence in `JOURNAL.md`.

## 5. closeout

- [ ] 5.1 run `npm run check` and e2e verification; record pass/fail by ac id.
- [ ] 5.2 update docs/journal with evidence and unresolved risks.
- [ ] 5.3 archive change only after owner approval and proof.
