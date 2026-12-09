# UX check

How `docs/ux-rules.md` is checked. Active only when `.foreman.json` has `"ux": {"enabled": true}`: set it in `foreman-project` (it asks) when the project has a UI, or by hand. Without it `ux-check gate` prints "not enabled" and exits 0.

## Hints, not gates

The check finds where a plan or a built screen breaks a rule and says what to do. It never blocks a unit.

| Finding | Meaning |
|---|---|
| `HINT` | breaks a rule, no decision yet. Carries a concrete recommendation. A `proposed` rule says so in the line |
| `DECIDED` | breaks a rule, but the human decided to keep it (row under "Decided deviations" in `docs/ux-rules.md`, with a date) |
| `ERROR [guard]` | the rule file lost its structure. This fails like a test |

**At planning** (milestone brief, design board, fix pack): the Agent runs the check on what exists (measurements of the current screens, `scan` of the code the plan touches) and reads the plan against the rules by hand where the script cannot measure (list below). Every `HINT` goes to the human in ONE round with its recommendation: change the plan, or keep the deviation. A kept deviation becomes a "Decided deviations" row, written only after the human's answer. The plan then goes on; a hint never stops it.

**At review and acceptance:** open hints are listed in the report with their recommendation. They do not make a unit `needs-input`.

## Commands

```
node scripts/ux-check.mjs rules [--root <dir>]
node scripts/ux-check.mjs measure <measurements.json> [--root <dir>]
node scripts/ux-check.mjs scan <path...> [--root <dir>]
node scripts/ux-check.mjs gate [--measure <file>] [--scan <path...>] [--root <dir>]
```

