# 0008: Local Development Workflow

## Status
Accepted

## Context
Building the cartridge and its frontend needs a fast local iteration loop, distinct from how code/metadata eventually reaches Development, Staging, and Production ([0003](0003-metadata-deployment-strategy.md)). Two different pieces need it: server-side cartridge code (scripts, controllers, ISML) and the console frontend ([0005](0005-console-rendering-architecture.md)).

## Decision
- **Cartridge code**: use the official CLI's `b2c code watch` (from `b2c-developer-tooling`, already standardized on for this project) to watch cartridge files and upload them to a connected, authenticated instance in real time. No custom watcher/uploader is built — this is provided by the platform tooling already chosen.
- **Frontend**: a local dev/test loop that runs without requiring a live SFCC connection, for fast iteration on the console UI. Once verified locally, the frontend is built once (per [0005](0005-console-rendering-architecture.md)'s build-once decision) and its static output is deployed/uploaded to the cartridge like any other cartridge asset.

## Consequences
- No bespoke file-watching/upload tooling to build or maintain — relies on Salesforce's own CLI staying capable of this (currently confirmed via `b2c code watch`).
- Developers need a connected/authenticated instance (typically a sandbox) for the watch loop to do anything useful; it's a no-op otherwise.
- Frontend framework choice (still deferred to console UI/UX design, per [0005](0005-console-rendering-architecture.md)) needs to support a standalone local dev server — a constraint to weigh when that choice is made.
