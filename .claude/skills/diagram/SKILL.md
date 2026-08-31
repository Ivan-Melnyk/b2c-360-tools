---
name: diagram
description: Author or edit a Mermaid diagram (flowchart, sequence, etc.) for this repo's docs, then validate it renders and stays readable in both GitHub light and dark themes. Use when the user asks to create/update an architecture diagram, sequence diagram, flowchart, or any Mermaid diagram for B2C 360 Tools.
---

# Author a diagram

Diagrams in this repo are **Mermaid fenced blocks in Markdown**, rendered natively by GitHub — no image files, no Mermaid library, no build step. They live in `docs/architecture/` (`overview.md` — structural; `console-sequences.md` — request/response flows), are **not ADRs**, and are linked from `docs/architecture/README.md` and, when they satisfy a gate, `docs/build-plan.md`.

## Rule 1 — never hardcode color or style (this is why light/dark works)

GitHub swaps the entire Mermaid theme (nodes, notes, actor boxes, edge-label backgrounds, subgraph fills) between light and dark **only if the diagram contains no color of its own.** One hardcoded fill and that element stays put — e.g. a `rect rgb(...)` block renders as an unreadable white box on a dark background. This has shipped broken once already.

So in any ```mermaid``` block, **do not use**: `style`, `classDef`, `:::className`, `linkStyle`, `fill:`, `stroke:`, `color:`, `rect rgb(...)` / `rect rgba(...)` background frames, or any hex / `rgb()` / named color anywhere.

- Need to visually group a run of steps in a sequence diagram? Use a `Note over First,Last: Section label` line as a divider — **not** a `rect`.
- Need emphasis on a node? Use shape (`{{hexagon}}`, `[(cylinder)]`, `([stadium])`) or a `Note`, not color.

After writing, grep the block to be sure:

```bash
awk '/^```mermaid/{m=1;next} /^```/{m=0} m' docs/architecture/FILE.md \
  | grep -nE 'rgb|rgba|#[0-9a-fA-F]{3,6}|(^|[^a-z])style |classDef|fill:|stroke:|color:|linkStyle|:::|rect '
```

Expect no matches. (`direct`/`correctly` etc. in prose won't match the `rect ` pattern — it has a trailing space.)

## Rule 2 — parser gotchas in label / message / note text

- **No `;`** — Mermaid treats it as a statement separator, so the line breaks mid-text and the parser chokes on what follows. Use a comma or "and". (Applies inside `Note` text too.)
- **Avoid `"` `{` `}` in sequence messages** — prefer `POST X-Execute (snippet, mode=scriptapi, csrfToken)` over `... { snippet, mode: "scriptapi" }`. Braces/quotes in message text parse inconsistently.
- **Watch a leading `+` or `-` right after the `:`** in a message — that's activation shorthand. Keep such characters mid-phrase.
- `<br/>` for line breaks in labels is fine. Em dash `—`, middle dot `·`, arrows `→` render fine — use them freely instead of ASCII substitutes.

## Rule 3 — validate every diagram in both themes before you're done

For each ```mermaid``` block: extract it to a temp file **in the scratchpad** (never leave `.mmd`/`.png` in the repo), render it light and dark, and actually look at both.

```bash
SP="$SCRATCHPAD"   # the session scratchpad dir from the system prompt
# extract block N (0-based) of a file:
python3 - <<'EOF'
import re,sys
blocks=re.findall(r'```mermaid\n(.*?)```', open('docs/architecture/FILE.md').read(), re.S)
open('SP/d.mmd','w').write(blocks[0])
EOF
npx --yes -p @mermaid-js/mermaid-cli mmdc -i "$SP/d.mmd" -o "$SP/d-light.png" -t default -b white       -w 1900
npx --yes -p @mermaid-js/mermaid-cli mmdc -i "$SP/d.mmd" -o "$SP/d-dark.png"  -t dark    -b '#0d1117'   -w 1900
```

Then Read both PNGs. Blockers: a diagram that fails to render; text unreadable in either theme; a fixed-color box (means Rule 1 was missed). `-b '#0d1117'` is GitHub's dark canvas; `-t dark` is close to what GitHub applies in dark mode.

## Conventions for the diagrams themselves

- **Flowchart**: `flowchart TB` or `LR`; `subgraph` per real boundary (browser / Business Manager / the cartridge / platform services / the monorepo); quote every label (`X["Label"]`). Keep one diagram to one idea — a second concern is a second diagram, not more edges.
- **Sequence**: start with `autonumber`. Use `break` for every early-return / refusal path (CSRF fail, not authenticated, kill switch), `alt` / `opt` for branches, `activate`/`deactivate` around the `eval()` + `Transaction.wrap` span. Put the "why" in `Note over` / `Note right of` and cite the ADR by number there.
- **Every diagram gets**: a short participant/component **key table** right after it, ADR cross-links (`[0002](0002-environment-safety-gating.md)`), and a one-line **v1 scope** reminder where relevant (Sandbox only · Script API only · BM context only · same-instance).
- Public repo — fake data only in labels (`dev@example.com`, `RefArch`, placeholder IDs), per CLAUDE.md's secrets rule.

## Finishing

- Update `docs/architecture/README.md` (and `docs/build-plan.md` if the diagram clears a definition-of-ready item) so the new/changed file is linked.
- Report the files changed, the grep result (Rule 1), and that both-theme renders were checked. Do not commit unless asked.
