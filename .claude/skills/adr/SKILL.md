---
name: adr
description: Scaffold a new Architecture Decision Record for this repo in Nygard format and register it in the index table. Use when the user asks to create/add/write an ADR, or to record an architecture decision for B2C 360 Tools.
---

# Create an ADR

Architecture decisions for this repo live in `docs/architecture/` as Nygard-format ADRs,
numbered sequentially, indexed in `docs/architecture/README.md`. This skill scaffolds one.

## Steps

1. **Pick the number.** List `docs/architecture/[0-9]*.md`. The new number is the highest
   existing + 1, zero-padded to 4 digits (`0010`, `0011`, …). Numbers are never reused or
   renumbered, even for superseded decisions.

2. **Pick the slug.** Short kebab-case summary of the decision topic
   (e.g. `console-state-persistence`). Filename: `NNNN-<slug>.md`.

3. **Write the file** with exactly these sections, in this order:

   ```markdown
   # NNNN: <Title Case Decision Topic>

   ## Status
   Proposed

   ## Context
   <What forces are at play — technical, product, safety. What question needs deciding.
   Link related ADRs as [`0002`](0002-environment-safety-gating.md) and backlog items as
   [`backlog.md`](../backlog.md#anchor). Note any v1 scope boundary from CLAUDE.md
   (Sandbox only, Script API only, BM context only, same-instance only).>

   ## Decision
   <The decision, stated in active voice: "We will …". Be specific enough to build or
   test against — CLAUDE.md gates implementation on this being unambiguous.>

   ## Consequences
   <What becomes easier, harder, or newly required. Include follow-up verification items
   and any new safety obligations.>
   ```

   Default `Status` to `Proposed`. Only the user marks an ADR `Accepted` — never
   self-promote it. Per CLAUDE.md, implementation in an area stays blocked until every
   affecting ADR is `Accepted` **and** `docs/build-plan.md`'s definition-of-ready items
   for that area are checked off.

4. **Register it** in `docs/architecture/README.md`: add a row to the table
   `| [NNNN](NNNN-<slug>.md) | <Title> | Proposed |`, keeping numeric order.

5. **Cross-link.** If this ADR supersedes or amends an earlier one, say so in both
   (the new one's Context, the old one's Status line — old ADRs are never deleted).
   If it narrows scope, the detail that's being cut goes to `docs/backlog.md` — use the
   `defer-to-backlog` skill for that surgery.

6. **Reminder to surface:** this repo is public — no secrets, no real customer hostnames,
   example values must be clearly fake.

Report the created path and the README row added; do not commit unless asked.
