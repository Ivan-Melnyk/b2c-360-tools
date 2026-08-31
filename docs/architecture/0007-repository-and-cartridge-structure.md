# 0007: Repository & Cartridge Structure

## Status
Accepted

## Context
The project has two deployable pieces: the SFCC cartridge (BM config module, console UI in BM/Site contexts, and the agent execution endpoints) and a CLI tool for sandbox metadata management. A repo layout needed choosing.

## Decision
Monorepo. A single cartridge houses the BM config module, the console UI (BM and Site contexts), and the agent execution endpoints — no separate cartridges per concern. That one cartridge is added to both the Business Manager cartridge path and whatever Site cartridge path(s) it's enabled for. The CLI is a separate package within the same repo (workspace).

## Consequences
- One cartridge to version, deploy, and reason about per instance — simpler ops, but internal code organization (controllers, scripts, ISML, BM module config, static assets) has to stay disciplined as the cartridge grows to cover config + console + agent concerns.
- CLI and cartridge can share TypeScript types/contracts for the execution API within the same repo.
- Enabling/disabling BM vs Site rendering is an instance-level cartridge-path/site-preference decision, not a code-level split ([0005](0005-console-rendering-architecture.md)).
