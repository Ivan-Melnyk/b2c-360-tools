# 0001: Execution Engine Approach

## Status
Accepted — v1 scope and mechanism fully decided (2026-08-11); **v1 execution scope narrowed to Script API only (2026-08-21)** — Custom SCAPI, SCAPI Hook, Job step, and Service modes are all deferred, design preserved in [`backlog.md`](../backlog.md#execution-modes-beyond-script-api). Two items remain but don't block implementation: empirical sandbox verification of `Transaction.rollback()` behavior (see [0002](0002-environment-safety-gating.md)), and a direct doc re-check on Rhino vs GraalJS.

## Context
SFCC has no built-in surface for executing arbitrary server-side code on demand. Script API code, SCAPI hooks, and Job steps all require a real cartridge deployment via WebDAV/Code Version before they can run. This tool needs a way to execute developer-authored snippets against a live instance without a per-session deployment.

Leading hypothesis: deploy a small, permanent "agent cartridge" once per instance, exposing a generic execution surface (custom SCAPI endpoint / Job step / hook stub) that accepts code as data and evaluates it inside SFCC's script sandbox. This is architecturally different from remote-debugger-protocol tools (e.g. Prophet Debugger), which step through *existing* code rather than execute new snippets.

Confirmed: the console (UI) is rendered from this same cartridge, inside SFCC BM/Site contexts — see [0005](0005-console-rendering-architecture.md). Confirmed: the console rendering an instance and the instance actually executing the code can differ (cross-instance targeting) — see [0006](0006-cross-instance-execution-model.md).

## Decision
Confirmed via research (2026-08-11): `eval()` is a real, documented Script API function (`TopLevel.global.eval`) — flagged deprecated for security reasons in official docs, but functional. The eval-based execution hypothesis is technically viable.

The console UI presents a **mode selector** — the developer picks which real SFCC execution context to debug in, matching the product's original scope (Script API / SCAPI Hook / Job / Service / etc.):

v1 modes (confirmed 2026-08-11; **narrowed to Script API only, 2026-08-21**):
- **Script API** — code is eval'd directly in the console's own currently-running app context (whatever controller/process is already handling the console page request). No separate endpoint apparatus needed — the simplest mode. **This is the only v1 execution mode.**

**Custom SCAPI, SCAPI Hook, Job step, and Service** were all part of the original scope and are deferred to backlog — full design preserved in [`backlog.md`](../backlog.md#execution-modes-beyond-script-api), including the extensive SCAPI Hook safety research (Shop API return-value short-circuiting, the hook circuit-breaker risk, the chain-position limitation, and the direct-invocation alternative considered and set aside). Deferred because Hook mode in particular turned out to need substantial dedicated safety engineering, not because any of the four were found infeasible.

Ruled out: relying on SFCC's native Script Debugger API (SDAPI 2.0, used by Prophet Debugger) instead of a custom agent — it's documented as sandbox/development only and doesn't work against staging or production, which conflicts with the "any environment" requirement of the overall design (v1's Sandbox-only scope, [requirements.md](../requirements.md), doesn't reopen this — the agent-cartridge approach is still the right foundation to build toward all environments, not just Sandbox).

Still open: a direct doc re-check on Rhino vs GraalJS (medium-confidence research finding) since it affects which ES6 features are safe to rely on. Also see [0002](0002-environment-safety-gating.md) for operation-level gating (writes/services/jobs/logs) and the corrected transaction-wrap mechanism.

## Consequences
- `eval()` being documented as "deprecated for security reasons" is directly relevant to [0002](0002-environment-safety-gating.md) — this tool's core mechanism is a documented security tradeoff Salesforce itself flags, reinforcing that environment gating and audit logging aren't optional, they're the whole safety model.
- **v1 (2026-08-21) has a single execution context (Script API)** — one code path to build and secure. Custom SCAPI and SCAPI Hook are deferred; see [`backlog.md`](../backlog.md#execution-modes-beyond-script-api) for each mode's distinct constraints and blast radius, to revisit when built.
