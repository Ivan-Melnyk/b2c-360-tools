# Console Sequence Diagrams — B2C 360 Tools (v1)

The request/response flows for the console, required by [`../build-plan.md`](../build-plan.md) before code build starts. Companion to the structural [`overview.md`](overview.md); the "why" behind each step is in the [ADRs](README.md).

**v1 scope:** Business Manager context only, Script API execution mode only ([0001](0001-execution-engine-agent-cartridge.md)), Sandbox target, same-instance. Site-context rendering and Hook mode's stage-then-trigger / side-channel-relay flow are [backlog](../backlog.md) — not covered here.

Participants used below:

| Short name | Is |
|---|---|
| **SPA** | The built console frontend running in the developer's browser, inside BM chrome |
| **BM** | The Business Manager platform — request routing + the menu/permission gate (Layer 1) |
| **Console** | `B2C360Console.js` controller — `Start`, `Execute` routes (thin) |
| **Config** | `B2C360Config.js` controller — `InstanceSettings`, `SiteSettings` routes (thin) |
| **CSRF** | `dw.web.CSRFProtection` |
| **Session** | `dw.system.Session` |
| **Engine** | `scripts/execution/engine.js` |
| **Gov** | `scripts/governance/*` |
| **Prefs** | `OrganizationPreferences` |
| **Tx** | `dw.system.Transaction` |
| **Eval** | `eval()` running in the console request's own Script API app context |
| **Wrappers** | governed stand-ins for `dw/svc`, `dw/system/Logger`, job-triggering injected into the snippet scope |
| **Logger** | `dw.system.Logger` (category `b2c360.*`) |

---

## 1 · Console load (`B2C360Console-Start`)

Establishes the page, issues the CSRF token the Execute call will need, and seeds the instance-policy strip.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant SPA
    participant BM
    participant Console
    participant CSRF
    participant Prefs
    participant Static as static/ bundle

    Dev->>BM: GET B2C360Console-Start
    Note over BM: Layer 1 — request never reaches the controller without a valid,<br/>authenticated BM session holding the B2C360-Console permission
    BM->>Console: dispatch (permitted)
    Console->>CSRF: generateToken()
    CSRF-->>Console: token (session-scoped, valid 60 min)
    Console->>Prefs: read kill switch, 4 toggles, timeout, log ceiling
    Prefs-->>Console: values
    Console-->>SPA: ISML shell (BM-decorated) — one mount node,<br/>CSRF token and policy snapshot embedded
    SPA->>Static: GET built bundle (URLUtils.staticURL)
    Static-->>SPA: JS / CSS
    SPA->>SPA: mount, render editor and instance-policy strip from embedded data
```

---

## 2 · Snippet execution (`B2C360Console-Execute`) — the core flow

POST only, on the same controller as the console page, so the snippet is `eval`'d in the console request's own running app context ([0001](0001-execution-engine-agent-cartridge.md): "no separate endpoint apparatus"). Handler order is fixed by [0005](0005-console-rendering-architecture.md#decision) decision 4.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant SPA
    participant BM
    participant Console
    participant CSRF
    participant Session
    participant Engine
    participant Gov
    participant Prefs
    participant Tx
    participant Eval
    participant Wrappers
    participant Logger

    Dev->>SPA: click Run (⌘↵)
    SPA->>BM: POST B2C360Console-Execute<br/>{ snippet, mode: "scriptapi", csrfToken }
    Note over BM: Layer 1 permission gate (as in diagram 1)
    BM->>Console: dispatch (permitted)

    Console->>CSRF: validateRequest(csrfToken)
    break token missing / invalid / expired
        CSRF-->>Console: false
        Console-->>SPA: 403 { ok:false, error:"csrf" }
        SPA-->>Dev: "Session token expired — reload" note
    end
    CSRF-->>Console: true

    Console->>Session: isUserAuthenticated()
    Note right of Session: literal first statement of the handler,<br/>re-evaluated every request, never cached (ADR 0002)
    break not authenticated (e.g. session expired mid-flow)
        Session-->>Console: false
        Console->>Logger: log refusal (b2c360.security)
        Console-->>SPA: 401 { ok:false, error:"not_authenticated" }
        SPA-->>Dev: "Not signed in — reload" note
    end
    Session-->>Console: true

    Console->>Engine: runSnippet(snippet, "scriptapi")

    Engine->>Gov: loadPolicy()
    Gov->>Prefs: read kill switch, 4 toggles, timeout, log ceiling
    Prefs-->>Gov: values
    break kill switch ON (checked first, overrides everything)
        Gov-->>Engine: disabled
        Engine->>Logger: log refusal
        Engine-->>Console: { ok:false, error:"kill_switch" }
        Console-->>SPA: 200 { ok:false, error:"kill_switch" }
        SPA-->>Dev: "Console is turned off for this instance" banner
    end
    Gov-->>Engine: policy { writes, services, jobs, logCeiling, timeoutMs }

    Engine->>Engine: build snippet scope — inject governed Wrappers<br/>(dw/svc, dw/system/Logger, job-trigger) bound to policy
    Engine->>Tx: wrap(fn) — direct, never an ambient transaction (ADR 0002)
    activate Tx
    Tx->>Eval: eval(snippet)
    activate Eval

    opt snippet calls a governed API
        Eval->>Wrappers: e.g. LocalServiceRegistry.createService(...).call()
        alt operation allowed by policy
            Wrappers->>Logger: (if a log call, and level ≤ ceiling) write — b2c360.snippet
            Wrappers-->>Eval: delegate to the real dw.* API, return result
        else operation disallowed
            Wrappers-->>Eval: refuse — no real call made,<br/>append { line, op, setting } to blocked[]
        end
    end

    alt snippet returns a value
        Eval-->>Tx: return value
        Note over Tx: writes allowed → commit · writes off → nothing was written anyway<br/>(no forced rollback on success)
        Tx-->>Engine: { returnValue, transaction:"committed" }
    else snippet throws (uncaught)
        Eval-->>Tx: exception
        Tx->>Tx: rollback
        Tx-->>Engine: { error, stack, transaction:"rolled_back" }
    else policy timeout reached
        Note over Engine,Eval: run stopped at policy.timeoutMs, transaction rolled back
        Tx-->>Engine: { error:"timeout", transaction:"rolled_back" }
    end
    deactivate Eval
    deactivate Tx

    Engine-->>Console: result { ok, returnValue?, error?, logs[], blocked[], timingMs, transaction }
    Console-->>SPA: 200 application/json — same shape
    SPA-->>Dev: render Return value / Log output (n) / Blocked (n) tabs + timing footer
```

