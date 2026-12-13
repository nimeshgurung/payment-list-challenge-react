# Architecture

## Folder structure

```text
shared/                 frontend-backend contract, imported as @shared
  types/                type exports only, no runtime code
  schemas/              Zod schemas and the contract test
functions/              hosted API, answers /api/payments from the mock handlers
src/                    application source
  App.tsx               app shell and QueryClient
  AppErrorBoundary.tsx  fallback for render errors, reports them
  main.tsx              React 19 and MSW entry
  App.test.tsx          the challenge's test suite
  constants/            i18n.ts and index.ts
  mocks/                MSW handlers, data, node.ts
  tests/                app-level tests
  modules/payments/     payments feature module
    index.ts            exports PaymentsPage only
    PaymentsPage.tsx    wires hook to view components
    types/              types used by more than one file in the module
    state/              filter state, actions, reducer, selectors
    hooks/              usePaymentsPage state and query hook
    components/         SearchForm, PaymentsTable, Pagination, StatusMessage
    tests/              module and property tests
  api/                  paymentsClient, ApiError, and tests
  common/               frontend-only shared code
    ui/                 styled primitives
    i18n/               constants/i18n seam
    format/             formatAmount and formatDate
    observability/      OpenTelemetry wrapper: timings, errors, events
e2e/                    Playwright flows, named *.e2e.ts
.github/workflows/      ci.yml GitHub Actions pipeline
.github/                pull_request_template.md
```

### Dependency direction

```mermaid
flowchart LR
  MP["modules/payments"] --> API["api"] --> ST["shared/types"]
  API --> SS["shared/schemas"]
  ST -->|"type-only import"| SS
  MP --> CU["common/ui"]
  MP --> CF["common/format"]
  MP --> CMI["common/i18n"] --> CI["constants/i18n"]
  MP --> CO["common/observability"]
  API --> CO
  AS["App shell<br/>(App.tsx, main.tsx)"] --> CO
  M["mocks"] --> ST
```

- Imports cross boundaries only through each folder's `index.ts`.
- Nothing imports upward; Fallow enforces this direction.

## Feature map

```mermaid
flowchart TB
  subgraph View["View"]
    SF["SearchForm.tsx<br/>modules/payments/components"]
    PG["Pagination.tsx<br/>modules/payments/components"]
    PT["PaymentsTable.tsx<br/>modules/payments/components"]
    SM["StatusMessage.tsx<br/>modules/payments/components"]
  end
  subgraph State["State"]
    FR["filterReducer.ts<br/>modules/payments/state"] -->|"applied filters"| UPP["usePaymentsPage.ts<br/>modules/payments/hooks"]
    SL["selectors.ts<br/>modules/payments/state"]
  end
  subgraph Service["Service"]
    PC["paymentsClient.ts<br/>api"]
  end
  subgraph Contract["Contract"]
    SC["schemas/<br/>shared/schemas"]
  end
  subgraph MockBackend["Mock backend"]
    MH["handlers.ts<br/>mocks"]
  end
  SF -->|"search, currency, clear"| FR
  PG -->|"next, previous"| FR
  UPP -->|"query"| PC
  PC -->|"GET /api/payments"| MH
  PC -->|"parse response"| SC
  UPP -->|"rows"| PT
  UPP -->|"404, 500, other"| SL
  SL -->|"text"| SM
```

- `PaymentsPage.tsx` calls `usePaymentsPage` and passes the result to the view components as props.
- A second feature becomes a sibling under `src/modules/` with the same internal layout.

## Shared types

```mermaid
flowchart LR
  S["shared/schemas<br/>(Zod)"] -->|"inferred, type-only import"| T["shared/types"]
  S -->|"runtime parse"| PC["paymentsClient.ts<br/>frontend"]
  T -->|"typed"| M["mocks/<br/>stand-in backend"]
```

- Types: Payment, PaymentSearchParams, PaymentSearchResponse, ApiErrorBody.
- `shared/types` exports types only: no functions, no constants, no schemas.
- Frontend and stand-in backend import the same contract, so a change reaches both.
- A type that only one module uses lives in that module's `types/` folder when more than one of its files uses it. A type used by one file stays in that file, and component props stay with their component.

