Status: uat-ready · since 2026-12-10T20:40Z · merged to dev (PR #67), UAT open
Target: dev
Branch: batch/dev
PR: #67 (merged to dev, 82675b1)
Next: real run of the board check in a project with boards (UAT 1), then release 0.2.13 on the next release day after the human's go
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-10-board-evidence

Start commit: 1cd64ab

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | design-first steps 2 to 4 | done | `bash scripts/test-all.sh` | n/a (text) | pack commit |
| F2 | fix | foreman-fix UI section | done | `bash scripts/test-all.sh` | n/a (text) | pack commit |
| F3 | fix | foreman-ux-ui Board check | done | `bash scripts/test-ux-ui-skill.sh` | n/a (text) | pack commit |
| F4 | fix | check script, test, CI step, rule 9 | done | `node template/scripts/test-design-board-check.mjs` | red: script missing; one failing run during build fixed in the same change | pack commit |
| F5 | fix | planning gate in milestone, fixpack, dispatch-run | done | `node scripts/measure-reads.mjs`, `python3 scripts/test-rules.py` | n/a (text) | pack commit |
| F6 | fix | learning note | done | `bash scripts/test-all.sh` | n/a (text) | pack commit |

F1 to F3 and F5 to F6 are text changes; F4 is the code with its test. One commit for the pack, shared cause.

## Review

Round 1 (validation, subagent after wrapper exit 5): F1, F2, F3, F5, F6 pass; F4 needs-remediation (1 high, 5 medium, 7 low). Rework R1 fixed the high and all medium findings with tests.
Round 2: needs-attention, 1 medium (`border: 0.5px`), fixed with a test. Open low findings are in the report.

## Inherited red

None known.

## Log

- 2026-12-10T19:02Z · plan · order stored, evidence folder name and baseline file name follow the human's wording and are configurable (`evidenceDir`, `baselineFile`)
- 2026-12-10T19:30Z · F1 to F6 implemented, `node template/scripts/test-design-board-check.mjs` 13/13
- 2026-12-10T20:25Z · final run `bash scripts/test-all.sh` exit 0 at df0e9c9; reviews round 1 and 2, rework done
- 2026-12-11T07:40Z · UAT answers: run the check in a project with real boards before release; keep folder and baseline file names; German copy of the skill in the skills repo is a separate order; release 0.2.13 on Monday 2026-12-14 after the human's go
