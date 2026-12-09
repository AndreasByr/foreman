# Fix pack 2026-12-09-self-install

Summary: 2 of 2 points done, 0 analyses, 0 blocked. Review verdict: pass.

| # | Title | Type | Result | Cause | Commit | Test |
|---|---|---|---|---|---|---|
| F1 | Root copies of improvement-review files | fix | done | The module was switched on for this repo, but only `template/` held its files, so the routine's step 0 found no script. | f184bc7 | `node scripts/improvement-review-due.mjs` prints `DUE run=1 full-sweep=yes`, exit 0 |
| F2 | Test: root copies equal template | fix | done | Nothing checked that root copies match `template/`. | b1d72e0 | `bash scripts/test-self-install.sh`: red at b1d72e0 (exit 1), green at f184bc7 (exit 0); changed copy gives exit 1 |

Decision: root copies plus identity test, not template paths in the routine prompt. Reason: every installed project runs `scripts/...` and `docs/routines/...`, so the repo uses the same paths as its users, and the test stops drift.

Rework R1: `docs/ux-rules.md` is project-owned, so it stays as a copy but is not forced equal by the test.

Final run: `bash scripts/test-all.sh`, exit 0, on the final commit. No build exists in this repo.

Outside the repo: the scheduled task prompt still uses `template/` paths (PR 59). Both paths work now; switching it to `scripts/` is optional.

Re-test by the human: none that a local run cannot prove.

Learned: when the wrapper exits 5 and a task needs a `verify`, a stub file as red anchor is still needed (exit 1, not 2).