## Services

```mermaid
sequenceDiagram
  participant U as User
  participant SF as SearchForm
  participant FR as filterReducer
  participant RQ as React Query
  participant PC as paymentsClient
  participant MSW as MSW
  U->>SF: Submit search
  SF->>FR: Apply draft, reset page
  FR->>RQ: Applied filters
  RQ->>PC: Fetch payments
  PC->>MSW: GET /api/payments
  alt 200 OK
    MSW-->>PC: JSON payload
    PC-->>RQ: Parsed rows to PaymentsTable
  else Error
    MSW-->>PC: 404, 500, or other
    PC-->>RQ: ApiError with status to selectors
  end
```

- `src/api` is the only code that touches the network.
- Requests always send `pageSize=5`.
- Query retries are off in `App.tsx` because the challenge's tests require it.

## State

| Action | `search` | `currency` | `page` |
| --- | --- | --- | --- |
| Submit search | Applies draft | Unchanged | Reset to `1` |
| Change currency | Unchanged | Applies selected | Reset to `1` |
| Next page | Unchanged | Unchanged | Plus `1` |
| Previous page | Unchanged | Unchanged | Minus `1`, floor `1` |
| Clear | Initial | Initial | Initial |

- Typing changes only the draft; Search applies the trimmed draft.
- UI state lives in one reducer; server state lives in React Query keyed by applied filters.
- Components hold no state; `usePaymentsPage` maps reducer and query to props.
- Every state change is an explicit transition from a user event.

## Observability

```mermaid
flowchart LR
  EB["Error boundary<br/>App shell"] -->|"reportError"| OB["common/observability<br/>measure, reportError, createTracker"]
  PC["paymentsClient.ts<br/>api"] -->|"measure wraps each request"| OB
  UP["usePaymentsPage.ts<br/>modules/payments/hooks"] -->|"typed events"| OB
  OB --> OT["@opentelemetry/api"]
  OT --> CE["Console exporter<br/>development"]
  OT --> NT["Nothing registered, no-op<br/>tests"]
  OT --> OE["OTLP exporter<br/>production, later"]
```

| Function | Signal | Called from |
| --- | --- | --- |
| `initObservability` | registers the console exporter and reports uncaught errors and unhandled rejections | `main.tsx`, development only |
| `measure` | request timing, plus the error if it throws | api client; wraps a function and returns it with the same signature |
| `reportError` | errors with no request around them | error boundary, and the global error listeners |
| `createTracker` | user events, typed per module | each module, once |

- Only `common/observability` imports OpenTelemetry; the SDK loads in `main.tsx` only.
- Each module declares its own event types; an event can carry only the fields its type lists.
- No customer fields and no search text are recorded.

## Testing

```mermaid
flowchart LR
  PT["Property tests"] --> PL["schemas, filterReducer,<br/>selectors, formatters"]
  CT["Contract test"] --> SM["schemas and mock data"]
  MT["Module tests"] --> PP["PaymentsPage through MSW"]
  AT["App-level test"] --> EB["AppErrorBoundary"]
  ES["Challenge suite<br/>(src/App.test.tsx)"] --> AP["App"]
  E2E["End-to-end"] --> WA["Whole app in a browser"]
```

- Tests target a module through its `index.ts`; only the reducer, selectors, and formatters are tested directly.
- Direct tests are named `*.property.test.ts`; every other test is module-level, and Fallow makes it import through `index.ts`.

### Property testing

A rule states what must hold for every input; `fast-check` generates inputs and shrinks any failure to the smallest case.
- Lives in `*.property.test.ts` in each `tests/` folder.
- The seed is fixed once in `vitest.setup.ts`, so a failure always reproduces.

### Contract testing

Both sides of the API are checked against one schema, so a shape change fails a test instead of blanking a cell.
- Lives in `shared/schemas/tests/contract.test.ts`.

### End-to-end tests

Playwright drives the dev server in a real browser for what jsdom cannot see: focus, layout, and keyboard.
- Lives in `e2e/*.e2e.ts`; that suffix keeps Vitest from picking the flows up.
- Playwright starts the dev server on its own port, 4317, with the mock backend.
- Flows: table load, keyboard-only search and clear, the not-found error, the currency filter, and paging; each runs an `axe-core` scan.
- Every flow also fails on any issue Chrome's DevTools would report for the page, such as a form field with no name; the flows run in full Chromium because the headless shell skips those checks.