- `rules` is the guard (use it as a test line): the file exists; the sections Parameters, Rules, Decided deviations, Decision log and Maintenance exist; rule ids are unique and well formed; every status is `confirmed` or `proposed`; every rule is one line; every parameter is known and numeric; every decision-log row names existing rules and every rule is named by at least one row; every decided deviation names an existing rule.
- `measure` checks a measurements file (below) against the rules and the Parameters table.
- `scan` finds source lines that may break N1 (`disabled`, `:disabled`, `aria-disabled` on buttons) in `.html`, `.vue`, `.svelte`, `.jsx`, `.tsx`, `.astro` files. A hit is a candidate for the human to judge. Typical legitimate cases (disabled while a request runs, submit waiting for valid input with the reason shown, an action the user's rights do not allow, with an explanation) go into "Decided deviations" with the file path as scope.
- `gate` runs `rules` always and `measure` and `scan` for what is given. Exit 0: no guard error, hints or not. 1: a guard error. 2: usage error (stderr starts with `ux-check:`).

## Measurements file

Written by the browser pass of the pretest or the role review (test tenant only, one entry per view and width in `widths_px`). A missing field means "not measured": it is counted, never a hint.

```json
{ "views": [ {
  "view": "settings/list", "width": 1280,
  "primaryButtons": 1, "headerActions": 2, "navLevel": 2, "backLink": true,
  "disclosureLevels": 1, "tabs": 4, "firstScreenBlocks": 3, "sideColumn": false,
  "tables": [ { "columns": 5, "rows": 12, "wrapsCells": false, "showMore": true, "filter": false } ],
  "forms": [ { "columns": 1, "maxWidthPx": 720, "maxFieldsPerSection": 6 } ],
  "overflowX": false, "backKeepsState": true, "saveMethods": 1, "rowDeleteIcons": 0,
  "dialogs": [ { "name": "Edit item", "widthPx": 640, "border": false, "headerBand": false, "footerBand": false } ],
  "popovers": [ { "name": "Filter", "border": false } ],
  "iconButtons": [ { "name": "Edit item name", "sizePx": 44, "iconPx": 18, "contrast": 4.5, "tooltip": true, "focusVisible": true } ],
  "disabledButtons": [ { "name": "Move up", "reason": "" } ],
  "missingLabels": 0, "emptyStatesWithoutAction": 0, "focusLostToBody": 0
} ] }
```

| Rule | Field and condition | Recommendation |
|---|---|---|
| U1 | `primaryButtons` > `primary_buttons_max`; `headerActions` > `header_actions_max` | Keep one primary button; move the other actions into the "···" menu. |
| U2 | `navLevel` > `nav_levels_max`; `navLevel` ≥ 2 and `backLink` false | Flatten the hierarchy to three levels or add the "‹ Parent area" back link above the title. |
| U3 | `disclosureLevels` > `disclosure_levels_max`; `tabs` > `tabs_max` | Remove the nested tabs or accordions; split the page by object. |
| U4 | `firstScreenBlocks` > `first_screen_blocks_max` at the first width of `widths_px` | Merge or move blocks below the first screen. |
| U5 | `sideColumn` true | Put the side content into a tab of the same object. |
| U6 | `columns` > `table_columns_max`; `wrapsCells` true; `rows` ≥ `table_show_more_rows` without `showMore`; `rows` ≥ `table_filter_rows` without `filter` | Cut columns to the limit, truncate cells with a tooltip, add "show more" or a filter. |
| U7 | `overflowX` true | Fix the layout at this width; a collapsed sidebar is no fix. |
| U8 | `columns` > 1; `maxWidthPx` > `form_width_max_px`; `maxFieldsPerSection` > `form_fields_per_section_max` | Use one column, cap the width, split long sections under headings. |
| U9 | `backKeepsState` false | Restore filter, scroll position and tab on back. |
| K2 | dialog `widthPx` ≠ `dialog_width_px` at a width above `dialog_fullscreen_below_px` | Use the one edit dialog size, or record an own page as a decided deviation. |
| K3 | `rowDeleteIcons` > 0 | Move delete into the "···" menu as the last red entry with a confirmation. |
| K4 | icon button `sizePx` < `icon_button_px` or `iconPx` ≠ `icon_px` | Size icon buttons to the parameters. |
| K7 | `saveMethods` > 1 | Pick one save method for the view. |
| K11 | icon button without `name`, `tooltip` false, `focusVisible` false, `contrast` < `icon_contrast_min` | Give the control a name with the object, a tooltip, visible focus and enough contrast. |
| N1 | each entry of `disabledButtons` whose `reason` is not one of `loading`, `invalid-input`, `no-right`, `undo-redo` | Hide the button (`visibility: hidden`, `opacity: 0`) or record it as a decided deviation. |
| N2 | dialog `border`, `headerBand` or `footerBand` true | Remove the border or band; use the shared dialog component. |
| N3 | popover `border` true | Replace the border with surface and shadow. |
| S3 | `emptyStatesWithoutAction` > 0 | Add the action to each empty state the role may use. |
| S6 | `focusLostToBody` > 0 | Move focus to the next logical control after save, delete or error. |
| S7 | `missingLabels` > 0 | Add a visible label to each field. |

Not measurable by script, reviewed by `foreman-role-review` (roles 1 and 2): K1, K5, K6, K8, K9, K10, N4, S1, S2, S4, S5, S8, S9, S10, S11.

## Rules touched

Every brief and fix pack item with UI carries one line `UX rules: <ids touched>` or `UX rules: none, <reason>`, and the hints of the planning round (or `no hints`).

## Scoring (optional)

A UX value from 0 to 100 per view, measured on a test tenant at the widths of `widths_px`. Use it when the project wants a number to steer a clean-up; nothing depends on it.

| Criterion | Points | Measured by |
|---|---|---|
| A Focus (main task, one primary button, header actions) | 12 | review plus script |
| B Blocks in first screen | 10 | script |
| C Controls in first screen | 12 | script |
| D Size of the view | 8 | script |
| E Levels and orientation | 12 | review plus script |
| F Lists and forms | 13 | script plus review |
| G Desktop width | 8 | script plus review |
| H Mobile (390 px) | 10 | script |
| K Consistency (3 points off per deviation in `docs/ux-patterns.md`) | 15 | review |

Bands: 90–100 calm, 80–89 fine with single points, 65–79 overloaded, under 65 heavily overloaded. Take a baseline before a clean-up milestone and set targets from it (for example no view below 80, lower quarter at least 85). A block is an outer visible surface of at least 200 × 56 px with its own background, or a card, table, form, tree or tab bar. A touch target is too small below 24 × 24 px (WCAG 2.5.8). Measure on test tenants only, never on production.
