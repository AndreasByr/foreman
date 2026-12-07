# Milestone brief template

File: `docs/milestones/Mnnn/Mnnn-CONTEXT.md`. Write the sections in this order. Skip a section's body only where it says so.

```markdown
# Milestone Mnnn: <title>

**Project:** {{PROJECT_NAME}}
**Roadmap:** <roadmap file> · **Track:** <name> · **Parallel to:** <milestones running at the same time>

## Start approval
<Only if the predecessors' status in the roadmap is not updated yet: "Blocked by: ... UAT approved by the human on <date>".>

## Goal
<2 to 4 sentences: what can be done after this milestone that could not before.>

## Starting point
<Stack, repo state, what predecessors in the track delivered. Only what the Agent needs.>

## Capabilities
1. <vertical, demonstrable, from the user's view>
2. ...

## Dependencies and order
<Only real technical dependencies. Otherwise: no fixed order.>

## Parallel milestones
<Which milestones run on their own batch branches at the same time and which shared files (schema, migrations, translations, navigation, permissions) both touch. Rule: shared files are only extended, never renamed or reordered.>

## Surface
<Approved design boards with name and approval date. Rule: no UI without an approved board; a strong deviation is `needs-input`. "No UI" if none. With `ux.enabled`: a line `UX rules: <ids touched> | none, <reason>` and the planning hints with the human's decision (`docs/ux-check.md`).>

## Coverage
<One row per surface part of each capability. Capability = number from "Capabilities". A row "Entry" per capability is mandatory (where and how per role: sidebar, card, menu, direct link). Further rows: each screen, step, tab, dialog and confirmation, state (empty, loading, error, no permission, not found), widths. Source is exactly one of: `<Board> › <frame or element>`, `existing: <route or component> @ <commit>`, `no surface`, `missing` (stops the handoff). No UI: only entry rows with `no surface`, plus the section "Visibility".>

| Capability | Part | Width/State | Source |
|---|---|---|---|
| 1 | Entry: <where, which role> | 1280 | <Board> › <frame> |
| 1 | Screen <name> | 1280, 1024, 390, 320 | <Board> › <frame> |

## Click targets
<Only with boards. Every clickable element of each named board with its target: another frame, an existing screen, or "not in this milestone: <reason>" (then the element is not on the built page).>

| Board | Element | Target |
|---|---|---|

## Visibility
<Only for "No UI": what a user sees when the feature is on (sidebar entry, card, nothing), so no 404 appears unplanned.>

## Accessibility
<Only if required: standard, version and level, e.g. WCAG 2.2 AA. Applies to every page and dialog of this milestone. Criterion: no violations of that level; an automated accessibility check runs in verification. Otherwise: "not required".>

## Role review findings
<Report name from briefing mode. Findings taken over from the existing product as items with the target behaviour. The risk preview is part of the success criteria.>

## Binding documents
<Requirements, roadmap, design file, design reference, skills the Agent must read for UI and text. Read before working in that area, do not change. Conflict order: requirements > design file > roadmap > brief. A missing design token: report it, do not invent it.>

## Fixed decisions
<Not negotiable, each with a short reason. No open assumptions: no "open", "build like this until answered", "confirmation pending".>

## Data and interfaces
<Affected models, external APIs, variable names without values.>

## Out of scope
<Anti-goals and areas that stay untouched.>

## Success criteria
<One testable sentence per capability: a user can do X and sees Y. With UI, mandatory: "Screenshots at 1280, 1024, 390 and 320 px match the frames of the coverage table, with no line break problem and no overflow.">

## Verification
Commands that must be green: `node scripts/brief-check.mjs docs/milestones/Mnnn/Mnnn-CONTEXT.md` (before handoff), <the project's test, typecheck, lint, build commands, one per line, no pipes>
Human only (UAT): <only what needs a second real account, real hardware or a product decision; everything the Agent can test is proven in the cloud pretest. If accessibility is required: one pass with keyboard only and one with a screen reader>

## Wiki
<Only if `wiki.enabled` is true in `.foreman.json`; otherwise leave the section out. Todo: "Check whether the wiki needs an update". The result goes into STATE.md as the `Wiki:` header line (pages affected or "no change"), required in every status except `done` when the gate runs with `--unit`; without `--unit` only a warning appears for closing statuses.>

## Risks
<Known pitfalls, fragile spots.>
```

Never include: open assumptions, a task list, a file list as build plan, implementation details, time estimates, secrets, deploy steps, browser verification by the Agent.
