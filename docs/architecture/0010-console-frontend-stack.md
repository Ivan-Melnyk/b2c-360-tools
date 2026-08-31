# 0010: Console Frontend Stack

## Status
Accepted (owner sign-off, 2026-08-31). Two build-time details noted in Consequences remain open but don't block: the BM inline-script/CSP check ([`../build-plan.md`](../build-plan.md) Phase 0) and `react-router` vs a hand-rolled hash router.

## Context
[0005](0005-console-rendering-architecture.md) settled *where and how* the console is delivered — built at dev/CI time, static output shipped in the cartridge, mounted into one node in a BM-decorated ISML shell, client-side routing for the tool's own tabs — but deliberately deferred the **framework and build toolchain** choice "to console UI/UX design." Those designs now exist ([`../design/console/`](../design/console/), six screens), so the choice is unblocked. [`../build-plan.md`](../build-plan.md) lists it as a blocked-on-owner decision gating Phase 6, and [0009](0009-testing-strategy.md) ties the browser/UI test tooling choice to this one.

Forces:
- [0005](0005-console-rendering-architecture.md) fixed the hard constraints: output must be plain static JS/CSS servable from `cartridge/static/` via `URLUtils.staticURL()`, mount into a single container node, do its own client-side routing, and **nothing compiles at render time**. [0008](0008-local-development-workflow.md) adds one more: a standalone local dev server that runs with no live SFCC connection.
- The console is a small internal developer tool (a code editor pane, a results panel with three tabs, two settings screens), not a storefront — bundle size and SEO are non-issues; developer velocity and a good editor integration matter.
- This repo is public and unlicensed for reuse ([`../requirements.md`](../requirements.md)); every dependency's license must be compatible with that and clearly permissive.
- v1 scope boundary ([CLAUDE.md](../../CLAUDE.md)): Sandbox only, Script API only, BM context only, same-instance only. The frontend renders one BM endpoint with in-app tabs — no SSR, no routing framework, no data-fetching library needed beyond `fetch`.
- SFCC has no opinion here — unlike SFRA (which prescribes its own client-JS build), a custom BM module's static assets are just files. The community-proven pattern (React app as a BM page: [0005](0005-console-rendering-architecture.md) sources — James R. Williams, the `sfcc-bm-extension` repo) loads a normal `<script src>` bundle from cartridge static into a `<div id="root">`.

Open sub-question carried in from [`../build-plan.md`](../build-plan.md) Phase 0: whether a custom BM menu-action page restricts inline scripts/styles (CSP). Vite's default HTML output includes a small inline module-preload polyfill and can inline small assets; if inline is blocked, the build must be configured to emit only external files and the ISML shell references them directly (or via a manifest the controller reads).

## Decision

We will build the console SPA with **React + Tailwind CSS, bundled by Vite**, and test its UI with **Playwright**.

**React** (18+, MIT) — component model fits the screen inventory; largest SFCC-community precedent for exactly this "React app inside Business Manager" pattern, so the integration risks are known and documented. No Next.js / Remix / other meta-framework — there is no server, no SSR, no file-system routing need. Client-side routing for the three tabs (Console · Instance Settings · Site Settings) uses a minimal router (`react-router` in declarative mode, or a hand-rolled hash router — final call at build time; both satisfy [0005](0005-console-rendering-architecture.md)).

**Tailwind CSS v4** (MIT), via the official **`@tailwindcss/vite`** plugin — no PostCSS/autoprefixer, no `tailwind.config.js` required, theme tokens in CSS via `@theme`. Tailwind is compiled to a static CSS file at build time; the Play CDN is explicitly not used (dev-only, and would be a render-time dependency [0005](0005-console-rendering-architecture.md) forbids).

