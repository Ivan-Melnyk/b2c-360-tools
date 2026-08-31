# Claude Code Tooling Recommendations

Recommendations for hooks, MCP servers, skills, and subagents to configure for this repo, written 2026-08-21 during the discovery/design phase (no code yet — see [`requirements.md`](requirements.md), [`architecture/`](architecture/), [`backlog.md`](backlog.md), [`build-plan.md`](build-plan.md)). Check items off as they're actually configured.

**Configured so far (2026-08-31):** `sfcc-dev` docs-only MCP server ([`.mcp.json`](../.mcp.json)); the `git commit` guard hook ([`.claude/settings.json`](../.claude/settings.json) → [`.claude/hooks/commit-guard.mjs`](../.claude/hooks/commit-guard.mjs)); the `/adr`, `/defer-to-backlog` and `/diagram` skills ([`.claude/skills/`](../.claude/skills/)); the official **`b2c-developer-tooling` plugin** (`b2c-cli@…` + `b2c@…`, enabled in [`.claude/settings.json`](../.claude/settings.json)) — brings the full Salesforce skill catalog (CLI ops, cartridge dev patterns, Storefront Next, commerce-app packaging) into the session, and vendors a tool-agnostic copy to [`.agents/skills/`](../.agents/skills/). See "b2c-developer-tooling plugin" below for scope caveats.

Everything else below that's still unchecked is waiting on the build-plan gate and real code.

## MCP servers

- [x] **`sfcc-dev-mcp` (community, docs-only mode).** Configured in [`.mcp.json`](../.mcp.json) as `sfcc-dev` (`npx -y sfcc-dev-mcp`, no credentials → docs-only). Gives live lookup of the full SFCC Script API reference, SFRA docs, and ISML guides. This replaces manually searching/fetching official Salesforce docs one page at a time (which is how prior sessions verified things like `dw.system.Session.isUserAuthenticated()` and `dw.customer.AgentUserMgr` behavior) — zero security exposure since it's doc-only, no live instance connection.
- [ ] **`@salesforce/b2c-dx-mcp` (official, bundled with `b2c-developer-tooling`) — set up once actual cartridge/CLI build starts**, not before. Gives cartridge deploy, SCAPI schema/endpoint generation, MRT tools. Needs live sandbox credentials (WebDAV + OAuth) in a local `dw.json`/`.env` — per [CLAUDE.md](../CLAUDE.md)'s secrets rule, this must be gitignored and never committed. Nothing for it to do until [0008](architecture/0008-local-development-workflow.md)'s dev workflow is actually running against a connected sandbox. (The **skill catalog** half of `b2c-developer-tooling` is already enabled — see below — but the MCP half still waits for a connected sandbox.)
- **Do not connect Sentry.** [requirements.md](requirements.md) already decided "no external monitoring service" (Logger-only observability, per the Round 3/6 decisions). Connecting it would quietly contradict a recorded decision — if that decision changes, update `requirements.md` first, then reconsider this.
- **Linear** — only if backlog/build-plan tracking should move from markdown to tickets. A workflow preference, not a default.
- **Figma** — only relevant once the deferred console UX/UI design work ([0005](architecture/0005-console-rendering-architecture.md), [build-plan.md](build-plan.md)) actually starts.

## Hooks

- [x] **`PreToolUse` guard on `git commit`** — [`.claude/hooks/commit-guard.mjs`](../.claude/hooks/commit-guard.mjs), wired in [`.claude/settings.json`](../.claude/settings.json). Blocks the commit if the message (from `-m`) mentions `Claude`/`Anthropic`/`Co-Authored-By`/"Generated with Claude", or if the staged diff contains secret-shaped content (private-key blocks, AWS/Slack/GitHub tokens, `dw.json`-shaped `client-secret`/`password`) or stages a credential file (`dw.json`, `.env`). Node, no deps (jq isn't installed here). Encodes [CLAUDE.md](../CLAUDE.md)'s two least-forgiving rules directly into the harness. Known gaps: editor-based commit messages (no `-m`) aren't visible at hook time; untracked files staged inline aren't diff-scanned. Disable/edit via `/hooks`.
- Hold off on lint-on-save / test-on-save hooks until the cartridge/CLI packages actually exist — nothing to gate yet.

## Skills (project-local, `.claude/skills/`)

- [x] **`/adr`** — [`.claude/skills/adr/`](../.claude/skills/adr/SKILL.md). Scaffolds a new ADR in Nygard format (Context/Decision/Status/Consequences), picks the next sequential number, and adds the row to the status table in [`architecture/README.md`](architecture/README.md).
- [x] **`/defer-to-backlog <topic>`** — [`.claude/skills/defer-to-backlog/`](../.claude/skills/defer-to-backlog/SKILL.md). Trims the source ADR/`requirements.md` down to a v1-only statement, moves the full detail into `backlog.md`, leaves a one-line pointer, and verifies each anchor slug matches its heading (a real bug hit and fixed manually once already).
- [x] **`/diagram`** — [`.claude/skills/diagram/`](../.claude/skills/diagram/SKILL.md). Authoring rules for the repo's Mermaid diagrams (`docs/architecture/`): never hardcode color/style (so GitHub's light/dark theming works — a `rect rgb(...)` shipped broken once), the label/message parser gotchas (`;`, quotes, braces), and the mandatory both-theme `mmdc` render check before finishing.
- [x] **`/composable-storefront <topic>`** — [`.claude/skills/composable-storefront/`](../.claude/skills/composable-storefront/SKILL.md). Docs-lookup map for the headless stack (PWA Kit 3.x / Managed Runtime / SCAPI Shopper APIs / SLAS / commerce-sdk-*). Complements the sfcc-dev MCP, which covers only the server/cartridge side. Not a v1-scope change — maintainer reference tooling.
- [x] **`/b2c-commerce-guide <topic>`** — [`.claude/skills/b2c-commerce-guide/`](../.claude/skills/b2c-commerce-guide/SKILL.md). Primary-source fallback for the official B2C Commerce developer guide (server-side: cartridges, SFRA, ISML, `dw.*` Script API, Business Manager customization, OCAPI/SCAPI hooks, data model, replication). Used **only when the `sfcc-dev` MCP lacks or under-serves a fact, or a claim needs verifying** — the MCP stays the default per CLAUDE.md. Pairs with `composable-storefront` (headless) to bracket the two halves of the platform.
- Built-in skills (`code-review`, `security-review`, `pr-description`) need no project-specific setup — they'll apply once there's code to point them at.

