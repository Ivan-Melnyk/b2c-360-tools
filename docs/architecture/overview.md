# Architecture Overview — B2C 360 Tools (v1)

The one-diagram view of how the pieces fit together, required by [`../build-plan.md`](../build-plan.md) before code build starts. This is a **structural** picture — the "why" for each choice is in the [ADRs](README.md), and the step-by-step console request/response walkthrough is in [`console-sequences.md`](console-sequences.md).

**v1 scope, in one line:** Sandbox only, Script API only, Business Manager context only, same-instance only ([`../backlog.md`](../backlog.md) holds everything that leaves out).

---

## Runtime architecture

Everything ships in **one cartridge** ([0007](0007-repository-and-cartridge-structure.md)) added to the Business Manager site's cartridge path. It has three concerns — the config module, the console UI, and the execution/instance-info endpoints — that share templates, static assets, and the safety-gating model.

Read it top to bottom: the developer's browser sits in BM chrome, the cartridge's controllers stay thin and hand work to `scripts/`, and everything that persists or is platform-verified lives in the bottom row. The CLI's paths into the instance are on the [repo/build diagram](#repository--build-topology) below.

```mermaid
flowchart TB
    dev(["Developer's browser<br/>(inside Business Manager)"])

    subgraph inst["SFCC Sandbox instance"]
        direction TB

        subgraph bm["Business Manager — authenticated agent session · native CSRF · menu/permission framework"]
            direction LR
            menu["bm_extensions.xml<br/>one menu action B2C360-Console (Administration)<br/>→ one BM functional permission, Read / Write"]
            nativeSP["Native Site Preferences editor<br/>'B2C 360 Tools' group"]
        end

        subgraph cart["b2c-360 cartridge — single cartridge on the BM cartridge path"]
            direction TB

            subgraph ctl["Controllers — thin: HTTP / CSRF / auth-guard only"]
                direction LR
                cConsole["B2C360Console.js<br/>Start · Execute (POST)"]
                cConfig["B2C360Config.js<br/>InstanceSettings · SiteSettings"]
                cInfo["instance-info endpoint<br/>returns getInstanceType()<br/>— called by the CLI delete command"]
            end

            subgraph scr["scripts/ — logic, unit-tested first (TDD)"]
                direction TB
                engine["execution/engine.js<br/>1 · session.isUserAuthenticated() recheck<br/>2 · governance gate<br/>3 · Transaction.wrap + eval()<br/>4 · capture result / logs / blocked-op notes"]
                gov["governance/*<br/>kill switch + 4 toggles<br/>governed dw.svc / Logger / job wrappers"]
                cfg["config/*<br/>reads + writes OrganizationPreferences"]
            end

            isml["templates/ — ISML shell<br/>BM-decorated, one mount node"]
            static["static/default/b2c360-console/<br/>built SPA bundle (build-once)"]
        end

        subgraph plat["Platform services"]
            direction LR
            orgPref[("OrganizationPreferences<br/>kill switch · 4 toggles<br/>timeout · log ceiling")]
            sitePref[("SitePreferences<br/>per-site governance")]
            logger["dw.system.Logger<br/>category b2c360.*<br/>audit trail + ops"]
            itype["System.getInstanceType()<br/>platform-verified"]
            appctx["Script API app context<br/>where eval() runs"]
        end
    end

    dev -->|"1 · open Console menu item"| menu
    menu -->|"routes to"| cConsole
    cConsole -->|"2 · Start renders"| isml
    isml -->|"3 · loads bundle, URLUtils.staticURL()"| static
    static -.->|"served to the browser"| dev

    dev ==>|"4 · Execute: fetch POST + CSRF token"| cConsole
    cConsole ==>|"5 · delegates"| engine
    engine -->|"gates on"| gov
    engine -->|"6 · eval in"| appctx
    engine -->|"writes"| logger
    gov -->|"reads"| orgPref
    gov -->|"reads"| sitePref
    engine ==>|"7 · JSON: result + logs + blocked ops → SPA renders"| static

    dev -->|"Instance Settings tab"| cConfig
    cConfig -->|"via"| cfg
    cfg -->|"read / write"| orgPref
    dev -->|"Site Settings tab → deep link"| nativeSP
    nativeSP -->|"edits"| sitePref

    cInfo -->|"reads"| itype
```

