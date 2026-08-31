# CLAUDE.md

Operating instructions for Claude Code in this repository.

## What this project is

B2C 360 Tools: a suite of developer tools for Salesforce B2C Commerce Cloud (SFCC), delivered from a single cartridge. The first and flagship tool lets a developer write and execute server-side code against an SFCC instance on the fly, without uploading it to a cartridge first. It targets **all environments**, including production, gated by per-instance site preferences and a Business Manager configuration module. Additional tools may join the suite over time, sharing the same cartridge, BM config module, and safety-gating model.

**This repo is intended to be public.** Treat every commit, doc, and file as public-facing.

Current phase: **discovery/design**. See `docs/requirements.md` for the living spec, `docs/architecture/` for ADRs, `docs/backlog.md` for scope deliberately deferred out of v1 (design/research preserved, not deleted), and `docs/build-plan.md` for the pre-implementation checklist. Do not start implementation until, for the area you're touching: (1) every affecting ADR is marked `Accepted`, and (2) `docs/build-plan.md`'s definition-of-ready items are checked off — UX/UI designs, the overall cartridge architecture diagram, and the relevant sequence diagram(s) must exist before code build starts, not be produced alongside it.

See `docs/tooling-recommendations.md` for the menu of hooks/MCP servers/skills/subagents for this repo and which are configured — check it before proposing new tooling from scratch. Configured so far (2026-08-31): the `sfcc-dev` docs-only MCP server, the `git commit` guard hook, and the `/adr` + `/defer-to-backlog` + `/diagram` skills (see Working conventions). Still pending: the official `b2c-dx-mcp` and a safety-gate reviewer subagent, both gated on real code existing.

v1 is scoped narrower than "all environments" above: **Sandbox only, Script API only, BM context only, same-instance only.** Before proposing or building anything, check `docs/backlog.md` first — if it's listed there, it's deferred, not forgotten; don't silently re-expand scope without the user's say-so.

## Safety rules — do not skip these

This tool is, by design, a controlled remote-code-execution channel into live commerce systems, potentially including production. That makes the following non-negotiable:

- **Never weaken or bypass an environment safety gate** (site preference checks, sandbox-only restrictions) to make something "work." If a gate is blocking a legitimate task, that's a design conversation with the user, not a workaround.
- **Any command capable of deleting metadata/attributes must remain sandbox-only**, enforced both client-side and (once designed) server-side. Never extend it to other environments without an explicit, separate decision from the user.
- **Treat production-targeting changes as high-risk actions** — confirm with the user before executing anything against a production or staging instance, even if a site preference technically allows it.
- **Never commit secrets or private data of any kind** — SFCC credentials, client secrets, API keys, instance hostnames tied to a real customer, or any other private/internal data — to code, config, or docs in this repo. It's public. Example values in docs must be clearly fake/placeholder.

## Working conventions

- Architecture decisions live in `docs/architecture/` as ADRs (Nygard format: Context / Decision / Status / Consequences), numbered sequentially, indexed in `docs/architecture/README.md`. Use the **`/adr`** skill to scaffold and index a new one; use **`/defer-to-backlog`** for the multi-file surgery when scope narrows — they encode the ADR-numbering/indexing and scope-narrowing conventions in this section.
- Verify SFCC facts (Script API signatures, ISML, SFRA, Business Manager extension mechanics) with the **`sfcc-dev`** MCP server (docs-only, no credentials) rather than fetching Salesforce docs page by page. It needs `/hooks` opened once or a restart to connect on a fresh session.
- Update `docs/requirements.md` as requirements are clarified — it's the source of truth for "what," ADRs are the source of truth for "why."
- **`README.md` tracks what is actually built, not what is planned.** Whenever a feature ships — including any item pulled back in from `docs/backlog.md` — update `README.md` in the same change: move it out of the "discovery / no code yet" and deferred framing, keep the Scope and feature list matching reality, and remove or re-point the backlog reference for anything now implemented. If scope in `README.md` would drift from what the code does, that's a bug in the change.
- When scope narrows (a feature, mode, or environment gets cut from v1), move its detail to `docs/backlog.md` rather than deleting it, and leave a short pointer behind in `requirements.md`/the ADR — don't duplicate the full writeup in both places.
- `docs/build-plan.md` tracks the pre-implementation checklist (UX/UI designs, architecture diagram, sequence diagrams) — keep it current as those artifacts are produced; nothing on it gets skipped to start coding sooner.
- Diagrams are Mermaid fenced blocks in `docs/architecture/` markdown (GitHub renders them natively). Use the **`/diagram`** skill when creating or editing one — it encodes the rules that bit us: no hardcoded color/style (so GitHub light/dark theming works), the Mermaid label-parser gotchas, and validating every diagram renders readably in **both** themes via `mmdc` before finishing.
- **Git commits in this repo must never mention Claude, Anthropic, or include any AI co-author attribution** (e.g. no `Co-Authored-By: Claude...` trailer) — this overrides Claude Code's default commit convention, per explicit project-owner instruction. Enforced by a `PreToolUse` hook (`.claude/hooks/commit-guard.mjs`) that also blocks secret-shaped staged content; if a `git commit` is unexpectedly denied, fix the message/diff — do not bypass it. The hook matches the literal words "Claude"/"Anthropic", so a legitimate commit message referring to them (unlikely in this repo) would need rewording or a one-off `/hooks` disable.
- **When `package.json` is created, its `author` field must include the project owner's name and LinkedIn profile URL** — get the exact values from the user before creating it; don't guess or leave a placeholder.
