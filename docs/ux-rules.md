# UX rules

Guidelines for every new or changed screen of this project: design boards, milestone briefs and fix packs. One line per rule; longer reasoning goes into its own file. The rules are no hard gate: when a plan breaks one, the Agent points it out with a recommendation and the human decides. Active only when `.foreman.json` has `"ux": {"enabled": true}` (the project has a UI). Checked by `node scripts/ux-check.mjs` (how: `docs/ux-check.md`).

A rule changes only by a decision of the owner. In the same commit: change the rule, add a row to the decision log, update `docs/ux-patterns.md` (target column) and the affected parts of `docs/design.md`. If a board or `docs/design.md` contradicts this file, the younger log row wins and the older place is fixed in the same commit.

Status: `confirmed` is a rule the owner decided. `proposed` is a suggestion not yet confirmed; hints for it say so. Neither blocks anything. The owner flips `proposed` to `confirmed` with a log row.

## Parameters

Project defaults. Change a value here and add a log row; the rules and `ux-check` read this table.

| Key | Value | Used by |
|---|---|---|
| primary_buttons_max | 1 | U1 |
| header_actions_max | 2 | U1 |
| nav_levels_max | 3 | U2 |
| disclosure_levels_max | 2 | U3 |
| tabs_max | 6 | U3 |
| first_screen_blocks_max | 4 | U4 |
| table_columns_max | 6 | U6 |
| table_show_more_rows | 10 | U6 |
| table_filter_rows | 20 | U6 |
| form_width_max_px | 880 | U8 |
| form_fields_per_section_max | 7 | U8 |
| dialog_width_px | 640 | K2 |
| dialog_fullscreen_below_px | 768 | K2 |
| icon_button_px | 44 | K4 |
| icon_px | 18 | K4 |
| icon_contrast_min | 3 | K11 |
| loading_delay_ms | 200 | S11 |
| loading_min_ms | 400 | S11 |
| widths_px | 1280,1024,390 | U4, U7 |

## Rules

| ID | Status | Rule |
|---|---|---|
| U1 | confirmed | One page, one main task: at most one primary button per view and at most two further actions in the header. |
| U2 | confirmed | At most 3 navigation levels (area, object, sub-object); from level 2 on, a back link "‹ Parent area" sits above the title. |
| U3 | confirmed | At most 2 disclosure levels inside a page (tabs or accordions, never nested) and at most 6 tabs. |
| U4 | confirmed | At most 4 blocks in the first screen at 1280 × 800. |
| U5 | confirmed | No side column next to a table or list; parallel aspects of one object go into tabs. |
| U6 | confirmed | Tables: at most 6 data columns, no wrapping in cells (ellipsis plus tooltip); from 10 rows "show more", from 20 rows a filter. |
| U7 | confirmed | Every view works at 1280 px with the sidebar expanded, at 1024 px and at 390 px without overflow; a collapsed sidebar never fixes a layout problem. |
| U8 | confirmed | Forms: one column, at most 880 px wide, sections with a heading, at most 7 fields per section. |
| U9 | confirmed | Back keeps filter, scroll position and tab. |
| K1 | confirmed | A list row has a handle on the left (only if sortable), title and meta, and on the right the main action as an icon button directly left of the "···" menu; a click on the row triggers the main action. |
| K2 | confirmed | Editing an entry opens a dialog (centered, 640 px on desktop, full screen below 768 px); only objects with their own level get their own page. |
| K3 | confirmed | Delete is the last entry of the "···" menu, in red, with a confirmation; never a free icon in the row. |
| K4 | confirmed | Main action and "···" are icon buttons of 44 × 44 px with an 18 px icon, right of the row or header, main action left of the menu. |
| K5 | confirmed | Dragging only through a handle on the left, 44 × 44 px, icon 18 px. |
| K6 | confirmed | Create: on list pages top right in the header as a secondary button "+ Create <thing>"; in editors below the list as "+ Add <part>". |
| K7 | confirmed | Save: exactly one method per view, either changes apply immediately (with a toast) or one save bar that appears only when something changed; no autosave in a view with a save bar. |
| K8 | confirmed | Header: back link, title left, actions right (at most one secondary and one primary action, the rest in "···"); the same header for all editors. |
| K9 | confirmed | Filters: search left, quick-filter chips, everything else in one filter menu. |
| K10 | confirmed | The same action has the same name everywhere (verb plus thing, for example "Create item", never "New item" or "+ Field"). |
| K11 | confirmed | Icon buttons meet WCAG 2.2 AA: the name includes the object, icon contrast at least 3:1, visible unobscured focus, a tooltip with the same name on hover and focus (Esc closes), main action before menu in tab order. |
| N1 | confirmed | No inactive buttons: a button that can do nothing is hidden with `visibility: hidden` and `opacity: 0` (space stays, not focusable); focus never gets lost. Allowed greyed: loading, submit waiting for valid input (reason shown), missing right (explained), undo/redo. |
| N2 | confirmed | One modal pattern project-wide: borderless, one surface, one shadow, the same close control, the same footer (ghost "Cancel" plus one primary or danger action); components may not add borders, header bands or footer bands. |
| N3 | confirmed | Popovers and menus are borderless: depth comes from surface and shadow, never from a 1 px border; deviations are listed one by one. |
| N4 | proposed | Inputs inside dialogs whose surface equals the dialog surface get a darker surface plus a 1 px bottom edge with at least 3:1 contrast (WCAG 1.4.11). |
| S1 | proposed | No greyed-out navigation entries or tabs: without the right, the item is not rendered. |
| S2 | proposed | A destructive action always opens a dialog that names the concrete consequence. |
| S3 | proposed | Every empty state has an action (if the role may do it); every external-service error has "Try again". |
| S4 | proposed | A dialog title is a question with the concrete object; no explanatory sentence under it except the consequence sentence in a confirmation. |
| S5 | proposed | Every drag-and-drop sort has an alternative without dragging (up/down in a menu or arrow keys on the handle). |
| S6 | proposed | After save, delete or an error the focus never falls back to `body`. |
| S7 | proposed | A field has a visible label; a placeholder never replaces it. |
| S8 | proposed | Unsaved changes: tab switch, in-app navigation and context switch open a dialog "Unsaved changes" with "Cancel", "Save and leave", "Discard and leave". |
| S9 | proposed | No extra save buttons in cards, sections or single fields of a save-bar view, and no hint like "Changes are saved immediately". |
| S10 | confirmed | An optimistic update that fails rolls back and says so; where rolling back would lose input, the view offers Undo or "Try again" instead. |
| S11 | proposed | A spinner or skeleton appears only after `loading_delay_ms` (200 ms) and then stays at least `loading_min_ms` (400 ms). |

