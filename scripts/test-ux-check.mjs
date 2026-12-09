#!/usr/bin/env node
// Tests for ux-check.mjs. Run: node scripts/test-ux-check.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkMeasurements, contextOf, expandRefs, parseRules, scanSource } from "./ux-check.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, "ux-check.mjs");
const REAL = readFileSync(join(HERE, "..", "docs", "ux-rules.md"), "utf8");
const queue = [];
const t = (name, fn) => queue.push([name, fn]);

const tmp = [];
function root(rules, config) {
  const dir = mkdtempSync(join(tmpdir(), "ux-check-"));
  tmp.push(dir);
  if (rules !== null) {
    mkdirSync(join(dir, "docs"), { recursive: true });
    writeFileSync(join(dir, "docs", "ux-rules.md"), rules);
  }
  if (config !== undefined) writeFileSync(join(dir, ".foreman.json"), config);
  return dir;
}
function run(args, cwd) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: cwd ?? tmpdir(), encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
const guard = (text) => parseRules(text).errors;
const has = (errors, part) => errors.some((e) => e.includes(part));

// ---------------------------------------------------------------- rule guard

t("real ux-rules.md passes the guard (library and CLI)", () => {
  assert.deepEqual(guard(REAL), []);
  const dir = root(REAL);
  const r = run(["rules", "--root", dir]);
  assert.equal(r.code, 0);
  assert.match(r.out, /^ux-check: rules ok \(\d+ rules\)\n$/);
});

t("guard: missing file exits 1", () => {
  const r = run(["rules", "--root", root(null)]);
  assert.equal(r.code, 1);
  assert.match(r.out, /^ux-check: ERROR \[guard\] /);
});

t("guard: missing sections", () => {
  assert.ok(has(guard(REAL.replace("## Maintenance", "## Upkeep")), 'section "Maintenance" is missing'));
  assert.ok(has(guard(REAL.replace("## Decision log", "## History")), 'section "Decision log" is missing'));
});

t("guard: duplicate and malformed rule ids", () => {
  assert.ok(has(guard(REAL.replace("| U2 | confirmed", "| U1 | confirmed")), "duplicate rule id U1"));
  assert.ok(has(guard(REAL.replace("| U2 | confirmed", "| X | confirmed")), 'malformed rule id "X"'));
  assert.ok(has(guard(REAL.replace("| U2 | confirmed", "| u2 | confirmed")), 'malformed rule id "u2"'));
});

t("guard: bad status", () => {
  assert.ok(has(guard(REAL.replace("| U2 | confirmed", "| U2 | maybe")), "status must be confirmed or proposed"));
});

t("guard: empty and overlong rule text", () => {
  assert.ok(has(guard(REAL.replace(/\| U5 \| confirmed \| .*\|/, "| U5 | confirmed |  |")), "rule U5: rule text is empty"));
  assert.ok(has(guard(REAL.replace(/\| U5 \| confirmed \| .*\|/, `| U5 | confirmed | ${"x".repeat(401)} |`)), "longer than 400"));
  assert.ok(!has(guard(REAL.replace(/\| U5 \| confirmed \| .*\|/, `| U5 | confirmed | ${"x".repeat(400)} |`)), "longer than 400"));
});

t("guard: parameter key and value", () => {
  assert.ok(has(guard(REAL.replace("| tabs_max | 6 |", "| tabz_max | 6 |")), 'unknown parameter key "tabz_max"'));
  assert.ok(has(guard(REAL.replace("| tabs_max | 6 |", "| tabs_max | six |")), "must be numeric"));
  assert.ok(has(guard(REAL.replace("| loading_delay_ms | 200 |", "| loading_delay_ms | soon |")), 'parameter loading_delay_ms must be numeric, got "soon"'));
  assert.ok(has(guard(REAL.replace("1280,1024,390", "1280,wide")), "widths_px"));
  assert.ok(has(guard(REAL.replace("1280,1024,390", "1280,0")), "widths_px"));
  assert.deepEqual(guard(REAL.replace("1280,1024,390", "1440, 768")), []);
});