### Components

| Piece | What it is | ADR |
|---|---|---|
| **`bm_extensions.xml`** | Registers exactly one menu action, `B2C360-Console`, under Administration. That id auto-creates one BM functional permission; Read vs Write is the operator's single access lever for the whole tool. | [0005](0005-console-rendering-architecture.md), [0002](0002-environment-safety-gating.md) |
| **`B2C360Console.js`** | Thin controller. `Start` renders the ISML shell; `Execute` (POST only) is the eval path — fixed handler order: `CSRFProtection.validateRequest` → `session.isUserAuthenticated()` as the literal first statement → delegate to `engine.js` → `res.json(...)`. | [0005](0005-console-rendering-architecture.md), [0001](0001-execution-engine-agent-cartridge.md) |
| **`B2C360Config.js`** | Thin controller. `InstanceSettings` reads/writes `OrganizationPreferences` via `config/*`; `SiteSettings` is a thin page that deep-links into BM's native site-preference screen rather than reimplementing a per-site editor. | [0004](0004-bm-config-module.md), [0005](0005-console-rendering-architecture.md) |
| **instance-info endpoint** | Returns `System.getInstanceType()`. The CLI's destructive delete command calls this first and refuses unless it returns `DEVELOPMENT_SYSTEM`. Kept even though v1 is Sandbox-only — it *is* the enforcement mechanism, not a convenience. | [0003](0003-metadata-deployment-strategy.md), [0002](0002-environment-safety-gating.md) |
| **`scripts/execution/engine.js`** | The load-bearing module. Auth recheck → governance gating → **direct** `Transaction.wrap` around `eval()` (never trusting an ambient transaction) → captures return value, `Logger` output, and blocked-operation notes into the JSON response. Reviewers/tests assert these checks live *here*, not in the controller. | [0001](0001-execution-engine-agent-cartridge.md), [0002](0002-environment-safety-gating.md) |
| **`scripts/governance/*`** | Kill switch (checked first, overrides everything) + the four independent toggles: Allow writes/transactions, Allow Service Framework calls, Allow job triggering, Log level ceiling. Enforced by handing the snippet governed wrappers for `dw/svc`, `dw/system/Logger`, and job-triggering instead of the raw APIs; a disallowed attempt is intercepted and noted, never silently no-op'd. | [0002](0002-environment-safety-gating.md) |
| **`scripts/config/*`** | Read/write layer over `OrganizationPreferences` for the Instance Settings page. | [0004](0004-bm-config-module.md) |
| **`templates/` (ISML)** | One BM-frame-decorated template with a single mount node. The tool stays inside BM's authenticated chrome — not a bare page. | [0005](0005-console-rendering-architecture.md) |
| **`static/default/b2c360-console/`** | The console SPA, built once at dev/CI time (no compile at render time) and committed/deployed as static output. Framework choice is still deferred. Client-side routing handles the tool's tabs (Console · Instance Settings · Site Settings); only `Execute` and settings read/write are server round-trips. | [0005](0005-console-rendering-architecture.md), [0008](0008-local-development-workflow.md) |

### Two security layers on the Execute path

1. **Platform (Layer 1)** — BM's menu/permission framework blocks any request from reaching the controller without a valid, currently-authenticated BM session holding the `B2C360-Console` permission. Not independently re-checkable from Script API.
2. **Our code (Layer 2, defence in depth)** — `engine.js` calls `session.isUserAuthenticated()` as the literal first statement before every `eval()`, every request, never cached; and every Execute request carries a `dw.web.CSRFProtection` token validated before the snippet is read. Either failing → refuse + log, never a silent no-op.

