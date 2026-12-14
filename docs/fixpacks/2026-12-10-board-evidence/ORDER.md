Target: dev
Milestone: -
Batch-branch: batch/dev
Urgent: no
Mode: thread
Fix-pack: 2026-12-10-board-evidence
Version: Unreleased (patch)
Tracker: none

Source: a finding from a project that uses foreman. Boards for a new page were drawn from memory and broke the project's design file (a dot in a status badge, a round marker on a line where only avatars and radio buttons may be round). The human approved the boards without noticing; nothing asked for proof per element and nothing checked mechanically.

Decision of the human (2026-12-10): never design a new element from memory; check every new element against the design rules, give the reason and an evidence entry, and compare it with the design skills installed in the project; a board approval alone is not enough, the evidence belongs to it; build it in as a rule and secure it with a check script plus a test in CI.

## F1 Fix: design-first steps 2 to 4

`foreman-brief/references/design-first.md`. Step 2 "Build from approved parts" (copy markup from approved boards and base components; one evidence row per new element: element, source, script result, skill check, one-sentence reason). Step 3: the check script runs over the new boards before they are shown; 0 findings or each deviation is a question; the question names the result and links the evidence file; no evidence, no approval question. Step 4: the evidence file goes with the boards to the batch branch (`docs/design-reference/belege/<YYYY-MM-DD>-<topic>.md`).
Board: no interface
Acceptance: the three steps read as above; `bash scripts/test-all.sh` green.

## F2 Fix: foreman-fix

Same steps for fix points with a board.
Board: no interface
Acceptance: `foreman-fix` UI section names check, evidence file and the rule "no evidence, no approval question".

## F3 Fix: foreman-ux-ui "Board check"

Section with the mechanical rules the script checks; project rules in `docs/design.md` win.
Board: no interface
Acceptance: `bash scripts/test-ux-ui-skill.sh` green (size limit 12000 B).

## F4 Fix: template check script and test

`template/scripts/design-board-check.mjs`: generic, rules from `design.boardRules` in `.foreman.json` (round elements, radius, borders on surfaces, accent token and allowed places, dots in badges); baseline file for old boards, every new finding is an error; evidence gate (every board after the cut-off date is named in an evidence file). Test `template/scripts/test-design-board-check.mjs`, run in `scripts/test-all.sh` and in the CI template. `template/CLAUDE.md` rule 9 names the evidence file.
Board: no interface
Acceptance: test red before the script exists, green after.

## F5 Fix: planning gate

`foreman-milestone`, `foreman-fixpack`, `foreman-dispatch-run`: the board check at planning verifies each named board has evidence; missing: `needs-input` with "Evidence missing for <board>".
Board: no interface
Acceptance: `node scripts/measure-reads.mjs` stays at or below the 0.2.1 baseline; `python3 scripts/test-rules.py` green.

## F6 Fix: learning note

`docs/learnings.md`: boards drawn from memory break project rules; copy approved parts, check, document evidence.
Board: no interface
Acceptance: note present.