t("guard: real rule file carries the loading parameters S10 and S11 and passes", () => {
  assert.deepEqual(guard(REAL), []);
  const ctx = contextOf(parseRules(REAL));
  assert.equal(ctx.params.loading_delay_ms, 200);
  assert.equal(ctx.params.loading_min_ms, 400);
  assert.equal(ctx.status.get("S10"), "confirmed");
  assert.equal(ctx.status.get("S11"), "proposed");
});

t("guard: log row with unknown rule", () => {
  assert.ok(has(guard(REAL.replace("| K1–K11 |", "| K1–K11, Z9 |")), "unknown rule Z9"));
  assert.ok(has(guard(REAL.replace("| S1–S9 |", "| S1–S12 |")), "unknown rule S12"));
});

t("guard: rule missing from log", () => {
  const e = guard(REAL.replace("| U1–U9 |", "| U1–U8 |"));
  assert.ok(has(e, "rule U9 is not named by any decision log row"));
  assert.equal(e.length, 1);
});

t("guard: range expansion with en dash and hyphen", () => {
  assert.deepEqual(expandRefs("U1–U3, K2").ids, ["U1", "U2", "U3", "K2"]);
  assert.deepEqual(expandRefs("U1-U3").ids, ["U1", "U2", "U3"]);
  assert.deepEqual(expandRefs("U3-U1").bad, ["U3-U1"]);
  assert.deepEqual(expandRefs("U1-K3").bad, ["U1-K3"]);
  assert.deepEqual(guard(REAL.replace("| U1–U9 |", "| U1-U9 |")), []);
});

t("guard: decided deviation naming an unknown rule", () => {
  const row = "| D1 | Q9 | settings/* | because | 2026-12-08 |";
  assert.ok(has(guard(REAL.replace("|---|---|---|---|---|\n", `|---|---|---|---|---|\n${row}\n`)), "decided deviation D1 names unknown rule"));
});

t("guard: Windows line endings and padded cells", () => {
  assert.deepEqual(guard(REAL.replace(/\n/g, "\r\n")), []);
  assert.deepEqual(guard(REAL.replace("| U2 | confirmed |", "|   U2   |   confirmed   |")), []);
});

// ---------------------------------------------------------------- measure

const GOOD = {
  view: "settings/list", width: 1280,
  primaryButtons: 1, headerActions: 2, navLevel: 2, backLink: true,
  disclosureLevels: 1, tabs: 4, firstScreenBlocks: 3, sideColumn: false,
  tables: [{ columns: 5, rows: 12, wrapsCells: false, showMore: true, filter: false }],
  forms: [{ columns: 1, maxWidthPx: 720, maxFieldsPerSection: 6 }],
  overflowX: false, backKeepsState: true, saveMethods: 1, rowDeleteIcons: 0,
  dialogs: [{ name: "Edit item", widthPx: 640, border: false, headerBand: false, footerBand: false }],
  popovers: [{ name: "Filter", border: false }],
  iconButtons: [{ name: "Edit item name", sizePx: 44, iconPx: 18, contrast: 4.5, tooltip: true, focusVisible: true }],
  disabledButtons: [],
  missingLabels: 0, emptyStatesWithoutAction: 0, focusLostToBody: 0,
};
const view = (over = {}) => ({ ...GOOD, ...over });
const measure = (views, ctx) => checkMeasurements({ views: Array.isArray(views) ? views : [views] }, ctx ?? contextOf(parseRules(REAL)));
const rulesOf = (res) => res.findings.map((f) => f.rule);

t("measure: the good example has no findings and nothing unmeasured", () => {
  const r = measure(GOOD);
  assert.deepEqual(r.lines, []);
  assert.equal(r.notMeasured, 0);
  assert.equal(r.summary, "ux-check: 0 hints, 0 decided, 0 not measured, review-only rules: K1, K5, K6, K8, K9, K10, N4, S1, S2, S4, S5, S8, S9, S10, S11");
});