**Vite** (MIT) as the bundler and the standalone dev server — `vite` for the no-SFCC-needed local loop ([0008](0008-local-development-workflow.md)), `vite build` for the build-once static output. Build integration with the cartridge:
- Vite is configured to emit assets into `cartridge/static/default/b2c360-console/` (via `build.outDir` / `base`), committed as build output per [0005](0005-console-rendering-architecture.md).
- Vite emits content-hashed filenames by default. The ISML shell must not hardcode them. **Decision: the build emits `dist/.vite/manifest.json`; `B2C360Console-Start` reads the manifest and passes the current entry JS/CSS paths to the ISML template**, which renders `<script type="module" src="${URLUtils.staticURL(...)}">` / `<link rel="stylesheet">` tags. (Alternative — pinning stable non-hashed filenames via `rollupOptions.output` — is rejected: it defeats cache-busting on redeploy, which matters because BM static assets are long-cached.)
- The Vite HTML entry is a dev-only harness. The production mount is the ISML shell's `<div id="b2c360-root">` plus the manifest-driven tags — the `index.html` Vite produces is not deployed.

**Playwright** (Apache-2.0) for the [0009](0009-testing-strategy.md) browser/UI layer — visual-regression snapshots and interaction/load-timing checks — and it doubles as the component dev-preview driver. React components also get unit tests (Vitest, MIT — same toolchain as Vite) per [0009](0009-testing-strategy.md)'s unit layer.

Nothing here reopens [0005](0005-console-rendering-architecture.md): delivery mechanism, single mount node, thin controllers, and the Execute/settings round-trip contract are unchanged. This ADR only fills the framework/toolchain blank that ADR left open.

## Consequences

- **Phase 6 of [`../build-plan.md`](../build-plan.md) is unblocked** once this ADR is Accepted; the framework rows in Phase 1 (toolchain) and Phase 8 (Playwright) resolve to concrete choices.
- **`B2C360Console-Start` gains a real responsibility**: read the Vite manifest and hand asset URLs to ISML. This is a small amount of controller logic that belongs in `scripts/` (a `scripts/frontend/manifest.js` helper) to stay consistent with [0005](0005-console-rendering-architecture.md) decision 3 (logic out of route handlers) and to be unit-testable. It must fail loudly (log + visible error in the shell) if the manifest or a referenced asset is missing after a partial deploy.
- **The CSP / inline-script question ([`../build-plan.md`](../build-plan.md) Phase 0) must be answered before the Vite config is finalized.** If inline is blocked: set `build.modulePreload.polyfill = false` and ensure no inline runtime; verify `@tailwindcss/vite` output is a linked stylesheet, not injected. If inline is allowed, the default config is fine. Either way the manifest-driven external-tag approach above already avoids inline app code.
- **Dependency licenses**: React (MIT), Tailwind (MIT), Vite (MIT), Vitest (MIT), Playwright (Apache-2.0) — all permissive, compatible with the repo staying public and all-rights-reserved. Record the set in the frontend package's `package.json`; no copyleft.
- **`react-router` vs hand-rolled** is left as a build-time detail — either meets the constraint. Whichever is chosen, routing stays client-side only; the three tabs never hit the server except for Execute and settings read/write ([console-sequences.md](console-sequences.md)).
- **Visual-regression baselines become a maintenance cost** as the UI evolves ([0009](0009-testing-strategy.md) already flags this) — Playwright's snapshot update flow and a documented "when to re-baseline" note are needed alongside the first UI tests.
- **Performance thresholds are still undefined** ([0009](0009-testing-strategy.md)) — Playwright can measure load/interaction timing, but "too slow" needs a number agreed once there's a real page to measure. Deferred to Phase 8, not this ADR.
- **Build output is committed** ([0005](0005-console-rendering-architecture.md)) — reviewers will see large generated diffs in `cartridge/static/default/b2c360-console/` on every frontend change. A `.gitattributes` `linguist-generated` marker and a note in the PR/review conventions keep that from drowning real changes.
- No new runtime dependency reaches the SFCC instance — it is all build-time. The cartridge still ships only static files plus the ISML shell.
