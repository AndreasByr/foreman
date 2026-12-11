Status: fixpack · since 2026-12-11T08:41Z · F2 in progress, F1 waits for owner decision
Target: dev
Branch: claude/project-thread-6mwom8
PR: -
Next: F2 test, then F1 per decision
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
| F2 | fix | guard for duplicated skill pairs | in progress | `bash scripts/test-skill-pairs.sh` | - | - |

## Review

Not yet.

## Inherited red

None known.

## Open question

F1: the flag also stops threads and the coordinator from loading the three skills via the Skill tool. Recommendation: leave F1 out (the push guard already protects main).
**Cause:** open-decision · F1 changes how threads load release and deploy, owner decides.

## Log

- 08:41Z · plan · order stored