// [rule, failing patch, passing patch]
const CASES = [
  ["U1", { primaryButtons: 2 }, { primaryButtons: 1 }],
  ["U1", { headerActions: 3 }, { headerActions: 2 }],
  ["U2", { navLevel: 4 }, { navLevel: 3 }],
  ["U2", { navLevel: 2, backLink: false }, { navLevel: 1, backLink: false }],
  ["U3", { disclosureLevels: 3 }, { disclosureLevels: 2 }],
  ["U3", { tabs: 7 }, { tabs: 6 }],
  ["U4", { firstScreenBlocks: 5 }, { firstScreenBlocks: 4 }],
  ["U5", { sideColumn: true }, { sideColumn: false }],
  ["U6", { tables: [{ ...GOOD.tables[0], columns: 7 }] }, { tables: [{ ...GOOD.tables[0], columns: 6 }] }],
  ["U6", { tables: [{ ...GOOD.tables[0], wrapsCells: true }] }, { tables: [{ ...GOOD.tables[0], wrapsCells: false }] }],
  ["U6", { tables: [{ ...GOOD.tables[0], showMore: false }] }, { tables: [{ ...GOOD.tables[0], rows: 9, showMore: false }] }],
  ["U6", { tables: [{ ...GOOD.tables[0], rows: 20, filter: false }] }, { tables: [{ ...GOOD.tables[0], rows: 19, filter: false }] }],
  ["U7", { overflowX: true }, { overflowX: false }],
  ["U8", { forms: [{ ...GOOD.forms[0], columns: 2 }] }, { forms: [{ ...GOOD.forms[0], columns: 1 }] }],
  ["U8", { forms: [{ ...GOOD.forms[0], maxWidthPx: 881 }] }, { forms: [{ ...GOOD.forms[0], maxWidthPx: 880 }] }],
  ["U8", { forms: [{ ...GOOD.forms[0], maxFieldsPerSection: 8 }] }, { forms: [{ ...GOOD.forms[0], maxFieldsPerSection: 7 }] }],
  ["U9", { backKeepsState: false }, { backKeepsState: true }],
  ["K2", { dialogs: [{ ...GOOD.dialogs[0], widthPx: 520 }] }, { dialogs: [{ ...GOOD.dialogs[0], widthPx: 520 }], width: 390 }],
  ["K3", { rowDeleteIcons: 2 }, { rowDeleteIcons: 0 }],
  ["K4", { iconButtons: [{ ...GOOD.iconButtons[0], sizePx: 32 }] }, { iconButtons: [{ ...GOOD.iconButtons[0], sizePx: 48 }] }],
  ["K4", { iconButtons: [{ ...GOOD.iconButtons[0], iconPx: 24 }] }, { iconButtons: [{ ...GOOD.iconButtons[0], iconPx: 18 }] }],
  ["K7", { saveMethods: 2 }, { saveMethods: 1 }],
  ["K11", { iconButtons: [{ ...GOOD.iconButtons[0], name: "" }] }, { iconButtons: [{ ...GOOD.iconButtons[0], name: "Edit" }] }],
  ["K11", { iconButtons: [{ ...GOOD.iconButtons[0], tooltip: false }] }, { iconButtons: [{ ...GOOD.iconButtons[0], tooltip: true }] }],
  ["K11", { iconButtons: [{ ...GOOD.iconButtons[0], focusVisible: false }] }, { iconButtons: [{ ...GOOD.iconButtons[0], focusVisible: true }] }],
  ["K11", { iconButtons: [{ ...GOOD.iconButtons[0], contrast: 2.5 }] }, { iconButtons: [{ ...GOOD.iconButtons[0], contrast: 3 }] }],
  ["N1", { disabledButtons: [{ name: "Move up", reason: "" }] }, { disabledButtons: [] }],
  ["N2", { dialogs: [{ ...GOOD.dialogs[0], border: true }] }, { dialogs: [{ ...GOOD.dialogs[0], border: false }] }],
  ["N2", { dialogs: [{ ...GOOD.dialogs[0], headerBand: true }] }, { dialogs: [{ ...GOOD.dialogs[0], headerBand: false }] }],
  ["N2", { dialogs: [{ ...GOOD.dialogs[0], footerBand: true }] }, { dialogs: [{ ...GOOD.dialogs[0], footerBand: false }] }],
  ["N3", { popovers: [{ name: "Filter", border: true }] }, { popovers: [{ name: "Filter", border: false }] }],
  ["S3", { emptyStatesWithoutAction: 1 }, { emptyStatesWithoutAction: 0 }],
  ["S6", { focusLostToBody: 1 }, { focusLostToBody: 0 }],
  ["S7", { missingLabels: 3 }, { missingLabels: 0 }],
];
for (const [rule, bad, good] of CASES) {
  t(`measure ${rule}: ${Object.keys(bad).join(",")} fails, boundary passes`, () => {
    assert.ok(rulesOf(measure(view(bad))).includes(rule), `expected ${rule}`);
    assert.ok(!rulesOf(measure(view(good))).includes(rule), `unexpected ${rule}`);
  });
}