## How to apply

- **Planning (brief, board, fix pack):** the Agent checks the plan against these rules, names the rules it touches (`docs/ux-check.md`, "Rules touched") and lists every rule the plan breaks as a hint: rule, where, what differs, recommendation. All hints go to the human in one round.
- **The human decides** per hint: change the plan (the recommendation), or keep the deviation. A kept deviation gets a row under "Decided deviations" with the reason, so it is not raised again. Only the human's answer creates that row.
- **Review and acceptance:** deviations that slipped through are listed in the report with a recommendation. They never turn a unit into `needs-input` by themselves.
- **New pattern:** first add it as a rule (with the decision), then draw it, then build it.

## Decided deviations

One row per deviation the human decided to keep. `ux-check` marks a matching finding as decided and does not raise it again. A row without a date is ignored and reported. Scope is a view id, a path prefix (for `scan`), or either with a trailing `*`.

| ID | Rule | Scope | Reason | Decided |
|---|---|---|---|---|

## Decision log

Newest row last. Every rule appears in at least one row.

| Date | Decision | Rules |
|---|---|---|
| 2026-12-07 | Template v1, information amount and levels | U1–U9 |
| 2026-12-07 | Template v1, same action looks the same, sits in the same place, behaves the same | K1–K11 |
| 2026-12-07 | Template v1, proposed: resting edge for inputs in dialogs | N4 |
| 2026-12-08 | Confirmed by the owner: hide instead of grey out (with the allowed cases listed in N1, "add" at its limit is hidden, "publish" without content stays visible with a hint), one modal pattern, borderless popovers | N1–N3 |
| 2026-12-07 | Template v1, proposed: states, labels, focus and unsaved-changes patterns | S1–S9 |
| 2026-12-09 | Confirmed by the owner: a failed optimistic update rolls back visibly or offers Undo or "Try again" | S10 |
| 2026-12-09 | Proposed: delay and minimum display time of loading indicators, values in Parameters | S11 |

## Maintenance

- Change a rule only by the owner's decision. Same commit: rule text, decision log row, pattern catalogue, design file. When a Parameters value changes, change the number in the rule text too.
- `node scripts/ux-check.mjs rules` is the guard: it fails when this file loses its structure. Rule text itself is not tested; its log row is.
- Concrete values are project defaults, not universal truths: adjust the Parameters table to the product and log it.
