---
name: foreman-ux-ui
description: "Use when planning, building or reviewing an interface. One rule set for UX (information amount, consistency, states) and UI details (surfaces, borders, dark mode, color, icons, motion, viewport, images, loading feedback). Gives hints with a recommendation and never blocks. Project rules and docs/design.md win."
---

# UX and UI rules

Answer in the preferred language (`.foreman.json` `context.language`), else in the language the human writes in.

Two layers in one skill. Part A says what is on a screen, where actions sit and how they behave. Part B says how surfaces, color, icons, motion, viewport and media are rendered. The skill works alone; no other skill has to be installed.

## Precedence

1. `docs/requirements.md`, then `docs/design.md` (tokens and house rules), then the project's `docs/ux-rules.md` (rules, Parameters, Decided deviations), then this skill.
2. Every number here is a default. It becomes binding when the project writes it into `docs/design.md` or the Parameters table. Where this skill names a span, the project picks one value inside it and records it; a span is never checked as if it were one number.
3. A deliberate convention that the project follows everywhere (for example no shadows at all) is no finding. The same detail done two ways in one project is a finding.
4. A broken interaction comes before every hint from Part B.

## Hints, not gates

A broken rule is a hint: rule id, where, what differs, a recommendation with its reason. All hints go to the human in one round. The human changes the plan or keeps the deviation. A kept deviation is recorded (under "Decided deviations" in `docs/ux-rules.md`, without that file under "House rules" in `docs/design.md`) and is not raised again. Only the human's answer creates that record.

Hints never stop a unit and this skill gives no verdict. One exception is no hint: a finding that breaks an interaction or fails WCAG 2.2 AA (state shown by motion only, hover stuck on touch, a button hidden behind the browser bar, a control boundary under 3:1) is a defect and goes into the normal findings.

## When to use

| Moment | Do |
|---|---|
| Planning (brief, board, fix pack) | Read the plan against Part A. From Part B propose only the tokens `docs/design.md` lacks (D4 to D9, D12, D16, D17, D25). |
| Building | Check the changed files against the Part B table. |
| Review, pretest | Both parts. With a browser walk every state (hover, pressed, selected, loading, empty, error, dark) and replay motion slowed down. Without one read the states from the code. List what was not checked. |

## Part A: UX rules

Source: the project's `docs/ux-rules.md`. If the project has none, use `references/ux-rules.md` (the same default set) and say so in the report. Read the file; the rules are not repeated here.

| Group | Covers |
|---|---|
| U1–U9 | Amount and levels: one main task and one primary button per view, navigation and disclosure depth, tables, forms, widths, back keeps state |
| K1–K11 | Consistency: list rows, edit dialog, delete, icon buttons, create, save, header, filters, naming, icon-button accessibility |
| N1–N4 | No inactive buttons, one modal pattern, borderless popovers, input edge in dialogs |
| S1–S9 | States, labels, focus, destructive actions, unsaved changes |

A `proposed` rule is raised as proposed. With `ux.enabled` in `.foreman.json`, measure with `node scripts/ux-check.mjs` as `docs/ux-check.md` describes.

## Part B: UI details

The base set, one line per rule; recipes in `references/ui-details.md`. Token names and brand values come from `docs/design.md`; this skill sets none. For more depth (exact motion recipes, icon grids, typography, contrast tooling) the `better-*` skills are an optional addition, never a requirement.

