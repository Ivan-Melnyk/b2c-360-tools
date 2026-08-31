# 0003: Metadata Deployment Strategy

## Status
Accepted — CLI tool, packaging, and command design decided (2026-08-11). Exact `b2c-developer-tooling` command flags and the instance-info endpoint's own auth are pre-build details, not blocking. **v1 scope narrowed (2026-08-21)**: v1 targets Sandbox only, so the manual-BM-import path (Development/Staging/Production) is deferred — see [`backlog.md`](../backlog.md#environments-beyond-sandbox) — and v1 only exercises the CLI path.

## Context
Custom site preference definitions (metadata) need to reach every environment in the overall design. Confirmed requirement: manual BM import for Development/Staging/Production, and a CLI-driven path for Sandbox using official Salesforce CLI tooling — with the deploy command additive/safe by default (no deletions) and a separate command for deletions, originally scoped "Sandbox only" (revised below). **v1 (2026-08-21) only ever targets Sandbox**, so the manual path is backlog until the tool is rolled out to other environments.

## Decision

**CLI tool**: build on the official `b2c-developer-tooling` CLI (`b2c` command) — confirmed actively developed and shipped by Salesforce (April 2026), backward-compatible with `sfcc-ci` conventions, which is now legacy. Not building on `sfcc-ci`.

**Metadata scope (v1)**: per the same-instance-only scope cut ([0006](0006-cross-instance-execution-model.md)), the metadata package is just custom attribute definitions on `OrganizationPreferences` and `SitePreferences` (`system-objecttype-extensions.xml`) — no Custom Object Type definitions needed for v1, a meaningfully smaller surface than originally anticipated.

**Packaging**: a site-import archive (zip containing `meta/system-objecttype-extensions.xml`) — the same artifact would serve both deployment paths whenever both are active. **v1's only active path**: `b2c job import ./metadata.zip` — confirmed real command, wraps upload+trigger into one step. The CLI has no metadata-aware commands (no "add this attribute" primitive) — we author the XML content ourselves regardless of path. (The manual-upload path for Development/Staging/Production is backlog — see [`backlog.md`](../backlog.md#environments-beyond-sandbox).)

**Safe/additive deploy command**: confirmed via research — SFCC's normal import mode is additive/safe by default (attributes not mentioned in the import file are left untouched) unless a separate "delete unlisted attributes" option is explicitly enabled — which the deploy command simply never enables. No special engineering needed beyond authoring the XML without delete nodes and without that option.

**Destructive delete command — scope revised (2026-08-11)**: originally "Sandbox only." Two rounds of research, three separate leads (hostname patterns, Account Manager Instances API, SLAS Admin API tenant fields), conclusively found no reliable way to distinguish a Sandbox from a real Development instance externally. Rather than rely on a spoofable heuristic or an admin self-declared flag, the scope was deliberately **widened to "Development-tier instances only"** — which necessarily includes Sandboxes, since both report as `DEVELOPMENT_SYSTEM`. This trades a small amount of extra destructive-command scope for an enforcement mechanism that's actually platform-verified. Deletion is authored as a site-import XML using SFCC's delete-mode semantics (delete-mode feed, or `mode="delete"` at the element level — both confirmed).

**Enforcement mechanism**: site-import jobs run inside SFCC's own import engine — unlike the console's `eval()` execution ([0001](0001-execution-engine-agent-cartridge.md)), our cartridge code can't wrap or intercept them. So the CLI must check the target's instance type *before* triggering the delete import. The agent cartridge (already deployed to any instance using this tool) exposes a small "instance info" endpoint returning `System.getInstanceType()` — the same platform-verified call the Production-confirmation gate uses ([0002](0002-environment-safety-gating.md)). The CLI's delete command calls this first and refuses to proceed unless it returns `DEVELOPMENT_SYSTEM`.

## Consequences
- The delete command can now delete metadata on a real, shared Development instance, not just disposable sandboxes — a deliberate, informed tradeoff (reliable enforcement over narrow scope). Worth flagging in docs/UX: don't treat "Development" as automatically as disposable as a personal sandbox. (In v1, Sandbox is the only real-world target this check ever needs to admit — but keeping the `getInstanceType()` check itself, rather than skipping it "since v1 is sandbox-only anyway," is exactly the discipline [CLAUDE.md](../../CLAUDE.md)'s safety rules call for: it's the enforcement mechanism, not a convenience to bypass.)
- No Custom Object Type metadata to package for v1 — just `OrganizationPreferences`/`SitePreferences` attribute definitions.
- The delete command has a bootstrapping order dependency: the agent cartridge must already be deployed and reachable on the target instance (for the instance-info check) before delete can run at all.
- Building on the new official CLI rather than legacy `sfcc-ci` means less existing user familiarity, but it's the actively maintained path forward, and `sfcc-ci` is explicitly being phased toward legacy status by Salesforce itself.
