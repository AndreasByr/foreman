Status: fixpack · since 2026-12-08T13:00Z · plan written
Target: dev
Branch: batch/dev
PR: -
Next: F2 test red, then F1 copies, then validation
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-09-self-install

Start commit: d4ac636

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F2 | fix | Test: root copies equal template (V20) | open | bash scripts/test-self-install.sh | - | - |
| F1 | fix | Root copies of improvement-review files (V03) | open | node scripts/improvement-review-due.mjs; bash scripts/test-self-install.sh | - | - |

F2 goes first: the test must be red before F1 makes it green.

Decision (copies, not template paths): root copies with an identity test, like `check-config.sh`. Reason: every installed project runs `scripts/…` and `docs/routines/…`, so the repo should use the same paths its users get; the test removes the double upkeep risk.

## Review

## Inherited red

## Log

- 2026-12-08 · plan · ORDER and STATE written