t("measure: every rule family of the table is covered by a case", () => {
  const covered = new Set(CASES.map((c) => c[0]));
  for (const id of "U1 U2 U3 U4 U5 U6 U7 U8 U9 K2 K3 K4 K7 K11 N1 N2 N3 S3 S6 S7".split(" ")) assert.ok(covered.has(id), id);
});

t("measure U4: only at the first width of widths_px", () => {
  assert.ok(!rulesOf(measure(view({ width: 1024, firstScreenBlocks: 9 }))).includes("U4"));
  assert.ok(rulesOf(measure(view({ width: 1280, firstScreenBlocks: 9 }))).includes("U4"));
});

t("measure K2: not at or below dialog_fullscreen_below_px, not when width equals dialog_width_px", () => {
  const d = (w) => [{ ...GOOD.dialogs[0], widthPx: w }];
  assert.ok(!rulesOf(measure(view({ width: 768, dialogs: d(500) }))).includes("K2"));
  assert.ok(rulesOf(measure(view({ width: 769, dialogs: d(500) }))).includes("K2"));
  assert.ok(!rulesOf(measure(view({ dialogs: d(640) }))).includes("K2"));
});

t("measure: line format with numbers and verbatim recommendation", () => {
  const r = measure(view({ view: "settings/list", tables: [{ ...GOOD.tables[0], columns: 8 }] }));
  assert.equal(
    r.lines[0],
    'ux-check: HINT [U6] settings/list @1280: table 1 has 8 columns (max 6). Recommend: Cut columns to the limit, truncate cells with a tooltip, add "show more" or a filter.',
  );
});

t("measure: a changed parameter changes the outcome (table_columns_max 8)", () => {
  const v = view({ tables: [{ ...GOOD.tables[0], columns: 7 }] });
  assert.ok(rulesOf(measure(v)).includes("U6"));
  const text = REAL.replace("| table_columns_max | 6 |", "| table_columns_max | 8 |");
  assert.ok(!rulesOf(measure(v, contextOf(parseRules(text)))).includes("U6"));
  const dir = root(text);
  const file = join(dir, "m.json");
  writeFileSync(file, JSON.stringify({ views: [v] }));
  assert.match(run(["measure", file, "--root", dir]).out, /^ux-check: 0 hints, 0 decided/m);
  writeFileSync(file, JSON.stringify({ views: [v] }));
  assert.match(run(["measure", file, "--root", root(REAL)]).out, /1 hints/);
});

t("measure: widths_px parameter moves the U4 width", () => {
  const ctx = contextOf(parseRules(REAL.replace("1280,1024,390", "1024,390")));
  assert.ok(rulesOf(measure(view({ width: 1024, firstScreenBlocks: 9 }), ctx)).includes("U4"));
  assert.ok(!rulesOf(measure(view({ width: 1280, firstScreenBlocks: 9 }), ctx)).includes("U4"));
});