### Notes on the core flow

- **Two independent security layers**, both on every Execute: the platform permission gate (Layer 1, not re-checkable from Script API) and our own `validateRequest` + `isUserAuthenticated` (Layer 2, defence in depth) — [0002](0002-environment-safety-gating.md#request-level-caller-authentication-2026-08-21).
- **Blocked operations are data, not silence.** Every disallowed attempt appends a structured note to `blocked[]` and the run continues; the SPA surfaces the count and detail ([0002](0002-environment-safety-gating.md), [requirements.md](../requirements.md)).
- **The transaction is engine-controlled and direct** — wrapped immediately around `eval()`, never relying on an ambient/framework transaction, because a nested `Transaction.wrap()` can commit independently ([0002](0002-environment-safety-gating.md#operation-level-gating--enforcement-mechanism)).
- **Read-only is a complete guarantee in Script API mode** — there is no separate "real operation" beyond the snippet itself (unlike Hook mode, which is backlog).
- **`kill_switch` and governance refusals return HTTP 200** with `ok:false` — they are policy outcomes the SPA renders in place, not transport errors. `csrf` / `not_authenticated` return 4xx.
- **Timeout enforcement mechanism** is a pre-build detail ([0001](0001-execution-engine-agent-cartridge.md)); the diagram shows the intent (bounded by `policy.timeoutMs`, rolled back), not the implementation.

---

## 3 · Settings (`B2C360Config-InstanceSettings` / `-SiteSettings`)

Instance Settings is a real read/write form over `OrganizationPreferences`. Site Settings is a thin page that hands off to BM's native site-preference editor — our code does not write site preferences in v1 ([0004](0004-bm-config-module.md), [0005](0005-console-rendering-architecture.md)).

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant SPA
    participant BM
    participant Config
    participant CSRF
    participant Session
    participant Prefs

    Note over Dev,Prefs: Instance Settings — read then save
    Dev->>SPA: open Instance Settings tab
    SPA->>BM: GET B2C360Config-InstanceSettings
    BM->>Config: dispatch (permitted — same B2C360-Console permission)
    Config->>Prefs: read kill switch, 4 toggles, timeout, log ceiling
    Prefs-->>Config: values
    Config-->>SPA: form state (+ fresh CSRF token)

    Dev->>SPA: change toggles, Save
    SPA->>BM: POST B2C360Config-InstanceSettings { csrfToken, values }
    BM->>Config: dispatch
    Config->>CSRF: validateRequest(csrfToken)
    CSRF-->>Config: true
    Config->>Session: isUserAuthenticated()
    Session-->>Config: true
    Note right of Config: Read-granted permission → Save is refused here (403)
    Config->>Prefs: write changed values
    Prefs-->>Config: ok
    Config-->>SPA: 200 { ok:true } — "takes effect on the next run"

    Note over Dev,Prefs: Site Settings — deep link only
    Dev->>SPA: open Site Settings tab
    SPA->>BM: GET B2C360Config-SiteSettings
    BM->>Config: dispatch
    Config-->>SPA: page with a link to BM's native<br/>Site Preferences screen (B2C 360 Tools group)
    Dev->>BM: follow link → native site-preference editor
    Note over Dev,BM: editing happens entirely in BM's own UI,<br/>no B2C 360 controller involved
```
