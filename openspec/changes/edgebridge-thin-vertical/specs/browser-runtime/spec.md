# browser-runtime

## ADDED Requirements

### Requirement: Deterministic Runtime State Machine
The SDK SHALL manage browser-runtime lifecycle and inference through a single discriminated-union `RuntimeState` and SHALL emit immutable snapshots to subscribers.

#### Scenario: Cold initialization with webgpu available
- **GIVEN** runtime state is `idle` and a usable WebGPU adapter is available
- **WHEN** `init()` is called
- **THEN** state transitions through `probing` and `loading_model` with `backend="webgpu"`
- **AND** state reaches `ready` with `backend="webgpu"`, `fromCache=false`, and `modelLoadMs` recorded

#### Scenario: Automatic fallback to wasm
- **GIVEN** runtime state is `probing` and WebGPU is unavailable or adapter initialization fails
- **WHEN** `init()` probes execution backends
- **THEN** state transitions to `loading_model` with `backend="wasm"`
- **AND** no unhandled exception escapes the `init()` contract

#### Scenario: Warm reload from cache
- **GIVEN** model weights are available in browser persistent cache
- **WHEN** `init()` is called on a subsequent page load
- **THEN** state reaches `ready` with `fromCache=true`
- **AND** warm load completes in `< 2000ms` with `0 MB` network transfer for model weights

### Requirement: Pure Tool-Call Detection and Context Budgeting
The SDK SHALL parse tool calls and budget tool observations with pure, side-effect-free domain functions.

#### Scenario: Live-fact prompt triggers web search
- **GIVEN** runtime is `ready`
- **WHEN** `ask("what is the current temperature in prague?")` is executed
- **THEN** the first model pass emits a valid `web_search` tool call with a non-empty `query`
- **AND** runtime transitions to `calling_tool` before invoking `RelayPort.search`

#### Scenario: Static prompt bypasses tool
- **GIVEN** runtime is `ready`
- **WHEN** `ask("summarize: http 404 means resource not found")` is executed
- **THEN** runtime completes without entering `calling_tool`
- **AND** `AskResult.usedTool` is `false`

#### Scenario: Observation budget enforced
- **GIVEN** relay returns 3 results totaling more than 1200 characters
- **WHEN** `budgetSearchResults` formats the observation
- **THEN** the observation contains at most 3 results
- **AND** total observation text length is `<= 1200` characters
- **AND** each retained result includes title and url

### Requirement: Grounded Synthesis and Telemetry
The SDK SHALL return a grounded answer with source citations and measurable runtime metrics.

#### Scenario: Grounded answer includes cited source
- **GIVEN** a tool observation contains `Prague Weather` with url `https://example.com` and snippet `4°C and cloudy`
- **WHEN** synthesis completes
- **THEN** `AskResult.answer` includes the observed fact
- **AND** `AskResult.sources` contains the matching url
- **AND** `AskResult.metrics` includes `modelLoadMs`, `toolRoundtripMs`, `totalLatencyMs`, and `tokensPerSec`

#### Scenario: Tool-trigger accuracy gate
- **GIVEN** a fixed live-fact prompt set of 5 prompts
- **WHEN** prompts are executed in Phase B verification
- **THEN** at least 4 of 5 runs emit a valid `web_search` tool call

#### Scenario: Tool-bypass accuracy gate
- **GIVEN** a fixed static prompt set of 5 prompts
- **WHEN** prompts are executed in Phase B verification
- **THEN** at least 4 of 5 runs complete with `usedTool=false` and no relay request
