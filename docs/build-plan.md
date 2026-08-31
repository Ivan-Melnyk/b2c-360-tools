# Build Plan — B2C 360 Tools

Tracks what must be in place before implementation (code) begins. Complements [`requirements.md`](requirements.md) ("what"), [`architecture/`](architecture/) ("why"), and [`backlog.md`](backlog.md) (what's deliberately out of scope) — this is "is it actually ready to build."

## Definition of ready — required before code build starts

- [x] **ADRs Accepted** — every ADR affecting the area being built is `Accepted` (see [`architecture/README.md`](architecture/README.md)); per [CLAUDE.md](../CLAUDE.md)'s implementation gate. ADRs 0001–0010 are `Accepted` as of 2026-08-31 — [0005](architecture/0005-console-rendering-architecture.md) (BM page/route structure, `bm_extensions.xml` schema) and [0010](architecture/0010-console-frontend-stack.md) (React + Tailwind + Vite frontend stack) both signed off that day. [0011](architecture/0011-license-apache-2.0.md) (Apache-2.0) is `Accepted` — repo-wide licensing, gates no build phase.
- [x] **Console UX/UI designs** — wireframes/mockups covering layout, inputs, and result/output rendering for the console (the discovery step explicitly deferred by [0005](architecture/0005-console-rendering-architecture.md)), for **BM context only** (v1 scope, 2026-08-21 — Site-context rendering is backlog, see [`backlog.md`](backlog.md#site-context-console-rendering)). Done 2026-08-31: mid-fidelity wireframes in [`design/console/`](design/console/) (`.dc.html` source + `canvas.json`), published as a design canvas at https://claude.ai/code/artifact/06767b33-4ac2-4f82-8c4f-6cf63b807c1f. Six screens: Console ready state, a populated result (writes-on + one blocked operation), a rolled-back error, the kill-switch/refusal states, Instance Settings, and Site Settings. Framework-agnostic wireframes (the stack — React + Tailwind + Vite — is now chosen in [0010](architecture/0010-console-frontend-stack.md)); BM chrome drawn as a neutral placeholder only.
- [x] **Overall cartridge architecture diagram** — one diagram showing the cartridge's major pieces (BM config module, console UI in BM context, agent execution endpoints) and how they relate, reflecting the monorepo/single-cartridge decision ([0007](architecture/0007-repository-and-cartridge-structure.md)). Done 2026-08-31: [`architecture/overview.md`](architecture/overview.md) — a Mermaid runtime-architecture diagram (BM chrome / cartridge controllers + scripts + ISML + static bundle / platform services, with the console-load, Execute, settings and CLI paths) plus a supplementary repo/build-topology diagram and a component-by-component table cross-referenced to the ADRs. Both diagrams render (validated via `mmdc`).
- [x] **Sequence diagram(s) — console request/response flow** — the code-snippet execution path: developer submits a snippet in the console → request reaches the agent execution endpoint → per-request caller authentication (`session.isUserAuthenticated()`, CSRF token — [0002](architecture/0002-environment-safety-gating.md)) → snippet evaluated under governance/safety gating → response returned → rendered in the console. **v1 scope: BM-context path only**, for v1's Script API mode ([0001](architecture/0001-execution-engine-agent-cartridge.md)), against a Sandbox target. Site-context and Hook mode's side-channel-relay flow are both backlog — not required for v1 diagrams. Done 2026-08-31: [`architecture/console-sequences.md`](architecture/console-sequences.md) — three Mermaid `sequenceDiagram`s: console load (`Start` + CSRF-token issuance), the core `Execute` flow (Layer 1 gate → `validateRequest` → `isUserAuthenticated` → `engine.js`: policy load → kill-switch → governed-wrapper scope → direct `Transaction.wrap` + `eval` → per-op blocked-note branches → return/throw/timeout → JSON), and settings read/write. All three render (validated via `mmdc`).

**Gate status (2026-08-31): fully met.** All ten ADRs Accepted; the console UX/UI designs, cartridge architecture diagram, and console sequence diagrams all exist. The one blocked-on-owner item left is the persistent test sandbox (Phase 7 only). **Code build can begin at Phase 0.** Build sequence below.

## Build sequence (once ready)

Ordered plan for v1 (**Sandbox only, Script API only, BM context only, same-instance only**). TDD per [0009](architecture/0009-testing-strategy.md): for each unit of scope, the tests come first, derived from the confirmed requirements / ADR decisions it covers, then the implementation to satisfy them. Phases are ordered by dependency — a later phase builds on what an earlier one produced. Nothing here is a scope change; if a step seems to need something not in an Accepted ADR, that's a design conversation, not a workaround.

**Standing rule (every phase):** when a phase lands a user-visible feature — including any item later pulled back in from [`backlog.md`](backlog.md) — update [`../README.md`](../README.md) in the same change so its Scope and feature list stay true to what the code does ([CLAUDE.md](../CLAUDE.md) working conventions).

### Blocked-on-owner decisions (resolve before or during Phase 1)

- [x] **Frontend framework + build toolchain** — **React + Tailwind CSS v4, built with Vite; Playwright + Vitest for tests.** Decided and Accepted in [0010](architecture/0010-console-frontend-stack.md) (2026-08-31). Build integration: Vite emits hashed assets into `cartridge/static/default/b2c360-console/` + a `manifest.json` that `B2C360Console-Start` reads to render the `<script>`/`<link>` tags. Two non-blocking build-time details stay open in 0010 (BM inline-script/CSP check — Phase 0; `react-router` vs hand-rolled router).
- [x] **`package.json` `author` field** — **Ivan Melnyk, https://www.linkedin.com/in/ivan-melnyk/** (owner-supplied 2026-08-31). Use verbatim when Phase 1 creates the root `package.json` ([CLAUDE.md](../CLAUDE.md)).
- [ ] **Persistent test sandbox** — [0009](architecture/0009-testing-strategy.md) requires a reachable, persistent sandbox for integration tests; its credentials stay local-only (`.env`/`dw.json`, gitignored). Blocks Phase 7 (and the Phase 0 spikes need *a* sandbox, not necessarily the persistent one). One config present in local `dw.json` so far (`blct-007`).

### Phase 0 — Pre-build spikes (throwaway, not TDD)

Resolve the empirical unknowns the ADRs flagged as "don't block implementation but verify before relying on." Each spike closes a specific open item; capture the result in the relevant ADR (move it from "still open" to a confirmed note).

- [ ] **`Transaction.rollback()` from inside a wrapping callback** — whether it works without a thrown exception ([0001](architecture/0001-execution-engine-agent-cartridge.md), [0002](architecture/0002-environment-safety-gating.md)). Drives `engine.js`'s rollback strategy.
- [ ] **Rhino vs GraalJS** — direct doc re-check + a sandbox feature probe, to fix which ES6+ features the cartridge scripts and the eval'd snippet scope can rely on ([0001](architecture/0001-execution-engine-agent-cartridge.md)).
- [ ] **Governed-wrapper enforceability inside an `eval()` scope** — prototype whether injecting stand-in `dw/svc` / `dw/system/Logger` / job-trigger modules into the snippet scope actually prevents the snippet from reaching the raw APIs, given SFCC's module loader ([0002](architecture/0002-environment-safety-gating.md)). If it can't be made airtight, that's an ADR-level design conversation before Phase 4c.
- [ ] **Execution timeout mechanism** — what actually bounds a runaway snippet at `policy.timeoutMs` and rolls it back ([0001](architecture/0001-execution-engine-agent-cartridge.md), [console-sequences.md](architecture/console-sequences.md#notes-on-the-core-flow)).
- [ ] **Password-type `OrganizationPreferences` attribute readability** — confirm Password attributes are readable in plain text via Script API ([0002](architecture/0002-environment-safety-gating.md)); if not, no v1 setting needs that type anyway — just confirm and record.
- [ ] **`b2c-developer-tooling` command flags** — pin the exact `b2c job import` invocation for additive deploy and for delete-mode, and the instance-info endpoint's own auth model ([0003](architecture/0003-metadata-deployment-strategy.md)).
- [ ] **BM page CSP / inline-script policy** — confirm on a real sandbox whether a custom BM menu-action page allows `<script src>` from cartridge `static/` (community-proven, expected yes) and whether inline scripts / inline styles are restricted. Drives whether Vite must emit a manifest the controller reads (no inline bootstrap) — an input to ADR 0010.

### Phase 1 — Monorepo scaffold & toolchain

- [ ] Workspace layout per [overview.md](architecture/overview.md#repository--build-topology): `cartridge/`, `cli/`, `frontend/`, `metadata/`, shared TS types package. Root `package.json`: `author` = `Ivan Melnyk` + `https://www.linkedin.com/in/ivan-melnyk/`, `"license": "Apache-2.0"` ([0011](architecture/0011-license-apache-2.0.md)).
- [ ] `SPDX-License-Identifier: Apache-2.0` header convention set up (editorconfig / a lint rule / a snippet) so source files carry it from the first commit ([0011](architecture/0011-license-apache-2.0.md)).
- [ ] Shared **execution API contract** as TS types (`{ snippet, mode, csrfToken }` → `{ ok, returnValue?, error?, logs[], blocked[], timingMs, transaction }`), consumed by both `cartridge/` and `cli/` ([0007](architecture/0007-repository-and-cartridge-structure.md), [console-sequences.md](architecture/console-sequences.md)).
- [ ] Test runners for all three layers (Vitest units, integration, Playwright browser-UI — [0010](architecture/0010-console-frontend-stack.md)), lint/format config. No CI wiring ([0009](architecture/0009-testing-strategy.md)) — a documented local-run checklist instead.
- [ ] Tooling from [tooling-recommendations.md](tooling-recommendations.md): the official `b2c-dx-mcp` (needs the connected sandbox from Phase 0) and the project-scoped safety-gate reviewer subagent — stand the reviewer up now so it reviews Phases 2–6 as they land.

### Phase 2 — Metadata package

- [ ] Author `metadata/meta/system-objecttype-extensions.xml` by hand: `OrganizationPreferences` attributes (kill switch, the four governance toggles, execution timeout, log-level ceiling) and the per-Site `SitePreferences` governance group, in a "B2C 360 Tools" attribute group ([0002](architecture/0002-environment-safety-gating.md), [0004](architecture/0004-bm-config-module.md)). No Custom Object types ([0003](architecture/0003-metadata-deployment-strategy.md)).
- [ ] Tests: XSD-validate the archive; assert no delete nodes / no delete-unlisted option in the deploy path (additive-by-default guarantee, [0003](architecture/0003-metadata-deployment-strategy.md)).

### Phase 3 — CLI (deploy path)

- [ ] `b2c` wrapper package over `@salesforce/b2c-developer-tooling`, config/auth resolution ([0003](architecture/0003-metadata-deployment-strategy.md), [0008](architecture/0008-local-development-workflow.md)).
- [ ] **Deploy command** — zip `metadata/` → `b2c job import` against Sandbox, additive semantics only, never enabling delete-unlisted. Unit tests first (packaging, flag construction, refusal paths).
- [ ] Delete command is Phase 5 — it depends on the instance-info endpoint existing on the target.

### Phase 4 — Cartridge server-side (TDD, logic in `scripts/`)

Build inner-to-outer so each layer's tests can run against real dependencies below it. Controllers stay thin ([0005](architecture/0005-console-rendering-architecture.md) decision 3) — reviewers assert the load-bearing checks live in `scripts/`, not the route handlers.

- [ ] **4a · `scripts/config/*`** — typed read/write over `OrganizationPreferences` (kill switch, four toggles, timeout, log ceiling) ([0004](architecture/0004-bm-config-module.md)).
- [ ] **4b · `scripts/governance/*`** — `loadPolicy()`; kill switch checked first and overriding everything; the four independent toggles; the governed `dw/svc` / `dw/system/Logger` / job-trigger wrappers that intercept-and-note a disallowed op rather than silently no-op'ing ([0002](architecture/0002-environment-safety-gating.md), [requirements.md](requirements.md)).
- [ ] **4c · `scripts/execution/engine.js`** — `runSnippet(snippet, "scriptapi")`: `session.isUserAuthenticated()` recheck → policy/kill-switch gate → build snippet scope with governed wrappers → **direct** `Transaction.wrap` around `eval()` (never an ambient transaction) → capture return value, `Logger` output, `blocked[]` notes, timing, transaction outcome → the contract shape from Phase 1. Timeout + rollback per the Phase 0 spikes ([0001](architecture/0001-execution-engine-agent-cartridge.md), [0002](architecture/0002-environment-safety-gating.md), [console-sequences.md](architecture/console-sequences.md#2--snippet-execution-b2c360console-execute--the-core-flow)).
- [ ] **4d · instance-info endpoint** — returns `System.getInstanceType()`, with its own auth ([0003](architecture/0003-metadata-deployment-strategy.md)).
- [ ] **4e · Controllers** — `B2C360Console.js` (`Start`, `Execute` POST-only) and `B2C360Config.js` (`InstanceSettings`, `SiteSettings`). Fixed `Execute` handler order: `CSRFProtection.validateRequest` → `isUserAuthenticated()` as the literal first statement → delegate to `engine.js` → `res.json`. CSRF token issuance on `Start` and settings GETs; HTTP-status contract (4xx for csrf/auth, 200 `ok:false` for policy outcomes) per [console-sequences.md](architecture/console-sequences.md#notes-on-the-core-flow).
- [ ] **4f · `bm_extensions.xml` + ISML shell** — the pinned schema from [0005](architecture/0005-console-rendering-architecture.md) (one `menuitem`, one `menuaction id="B2C360-Console"` `site="false"`, `<exec pipeline node>`, mandatory `<sub-pipelines>` listing both controllers). BM-decorated ISML template, one mount node, `<script>`/`<link>` tags from the Vite manifest ([0010](architecture/0010-console-frontend-stack.md)). Reconcile `position` with the `b2c-business-manager-extensions` skill (core BM items sit at 2000–12000, so a custom group wants a high number, not `500`). Deploy to a sandbox's BM cartridge path; `b2c code watch` loop working ([0008](architecture/0008-local-development-workflow.md)).

### Phase 5 — CLI delete command

- [ ] **Delete command** — calls the Phase 4d instance-info endpoint **first**, proceeds only on `DEVELOPMENT_SYSTEM`, then `b2c job import` with delete-mode metadata. Tests cover the refusal path (non-Development, endpoint unreachable) as the primary case ([0002](architecture/0002-environment-safety-gating.md), [0003](architecture/0003-metadata-deployment-strategy.md)). Never weaken this gate to make a test pass.

### Phase 6 — Frontend console SPA

- [ ] Standalone local dev/test loop, no live SFCC ([0008](architecture/0008-local-development-workflow.md)).
- [ ] Build the six screens from [`design/console/`](design/console/): Console ready state, populated result (Return value / Log output / Blocked tabs + timing footer), rolled-back error, kill-switch/refusal states, Instance Settings form, Site Settings deep-link page.
- [ ] `Execute` via `fetch` with the embedded CSRF token; render `blocked[]` count + detail; instance-policy strip from the embedded policy snapshot.
- [ ] Build-once → output committed/deployed to `cartridge/static/default/b2c360-console/` ([0005](architecture/0005-console-rendering-architecture.md)).

### Phase 7 — Integration tests (persistent sandbox)

- [ ] Against the persistent test sandbox ([0009](architecture/0009-testing-strategy.md)): Execute happy path; each governance toggle on/off (writes, services, jobs, log ceiling) producing correct `blocked[]` notes; kill switch; CSRF-missing and not-authenticated refusals; Instance Settings read/write; CLI deploy and delete (delete's Development-tier gate). Define the suite's own residue/safety posture ([0009](architecture/0009-testing-strategy.md) consequences).

### Phase 8 — Browser/UI tests

- [ ] Visual-regression baselines + interaction/load-timing checks for the console and both settings pages, using the Phase 1 tooling ([0009](architecture/0009-testing-strategy.md)). Agree the performance thresholds here (currently undefined).

### Phase 9 — Docs & release prep

- [ ] Final `README.md` pass — install, enable on an instance, the BM permission, the governance model, the CLI commands; drop the "discovery / no code yet" framing entirely. Public-safe: placeholder hostnames/credentials only. (This is the final reconciliation — the standing rule above means the README has been kept current phase by phase, not left to here.)
- [ ] Cross-check every ADR's "still open / pre-build" note is resolved or explicitly re-deferred; update `requirements.md` where build revealed a clarification.
- [ ] Confirm `LICENSE` (verbatim Apache-2.0) + `NOTICE` are present and unmodified; every `package.json` declares `"license": "Apache-2.0"`; source files carry `SPDX-License-Identifier: Apache-2.0` headers ([0011](architecture/0011-license-apache-2.0.md)). No published npm package, no hosted doc site for v1.
