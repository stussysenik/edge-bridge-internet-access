# decision log: edgebridge-thin-vertical

## 2026-12-02

| id | decision | status | rationale | evidence / note |
| --- | --- | --- | --- | --- |
| DL-001 | use Fission-AI OpenSpec 2.2.x change format | accepted | owner requested fision-ai/openspec; installed CLI is `@fission-ai/openspec@2.2.0` | `npm view @fission-ai/openspec`, local `openspec --version` |
| DL-002 | apply constrained-todo option B | accepted | owner selected engineering + product/design constraints | `stussysenik/constrained-todo` AGENTS/docs: machines, pure domain, ports, tokens, a11y, calm copy, check gate |
| DL-003 | option d thin vertical, option a delivery | accepted | prove riskiest end-to-end claim before code sprawl | proposal/design/tasks scoped to specs-first |
| DL-004 | webgpu preferred, wasm allowed | accepted | uhd 620/webgpu support is uneven; proof must be honest | gpuweb impl status, caniuse, Web3D survey gen-9 data |
| DL-005 | default model `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` | provisional | in WebLLM prebuilt list; small enough for target; tool-calling still measured, not assumed | WebLLM model table; AC-3/AC-4 gate it |
| DL-006 | `SearchPort` provider-agnostic, brave default | accepted | avoids vendor lock; brave simple $5/1k + $5/mo credit; tavily viable alternative | Brave/Tavily pricing docs |
| DL-007 | defer "90% cost cut" claim | accepted | no workload baseline; v0.1 can only prove local inference + relay i/o shape | claim matrix marks analytical/deferred |
| DL-008 | no phase b code before explicit approval | accepted | owner asked for openspecs first; approval gate required | tasks 0.5/1.x blocked |
