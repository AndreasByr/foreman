# Fix pack 2026-12-09-ux-ui-skill

Summary: 2 of 2 fixes done, 1 analysis, 0 blocked. Review verdict: pass (round 2).

| # | Title | Type | Result | Cause | Commit | Test |
|---|---|---|---|---|---|---|
| F1 | Review of the handed-in UI polish skill | analysis | done | see below | d8ee8bf | n/a |
| F2 | Plugin skill `foreman-ux-ui` | fix | done | UX rules and UI details had no common home; projects without `ux.enabled` had neither. | 45e2bc6, 48f7b95, a9c643a | `bash scripts/test-ux-ui-skill.sh`: red at 1fb0d3c (exit 1), green at 45e2bc6 (exit 0) |
| F3 | Wire the skill in | fix | done | No list named the skill. | 45e2bc6 | `bash scripts/test-all.sh`, exit 0 at a9c643a |

## F1 Analysis

The handed-in text was about 60 % a restatement of the third-party skill `better-ui` and 40 % new material.

- Contradictions: it calls its values exact and then gives nine spans; it sets a 12 % black border on an input and demands 3:1 in the next sentence (12 % black on white is 1.3:1, 3:1 needs about 45 %); its 1 px shadow ring breaks N3; its report ends with a blocking verdict although the UX rules are hints; it claims a visual focus but rules behaviour that collides with N1, S2, S3 and K4.
- False precision: brand values (one hue, two hex colors, one accent) written as rules; a hue-interpolation hint that names the default; an unproven hex value for a gradient middle.
- Decision: keep what is new (transparent borders with a contrast rule, dark surfaces, OKLCH ramps and gradients, viewport units and safe areas, scroll fade, multiply, browser chrome, loading delay). Restate the basics of surfaces, icons and motion in one line each, so the skill works without other skills. Drop brand values, the blocking verdict and the source list. Every number is a default the project fixes in `docs/design.md`.

## F2, F3

Roles: session (plan, skill text, acceptance), `execution_simple` for the test script and `validation` twice. The wrapper exited 5 (workers not logged in), so the task files went to subagents of the session with the role's model, as `foreman-delegation` allows.

Review round 1: needs-attention, 3 medium (the hint exception acted as a gate, D14 against its recipes, D15 against D17) and 10 low. Rework 48f7b95. Round 2: pass, 6 low; 4 fixed in a9c643a, 2 left open (version of the max inset variable not named; D20 leaves the `max()` pattern to the recipe).

After a question of the human, D19 and D20 say how safe areas behave per browser: one CSS for all, the bottom inset changes while scrolling in Chrome on Android, test on iOS Safari and Chrome on Android. Checked against Chrome's edge-to-edge guide.

Final run: `bash scripts/test-all.sh`, exit 0, at a9c643a. No build exists in this repo.

Changelog: New, "One skill for UX and UI basics: `foreman-ux-ui`".

Re-test by the human: read the skill once and say whether a default should differ; candidates for new UX rules that only the owner can add: optimistic updates roll back or offer undo, loading delay as a Parameters value.

Learned: a bundled copy of a template file needs a `cmp` test in the same commit, otherwise the two drift.
