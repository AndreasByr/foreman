Fix pack for foreman: brief-check does not find `.dc.html` boards and ignores canvas approvals

Found 2026-12-07 in a reference project (foreman 0.2.9), first real brief run.

F1 Fix: `scripts/brief-check.mjs` `findBoard()` uses `basename(f, extname(f))`, so `V3Files.dc.html` becomes `V3Files.dc` and never matches board `V3Files`. Strip a `.dc` suffix as well (boards from the design canvas are `.dc.html`). Test in `scripts/test-brief-check.mjs`: a board `X.dc.html` is found; red before, green after.

F2 Fix: approval is only read from the board file. Projects that use the design canvas record approval in `canvas.json` next to the boards (`"<file>.dc.html": { "title": "... · freigegeben am 06.12.2026" }`). Accept that title as approval too (same phrases as today: "approved on" / "freigegeben am"). Test: approval only in canvas.json passes; no approval anywhere still gives `board-approval`.

F3 Improve: `classify()` should strip backticks around board names and accept `no surface (<note>)` / `keine Oberfläche (<note>)` with a trailing note (the briefs there wrote both; the check rejected them as `source-invalid`).

Changelog: Fixed, plus an Upgrade line that the change replaces `scripts/brief-check.mjs` and its test.