See [0002](0002-environment-safety-gating.md#request-level-caller-authentication-2026-08-21).

---

## Repository & build topology

The monorepo has the cartridge plus sibling workspace packages; the CLI and cartridge share TypeScript types for the execution API contract ([0007](0007-repository-and-cartridge-structure.md)).

```mermaid
flowchart LR
    subgraph repo["Monorepo (public)"]
        direction TB
        fe["frontend/<br/>console SPA source<br/>+ standalone dev server (no live SFCC needed)"]
        cartsrc["cartridge/<br/>controllers · scripts · ISML · bm_extensions.xml · static/"]
        clisrc["cli/<br/>b2c wrapper on @salesforce b2c-developer-tooling"]
        meta["metadata/<br/>meta/system-objecttype-extensions.xml (attr defs only)"]
        types["shared TS types<br/>execution API contract"]
    end

    fe -->|"build-once → static output"| cartsrc
    types -.-> cartsrc
    types -.-> clisrc

    subgraph sbx["SFCC Sandbox"]
        instCart["deployed cartridge"]
        instPref[("OrganizationPreferences /<br/>SitePreferences attr defs")]
        instInfo["instance-info endpoint"]
    end

    cartsrc ==>|"b2c code watch / deploy"| instCart
    meta ==>|"zip → b2c job import (additive)"| instPref
    clisrc -->|"delete command → check getInstanceType() FIRST,<br/>proceed only if DEVELOPMENT_SYSTEM"| instInfo
    clisrc -.->|"then b2c job import, mode=delete"| instPref
```

- **`frontend/`** iterates locally with no SFCC connection, then its built output lands in `cartridge/static/` like any other asset ([0008](0008-local-development-workflow.md)).
- **`cartridge/`** syncs to a connected sandbox in real time via `b2c code watch` — no custom watcher ([0008](0008-local-development-workflow.md)).
- **`metadata/`** is authored by hand (the CLI has no "add this attribute" primitive), zipped, and applied with `b2c job import`. The safe/additive deploy simply never enables delete-unlisted mode; the separate delete command uses `mode="delete"` semantics and is gated by the instance-info check — which needs the cartridge already deployed and reachable on the target (a bootstrapping order dependency) ([0003](0003-metadata-deployment-strategy.md)).
- **No CI pipeline yet** — unit / integration / browser-UI suites run locally on demand ([0009](0009-testing-strategy.md)).

---

## What is deliberately *not* here (v1)

| Absent | Where it lives | ADR / backlog |
|---|---|---|
| Site-context (storefront) console rendering, `AgentUserMgr` second-login, `Login_Agent` setup | [`../backlog.md`](../backlog.md#site-context-console-rendering) | [0005](0005-console-rendering-architecture.md), [0002](0002-environment-safety-gating.md) |
| Execution modes beyond Script API (SCAPI Hook, Job step, Service, Custom SCAPI) + their separate endpoints | [`../backlog.md`](../backlog.md#execution-modes-beyond-script-api) | [0001](0001-execution-engine-agent-cartridge.md) |
| Cross-instance execution, stored credentials, SLAS / Account Manager, Custom Objects, Target Instances page | [`../backlog.md`](../backlog.md#cross-instance-execution-model) | [0006](0006-cross-instance-execution-model.md), [0004](0004-bm-config-module.md) |
| Environments beyond Sandbox, Production-confirmation gate, manual BM metadata import | [`../backlog.md`](../backlog.md#environments-beyond-sandbox) | [0003](0003-metadata-deployment-strategy.md), [0002](0002-environment-safety-gating.md) |
| External monitoring service, durable audit history (Logger retention is short by design) | [`requirements.md`](../requirements.md) | [0002](0002-environment-safety-gating.md) |
