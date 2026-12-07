#!/usr/bin/env node
// Tests for brief-check.mjs. Run: node scripts/test-brief-check.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkBrief } from "./brief-check.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const queue = [];
const t = (name, fn) => queue.push([name, fn]);

const BOARD = "<!doctype html><html><head><title>Import wizard · Schritt 2 von 3 · freigegeben am 2026-12-01</title></head><body><h1>Step 2 mapping</h1></body></html>\n";
const COVER_HEAD = "| Capability | Part | Width/State | Source |";
const CLICK_HEAD = "| Board | Element | Target |";
const table = (head, rows) =>
  [head, `|${" --- |".repeat(head.split("|").length - 2)}`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

const GREEN = {
  capabilities: ["Import a CSV file", "Map the columns"],
  surface: "Board: import-wizard",
  coverage: [
    ["1", "Entry", "1280", "import-wizard › Step 2 mapping"],
    ["1", "Layout", "1024, 390, 320", "import-wizard › Step 2 mapping"],
    ["2", "Entry", "1280", "import-wizard › Step 2 mapping"],
  ],
  clicks: [["import-wizard", "Next button", "Step 2 mapping"]],
  decisions: ["- CSV only, comma separated."],
  success: ["- The mapping works at 1280, 1024, 390 and 320 px."],
};

/** Builds a brief. null omits a section; visibility is omitted unless given. */
function brief(over = {}) {
  const d = { ...GREEN, ...over };
  const out = ["# Import brief", ""];
  const sec = (h, body) => {
    if (body !== null && body !== undefined) out.push(`## ${h}`, "", body, "");
  };
  sec("Capabilities", d.capabilities.map((c, i) => `${i + 1}. ${c}`).join("\n"));
  sec("Surface", d.surface ?? null);
  sec("Coverage", d.coverage === null ? null : table(COVER_HEAD, d.coverage));
  sec("Click targets", d.clicks === null ? null : table(CLICK_HEAD, d.clicks));
  sec("Visibility", d.visibility ?? null);
  sec("Fixed decisions", d.decisions.join("\n"));
  sec("Success criteria", d.success.join("\n"));
  return out.join("\n");
}

const GERMAN = [
  "# Import", "",
  "## Fähigkeiten", "", "1. CSV-Datei importieren", "",
  "## Oberfläche", "", "Tafel: import-wizard", "",
  "## Abdeckung", "",
  "| Fähigkeit | Teil | Breite/Zustand | Quelle |", "|---|---|---|---|",
  "| 1 | Einstieg | 1280, 1024, 390, 320 | import-wizard › Step 2 mapping |", "",
  "## Klickziele", "", "| Tafel | Element | Ziel |", "|---|---|---|", "| import-wizard | Weiter | Step 2 mapping |", "",
  "## Feste Entscheidungen", "", "- Nur CSV.", "",
  "## Erfolgskriterien", "", "- Läuft bei 1280, 1024, 390 und 320 px.", "",
].join("\n");

function put(dir, rel, body) {
  const p = join(dir, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, body);
  return p;
}

/** Temp project: docs/design-reference/<boardFile> plus brief.md. Cleaned up in finally. */
function project({ text = brief(), board = BOARD, boardFile = "import-wizard.html", files = {} } = {}, fn) {
  const dir = mkdtempSync(join(tmpdir(), "brief-check-"));
  try {
    if (board !== null) put(dir, `docs/design-reference/${boardFile}`, board);
    for (const [rel, body] of Object.entries(files)) put(dir, rel, body);
    const briefPath = put(dir, "brief.md", text);
    return fn({ dir, briefPath });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const run = (c, extraPatterns) => checkBrief(c.briefPath, { root: c.dir, extraPatterns });
const cli = (cwd, ...args) => spawnSync("node", [join(HERE, "brief-check.mjs"), ...args], { cwd, encoding: "utf8" });
const out = (r) => r.stdout + r.stderr;
const expectRule = (r, rule) =>
  assert.ok(!r.ok && r.errors.some((e) => e.rule === rule), `expected [${rule}], got ${JSON.stringify(r.errors)}`);
const expectGreen = (r) => {
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.errors, []);
};
const ruleCount = (r, rule) => r.errors.filter((e) => e.rule === rule).length;
/** CLI exits 1 and prints an ERROR line with the rule id. */
const cliRed = (c, rule) => {
  const r = cli(c.dir, c.briefPath, "--root", c.dir);
  assert.equal(r.status, 1, out(r));
  assert.match(out(r), new RegExp(`^brief-check: ERROR .*\\[${rule}\\]`, "m"));
};

// Coverage with a second capability's entry row replaced by the given source.
const sourceFor2 = (source) => brief({
  coverage: [
    ["1", "Entry", "1280", "import-wizard › Step 2 mapping"],
    ["1", "Layout", "1024, 390, 320", "import-wizard › Step 2 mapping"],
    ["2", "Entry", "1280", source],
  ],
});

t("green: minimal brief passes, counts 3 coverage rows, CLI prints ok and exits 0", () => project({ text: brief() }, (c) => {
  const r = run(c);
  expectGreen(r);
  assert.equal(r.rows, 3);
  const cr = cli(c.dir, c.briefPath, "--root", c.dir);
  assert.equal(cr.status, 0, out(cr));
  assert.match(cr.stdout, /brief-check: ok \(3 coverage rows\)/);
}));

t("green: German headings and header rows are accepted", () => project({ text: GERMAN }, (c) => {
  const r = run(c);
  expectGreen(r);
  assert.equal(r.rows, 1);
}));

t("no-coverage: missing or header-only coverage is red", () => {
  project({ text: brief({ coverage: null }) }, (c) => {
    expectRule(run(c), "no-coverage");
    cliRed(c, "no-coverage");
  });
  project({ text: brief({ coverage: [] }) }, (c) => expectRule(run(c), "no-coverage"));
});

t("no-entry: a numbered capability without an entry row is red", () => {
  project({
    text: brief({
      coverage: [
        ["1", "Entry", "1280", "import-wizard › Step 2 mapping"],
        ["1", "Layout", "1024, 390, 320", "import-wizard › Step 2 mapping"],
        ["2", "Layout", "1280, 1024, 390, 320", "import-wizard › Step 2 mapping"],
      ],
    }),
  }, (c) => {
    expectRule(run(c), "no-entry");
    cliRed(c, "no-entry");
  });
});

t("case: entry without source (menu removed)", () => project({
  text: sourceFor2("fehlt"),
}, (c) => expectRule(run(c), "source-missing")));

t("source-missing: missing, fehlt or empty source is red", () => {
  for (const source of ["missing", "fehlt", ""]) {
    project({ text: sourceFor2(source) }, (c) => expectRule(run(c), "source-missing"));
  }
});

t("source-invalid: a source outside the four forms is red", () => project({
  text: sourceFor2("see the board"),
}, (c) => expectRule(run(c), "source-invalid")));

t("source-commit: existing/bestehend without '@ <commit>' is red", () => {
  for (const source of ["existing: /import", "existing: /import @", "bestehend: /import @ "]) {
    project({ text: sourceFor2(source) }, (c) => expectRule(run(c), "source-commit"));
  }
});

t("source forms: the four valid forms are green", () => {
  for (const source of ["existing: /import @ 1a2b3c4", "Bestehend: /import @ 1a2b3c4", "no surface", "Keine Oberfläche"]) {
    project({ text: sourceFor2(source) }, (c) => expectGreen(run(c)));
  }
});

t("board-file: a board name with no file is red; a name contained in a file name matches", () => {
  project({
    text: brief({ coverage: [["1", "Entry", "1280 / 1024 / 390 / 320", "missing-board › Step 2 mapping"], ["2", "Entry", "1280", "import-wizard › Step 2 mapping"]] }),
  }, (c) => {
    expectRule(run(c), "board-file");
    cliRed(c, "board-file");
  });
  project({ text: brief(), boardFile: "import-wizard-v2.html" }, (c) => expectGreen(run(c)));
});

t("board-approval: a board without approval text is red; 'approved on' in any case is green", () => {
  project({ text: brief(), board: "<title>Import wizard</title><h1>Step 2 mapping</h1>" }, (c) => {
    expectRule(run(c), "board-approval");
    cliRed(c, "board-approval");
  });
  project({ text: brief(), board: "<title>Import wizard</title><h1>Step 2 mapping</h1><p>Approved On 2026-12-01</p>" }, (c) => expectGreen(run(c)));
});

t("board-frame: a frame missing from the board is red; '>' separator and case/space differences are green", () => {
  project({
    text: brief({ coverage: [["1", "Entry", "1280 / 1024 / 390 / 320", "import-wizard › Step 7 export"], ["2", "Entry", "1280", "import-wizard › Step 2 mapping"]] }),
  }, (c) => {
    expectRule(run(c), "board-frame");
    cliRed(c, "board-frame");
  });
  project({
    text: brief({ coverage: [["1", "Entry", "1280 / 1024 / 390 / 320", "import-wizard > step 2   MAPPING"], ["2", "Entry", "1280", "import-wizard > Step 2 mapping"]] }),
  }, (c) => expectGreen(run(c)));
});

t("case: board names three steps, draws one", () => project({
  text: brief({
    capabilities: ["Import a CSV file"],
    coverage: [
      ["1", "Entry", "1280 / 1024 / 390 / 320", "import-wizard › Step 1 upload"],
      ["1", "Step 2", "1280", "import-wizard › Step 2 mapping"],
      ["1", "Step 3", "1280", "import-wizard › Step 3 review"],
    ],
    clicks: [["import-wizard", "Next button", "Step 2 mapping"]],
  }),
}, (c) => {
  const r = run(c);
  assert.equal(ruleCount(r, "board-frame"), 2, JSON.stringify(r.errors));
  const msgs = r.errors.filter((e) => e.rule === "board-frame").map((e) => e.message).join("\n");
  assert.match(msgs, /Step 1 upload/);
  assert.match(msgs, /Step 3 review/);
  assert.doesNotMatch(msgs, /Step 2 mapping/);
}));

t("case: board draws one tab of many", () => project({
  board: "<!doctype html><title>Import wizard · freigegeben am 2026-12-01</title><nav>Classes</nav>",
  text: brief({
    capabilities: ["Manage the class tabs"],
    coverage: [
      ["1", "Entry", "1280 / 1024 / 390 / 320", "import-wizard › Classes"],
      ["1", "Tab", "1280", "import-wizard › Roles"],
      ["1", "Tab", "1280", "import-wizard › Groups"],
      ["1", "Tab", "1280", "import-wizard › Dialog create"],
    ],
    clicks: [["import-wizard", "Classes tab", "Classes"]],
  }),
}, (c) => {
  const r = run(c);
  assert.equal(ruleCount(r, "board-frame"), 3, JSON.stringify(r.errors));
  const msgs = r.errors.filter((e) => e.rule === "board-frame").map((e) => e.message).join("\n");
  assert.match(msgs, /Roles/);
  assert.match(msgs, /Groups/);
  assert.match(msgs, /Dialog create/);
  assert.doesNotMatch(msgs, /Classes/);
}));

t("board-frame: the same missing frame in two rows is reported once", () => project({
  text: brief({
    coverage: [
      ...GREEN.coverage,
      ["2", "Layout", "1280", "import-wizard › Step 9 missing"],
      ["1", "Layout", "390", "import-wizard › Step 9 missing"],
    ],
  }),
}, (c) => assert.equal(ruleCount(run(c), "board-frame"), 1)));

t("click-targets-missing: a board reference needs a click targets section; without board references none is needed", () => {
  project({ text: brief({ clicks: null }) }, (c) => {
    expectRule(run(c), "click-targets-missing");
    cliRed(c, "click-targets-missing");
  });
  project({
    text: brief({
      surface: "Existing screens",
      clicks: null,
      coverage: [
        ["1", "Entry", "1280 / 1024 / 390 / 320", "existing: /import @ 1a2b3c4"],
        ["2", "Entry", "1280", "existing: /map @ 1a2b3c4"],
      ],
    }),
  }, (c) => expectGreen(run(c)));
});

t("click-target: empty, missing or reasonless targets are red; reasons and free text are green", () => {
  project({
    text: brief({
      clicks: [
        ["import-wizard", "Next", ""],
        ["import-wizard", "Back", "missing"],
        ["import-wizard", "Export", "not in this milestone"],
        ["import-wizard", "Save", "not in this milestone:  "],
      ],
    }),
  }, (c) => {
    expectRule(run(c), "click-target");
    cliRed(c, "click-target");
  });
  project({
    text: brief({
      clicks: [
        ["import-wizard", "Export", "not in this milestone: needs the export from M005"],
        ["import-wizard", "Import", "Step 2 mapping"],
      ],
    }),
  }, (c) => expectGreen(run(c)));
  project({
    text: brief({ clicks: [["import-wizard", "Export", "nicht in diesem Milestone: wartet auf M005"]] }),
  }, (c) => expectGreen(run(c)));
});

const W3 = [
  ["1", "Entry", "1280 / 1024 / 390", "import-wizard › Step 2 mapping"],
  ["2", "Entry", "1280 / 1024 / 390", "import-wizard › Step 2 mapping"],
];

t("widths: a width missing from coverage and success criteria is red; success criteria count", () => {
  project({ text: brief({ coverage: W3, success: ["- Works on desktop and tablet."] }) }, (c) => {
    expectRule(run(c), "widths");
    cliRed(c, "widths");
  });
  project({ text: brief({ coverage: W3, success: ["- Works at 320 px."] }) }, (c) => expectGreen(run(c)));
});

t("forbidden: open decisions are red; the same words outside fixed decisions are green", () => {
  const bad = [
    "- Format: offen",
    "- Limit: TBD",
    "- Scope: bis zur Antwort des Kunden",
    "- Export: to be confirmed",
    "- Status: pending confirmation",
    "- Field: vorläufig festgelegt",
    "- Assumption: CSV only",
    "- Mapping: still open",
    "- Order: until confirmed",
    "- Value: unconfirmed",
  ];
  for (const line of bad) {
    project({ text: brief({ decisions: [line] }) }, (c) => expectRule(run(c), "forbidden"));
  }
  project({ text: brief({ decisions: [bad[0]], success: [...GREEN.success, "- Open question tracking is out of scope."] }) }, (c) => {
    const r = run(c);
    assert.equal(ruleCount(r, "forbidden"), 1, JSON.stringify(r.errors));
  });
  project({ text: brief({ success: [...GREEN.success, "- Open question tracking is out of scope."] }) }, (c) => expectGreen(run(c)));
});

t("forbidden: extraPatterns extend the built-in list case-insensitively", () => project({
  text: brief({ decisions: ["- Export as XLSX"] }),
}, (c) => {
  expectGreen(run(c));
  expectRule(run(c, ["export"]), "forbidden");
}));

const NO_UI = {
  capabilities: ["Run the nightly export"],
  surface: "**No UI**: this is a background job.",
  coverage: [["1", "Entry", "-", "no surface"]],
  clicks: null,
  visibility: "Users see one line in the export log per run.",
  success: ["- The export log lists every run."],
};

t("no-ui: a no-UI brief with no-surface entry rows and a visibility sentence is green", () => project({ text: brief(NO_UI) }, (c) => {
  expectGreen(run(c));
}));

t("no-ui-entry: a no-UI capability with a board or commit source is red", () => {
  project({ text: brief({ ...NO_UI, coverage: [["1", "Entry", "-", "existing: /export @ 1a2b3c4"]] }) }, (c) => {
    expectRule(run(c), "no-ui-entry");
    cliRed(c, "no-ui-entry");
  });
});

t("source-invalid applies to no-UI rows too", () => project({
  text: brief({ ...NO_UI, coverage: [["1", "Entry", "-", "see the log"]] }),
}, (c) => expectRule(run(c), "source-invalid")));

t("no-ui-visibility: a missing or empty visibility section is red", () => {
  project({ text: brief({ ...NO_UI, visibility: null }) }, (c) => {
    expectRule(run(c), "no-ui-visibility");
    cliRed(c, "no-ui-visibility");
  });
  project({ text: brief({ ...NO_UI, visibility: "" }) }, (c) => expectRule(run(c), "no-ui-visibility"));
});

t("no-ui: German 'Keine Oberfläche' surface is green", () => project({
  text: brief({
    ...NO_UI,
    surface: "Keine Oberfläche",
    coverage: [["1", "Einstieg", "-", "keine Oberfläche"]],
  }),
}, (c) => expectGreen(run(c))));

t("CLI usage errors exit 2 with a brief-check: prefix", () => project({ text: brief() }, (c) => {
  const cases = [
    [join(c.dir, "nope.md")],
    [c.briefPath, "--bogus"],
    [c.briefPath, "--patterns"],
    [c.briefPath, "--root"],
    [c.briefPath, "--patterns", join(c.dir, "missing.txt")],
  ];
  for (const args of cases) {
    const r = cli(c.dir, ...args);
    assert.equal(r.status, 2, `${args.join(" ")}: ${out(r)}`);
    assert.ok(r.stderr.startsWith("brief-check:"), r.stderr);
  }
}));

t("CLI: --patterns file extends the forbidden list", () => project({
  text: brief({ decisions: ["- Export as XLSX"] }),
  files: { "patterns.txt": "# custom\n\nexport\n" },
}, (c) => {
  const red = cli(c.dir, c.briefPath, "--root", c.dir, "--patterns", join(c.dir, "patterns.txt"));
  assert.equal(red.status, 1, out(red));
  assert.match(out(red), /^brief-check: ERROR .*\[forbidden\]/m);
  const green = cli(c.dir, c.briefPath, "--root", c.dir);
  assert.equal(green.status, 0, out(green));
}));

t("CLI: --root is honoured", () => project({ text: brief() }, (c) => {
  const other = mkdtempSync(join(tmpdir(), "brief-check-cwd-"));
  try {
    const ok = cli(other, c.briefPath, "--root", c.dir);
    assert.equal(ok.status, 0, out(ok));
    const bad = cli(other, c.briefPath);
    assert.equal(bad.status, 1, out(bad));
    assert.match(out(bad), /\[board-file\]/);
  } finally {
    rmSync(other, { recursive: true, force: true });
  }
}));

t("escaped pipe: a source with \\| stays in its cell and is valid", () => project({
  text: sourceFor2("existing: /a?x=1\\|2 @ abc"),
}, (c) => expectGreen(run(c))));

t("headings: alias prefix at ## or ### level counts", () => {
  const base = brief();
  project({ text: base.replace("## Coverage", "## Coverage (Abdeckung)") }, (c) => expectGreen(run(c)));
  project({ text: base.replace("## Coverage", "### Coverage") }, (c) => expectGreen(run(c)));
});

t("board lookup: whole-word contains matches, partial word does not", () => {
  const text = (name) => brief({
    coverage: [["1", "Entry", "1280 / 1024 / 390 / 320", `${name} › Step 2 mapping`], ["2", "Entry", "1280", `${name} › Step 2 mapping`]],
    clicks: [[name, "Next", "Step 2 mapping"]],
  });
  project({ text: text("Game detail"), boardFile: "game-detail.html" }, (c) => expectGreen(run(c)));
  project({ text: text("gam"), boardFile: "game-detail.html" }, (c) => expectRule(run(c), "board-file"));
});

t("no-capabilities: a capabilities section without a numbered list is red", () => {
  project({ text: brief().replace(/^1\. .*$/m, "- Import").replace(/^2\. .*$/m, "- Map") }, (c) => {
    expectRule(run(c), "no-capabilities");
    cliRed(c, "no-capabilities");
  });
});

// Fix pack 2026-12-07-brief-check-canvas
const CANVAS_BOARD = "<!doctype html><html><head><title>Import wizard</title></head><body><h1>Step 2 mapping</h1></body></html>\n";

t("F1 board lookup: a design canvas board <name>.dc.html is found", () => {
  project({ text: brief(), boardFile: "import-wizard.dc.html" }, (c) => expectGreen(run(c)));
  project({ text: brief(), boardFile: "Import-Wizard.DC.html" }, (c) => expectGreen(run(c)));
  // Only the .dc suffix is dropped: a board "import-wizard.dc" is not a match for "import-wizard.dcx".
  project({ text: brief(), boardFile: "import-wizard.dcx.html" }, (c) => expectRule(run(c), "board-file"));
});

t("F2 board-approval: approval only in canvas.json next to the board is green", () => {
  for (const title of ["Import wizard · freigegeben am 06.12.2026", "Import wizard · Approved on 2026-12-06"]) {
    project({
      text: brief(), board: CANVAS_BOARD, boardFile: "import-wizard.dc.html",
      files: { "docs/design-reference/canvas.json": JSON.stringify({ "import-wizard.dc.html": { title } }) },
    }, (c) => expectGreen(run(c)));
  }
  // Nested canvas layout and a board in a subfolder with its own canvas.json.
  project({
    text: brief(), board: CANVAS_BOARD, boardFile: "v3/import-wizard.dc.html",
    files: { "docs/design-reference/v3/canvas.json": JSON.stringify({ boards: { "import-wizard.dc.html": { title: "x · freigegeben am 06.12.2026" } } }) },
  }, (c) => expectGreen(run(c)));
});

t("F2 board-approval: no approval in the board nor in canvas.json stays red", () => {
  const cases = [
    {},
    { "docs/design-reference/canvas.json": JSON.stringify({ "import-wizard.dc.html": { title: "Import wizard · draft" } }) },
    // Approval for another board does not count.
    { "docs/design-reference/canvas.json": JSON.stringify({ "other.dc.html": { title: "Other · freigegeben am 06.12.2026" } }) },
    // canvas.json in another folder does not count.
    { "docs/design-reference/other/canvas.json": JSON.stringify({ "import-wizard.dc.html": { title: "x · freigegeben am 06.12.2026" } }) },
    // Broken JSON is no approval and no crash.
    { "docs/design-reference/canvas.json": "{ not json" },
  ];
  for (const files of cases) {
    project({ text: brief(), board: CANVAS_BOARD, boardFile: "import-wizard.dc.html", files }, (c) => {
      expectRule(run(c), "board-approval");
      cliRed(c, "board-approval");
    });
  }
});

t("F3 source forms: backticks around board and frame names are stripped", () => {
  project({
    text: brief({
      coverage: [
        ["1", "Entry", "1280", "`import-wizard` › Step 2 mapping"],
        ["1", "Layout", "1024, 390, 320", "`import-wizard` › `Step 2 mapping`"],
        ["2", "Entry", "1280", "`import-wizard › Step 2 mapping`"],
      ],
    }),
  }, (c) => expectGreen(run(c)));
});

t("F3 source forms: no surface / keine Oberfläche with a trailing note in brackets is green", () => {
  for (const source of ["no surface (server job only)", "No Surface(cron)", "keine Oberfläche (nur API)", "`no surface (webhook)`"]) {
    project({ text: sourceFor2(source) }, (c) => expectGreen(run(c)));
  }
  for (const source of ["no surface because cron", "no surface ()", "keine Oberfläche (offen"]) {
    project({ text: sourceFor2(source) }, (c) => expectRule(run(c), "source-invalid"));
  }
});

t("F3 no-ui: entry rows 'no surface (<note>)' satisfy a no-UI brief", () => project({
  text: brief({ ...NO_UI, coverage: NO_UI.coverage.map((r) => [r[0], r[1], r[2], "no surface (background job)"]) }),
}, (c) => expectGreen(run(c))));

let failed = 0;
for (const [name, fn] of queue) {
  try { fn(); console.log(`ok ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n  ${e.message}`); }
}
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log(`${queue.length} tests ok`);
