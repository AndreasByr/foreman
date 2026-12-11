Status: needs-input · since 2026-12-11T09:05Z · F2 done and reviewed, F1 waits for owner decision
Target: dev
Branch: claude/project-thread-6mwom8
PR: #68 (merged to dev, 06f37ed)
Next: owner decides F1 (decision card); UAT list for F2
Batch-branch: claude/project-thread-6mwom8
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-11-skill-pair-guard

Start commit: 33920a4

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | disable-model-invocation for release, deploy, update | blocked | decision card | - | - |
| F2 | fix | guard for duplicated skill pairs | done | `bash scripts/test-skill-pairs.sh` | red 4172f1c (exit 1) → green dc63acd (exit 0) | dc63acd |

## Review

Round 1 (validation, subagent after wrapper exit 5): F2 pass, 3 low (only SKILL.md drift in the negative case; files or skills present on one side only are not flagged). Low findings stay open, listed in the report.

## Inherited red

None known.

## Open question

F1: the flag also stops threads and the coordinator from loading the three skills via the Skill tool. Recommendation: leave F1 out (the push guard already protects main).
**Cause:** open-decision · F1 changes how threads load release and deploy, owner decides.

## Log

- 08:41Z · plan · order stored
- 09:05Z · F2 done · wrapper exit 5, handed to subagent; `bash scripts/test-all.sh` exit 0 at dc63acd · dc63acd
- 09:00Z · PR #68 merged to dev (06f37ed), CI green at d59143a
