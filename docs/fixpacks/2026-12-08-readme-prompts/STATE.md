Status: awaiting-uat · since 2026-12-08T09:50Z · PR 54 merged to dev, UAT with the human
Target: dev
Branch: batch/dev
PR: 54 (merged)
Next: UAT by the human; release only on order
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-08-readme-prompts

Start commit: 7028e27

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | README: built for project chat plus threads | done | `bash scripts/test-readme.sh`, `bash scripts/test-update-docs.sh` | docs-only, no behavior change; `install.sh --update` mention in README kept (test-update-docs was red until restored) | see log |
| F2 | fix | Two copy-paste prompts with GitHub links | done | manual read, UAT | docs-only | see log |
| F3 | fix | Install steps to docs/agent-install.md | done | `bash scripts/test-all.sh` exit 0 | docs-only | see log |

## Review

Docs-only change; the `validation` worker was not run (no code). Human UAT covers wording.

## Inherited red

None.

## Log

- 2026-12-08T09:35Z · test-all.sh · exit 0 · 7028e27 + working tree
- 2026-12-08T09:50Z · PR 54 CI green, merged to dev (455331d)
- 2026-12-08T09:45Z · R1: plugin install not possible, agent says so and gives the human the steps (README prompts, agent-install step 1) · PR 55