t("measure: proposed rules carry a marker, confirmed rules do not", () => {
  const ctx = contextOf(parseRules(REAL.replace("| N1 | confirmed", "| N1 | proposed")));
  const r = measure(view({ sideColumn: true, disabledButtons: [{ name: "Move up", reason: "" }] }), ctx);
  const u5 = r.lines.find((l) => l.includes("[U5]"));
  const n1 = r.lines.find((l) => l.includes("[N1]"));
  assert.ok(!u5.includes("(proposed rule)"));
  assert.match(n1, /^ux-check: HINT \[N1\] \(proposed rule\) settings\/list @1280: /);
});

t("measure: N1 ignores allowed reasons, keeps empty and unknown reasons", () => {
  const n1 = (reason) => measure(view({ disabledButtons: [{ name: "B", reason }] })).lines.filter((l) => l.includes("[N1]"));
  for (const r of ["loading", "invalid-input", "no-right", "undo-redo", "LOADING", " Undo-Redo "]) assert.equal(n1(r).length, 0, r);
  assert.equal(measure(view({ disabledButtons: [{ name: "B" }] })).lines.filter((l) => l.includes("[N1]")).length, 1);
  assert.equal(n1("").length, 1);
  assert.equal(n1("because").length, 1);
});

const DEV_HEAD = "|---|---|---|---|---|\n";
const withDev = (...rows) => REAL.replace(DEV_HEAD, DEV_HEAD + rows.join("\n") + "\n");

t("measure: DECIDED with a dated row, exact and prefix scope", () => {
  const ctx = contextOf(parseRules(withDev("| D1 | U5 | settings/list | needed | 2026-12-08 |", "| D2 | U7 | admin/* | wide | 2026-12-08 |")));
  const r = measure([view({ sideColumn: true }), view({ view: "admin/users", overflowX: true }), view({ view: "settings/other", sideColumn: true })], ctx);
  assert.equal(r.decided, 2);
  assert.equal(r.hints, 1);
  assert.equal(r.lines[0], "ux-check: DECIDED [U5] settings/list @1280: side column next to the content (decided D1)");
  assert.ok(!r.lines[0].includes("Recommend"));
  assert.match(r.lines[1], /^ux-check: DECIDED \[U7\] admin\/users @1280: .* \(decided D2\)$/);
  assert.match(r.lines[2], /^ux-check: HINT \[U5\] settings\/other/);
});

t("scan CLI: scope without star matches folder boundary only (src/a vs src/ab)", () => {
  const dir = root(withDev("| D1 | N1 | src/a | loading | 2026-12-08 |"));
  mkdirSync(join(dir, "src", "a"), { recursive: true });
  mkdirSync(join(dir, "src", "ab"), { recursive: true });
  writeFileSync(join(dir, "src", "a", "x.vue"), "<button disabled>x</button>\n");
  writeFileSync(join(dir, "src", "ab", "x.vue"), "<button disabled>x</button>\n");
  const r = run(["scan", "src", "--root", dir], dir);
  assert.equal(r.code, 0);
  assert.match(r.out, /DECIDED \[N1\] src\/a\/x\.vue:1:/);
  assert.match(r.out, /HINT \[N1\] src\/ab\/x\.vue:1:/);
  assert.match(r.out, /ux-check: 1 hints, 1 decided\n$/);
});

t("measure: dialogs without view width count as not measured", () => {
  const dialog = { name: "d", widthPx: 600, border: false, headerBand: false, footerBand: false };
  const base = measure({ view: "x", width: 1000, dialogs: [dialog] }).notMeasured;
  const noWidth = measure({ view: "x", dialogs: [dialog] }).notMeasured;
  assert.equal(noWidth, base + 1);
  assert.equal(measure({ view: "x", dialogs: [] }).notMeasured, measure({ view: "x", width: 1000, dialogs: [] }).notMeasured);
});

