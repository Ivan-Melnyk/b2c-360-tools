# 0011: Adopt the Apache License 2.0

## Status
Accepted (owner sign-off, 2026-08-31). Reverses the "no license / all rights reserved" position recorded in [`../requirements.md`](../requirements.md) (Round 6 discovery) and echoed in [`../build-plan.md`](../build-plan.md) Phase 9. Those statements are updated to point here. `LICENSE` + `NOTICE` are on both `main` and `dev`; GitHub reports the repo as Apache-2.0.

## Context
Round 6 discovery settled licensing as: **no `LICENSE` file, all rights reserved by default** — the repo would be public/source-visible but not licensed for reuse ([`../requirements.md`](../requirements.md)). That was a deliberate "look, don't reuse" stance, not an oversight.

Revisited 2026-08-31. The repo is now live and public on GitHub, and the project sits squarely inside an ecosystem of permissively-licensed tooling it depends on and is meant to complement:

- **`@salesforce/b2c-developer-tooling`** — the official Salesforce CLI that this project's own CLI is built directly on ([0003](0003-metadata-deployment-strategy.md), [0008](0008-local-development-workflow.md)), and the source of the enabled `b2c` / `b2c-cli` skill plugins ([`../tooling-recommendations.md`](../tooling-recommendations.md)) — is **Apache-2.0** (`plugin.json` `"license": "Apache-2.0"`, repo `SalesforceCommerceCloud/b2c-developer-tooling`).
- **`sfcc-dev-mcp`** (the configured docs-only MCP server) — **MIT**.
- The chosen frontend stack ([0010](0010-console-frontend-stack.md)) — React, Tailwind, Vite, Vitest are **MIT**; Playwright is **Apache-2.0**.

"All rights reserved" contradicts a public repo that wants ecosystem alignment and community use (the audience is SFCC developers, agencies, and partners who would fold a tool like this into their own — often proprietary — internal cartridge repos). The question is which permissive license, not whether to have one.

Safety dimension ([CLAUDE.md](../../CLAUDE.md)): this tool is, by design, a controlled remote-code-execution channel into live commerce systems, potentially including production. The license's warranty disclaimer and liability limitation are load-bearing, not boilerplate — and an explicit patent position matters more than it would for a small utility library.

v1 scope boundary is unaffected — licensing is repo-wide and orthogonal to Sandbox-only / Script-API-only / BM-context-only / same-instance-only.

## Decision
We will license this repository under the **Apache License, Version 2.0**.

- Add a top-level **`LICENSE`** file containing the verbatim Apache-2.0 text (kept byte-for-byte identical to the canonical text at `https://www.apache.org/licenses/LICENSE-2.0.txt` so automated license detection recognizes it).
- Add a top-level **`NOTICE`** file: `B2C 360 Tools` / `Copyright 2026 Ivan Melnyk` / a pointer to `LICENSE`. Redistributors must carry it forward (Apache-2.0 §4(d)).
- **Copyright holder: Ivan Melnyk** (individual; no entity involved). Year: 2026.
- Add a **License** section to [`../../README.md`](../../README.md) naming Apache-2.0 and the copyright line.
- **Per-file SPDX headers** (`SPDX-License-Identifier: Apache-2.0`) are added to source files **when code lands**, not to the current docs-only tree — tracked as a [`../build-plan.md`](../build-plan.md) Phase 1 / Phase 9 item.
- `package.json` files, once they exist, declare `"license": "Apache-2.0"` ([0007](0007-repository-and-cartridge-structure.md), [0010](0010-console-frontend-stack.md)).

### Why Apache-2.0 over the alternatives
- **MIT** — viable, shorter, matches most of the JS dependencies and the sfcc-dev MCP. Rejected as the primary choice because it is silent on patents and on contribution terms; for an RCE-capable tool, Apache-2.0's express patent grant with litigation-termination (§3) and its inbound-equals-outbound contribution rule (§5) are worth the extra length.
- **BSD-3-Clause** — what some Salesforce SDKs use; functionally MIT plus a no-endorsement clause, still no patent grant. No advantage here.
- **MPL-2.0 / LGPL / GPL / AGPL** — copyleft; clashes with the permissive ecosystem and with the partner/agency audience who need to combine this with proprietary internal tooling. AGPL is especially wrong for software intended to run inside third parties' own SFCC instances.
- **Keeping "all rights reserved"** — rejected: incompatible with the now-live public repo and the goal of ecosystem alignment.
- **Matching the anchor dependency.** The CLI wraps `@salesforce/b2c-developer-tooling` (Apache-2.0); using the same license removes any compatibility question and signals the project belongs to that ecosystem.

## Consequences
- **Reuse is now permitted** under Apache-2.0 terms — a reversal contributors and users can rely on. The earlier "all rights reserved" wording is removed from `requirements.md`, `CLAUDE.md`, and `build-plan.md`, each pointing here instead.
- **`LICENSE` must stay verbatim.** Editing the Apache-2.0 body (vs. the separate `NOTICE`) breaks GitHub/`licensee` detection and muddies the grant. Any project-specific statements go in `NOTICE` or `README`, never in `LICENSE`.
- **Redistribution obligations** now apply to anyone forking/vendoring: include `LICENSE`, carry `NOTICE`, state changes, keep attribution (§4). The vendored `.agents/` skills are gitignored and unaffected.
- **New build-plan items**: SPDX headers on source when code lands; `"license": "Apache-2.0"` in every `package.json`; a `LICENSE`/`NOTICE` presence check in the Phase 9 release-prep list.
- **Inbound contributions** are automatically under Apache-2.0 (§5) unless a contributor explicitly says otherwise — no separate CLA/DCO needed for a solo-maintained public project, though a short `CONTRIBUTING.md` restating this is worth adding later.
- **Dependency compatibility** is clean: Apache-2.0 can consume MIT/BSD/ISC freely and is one-way compatible with GPLv3 downstream. No dependency in the current or planned set ([0010](0010-console-frontend-stack.md)) conflicts.
- **No warranty / limited liability** ((§7–8)) are now explicit — important given the tool's blast radius, but not a substitute for the [CLAUDE.md](../../CLAUDE.md) safety gates or the in-product governance model ([0002](0002-environment-safety-gating.md)).
- The repo still has **no `CONTRIBUTING.md` and no trademark policy**; both are optional follow-ups, not blockers.
