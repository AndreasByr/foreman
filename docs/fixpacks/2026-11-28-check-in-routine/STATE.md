Status: uat-ready · since 2026-11-28T15:35Z · merged to dev, waiting for UAT
Target: dev
Branch: claude/project-thread-x9a97d
PR: #44 (merged to dev 88a4643)
Next: UAT by the human; release only on go
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-11-28-check-in-routine

Start commit: 5fb5e41

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | Optional check-in routine in setup (D6, reference) | done | python3 scripts/test-setup-catalog.py | rc=1 on 5fb5e41 → rc=0 on final commit | see git log |
| F2 | fix | Block v7 check-in rule | done | bash scripts/test-project-block.sh | rc=1 on 5fb5e41 → rc=0 on final commit | see git log |
