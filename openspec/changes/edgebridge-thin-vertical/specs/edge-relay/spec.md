# edge-relay

## ADDED Requirements

### Requirement: CORS-Enabled Search Relay Contract
The Worker SHALL expose `OPTIONS /v1/tools/search` and `POST /v1/tools/search` with CORS headers allowing browser-originated smoke tests.

#### Scenario: Preflight succeeds for smoke origin
- **GIVEN** a request with `Origin: http://localhost:5173` and `Access-Control-Request-Method: POST`
- **WHEN** `OPTIONS /v1/tools/search` is received
- **THEN** response status is `204`
- **AND** response includes `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, and `Access-Control-Allow-Headers`

#### Scenario: Valid search returns normalized results
- **GIVEN** `SearchPort` returns provider results for query `prague weather`
- **WHEN** `POST /v1/tools/search` receives `{ "query": "prague weather" }`
- **THEN** response status is `200`
- **AND** body includes `results` with at most 3 normalized `{title,url,snippet}` items
- **AND** body includes `relayLatencyMs`

### Requirement: Input Validation and Upstream Fault Isolation
The Worker SHALL validate input with pure domain rules and SHALL isolate upstream/provider failures behind normalized errors.

#### Scenario: Invalid query rejected
- **GIVEN** a request body with missing, empty, or >200-char `query`
- **WHEN** `POST /v1/tools/search` validates input
- **THEN** response status is `400`
- **AND** body includes `error.code="invalid_query"`
- **AND** no upstream search provider is called

#### Scenario: Upstream timeout normalized
- **GIVEN** `SearchPort` exceeds 5000ms
- **WHEN** the worker timeout triggers
- **THEN** response status is `502`
- **AND** body includes `error.code="upstream_timeout"`
- **AND** no upstream secret or raw provider payload is returned

### Requirement: Provider-Agnostic Search Port
The Worker SHALL depend on a `SearchPort` interface and SHALL use Brave Search as the default v0.1 adapter.

#### Scenario: Default brave adapter wired
- **GIVEN** worker configuration includes `BRAVE_API_KEY` and no explicit provider override
- **WHEN** a valid search request is processed
- **THEN** the worker resolves results through `BraveSearchAdapter`
- **AND** response shape remains provider-neutral (`title,url,snippet`)
