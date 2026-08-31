# Architecture Decision Records

Index of ADRs for B2C 360 Tools. Format: Nygard-style (Context / Decision / Status / Consequences). Numbered sequentially, never renumbered or deleted — superseded decisions get a new ADR that references the old one. Several ADRs below reference [`../backlog.md`](../backlog.md) for scope they cover in the overall design but that's deferred out of v1 — that's where the full design/research for deferred items lives, not deleted.

Not ADRs, but kept in sync with them (both required by [`../build-plan.md`](../build-plan.md)):
- **[`overview.md`](overview.md)** — the one-diagram structural view of how the accepted decisions below fit together (runtime architecture + repo/build topology).
- **[`console-sequences.md`](console-sequences.md)** — sequence diagrams for the console's request/response flows (load, `Execute`, settings).

| # | Title | Status |
|---|-------|--------|
| [0001](0001-execution-engine-agent-cartridge.md) | Execution engine approach | Accepted |
| [0002](0002-environment-safety-gating.md) | Environment safety gating | Accepted |
| [0003](0003-metadata-deployment-strategy.md) | Metadata deployment strategy | Accepted |
| [0004](0004-bm-config-module.md) | Business Manager configuration module | Accepted |
| [0005](0005-console-rendering-architecture.md) | Console rendering architecture (BM & Site contexts) | Accepted |
| [0006](0006-cross-instance-execution-model.md) | Cross-instance execution model | Accepted |
| [0007](0007-repository-and-cartridge-structure.md) | Repository & cartridge structure | Accepted |
| [0008](0008-local-development-workflow.md) | Local development workflow | Accepted |
| [0009](0009-testing-strategy.md) | Testing strategy | Accepted |
| [0010](0010-console-frontend-stack.md) | Console frontend stack (React + Tailwind + Vite) | Accepted |
| [0011](0011-license-apache-2.0.md) | Adopt the Apache License 2.0 | Accepted |