### `b2c-developer-tooling` plugin (enabled 2026-08-31)

The two plugins (`b2c-cli@b2c-developer-tooling`, `b2c@b2c-developer-tooling`) bring the official Salesforce skill catalog — ~68 skills. A tool-agnostic copy is also vendored to [`.agents/skills/`](../.agents/skills/) (~1.6 MB, 163 files), regenerable from the plugin / the tooling's agent-sync; no secrets in it (official reference content).

- **Directly useful for the build:** `b2c-business-manager-extensions`, `b2c-metadata`, `b2c-controllers`, `b2c-isml`, `b2c-custom-api-development`, `b2c-hooks`, `b2c-custom-job-steps`, `b2c-logging`, `b2c-forms`, `b2c-localization` (cartridge); `b2c-code`, `b2c-sandbox`, `b2c-site-import-export`, `b2c-job`, `b2c-webdav`, `b2c-config`, `b2c-debug`, `b2c-logs` (CLI / Phases 0, 3, 5); `generate-site-preferences-impex`, `validate-impex` (Phase 2).
- **Out of v1 scope — do not let them re-expand it:** all `sfnext-*` (Storefront Next / headless), `b2c-mrt`, `b2c-slas` / `b2c-slas-auth-patterns`, `b2c-ecdn`, `b2c-scapi-shopper`, `b2c-scapi-schemas`, `b2c-cap` / `package-app` / `scaffold-app` / `submit-app` (commerce-app packaging), `b2c-cip` / `b2c-metrics` (analytics). Harmless to have installed; just not v1's cartridge + Script-API + Sandbox surface. Same stance as `composable-storefront` — maintainer reference, not a scope change.
- **Relationship to existing tooling:** these are *how-to / task* skills; the project's own `b2c-commerce-guide` and `composable-storefront` stay *doc-lookup* skills, and the `sfcc-dev` MCP stays the first-line reference per [CLAUDE.md](../CLAUDE.md). No name collisions with the project's five `.claude/skills/`.
- **`.agents/` in git — owner decision (see build-plan):** gitignore it (regenerable, keeps the public repo diff-legible) *or* commit it with `.agents/** linguist-vendored` in `.gitattributes` (skills travel with the repo for contributors who don't enable the plugin). Recommendation: gitignore.
- **One doc reconciliation:** the vendored `b2c-business-manager-extensions` skill says custom BM menu items should use a high `position` (core BM items occupy 2000–12000) — [0005](architecture/0005-console-rendering-architecture.md)'s skeleton uses `position="500"`/`"100"` illustratively. Reconcile at Phase 4f.

## Agents / subagents

- [ ] **A project-scoped safety-gate reviewer**, once code exists — a code-review variant checking new code against this project's *specific* gates rather than generic security review: kill switch checked first, `getInstanceType()` present before delete/production-confirmation paths, `session.isUserAuthenticated()` as the literal first statement before every `eval()`, CSRF token wiring present on the console's execution request. Generic `security-review` won't know these are the load-bearing checks; a project-scoped variant would catch a refactor that silently drops one.
- **Not recommending a dedicated "SFCC research agent."** The `sfcc-dev-mcp` doc-only tools above make this unnecessary — call the MCP tools directly instead.

## Plugins

- **Skip for now.** Plugins are for bundling patterns proven reusable *across* repos. The ADR/backlog workflow above is proven inside this one repo; only worth packaging if this discipline gets reused across other SFCC projects.

## Suggested order of operations

1. ~~Connect `sfcc-dev-mcp` (docs-only)~~ — done 2026-08-31.
2. ~~Add the `git commit` guard hook~~ — done 2026-08-31.
3. ~~Build the `/adr` and `/defer-to-backlog` skills~~ — done 2026-08-31.
4. Everything else (official `b2c-dx-mcp`, the safety-gate reviewer subagent) waits for the [build-plan.md](build-plan.md) gate to actually clear and real code to exist. **← next**