t("measure: undated deviation is ignored and noted once", () => {
  const ctx = contextOf(parseRules(withDev("| D1 | U5 | settings/list | needed | |")));
  const r = measure([view({ sideColumn: true }), view({ sideColumn: true })], ctx);
  assert.equal(r.hints, 2);
  assert.deepEqual(r.notes, ["ux-check: NOTE decided deviation D1 has no date, ignored"]);
  const dir = root(withDev("| D1 | U5 | settings/list | needed | soon |"));
  const file = join(dir, "m.json");
  writeFileSync(file, JSON.stringify({ views: [view({ sideColumn: true })] }));
  const out = run(["measure", file, "--root", dir]).out;
  assert.equal(out.split("NOTE decided deviation D1 has no date, ignored").length - 1, 1);
});

t("measure: absent fields are counted, never hinted", () => {
  const r = measure({ view: "x", width: 390 });
  assert.equal(r.hints, 0);
  assert.equal(r.findings.length, 0);
  assert.equal(r.notMeasured, 13 + 6);
  const partial = measure(view({ primaryButtons: undefined, tabs: undefined, tables: [{ columns: 3 }] }));
  assert.equal(partial.notMeasured, 2 + 4);
  assert.equal(partial.hints, 0);
});

t("measure CLI: exit 0 with hints, 2 for invalid JSON, missing file or missing rule file", () => {
  const dir = root(REAL);
  const file = join(dir, "m.json");
  writeFileSync(file, JSON.stringify({ views: [view({ sideColumn: true })] }));
  const ok = run(["measure", file, "--root", dir]);
  assert.equal(ok.code, 0);
  assert.match(ok.out, /HINT \[U5\]/);
  assert.match(ok.out.trim().split("\n").pop(), /^ux-check: 1 hints, 0 decided, 0 not measured, review-only rules: K1, /);
  writeFileSync(file, "{ nope");
  const bad = run(["measure", file, "--root", dir]);
  assert.equal(bad.code, 2);
  assert.match(bad.err, /^ux-check: /);
  const gone = run(["measure", join(dir, "absent.json"), "--root", dir]);
  assert.equal(gone.code, 2);
  assert.match(gone.err, /^ux-check: /);
  writeFileSync(file, JSON.stringify({ views: [] }));
  const norules = run(["measure", file, "--root", root(null)]);
  assert.equal(norules.code, 2);
  assert.match(norules.err, /^ux-check: /);
  writeFileSync(file, JSON.stringify({ nope: 1 }));
  assert.equal(run(["measure", file, "--root", dir]).code, 2);
});

// ---------------------------------------------------------------- scan

t("scanSource: finds disabled and :disabled buttons, ignores plain ones", () => {
  const src = [
    "<button disabled>Save</button>",
    '<button :disabled="!valid">Save</button>',
    "<button>Plain</button>",
    '<UiButton v-bind:disabled="x" />',
    "<SubmitButton disabled={busy} />",
    '<Button aria-disabled="true">x</Button>',
    '<div disabled>not a button</div>',
    '<button class="is-disabled-look">x</button>',
  ].join("\n");
  assert.deepEqual(scanSource(src), [1, 2, 4, 5, 6]);
});

