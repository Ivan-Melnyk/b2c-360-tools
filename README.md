# B2C 360 Tools

A suite of developer tools for Salesforce B2C Commerce Cloud (SFCC), delivered from a single cartridge.

The first tool lets a developer write server-side **Script API** code and run it against a
**sandbox** instance on demand — from inside Business Manager, without deploying a cartridge
first. What a snippet is allowed to do (database writes, Service Framework calls, job
triggering, log level) is governed per instance through custom site preferences, with an
instance-wide kill switch.

## Status

🚧 **Discovery / design phase — no code yet.** See [`docs/requirements.md`](docs/requirements.md)
for what's decided, [`docs/architecture/`](docs/architecture/) for the ADRs, and
[`docs/build-plan.md`](docs/build-plan.md) for the pre-implementation checklist and build
sequence.

## Scope (v1)

**Sandbox only · Script API only · Business Manager context only · same-instance only.**

- Runs a snippet by `eval()`-ing it in the console request's own app context — no separate
  execution endpoint, no cartridge upload per run.
- Every execution re-checks the caller is an authenticated Business Manager user, validates a
  CSRF token, and wraps the snippet in an engine-controlled transaction.
- Any blocked operation is reported back in the result, never silently dropped.
- A Business Manager module manages the governance settings; metadata is deployed to the
  sandbox with the official `b2c` CLI.

The broader design — other environments, more execution surfaces (SCAPI hooks, jobs,
services), storefront-context rendering, cross-instance targeting — is deferred, with the
research preserved. See [`docs/backlog.md`](docs/backlog.md) for each item and why it's not
in v1.

## Project structure

- `docs/requirements.md` — living requirements spec ("what")
- `docs/architecture/` — architecture decision records ("why"), plus the structural overview and console sequence diagrams
- `docs/backlog.md` — scope deferred out of v1, with design/research preserved
- `docs/build-plan.md` — pre-implementation checklist and the phased build sequence
- `docs/tooling-recommendations.md` — MCP servers, hooks, and skills configured for this repo

(Source layout — cartridge, CLI, frontend — is added once implementation begins.)

## License

Licensed under the [Apache License 2.0](LICENSE) — see [`NOTICE`](NOTICE) and [ADR 0011](docs/architecture/0011-license-apache-2.0.md).

Copyright 2026 Ivan Melnyk.
