# 0009: Testing Strategy

## Status
Accepted

## Context
A lot of this tool's real behavior (hook chains, site preference gating, instance-type detection) only manifests against an actual SFCC instance — unit tests alone can't cover it. Round 6 discovery needed to settle how the project verifies correctness, and how much of that is automated versus manual. Functional correctness (unit + integration) also isn't the whole picture: the console and BM config module are real browser UI surfaces, and their visual appearance and performance need coverage too, not just whether the underlying logic is correct.

## Decision
Three layers:
- **Unit tests** for CLI logic, cartridge script logic, and frontend components — deterministic, no live instance required.
- **Automated integration tests** that run against a persistent test sandbox instance, exercising real execution paths — for v1, Script API (v1's only execution mode, see [0001](0001-execution-engine-agent-cartridge.md)), governance toggles, and Sandbox-scoped environment gating (v1 targets Sandbox only, see [0002](0002-environment-safety-gating.md)/[requirements.md](../requirements.md)). Hook registration and other environment-gating paths (Staging/Production detection) are backlog test scope — see [`backlog.md`](../backlog.md) — exercised once the modes/environments they depend on are built.
- **Browser/UI tests** for every browser-rendered surface (console UI, BM config module pages) — covering visual look-and-feel (regression against a baseline) and performance (load/render/interaction timing), not just functional correctness. Tooling choice is deferred alongside the frontend framework choice ([0005](0005-console-rendering-architecture.md)).

**No CI pipeline** (e.g. GitHub Actions) is wired up yet to run either suite automatically on push/PR — tests run locally/on-demand for now. This is an explicit deferral, not a decision against CI; wiring it up is left open for a later round once there's code for it to run against.

**Development follows test-driven development (TDD)**: for a given piece of scope, tests are written first — derived from and covering the relevant confirmed requirements/ADR decisions — and implementation code is written afterward to satisfy them. Applies to both layers above: unit tests for a module precede that module's code, and the integration tests for a requirement precede the feature work that fulfills it.

## Consequences
- A persistent test sandbox instance needs to exist and be reachable for integration tests; its credentials are local-only (`.env`, already gitignored), never committed — consistent with the repo's [secrets rule](../../CLAUDE.md).
- Without CI, test discipline depends on developers running suites locally before pushing — a known gap to revisit when CI gets scoped.
- Integration tests will need their own safety posture (which environment they target, how they avoid leaving residue) — worth a follow-up decision once the execution engine ([0001](0001-execution-engine-agent-cartridge.md)) is further along.
- TDD requires a requirement/behavior to be unambiguous enough to write a test against before code exists — reinforces CLAUDE.md's existing gate ("don't start implementation until the relevant ADR is Accepted"): if it's not settled enough to test, it's not settled enough to build.
- Coverage claim is "covers the confirmed requirements this scope touches," not a numeric code-coverage target — no specific percentage threshold has been decided.
- Browser/UI tests need a running instance of the console/BM pages in a real browser to test against — ties to the local dev workflow ([0008](0008-local-development-workflow.md)) for where that UI runs during a test.
- Visual regression tests need baseline snapshots to compare against, which become a maintenance burden as the UI changes — a concern to weigh once console UI/UX design (still Proposed, [0005](0005-console-rendering-architecture.md)) is settled.
- Performance testing needs agreed thresholds (what counts as "too slow") — not yet defined; deferred to when there's a real UI to measure.