t("scan CLI: .vue hits, plain button and other extensions ignored", () => {
  const dir = root(REAL);
  mkdirSync(join(dir, "src"));
  mkdirSync(join(dir, "node_modules", "x"), { recursive: true });
  writeFileSync(join(dir, "src", "A.vue"), '<template>\n  <button disabled>Go</button>\n  <button :disabled="!ok">Go</button>\n  <button>Fine</button>\n</template>\n');
  writeFileSync(join(dir, "src", "notes.txt"), "<button disabled>\n");
  writeFileSync(join(dir, "src", "b.js"), "<button disabled>\n");
  writeFileSync(join(dir, "node_modules", "x", "C.vue"), "<button disabled>\n");
  const r = run(["scan", "src", "node_modules", "--root", dir], dir);
  assert.equal(r.code, 0);
  const lines = r.out.trim().split("\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^ux-check: HINT \[N1\] src\/A\.vue:2: button that can be inactive\. Recommend: Hide the button \(visibility: hidden, opacity: 0\) when it can do nothing, or record it as a decided deviation if it is a legitimate case \(loading, submit waiting for valid input with the reason shown, rights with an explanation\)\.$/);
  assert.match(lines[1], /src\/A\.vue:3:/);
  assert.equal(lines[2], "ux-check: 2 hints, 0 decided");
});

t("scan CLI: decided path prefix, with and without trailing star", () => {
  for (const scope of ["src/admin", "src/admin*"]) {
    const dir = root(withDev(`| D1 | N1 | ${scope} | loading | 2026-12-08 |`));
    mkdirSync(join(dir, "src", "admin"), { recursive: true });
    writeFileSync(join(dir, "src", "admin", "A.vue"), "<button disabled>x</button>\n");
    writeFileSync(join(dir, "src", "B.vue"), "<button disabled>x</button>\n");
    const r = run(["scan", "src", "--root", dir], dir);
    assert.equal(r.code, 0);
    assert.match(r.out, /DECIDED \[N1\] src\/admin\/A\.vue:1: button that can be inactive \(decided D1\)\n/);
    assert.match(r.out, /HINT \[N1\] src\/B\.vue:1:/);
    assert.match(r.out, /ux-check: 1 hints, 1 decided\n$/);
  }
});

// ---------------------------------------------------------------- gate and usage

t("gate: not enabled exits 0 with the message (no config, invalid config, flag not true)", () => {
  for (const cfg of [undefined, "{ nope", '{"ux":{"enabled":"yes"}}', '{"ux":{}}']) {
    const r = run(["gate", "--root", root(null, cfg)]);
    assert.equal(r.code, 0);
    assert.equal(r.out, "ux-check: not enabled (set ux.enabled in .foreman.json)\n");
  }
});

t("gate: enabled with broken rule file exits 1, with good file runs measure and scan", () => {
  const broken = root(REAL.replace("## Maintenance", "## Upkeep"), '{"ux":{"enabled":true}}');
  const b = run(["gate", "--root", broken]);
  assert.equal(b.code, 1);
  assert.match(b.out, /ERROR \[guard\] section "Maintenance" is missing/);
  const missing = run(["gate", "--root", root(null, '{"ux":{"enabled":true}}')]);
  assert.equal(missing.code, 1);

  const dir = root(REAL, '{"ux":{"enabled":true}}');
  writeFileSync(join(dir, "m.json"), JSON.stringify({ views: [view({ overflowX: true })] }));
  writeFileSync(join(dir, "A.vue"), "<button disabled>x</button>\n");
  const g = run(["gate", "--measure", "m.json", "--scan", "A.vue", "--root", dir], dir);
  assert.equal(g.code, 0);
  assert.match(g.out, /rules ok/);
  assert.match(g.out, /HINT \[U7\]/);
  assert.match(g.out, /HINT \[N1\].*A\.vue:1/);
  assert.equal(run(["gate", "--root", dir]).code, 0);
});

t("usage errors exit 2 with ux-check: on stderr", () => {
  for (const args of [[], ["bogus"], ["rules", "--nope"], ["rules", "--root"], ["measure"], ["scan"], ["gate", "--scan"], ["gate", "--measure"], ["gate", "extra"]]) {
    const r = run(args);
    assert.equal(r.code, 2, args.join(" "));
    assert.match(r.err, /^ux-check: /, args.join(" "));
  }
});

// ---------------------------------------------------------------- runner

let failed = 0;
for (const [name, fn] of queue) {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}\n     ${String(e.message).split("\n").join("\n     ")}`);
  }
}
for (const d of tmp) rmSync(d, { recursive: true, force: true });
console.log(`${queue.length - failed}/${queue.length} passed`);
process.exit(failed ? 1 : 0);
