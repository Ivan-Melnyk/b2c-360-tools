---
name: defer-to-backlog
description: Move a feature, mode, or environment out of v1 scope — relocate its full writeup to docs/backlog.md, trim the source ADR and requirements.md to a v1-only statement, and leave one-line pointers. Use when scope narrows for B2C 360 Tools.
---

# Defer scope to the backlog

When something is cut from v1, CLAUDE.md requires: **move the detail to `docs/backlog.md`,
don't delete it; leave a short pointer behind in `requirements.md` / the ADR; don't
duplicate the full writeup in both places.** This skill does that multi-file surgery.

`args`: the topic being deferred (e.g. "Staging environment support", "Service mode").

## Steps

1. **Locate every mention.** Grep `docs/requirements.md`, `docs/architecture/*.md`, and
   `docs/build-plan.md` for the topic. Identify: the owning ADR(s), the requirements.md
   bullet(s), and any build-plan items.

2. **Compose the backlog entry.** In `docs/backlog.md`, add or extend a section for this
   topic. Move the *full* design/research prose there — the reasoning, alternatives
   considered, verification notes. Head it with a one-line "Deferred <YYYY-MM-DD> —
   <why>" (use today's date, absolute form). If a self-contained ADR already holds the
   design, the backlog section may just point to it rather than copy it.

3. **Trim the ADR.** Reduce the deferred material in the owning ADR to a single v1-scope
   statement plus a pointer, e.g.:
   `**<Topic>** is backlog — see [`backlog.md`](../backlog.md#<anchor>). v1 targets
   <the v1 boundary>, so <consequence>.`
   Update the ADR's `## Status` line to note the scope narrowing and its date, matching
   the style already used in `0002`/`0003`. Never delete the ADR or its history.

4. **Trim requirements.md.** Replace the deferred bullet(s) with a v1-only statement and
   a `see [`backlog.md`](backlog.md#<anchor>)` pointer. Keep the "v1 narrows this to …"
   framing already used in the Overview.

5. **Update build-plan.md** if any item there is now out of v1 — move it under a deferred
   heading or annotate it, don't silently drop it.

6. **Verify anchor slugs.** For every `#anchor` link you added, confirm it matches the
   actual heading in the target file (GitHub slug rules: lowercase, spaces→`-`, drop
   punctuation). A broken anchor here has shipped before — check each one.

7. **Sanity pass.** Re-grep the topic: the full writeup should now exist in exactly one
   place (backlog, or a still-Accepted ADR it points to), with pointers everywhere else.

Report which files changed and the anchors added/verified; do not commit unless asked.
