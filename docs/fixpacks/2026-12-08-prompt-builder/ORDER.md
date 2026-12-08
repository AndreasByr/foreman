Target: dev
Milestone: -
Batch-branch: claude/project-thread-qj48ki
Urgent: no
Fix-pack: 2026-12-08-prompt-builder
Mode: manual (project thread)

A static page for GitHub Pages: explains foreman briefly and builds one prompt from eleven click questions, so the project agent starts without setup questions. Board: `docs/design-reference/prompt-builder/` (Main, Result, Mobile), approved on 2026-12-08.

## F1 Fix: prompt logic as a module with tests

Problem: none yet; the board holds the logic inline.
Expected: `site/prompt.js` (ES module, no dependencies) exports the questions and `buildPrompt(answers, fields)`. Same questions, options, recommended options and prompt lines as the board. Unanswered values read `open`. Quick hides tracker and release and ends with `foreman-quick`. Path B uses the README wording for an existing project. The prompt links the repo and `docs/agent-install.md` and tells the agent to hand the install steps to the human when it cannot install the plugin.
Board: prompt-builder, approved on 2026-12-08
Acceptance: `node scripts/test-prompt-builder.mjs` red on the stub, green after.

## F2 Fix: the page

Expected: `site/index.html`, `site/style.css`, `site/app.js` build the board's page with plain HTML, CSS and JS. Tokens at `:root` only; no borders, no ghost buttons; Inter and Space Grotesk, self-hosted; mono only for machine text (prompt, rounds list); palette onyx black #080F0F (60), stormy teal (30), tea green (10). Native radios styled per board, skip link, focus moves to the step heading on step change, Back hidden on step 1, live status line for copy, copy failure message. Works without a build step.
Board: prompt-builder, approved on 2026-12-08
Acceptance: the static checks in `scripts/test-prompt-builder.mjs` (tokens, no borders, no `transition: all`, reduced motion, lang) plus a rendered check at 320, 390, 1024 and 1280 px with axe (WCAG 2.2 AA) and no horizontal overflow.

## F3 Fix: Pages workflow, off until the human's go

Expected: `.github/workflows/pages.yml` publishes `site/` to GitHub Pages, started only by hand (`workflow_dispatch`). Nothing is enabled in the repository settings.
Board: no interface
Acceptance: the workflow file parses and has no push trigger (checked in the same test).
