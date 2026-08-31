# 0006: Cross-Instance Execution Model

## Status
Accepted (design), **deferred to backlog for v1 (2026-08-11)** — see scope note below, and [`backlog.md`](../backlog.md#cross-instance-execution-model) for the one-line index entry pointing back here. Design/research below remains valid for whenever cross-instance execution is actually built.

## v1 scope note (2026-08-11; updated 2026-08-21)
v1 is **same-instance only**: the console always executes against the same instance it's installed on — no "console in Staging, execute on Production" capability in v1. Consequence: **Account Manager OAuth2 client credentials aren't needed at all for v1** (they existed specifically for calling a *different* instance's endpoint; same-instance execution just runs in-process via `eval()`, no auth round-trip).

**Update (2026-08-21)**: with v1's execution scope further narrowed to Script API only ([0001](0001-execution-engine-agent-cartridge.md)), **SLAS credentials aren't needed for v1 either** — they existed to support Custom SCAPI/Shop-API execution, which is now itself deferred to backlog alongside cross-instance targeting. v1 needs **no credentials of any kind** (no Account Manager OAuth2, no SLAS). Both credential designs (Account Manager OAuth2 below, and SLAS Client ID/Secret/Short Code) are preserved for whenever cross-instance targeting and/or Custom SCAPI mode are actually built — at that point SLAS would return as scalar fields on `OrganizationPreferences` if still same-instance, or move into the Custom Object registry below if cross-instance targeting also ships.

## Context
A console rendered in one SFCC instance (e.g. Staging) must be able to execute code against a different target instance (e.g. Production). This means the "agent" execution capability (accepting code and evaluating it) must be independently deployable/enabled on every instance that could ever be a target, and the console needs a way to reach a remote instance's execution endpoint — authenticated, and gated by that target instance's own environment safety settings ([0002](0002-environment-safety-gating.md)).

Likely candidate: SFCC's standard instance-to-instance auth pattern (OAuth2 client credentials via Salesforce Account Manager, as used by OCAPI/SCAPI) — needs confirming against current SFCC capabilities.

## Decision
Confirmed: OAuth2 `client_credentials` grant via Salesforce Account Manager — an API Client (Client ID + secret) authenticates against Account Manager to obtain a JWT, used as a Bearer token against the target instance's SCAPI/Data API. Same mechanism SCAPI Admin APIs already require, so no new auth pattern needs inventing for Data-API-level (BM-context) cross-instance calls.

Additional requirement: for **Site-context** execution (shopper/Site-session-scoped debugging, e.g. against Shop API), the target also needs **SLAS credentials** — Client ID/Secret and the instance's Short Code — stored per target, separate from the Account Manager credentials used for BM-context/Data API calls.

## Consequences
- Each target instance needs its own registered API Client in Account Manager (for BM-context/Data-API calls) *and* its own SLAS client (for Site-context/Shop-API calls) — two credential types per target, not one.
- Credential storage/management becomes a first-class responsibility of the BM config module ([0004](0004-bm-config-module.md)) — and a Round 3 (security & governance) concern: these can't just be plain-text custom site preferences; how they're stored, masked, and who can view/edit them needs explicit design.
