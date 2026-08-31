# B2C 360 Tools

A suite of developer tools for Salesforce B2C Commerce Cloud (SFCC), delivered from a single cartridge.

The first tool lets a developer write and execute server-side code (Script API, SCAPI Hooks, Jobs, and more) against any SFCC instance on the fly, without deploying it to a cartridge first.

## Status

🚧 **Discovery phase.** No code yet — see [`docs/requirements.md`](docs/requirements.md) for what's decided and what's still open, [`docs/architecture/`](docs/architecture/) for architecture decision records, [`docs/backlog.md`](docs/backlog.md) for scope deliberately deferred out of v1, and [`docs/build-plan.md`](docs/build-plan.md) for what has to be ready before code build starts.

v1 is narrower than the full vision above: **Sandbox only, Script API only, Business Manager context only, same-instance only** — see [`docs/backlog.md`](docs/backlog.md) for everything else (other environments, execution modes, Site-context rendering, cross-instance targeting) and why each was deferred.

## Project structure

- `docs/requirements.md` — living requirements spec
- `docs/architecture/` — architecture decision records (ADRs)
- `docs/backlog.md` — scope deferred out of v1, with design/research preserved for later
- `docs/build-plan.md` — pre-implementation checklist (UX/UI designs, architecture diagram, sequence diagrams)
- `docs/tooling-recommendations.md` — Claude Code tooling (MCP servers, hooks, skills) for working in this repo, and what's configured

(Source layout — app, agent cartridge, CLI — will be added once the architecture decisions below are settled.)

## License

Licensed under the [Apache License 2.0](LICENSE) — see [`NOTICE`](NOTICE) and [ADR 0011](docs/architecture/0011-license-apache-2.0.md).

Copyright 2026 Ivan Melnyk.