| ID | Rule |
|---|---|
| D1 | Nested surfaces with an even, visible inset: outer radius = inner radius + padding + border width. A child radius is never larger than its parent's. Past a large inset (default 24 px) the layers are separate surfaces with their own radius token. |
| D2 | Where centring by numbers looks off, align by eye: a little less padding on the icon side of a button, a play triangle moved toward its tip. No fixed value. |
| D3 | Group by space first. A divider only where space is not enough. |
| D4 | Decorative borders and dividers use transparent black (light) or white (dark), default alpha 0.12, so one token fits every background. Not for controls. |
| D5 | The boundary of an input, checkbox or other control reaches 3:1 against every background it sits on (WCAG 1.4.11). Measure it; black on white needs an alpha of about 0.45. |
| D6 | Depth comes from layered transparent shadows, structure from borders (dividers, table cells, selected states, inputs). A 1 px shadow ring is a border to the eye: not where N2, N3 or a house rule forbids borders. Where a ring is used, add `border: 1px solid transparent` so forced-colors mode still draws an edge. |
| D7 | Dark mode shows depth through lighter surfaces, not shadows: one lightness step per level (default +0.04 OKLCH L for page, card, overlay). The page background is not pure black. |
| D8 | Hover and active colors change OKLCH lightness only; hue stays. Keep the project's notation (hex stays hex), compute the ramp in OKLCH. |
| D9 | A gradient between two hues names its interpolation space: `in oklab` by default, `in oklch` when the middle turns grey. Look at the middle before shipping. |
| D10 | The accent color marks actions and links; headings stay neutral. Status is never shown by color alone. |
| D11 | `theme-color` per color scheme equals the page background token; `color-scheme` is set on the root so scrollbars and native controls follow. |
| D12 | One icon library per product. The rendered stroke follows the text weight beside it (default 1.5 px at 400, 2 px at 500 to 600, 2.5 px at 700). Check at render size; a scaled icon scales its stroke. |
| D13 | Icons use `currentColor`; hover, selected and disabled come from color and opacity, not from extra files. Outline is the default, filled marks the active state. |
| D14 | Interactive state changes use transitions or springs (they reverse mid-way); keyframes only for sequences that run once. Name the properties, never `all`; animate `transform`, `opacity` and `filter` only. |
| D15 | Frequent interactions (typing, row hover, tab switch) answer at once or within 150 ms. Expressive motion is for rare moments. Motion is never the only signal: color, icon or label changes too. |
| D16 | Press feedback uses one scale value in the whole project (default 0.96 over 150 ms, ease-out), never on a disabled control. |
| D17 | Elements enter near full size (never from scale 0) and grow from their trigger. Exits are shorter and smaller than entrances (default 300 ms in, 150 ms out). Staggered entrances only on first load. |
| D18 | Movement, scale and blur run only under `prefers-reduced-motion: no-preference`; otherwise a plain opacity fade. |
| D19 | Full-height shells, dialogs and sheets use `100dvh` with `100vh` declared first as fallback; hero areas use `100svh` so they do not jump when the browser bar moves. |
| D20 | Fixed bars at a screen edge pad with `max(<spacing token>, env(safe-area-inset-*))`; the viewport meta needs `viewport-fit=cover`. |
| D21 | Scroll: overlays get `overscroll-behavior: contain`; anchor targets get `scroll-margin-top` of the sticky header height; horizontally scrolling content fades out (mask) only at an edge where content is hidden and shows a cut-off next item. |
| D22 | Every image and video reserves its space (`width` and `height`, or `aspect-ratio`). |
| D23 | Product photos with a white background on a tinted light surface use `mix-blend-mode: multiply`. On dark surfaces use a cut-out asset with transparency instead. |
| D24 | Content images get a 1 px inset outline in pure black (light) or white (dark) at alpha 0.1, never a tinted grey or the accent. Not on logos, cut-outs or multiply images. |
| D25 | A spinner or skeleton appears after a delay (default 200 ms, span 150 to 300) and then stays a minimum time (default 400 ms, span 300 to 500). A loading button keeps its label and width. A skeleton has the shape of the content. |
| D26 | Hover styles only under `@media (hover: hover)`; controls get `touch-action: manipulation`; inputs on mobile have at least 16 px font size, zoom is never locked. |

Where rules meet: K4 sets the size of icon buttons, not D26. N1 decides about inactive buttons, so D16 has nothing to scale there. N2 and N3 win over D6. U1 and D10 agree: one primary action per view carries the accent.

## Report

Group A before B, one row per cause with every place it occurs:

| Rule | Where | Is | Should be | Recommendation (reason) |
|---|---|---|---|---|

`Where` is `path/file:line` or view and width. Below the table: `Not checked:` with what could not be verified, and `Rule source:` project file or bundled default. Inside `foreman-role-review` the rows become findings of the kind "UX hint" (Part A) or "Design" (Part B). With nothing to report: "No UX or UI hints" plus what was checked.

## Sources

Part A is the foreman UX rule template. D1, D2, D6, D12 to D18 and D24 restate ideas from the `better-ui` skill (github.com/jakubkrehel/skills, MIT, © Jakub Krehel); those skills are optional. Further reading: Vercel Web Interface Guidelines, WCAG 2.2, Material Design dark theme guidance.