## Utility functions

```mermaid
flowchart TB
  N["Need a helper"] --> P["Does the platform have it?<br/>Intl, Array, URLSearchParams"]
  P -->|"yes"| PU["Use the platform"]
  P -->|"no"| L["Does an approved library have it?<br/>date-fns, es-toolkit"]
  L -->|"yes"| LU["Import that one function"]
  L -->|"no"| D["Does it know about payments,<br/>filters or I18N?"]
  D -->|"yes"| DU["Domain logic:<br/>module state/ selectors"]
  D -->|"no"| SU["Add to common/format"]
```

- No `utils`, `helpers` or `lib` folder inside a module.
- Fallow's duplication check fails near-copies of the same function.
- Library functions are imported one by one, never as a whole bundle.

## Checks and tools, and why we chose them

```mermaid
flowchart LR
  subgraph Verify["verify job"]
    OF["Oxfmt"] --> OL["Oxlint"] --> TS["tsc"] --> FL["Fallow"] --> RD["React Doctor"] --> VT["Vitest"]
  end
  subgraph Browser["browser job"]
    PW["Playwright +<br/>axe-core"]
  end
  subgraph Preview["deploy job"]
    BD["Build the app and<br/>the API function"] --> CF["Cloudflare<br/>Pages"] --> CM["Comment the<br/>URL on the PR"]
  end
  PR["Pull request"] --> OF
  PR --> PW
  VT --> BD
  PW --> BD
  CM --> MG["Merge"]
  MG --> LV["main deploys to<br/>the live app"]
```

| Tool | What it is | Why we chose it |
| --- | --- | --- |
| TypeScript strict (`strict`, `noUncheckedIndexedAccess`, no `any`) | The compiler at its strictest. | Types are inferred from the API schemas, so a contract change becomes a compile error; strict null checks force the missing customer and currency cases to be handled. |
| Oxlint | Rust linter with ESLint-compatible rules. | Fast enough for every save and CI; enforces correctness, React hooks, accessibility, import-cycle, and complexity rules. |
| Oxfmt | Rust formatter from the same toolchain. | Formatting is settled by a tool, never in review. |
| Fallow | Whole-project static analysis across imports without a TypeScript compiler pass. | A linter sees one file at a time; Fallow follows imports to find unused files, exports, types, and dependencies, duplication and cycles, and enforces the dependency direction. |
| React Doctor | Deterministic scan for React-specific problems (`--no-telemetry`). | Catches React-specific problems in state, effects, performance, and accessibility that generic lint rules miss. |
| OpenTelemetry | Vendor-neutral telemetry standard with a console exporter. | Instrument once to the open standard; output goes to the console until a backend is chosen, then one exporter line changes. |
| Vitest with Testing Library and fast-check | The test runner. | Already the challenge's runner; one runner for its suite and ours. |
| Playwright with axe-core | Browser automation plus an accessibility scanner. | The only check that sees real focus, layout, and keyboard behaviour, and the only one that sees what Chrome's DevTools flags on the page. |
| Cloudflare Pages | Static hosting with one address per branch. | Each pull request gets a live preview and `main` gets the live app. A Pages Function serves the API from the mock handlers, so the links work in any browser and a reviewer can use the change without checking it out. |

- `npm run check` runs the verify job locally, including the challenge's own suite; `npm run e2e` runs the browser job.
- The pipeline is `.github/workflows/ci.yml`: the verify and browser jobs run in parallel on every pull request and on every push to `main`.
- When both pass, the deploy job builds the app and deploys it to Cloudflare Pages with a function that serves the API from the mock handlers. A pull request gets its own preview address, commented on the pull request; `main` goes to the live app.

## House rules

- No comments in code.
- The only Markdown files are `README.md`, `architecture.md`, `AGENTS.md`, and the pull request template. Agents and tools must not add others.
- User-facing text comes only from `src/constants/i18n.ts`.
- `shared/types` exports types only.
- No utility functions inside modules.
