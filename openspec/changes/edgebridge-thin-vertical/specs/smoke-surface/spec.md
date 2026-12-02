# smoke-surface

## ADDED Requirements

### Requirement: Token-Only Minimal Smoke UI
The smoke surface SHALL use design tokens for visual values and SHALL present calm, lower-case copy.

#### Scenario: Token discipline in smoke surface
- **GIVEN** the smoke surface is rendered in any runtime state
- **WHEN** styles are inspected
- **THEN** colors, spacing, radii, typography, and motion values reference CSS custom properties/tokens
- **AND** no raw hex colors or ad-hoc spacing values appear in component styles

#### Scenario: Calm lowercase copy
- **GIVEN** user-visible labels, status, and errors are rendered
- **WHEN** copy is reviewed
- **THEN** text uses calm, lower-case phrasing
- **AND** copy contains no exclamation marks or celebratory/shaming language

### Requirement: Accessible Operation and Live Status
The smoke surface SHALL be keyboard operable, screen-reader understandable, and expose live runtime status.

#### Scenario: Keyboard-only flow
- **GIVEN** a user navigates with keyboard only
- **WHEN** they initialize, enter prompt, submit, and inspect result
- **THEN** all controls are reachable in logical order
- **AND** visible focus is present on interactive elements
- **AND** controls meet minimum 44x44 target sizing

#### Scenario: Live status announced
- **GIVEN** runtime state changes across `idle`, `probing`, `loading_model`, `ready`, `inferring`, `calling_tool`, and `error`
- **WHEN** state updates occur
- **THEN** a polite live region announces the current state
- **AND** status includes backend (`webgpu` or `wasm`) when known

### Requirement: Proof Telemetry Visible
The smoke surface SHALL display evidence needed to evaluate the thin vertical without opening devtools.

#### Scenario: Result telemetry displayed
- **GIVEN** a prompt completes
- **WHEN** result is rendered
- **THEN** ui shows answer, usedTool, toolQuery when present, source links, backend, modelLoadMs, toolRoundtripMs, totalLatencyMs, and tokensPerSec
- **AND** source links are keyboard reachable and labeled
