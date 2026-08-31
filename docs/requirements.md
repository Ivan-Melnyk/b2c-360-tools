# Requirements — B2C 360 Tools

Living spec. "What" lives here; "why" lives in [ADRs](architecture/). Updated as discovery proceeds.

## Overview

B2C 360 Tools is a suite of developer tools for SFCC, delivered from a single cartridge; this document currently scopes the first tool in the suite.

A tool that lets a developer write server-side code and execute it against a real SFCC instance on demand, without deploying it into a cartridge each time, with capability governed per-instance by custom site preferences, managed through a dedicated Business Manager UI module. The overall design targets any environment (Development, Staging, Production, Sandbox) and multiple execution surfaces (Script API, SCAPI Hooks, Jobs, and other SFCC extensibility surfaces) — **v1 narrows this to Sandbox only, Script API only, BM context only**; everything else is deferred, design preserved, see [`backlog.md`](backlog.md).

## Confirmed requirements

- **v1 targets Sandbox only.** Capability (what's allowed to run, and how much) is controlled via **custom site preferences**, configurable per instance.
- A **Business Manager custom UI module** (with subpages) is required to manage those site preference settings — not just raw BM attribute editing.
- **Metadata (custom site preference definitions) is deployed via a CLI command**, for Sandbox, using official Salesforce CLI tooling.
- The CLI "deploy metadata" command must be **additive/safe by default**: it must not delete or remove existing attributes/objects, only add or overwrite what it's explicitly given.
- A **separate CLI command** must exist to delete existing attributes/objects — scoped **Development-tier instances only** (necessarily includes Sandboxes) after research conclusively found no reliable way to distinguish a Sandbox from a real Development instance externally. Enforced via a platform-verified `getInstanceType()` check (through a small endpoint our own agent cartridge exposes), called by the CLI before the delete proceeds — not a spoofable hostname heuristic or self-declared flag.
- The code-authoring/execution console is **not a standalone web app** — it renders from within SFCC itself, delivered by the cartridge, in **BM context** (for a selected Site, and for BM itself). Enablement is controlled via custom site preferences. Console UI/UX design (layout, inputs, result rendering) is deliberately deferred as its own, separately complex discovery step.
- Backend cartridge code is written in modern SFCC JavaScript (ECMA6+), with full backend API access. Frontend is **React + Tailwind CSS, bundled by Vite** ([0010](architecture/0010-console-frontend-stack.md)), delivered through the cartridge's ISML/static-asset rendering pipeline — built once, no render-time compile.
- **Monorepo, single cartridge**: one cartridge contains the BM config module, the console UI, and the agent execution endpoints — no separate cartridges per concern. It's added to the BM cartridge path (and Site cartridge path(s), once Site context ships). The CLI is a workspace package in the same repo.
- **Frontend build approach**: build-once at dev/CI time, ship static output (mirrors SFRA's client JS pattern) — no compiling happens at render time. Toolchain: Vite; the built asset URLs reach ISML via a Vite manifest the `Start` controller reads ([0010](architecture/0010-console-frontend-stack.md)).
- **Console has a mode selector**: developer picks which real SFCC execution context to debug in. **v1: Script API only.**
- **Read-only mode must hold regardless of the snippet's own code** (e.g. even if it calls `Transaction.wrap()` itself) — but this can only guarantee "no database writes," not "no side effects."
- **Four independent governance settings**, not one read-only toggle: Allow Writes/Transactions, Allow Service Framework calls, Allow Job triggering, and a Log level ceiling (e.g. Fatal-only vs. also allowing Warn/Info/Debug writes). These apply regardless of execution mode — Script API snippets have full backend API access and can still call services, trigger jobs, or write.
- **Any blocked/disallowed operation must be reported back**, not silently no-op'd — a note describing what was blocked and why must be attached to the execution result and shown in the console UI.
- **Single-tier access control**: one BM permission covers both using the console and managing its configuration.
- **Every `eval()` call is preceded by an explicit, per-request caller-authentication check** — `session.isUserAuthenticated()` (confirmed Script API, [0002](architecture/0002-environment-safety-gating.md)) must return true immediately before execution, never cached from an earlier request. This is a deliberate second layer on top of (not a replacement for) the platform's own BM module permission enforcement, and custom CSRF token wiring (`dw.web.CSRFProtection`) is required on the console's execution request.
- **Audit trail is `dw.system.Logger`-only** — real-time/recent visibility, not a durable long-term history (known tradeoff).
- **Instance-wide/BM-context scalar config uses `OrganizationPreferences`** (verified: a real, non-site-scoped custom preferences mechanism) — not a Custom Object.
- **v1 is same-instance only** — the console always executes against the instance it's installed on. **v1 needs zero Custom Objects and no stored credentials of any kind.**
- **BM config module page list (v1)**: Instance Settings (`OrganizationPreferences` — kill switch, the four governance toggles, timeout, log-level ceiling only), Site Settings (real Site Preferences, may reuse BM's native generic UI). No Target Instances/Connections page in v1. No dedicated Audit Log page (Logger-only).
- **CLI builds on the official `b2c-developer-tooling` CLI** (`b2c` command), not legacy `sfcc-ci`. Metadata packaged as a site-import archive (`system-objecttype-extensions.xml` zip), deployed via `b2c job import` against Sandbox. No Custom Object Type metadata needed for v1.
- **A master kill switch** (instance-wide, overrides everything) is part of the design.
- **Licensed under Apache-2.0** ([0011](architecture/0011-license-apache-2.0.md), 2026-08-31 — reverses the earlier "no license / all rights reserved" position). `LICENSE` (verbatim Apache-2.0) + `NOTICE` (`Copyright 2026 Ivan Melnyk`) at the repo root; SPDX headers on source once code lands.
- **Local development workflow**: cartridge code syncs to a connected/authenticated instance in real time via the official CLI's `b2c code watch` (no custom watcher built — see [0008](architecture/0008-local-development-workflow.md)). The frontend has its own local dev/test loop that works without a live SFCC connection; once verified, it's built once (per [0005](architecture/0005-console-rendering-architecture.md)) and deployed/uploaded to the cartridge via the CLI.
- **Testing strategy**: unit tests (CLI logic, cartridge script logic, frontend components) plus automated integration tests against a persistent test sandbox instance (see [0009](architecture/0009-testing-strategy.md)). No CI pipeline (e.g. GitHub Actions) is wired up yet — tests run locally/on-demand for now; this is an explicit deferral, not a decision against CI.
- **Development follows TDD**: tests are written first, covering the confirmed requirements/ADR decisions for the scope being built, and implementation code follows to satisfy them (see [0009](architecture/0009-testing-strategy.md)).
- **Browser/UI tests are a third testing layer**, alongside unit and integration: every browser-rendered surface (console UI, BM config module pages) gets tests covering visual look-and-feel (regression) and performance (load/render/interaction timing), not just functional correctness (see [0009](architecture/0009-testing-strategy.md)). Tooling choice deferred alongside frontend framework choice.
- **A build plan (`build-plan.md`) gates code build**, on top of the ADR-Accepted gate: console UX/UI designs, an overall cartridge architecture diagram, and sequence diagram(s) for the console's code-snippet request/response flow must all exist and be ready *before* implementation starts — see [`build-plan.md`](build-plan.md).
- **Observability**: beyond the Round 3 Logger-only audit trail, the cartridge's own operational/error logging also uses `dw.system.Logger`, under its own log category — no external monitoring service, no new audit mechanism.
- **Hosting/distribution**: nothing hosted outside the SFCC instances themselves for v1 — no companion doc site, no published npm package.

## Backlog

Everything researched or designed during discovery that isn't v1 — other environments, execution modes beyond Script API, Site-context console rendering, cross-instance execution, and the credentials tied to those — has been moved to [`backlog.md`](backlog.md), design/research preserved in full. Nothing on that page was dropped; it's deferred, cross-referenced from the ADRs above, and waiting for whenever each item is picked back up.

## Open questions — discovery roadmap

Working through these in rounds, foundational first:

- [x] **Round 1 — Foundation**: UI shape for the code-authoring/execution console, repo structure, tech stack, single vs multi-instance management
- [x] **Round 2 — Execution engine**: how code actually runs on SFCC (agent cartridge + eval vs alternatives), which surfaces are in v1 (Script API / SCAPI Hooks / Jobs / OCAPI hooks / controllers), read vs write capability, transaction handling, timeouts, output/error capture
- [x] **Round 3 — Security & governance**: auth model (UI → SFCC), auth/roles for the BM config module, exact site preference toggles, audit logging, kill switch, extra guardrails for production
- [x] **Round 4 — BM UI module**: pages/subpages, access control, what's configurable there vs elsewhere
- [x] **Round 5 — Metadata & CLI**: CLI tool choice, exact command set, packaging format for import archives
- [x] **Round 6 — Non-functional & ops**: observability/logging integration, long-term hosting, licensing/open-source intent, testing & CI approach

## Decision log

See [`architecture/`](architecture/) for ADRs recording the reasoning behind each settled decision.
