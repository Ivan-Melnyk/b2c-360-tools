# 0004: Business Manager Configuration Module

## Status
Accepted — page list, storage mechanism, and access control decided (2026-08-11). **v1 scope narrowed (2026-08-21)**: with execution scope cut to Script API only and environment scope cut to Sandbox only, v1's Instance Settings page carries no credential fields and no hook allowlist (both below are backlog, design preserved).

## Context
Site preference-based governance needs a proper Business Manager UI, not raw attribute editing, so it's usable by whoever is responsible for enabling/restricting this tool per instance. Confirmed requirement: a custom BM module with subpages/modules.

Distinct from [0005](0005-console-rendering-architecture.md): this ADR is about the *admin/config* surface (managing site preferences), not the *console* surface (writing/running debug code) — the two may share infrastructure but serve different users/purposes.

Two scope additions from the overall design are **backlog for v1** (2026-08-21), design preserved in [`backlog.md`](../backlog.md): per-target-instance **credential storage** (Account Manager API Client + SLAS, tied to cross-instance execution and Custom SCAPI mode, [0001](0001-execution-engine-agent-cartridge.md)/[0006](0006-cross-instance-execution-model.md)), and an **admin-curated hook extension-point allowlist** (tied to SCAPI Hook mode, [0001](0001-execution-engine-agent-cartridge.md)). Neither needs answering until the mode/feature it's tied to is actually built, since v1 stores no credentials and has no hook mode.

### Page list & storage (2026-08-11, revised 2026-08-21 for v1 Sandbox-only, Script-API-only scope)

1. **Instance Settings** — kill switch, the four governance toggles (BM-context defaults), execution timeout, log-level ceiling. Backed by `OrganizationPreferences` — confirmed real, non-site-scoped custom preferences, see [0002](0002-environment-safety-gating.md). **No execution-mode selector needed in v1** (only one mode exists), **no hook extension-point allowlist, and no SLAS/Account Manager credential fields** — all three are backlog, tied to modes/features not in v1 (see above).
2. **Site Settings** — same governance toggles, per-Site, for Site-context execution. Genuinely site-scoped, so backed by real Site Preferences — BM auto-generates a generic editing UI for any custom site preference group, so this page may end up thin or just a link into BM's native screen; final call deferred to build time.

**Target Instances / Connections page removed from v1** — was Custom-Object-backed, existed only to support cross-instance targeting, which is now backlog per [0006](0006-cross-instance-execution-model.md#v1-scope-note-2026-08-11). **v1's BM config module needs zero Custom Objects** — everything is `OrganizationPreferences` + real Site Preferences. The Custom Object design is preserved in [0006](0006-cross-instance-execution-model.md) for whenever cross-instance targeting is actually built.

No dedicated Audit Log page (Logger-only, viewed via BM's native Log Files viewer — [0002](0002-environment-safety-gating.md)). No Hook Allowlist anything for v1 — see [`backlog.md`](../backlog.md#execution-modes-beyond-script-api) for the simple-list-vs-path-mapping design, preserved for whenever Hook mode is built.

## Decision
TBD — needs to define pages, access control/permissions, and scope relative to the main authoring/execution UI.

## Consequences
TBD.
