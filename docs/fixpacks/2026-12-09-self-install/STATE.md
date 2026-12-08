Status: uat-ready · since 2026-12-08T13:30Z · PR #60 merged to dev
Target: dev
Branch: batch/dev
PR: #60 (merged to dev)
Next: human UAT; release 0.2.12 on Friday 2026-12-11
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-09-self-install

Start commit: d4ac636

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F2 | fix | Test: root copies equal template (V20) | done | bash scripts/test-self-install.sh | red b1d72e0 (exit 1, root file missing) → green f184bc7 (exit 0) | b1d72e0 |
| F1 | fix | Root copies of improvement-review files (V03) | done | node scripts/improvement-review-due.mjs → DUE run=1 (exit 0) | green f184bc7 | f184bc7 |

F2 goes first: the test must be red before F1 makes it green.

Decision (copies, not template paths): root copies with an identity test, like `check-config.sh`. Reason: every installed project runs `scripts/…` and `docs/routines/…`, so the repo should use the same paths its users get; the test removes the double upkeep risk.

## Review

Validation (subagent, haiku/sonnet path because wrapper exit 5): F1 pass, F2 pass, scope pass. Info finding: docs/ux-rules.md is project-owned, so the identity test no longer lists it (R1, copy stays). Final run: `bash scripts/test-all.sh` exit 0.

## Inherited red

## Log

- 2026-12-08 · plan · ORDER and STATE written
- 2026-12-08 · F2 red b1d72e0 · F1 green f184bc7 · review pass · R1 ux-rules.md out of the identity test · test-all exit 0
