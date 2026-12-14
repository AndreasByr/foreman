# Fix pack 2026-12-10-board-evidence

Summary: 6 of 6 fixes done, 0 analyses, 0 blocked. Review verdict: pass after rework (round 2 had one medium finding, fixed, see below).

| # | Title | Type | Result | Cause | Commit | Test |
|---|---|---|---|---|---|---|
| F1 | design-first steps 2 to 4 | fix | done | The step only said "follow the project's design rules"; nothing asked for proof per element. | pack commit | `bash scripts/test-all.sh` |
| F2 | foreman-fix UI section | fix | done | Same gap for fix points with a board. | pack commit | `bash scripts/test-all.sh` |
| F3 | foreman-ux-ui "Board check" | fix | done | The mechanical rules had no home in the skill. | pack commit | `bash scripts/test-ux-ui-skill.sh` |
| F4 | check script, test, CI step, rule 9 | fix | done | No mechanical check of boards before they are shown. | pack commit | `node template/scripts/test-design-board-check.mjs`, 20 cases |
| F5 | planning gate | fix | done | Planning checked the board file, not its evidence. | pack commit | `python3 scripts/test-rules.py`, `node scripts/measure-reads.mjs` |
| F6 | learning note | fix | done | - | pack commit | note present in `docs/learnings.md` |

## Decisions

- Folder `docs/design-reference/belege/` and baseline file `board-check-bestand.json` follow the human's wording. Both are configurable (`design.boardRules.evidenceDir`, `baselineFile`). Open question to the human: keep the German names or switch the default to English (`evidence/`, `board-check-baseline.json`).
- Without a `design.boardRules` block the script checks nothing and exits 0, so projects with existing boards are not broken by the update. The evidence gate starts with the block.
- Read amount: CLAUDE.md rule 9 and the planning gate cost bytes in all work runs; they were paid for by shortening wording in `CLAUDE.md`, `foreman-dispatch-run` and `foreman-milestone`. `node scripts/measure-reads.mjs`: milestone -97 B, fix pack -7 B, batch -125 B against the 0.2.1 baseline.

## Review

Wrapper exit 5 (workers not logged in), so the task went to a subagent (Opus, read only), as `foreman-delegation` allows.
Round 1: F1, F2, F3, F5, F6 pass; F4 needs-remediation: 1 high (evidence gate ran without `design.boardRules`), 5 medium (stray file `.claude/skills/SKILL.md`, substring selector matching, nested badge markup and single-quoted attributes, `var()` radius tokens, `--write-baseline` exempting boards without evidence), 7 low. Rework fixed the high and all medium findings and two low ones (accent prefix, board name boundary), with a test for each.
Round 2: needs-attention, 1 medium (`border: 0.5px` counted as no border), fixed with a test; low findings left open: `@keyframes` steps and HTML comments are scanned, per-corner radius properties and Tailwind `rounded-*` classes other than `rounded-full` are not checked, `var()` name heuristic can over-match, evidence files are never baselined, boards in subfolders are not read.

## Final run

`bash scripts/test-all.sh` (exit code and SHA in `STATE.md`). No build exists in this repo.

## Re-test by the human

- Run the script in a project with real boards: `node scripts/design-board-check.mjs --write-baseline`, then without the flag. Only a real project shows whether the rule keys fit its boards.
- Decide the folder and baseline file names (see Decisions).

Changelog: New, "Boards need evidence, and a script checks them" (Unreleased).

Learned: a rule check that is on by default breaks every project that updates; gate it on its config block. Byte budgets of the read amount decide how much text a rule may add: plan the trim before the text.
