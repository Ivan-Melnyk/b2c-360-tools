# 0005: Console Rendering Architecture (BM & Site Contexts)

## Status
Accepted 2026-08-31 (owner sign-off). **BM-context page/route structure resolved 2026-08-31**, and the `bm_extensions.xml` XML schema pinned the same day against the official doc and two real BM cartridges (see Decision below). **v1 scope narrowed (2026-08-21): BM context only** — Site-context rendering is deferred to backlog (design/research preserved below).

## Context
For security and integrity, the debugging console (where a developer writes and executes code) must not be a standalone web app. It's rendered directly from the cartridge deployed to SFCC — inside Business Manager (for a selected Site, and for BM itself). The overall design also envisioned rendering inside a Site's storefront context; **that's backlog for v1 (2026-08-21)**, not because it's undesirable, but because making it safe turned out to need its own non-trivial authentication mechanism — see [`backlog.md`](../backlog.md#site-context-console-rendering). This affects how the UI is built and delivered (ISML + cartridge-served static assets, no separate hosting or auth surface to secure). Enablement is gated by custom site preferences.

Console UI/UX itself (inputs, layout, result/output display) is explicitly out of scope for this ADR — it's a separate, later discovery step. This ADR is about *where and how* the console is delivered, not what it looks like.

## Decision

### Build & delivery (decided earlier)
Frontend assets are built at dev/CI time (build-once, ship static output) — mirrors how SFCC's own client-side JS (e.g. SFRA) works. A modern JS framework/toolchain can be used; only the already-built static JS/CSS is committed/deployed to the cartridge, so nothing compiles at render time. **Framework/toolchain choice made in [0010](0010-console-frontend-stack.md)** (React + Tailwind + Vite) now that the UX/UI designs exist — was deferred here to console UI/UX design.

### BM-context page & route structure (decided 2026-08-31)

Mechanism confirmed against official + community SFCC docs, and the XML schema pinned against two real BM cartridges (see sources at end): custom BM pages are added via **`bm_extensions.xml`** in `cartridge/`, read at server startup from cartridges on the **Business Manager site's cartridge path**. A `<menuitem>` defines a nav group; a `<menuaction>` is the page link and points at its parent group via a **`menupath` attribute** (the parent `<menuitem>` `id`, or a built-in group like `orders`) — the two are **siblings** under the `<extensions>` root, not nested. The `<exec>` child names the controller and route; that target resolves to a **controller** route (`Name-Route`) — community sources confirm modern controllers rendering ISML work here, not just legacy pipelines. The rendered ISML is decorated with the BM frame and loads the built static bundle via `URLUtils.staticURL()` from `cartridge/static/`. Each `menuaction id` **automatically becomes a functional permission** (Administration → Organization → Roles → {role} → Business Manager Modules, Read/Write) — no `<permission>` element (deprecated since server 2.6). `site="false"` places the action under Administration (org scope); `site="true"` under Merchant Tools (site scope), and a child `menuaction`'s `site` must match its parent `menuitem`. The BM application context provides native agent authentication (`session.isUserAuthenticated()`, [0002](0002-environment-safety-gating.md)) and `dw.web.CSRFProtection` with no extra auth surface to build.

**XML schema — pinned 2026-08-31** (was previously flagged as an open build-plan-time detail; resolved here, does not change any decision below):

- Root element is `<extensions xmlns="http://www.demandware.com/xml/bmmodules/2007-12-11" …>` (schema `bmext.xsd`); real-world files declare `encoding="ISO-8859-1"`.
- `<exec>` attributes are **`pipeline`** (the controller filename, no `.js`) and **`node`** (the route / start node, conventionally `Start`) — e.g. `<exec pipeline="B2C360Console" node="Start"/>`. It is **`node`, not `startnode`** (confirmed in the official doc's wording and both sample cartridges).
- `<sub-pipelines>` is **mandatory** and must list every controller that implements the action, one `<pipeline name="…"/>` each. For v1 that's both `B2C360Console` and `B2C360Config` (the single menu action fronts both controllers; see Decision 3).
- `<menuitem>` / `<menuaction>` attributes in use: `id` (mandatory, unique, permanent — see Consequences), `position` (numeric ordering), `site` (boolean, default `true`); `<menuaction>` additionally takes `menupath`. Localizable text is child elements — `<name xml:lang="x-default">`, `<short_description xml:lang="x-default">` (underscored), `<description xml:lang="x-default">` — plus an optional `<icon>` (cartridge-relative path).

v1 skeleton (illustrative — final text/icons come from console UI/UX design):

```xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<extensions xmlns="http://www.demandware.com/xml/bmmodules/2007-12-11"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
    xsi:schemaLocation="http://www.demandware.com/xml/bmmodules/2007-12-11 bmext.xsd">
  <menuitem id="b2c360" position="500" site="false">
    <name xml:lang="x-default">B2C 360 Tools</name>
    <description xml:lang="x-default">Developer tools for B2C Commerce Cloud</description>
  </menuitem>
  <menuaction id="B2C360-Console" menupath="b2c360" position="100" site="false">
    <name xml:lang="x-default">Console</name>
    <description xml:lang="x-default">Write and execute server-side code against this instance</description>
    <exec pipeline="B2C360Console" node="Start"/>
    <sub-pipelines>
      <pipeline name="B2C360Console"/>
      <pipeline name="B2C360Config"/>
    </sub-pipelines>
  </menuaction>
</extensions>
```

Decisions for v1 (BM context, Script API mode, Sandbox target):

1. **One menu action, one permission.** A single `<menuaction id="B2C360-Console">` with `site="false"`, under Administration. It surfaces the whole tool — the console plus configuration — as in-app tabs/navigation (Console · Instance Settings · Site Settings). One `menuaction id` ⇒ exactly one BM functional permission, satisfying the single-tier access-control requirement ([requirements.md](../requirements.md), [0004](0004-bm-config-module.md)): one permission covers both using the console and managing its config. If a custom per-Site settings editor is ever wanted, it gets its own `site="true"` action later, granted alongside — not in v1.

2. **Site Settings is a thin page / deep link in v1.** Per-Site governance toggles are real Site Preferences ([0004](0004-bm-config-module.md)); the Site Settings tab links into BM's native site-preference-group screen rather than reimplementing a per-Site editor. This also sidesteps the "no current-site context in an Administration-scoped page" API constraint. **This does not reopen Site-*context* rendering** (backlog) — Site Settings is a BM-context page that happens to edit site-scoped preferences, not the storefront-rendered console.

3. **Thin controllers, logic in `cartridge/scripts/`.** Two controllers: `B2C360Console.js` (routes `Start`, `Execute`) and `B2C360Config.js` (routes `InstanceSettings`, `SiteSettings`). Controllers are the HTTP/CSRF/permission-guard layer only. The execution engine, the four-toggle governance gating, the `getInstanceType()` check ([0003](0003-metadata-deployment-strategy.md)), and `OrganizationPreferences`/Site-Preference access live in `scripts/` modules (e.g. `scripts/execution/engine.js`, `scripts/governance/*`) — unit-testable per [0009](0009-testing-strategy.md)'s TDD rule, keeping the load-bearing `eval()` path ([0002](0002-environment-safety-gating.md)) in one module rather than scattered across route handlers.

4. **Execute endpoint.** `B2C360Console-Execute`, POST only, on the same controller as the console page — so the snippet is eval'd in the console request's own running app context ([0001](0001-execution-engine-agent-cartridge.md): "no separate endpoint apparatus needed"). Handler order is fixed: `CSRFProtection.validateRequest` → `session.isUserAuthenticated()` as the literal first statement → delegate to `scripts/execution/engine.js` (governance gating + direct `Transaction.wrap` + `eval`) → `res.json(...)`. The console SPA calls it via `fetch`; blocked-operation notes travel back in the JSON body ([requirements.md](../requirements.md)).

5. **ISML shell.** `B2C360Console-Start` renders an ISML template decorated with the BM frame (the tool stays inside BM's authenticated chrome — not a bare page), containing a mount node for the built bundle in `cartridge/static/default/b2c360-console/`. Client-side routing handles the tool's own views; only `Execute` and settings read/write are server round-trips.

This structure is framework-agnostic — it does not depend on the frontend framework choice ([0010](0010-console-frontend-stack.md); [0007](0007-repository-and-cartridge-structure.md) is the cartridge-packaging decision this builds on).

### Site-context rendering — deferred to backlog (2026-08-21)

Site-context console rendering requires its own request-level authentication mechanism, researched as part of [0002](0002-environment-safety-gating.md#request-level-caller-authentication-2026-08-21) — full findings (the `AgentUserMgr` mechanism, the BM permission it needs, and why it's substantial enough to defer) are in [`backlog.md`](../backlog.md#site-context-console-rendering).

## Consequences
- A build step exists in the dev workflow (not at render time) — CI needs to produce and place static output correctly before/at deploy.
- Framework choice is settled in [0010](0010-console-frontend-stack.md) (React + Tailwind + Vite); the standing constraint it had to satisfy — produce ISML/cartridge-servable static JS/CSS, mount into a single container node, support client-side routing (the tool is one BM endpoint with in-app tabs) — is unchanged.
- **v1 needs no storefront login flow, no `Login_Agent`/`Login_On_Behalf` permission setup, and no session-lifecycle handling for agent-authenticated storefront sessions** — all deferred alongside Site-context rendering itself, see [`backlog.md`](../backlog.md#site-context-console-rendering).
- The single cartridge must be added to the **Business Manager site's cartridge path** (Administration → Sites → Manage the Business Manager Site), not just a storefront site's — `bm_extensions.xml` is only read from cartridges on that path.
- **One BM functional permission** (`B2C360-Console`) is the entire access-control surface for v1 — it gates the console, the Execute endpoint, and both settings tabs. Granting it (Read vs Write) is the operator's single lever; the four governance toggles and kill switch are configuration *within* the tool, not separate permissions.
- `bm_extensions.xml` menu-action ids are effectively permanent — renaming `B2C360-Console` after permissions are granted orphans the old grant and forces re-granting (documented SFCC behavior). The id is now a compatibility surface.
- Controllers stay thin by decision — reviewers/build-plan sequence diagrams should show `scripts/execution/engine.js` (not the controller) as the component that performs auth-recheck → gating → `Transaction.wrap` → `eval`. A safety-gate reviewer subagent ([tooling-recommendations.md](../tooling-recommendations.md)) should assert those checks live in that module.
- Instance Settings writes `OrganizationPreferences`; Site Settings defers to BM's native screen. If a custom Site Settings editor is later built, it needs a separate `site="true"` menu action (a second permission) — a deliberate future decision, noted so it isn't treated as a regression.
- The Execute endpoint sharing the console controller's request context is what makes v1's Script API mode "no separate apparatus" true — but it also means the console page's own controller path is now security-critical (CSRF + agent-auth recheck on every POST), not just a view.

## Sources
BM extension mechanism verified 2026-08-31 against:
- Salesforce B2C Commerce Developers — "Customize Business Manager" (`developer.salesforce.com/docs/commerce/b2c-commerce/guide/b2c-customize-business-manager.html`)
- SFCC Learning Infocenter — "Customize Business Manager" and "Assign Business Manager Module Permissions" (`sfcclearning.com`)
- Salesforce Help — "Roles and Permissions in B2C Commerce" (`help.salesforce.com`)
- Community reference: James R. Williams, "Display a React app as a page in Business Manager" (`jamesrwilliams.ca`) — confirms controller + ISML + `URLUtils.staticURL` bundle pattern, `menuaction id` → permission mapping, and provides a `menuitem` + `menuaction` + `sub-pipelines` XML skeleton.

XML schema (root element, `<exec pipeline=… node=…>`, `<sub-pipelines>`, attribute set) pinned 2026-08-31 against two shipping BM cartridges:
- Ingenico ePayments — `bm_ingenico/cartridge/bm_extensions.xml` (`github.com/Ingenico-ePayments/connect-extension-salesforce-commerce-cloud`)
- The James R. Williams article's worked example (above).
