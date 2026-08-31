# Console UX/UI wireframes

Mid-fidelity wireframes for the B2C 360 execution console and its settings tabs, **Business Manager context, v1 scope** (Sandbox target, Script API mode). Produced 2026-08-31 to clear the console-UX item in [`../../build-plan.md`](../../build-plan.md); the "why" behind the structure they show is [`../../architecture/0005-console-rendering-architecture.md`](../../architecture/0005-console-rendering-architecture.md), [`0004`](../../architecture/0004-bm-config-module.md) and [`0002`](../../architecture/0002-environment-safety-gating.md).

**Published canvas:** https://claude.ai/code/artifact/06767b33-4ac2-4f82-8c4f-6cf63b807c1f

## Screens

| File | Screen |
|---|---|
| `Main.dc.html` | Console — ready state (mode selector, instance-policy strip, editor, empty result panel) |
| `ConsoleResult.dc.html` | A completed run: return value, captured log output, one blocked operation (Services off), writes-on transaction committed |
| `ConsoleError.dc.html` | A run that threw: message + stack (snippet frame vs engine frames), engine-controlled transaction rolled back |
| `ConsoleDisabled.dc.html` | Master kill switch on, plus the other refusal states (session not authenticated, bad CSRF token, read-only permission) |
| `InstanceSettings.dc.html` | `OrganizationPreferences`: kill switch, four governance toggles, log-level ceiling, execution timeout |
| `SiteSettings.dc.html` | Thin deep-link to BM's native site-preference editor (relevant once site-context execution ships — backlog) |

## Notes

- **Not final visual design.** Framework choice is still deferred ([`0007`](../../architecture/0007-repository-and-cartridge-structure.md)); these fix layout, information hierarchy, inputs, and result/output rendering, not typography or component styling.
- The dark top bar and breadcrumb in each screen are **SFCC-native Business Manager chrome, drawn as a neutral placeholder** for placement only — not part of this design.
- All data shown is fabricated (`example.com` addresses, RefArch site, placeholder IDs).
- `.dc.html` + `canvas.json` are the source for the published design canvas (Claude Design "Design Components" format). Re-seed with the `design` skill's helper to regenerate the canvas after edits.
