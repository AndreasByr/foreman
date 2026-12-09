#!/usr/bin/env node
// UX check: advice about docs/ux-rules.md, never a gate. Findings are hints with a recommendation; only a broken rule file is an error.
//   node scripts/ux-check.mjs rules [--root <dir>]
//   node scripts/ux-check.mjs measure <measurements.json> [--root <dir>]
//   node scripts/ux-check.mjs scan <path...> [--root <dir>]
//   node scripts/ux-check.mjs gate [--measure <file>] [--scan <path...>] [--root <dir>]
// --root: project root (default: current directory). Rule file: <root>/docs/ux-rules.md, config: <root>/.foreman.json.
// Spec: docs/ux-check.md. Output lines: "ux-check: HINT|DECIDED|NOTE|ERROR [...] ...".
// Exit 0: no guard error (hints never fail). 1: guard error in the rule file. 2: usage error (stderr starts with "ux-check:").
// Tests: node scripts/test-ux-check.mjs
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** Parameter defaults, equal to the Parameters table of docs/ux-rules.md. widths_px is a list. */
export const DEFAULTS = {
  primary_buttons_max: 1,
  header_actions_max: 2,
  nav_levels_max: 3,
  disclosure_levels_max: 2,
  tabs_max: 6,
  first_screen_blocks_max: 4,
  table_columns_max: 6,
  table_show_more_rows: 10,
  table_filter_rows: 20,
  form_width_max_px: 880,
  form_fields_per_section_max: 7,
  dialog_width_px: 640,
  dialog_fullscreen_below_px: 768,
  icon_button_px: 44,
  icon_px: 18,
  icon_contrast_min: 3,
  loading_delay_ms: 200,
  loading_min_ms: 400,
  widths_px: [1280, 1024, 390],
};

export const REVIEW_ONLY = ["K1", "K5", "K6", "K8", "K9", "K10", "N4", "S1", "S2", "S4", "S5", "S8", "S9", "S10", "S11"];
const REQUIRED = ["Parameters", "Rules", "Decided deviations", "Decision log", "Maintenance"];
const TABLES = {
  Parameters: ["key", "value"],
  Rules: ["id", "status", "rule"],
  "Decided deviations": ["id", "rule", "scope", "reason", "decided"],
  "Decision log": ["date", "decision", "rules"],
};
const SCAN_EXT = new Set([".html", ".vue", ".svelte", ".jsx", ".tsx", ".astro"]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build"]);
const ID_RE = /^[A-Z]\d+$/;
const DATE_RE = /\d{4}-\d{2}-\d{2}/;

export const REC = {
  U1: 'Keep one primary button; move the other actions into the "···" menu.',
  U2: 'Flatten the hierarchy to three levels or add the "‹ Parent area" back link above the title.',
  U3: "Remove the nested tabs or accordions; split the page by object.",
  U4: "Merge or move blocks below the first screen.",
  U5: "Put the side content into a tab of the same object.",
  U6: 'Cut columns to the limit, truncate cells with a tooltip, add "show more" or a filter.',
  U7: "Fix the layout at this width; a collapsed sidebar is no fix.",
  U8: "Use one column, cap the width, split long sections under headings.",
  U9: "Restore filter, scroll position and tab on back.",
  K2: "Use the one edit dialog size, or record an own page as a decided deviation.",
  K3: 'Move delete into the "···" menu as the last red entry with a confirmation.',
  K4: "Size icon buttons to the parameters.",
  K7: "Pick one save method for the view.",
  K11: "Give the control a name with the object, a tooltip, visible focus and enough contrast.",
  N1: "Hide the button (`visibility: hidden`, `opacity: 0`) or record it as a decided deviation.",
  N2: "Remove the border or band; use the shared dialog component.",
  N3: "Replace the border with surface and shadow.",
  S3: "Add the action to each empty state the role may use.",
  S6: "Move focus to the next logical control after save, delete or error.",
  S7: "Add a visible label to each field.",
};
const SCAN_REC =
  "Hide the button (visibility: hidden, opacity: 0) when it can do nothing, or record it as a decided deviation if it is a legitimate case (loading, submit waiting for valid input with the reason shown, rights with an explanation).";

// ---------------------------------------------------------------- rule file parsing

const cells = (line) => line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").trim());
const isRow = (line) => /^\s*\|/.test(line);
const isSeparator = (line) => isRow(line) && cells(line).every((c) => /^:?-+:?$/.test(c));

/** Sections keyed by the name of their "## " heading: { lines }. */
function sections(text) {
  const found = {};
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const h = /^##\s+(.+?)\s*$/.exec(line);
    if (h) {
      const name = REQUIRED.find((n) => n.toLowerCase() === h[1].toLowerCase());
      cur = name && !found[name] ? (found[name] = { lines: [] }) : null;
      continue;
    }
    if (/^#\s/.test(line)) cur = null;
    if (cur) cur.lines.push(line);
  }
  return found;
}

/** First table of the lines: { header: [lowercase], rows: [{col: cell}] } or null. */
function tableOf(lines) {
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!isRow(lines[i]) || !isSeparator(lines[i + 1])) continue;
    const header = cells(lines[i]).map((c) => c.toLowerCase());
    const rows = [];
    for (let j = i + 2; j < lines.length && isRow(lines[j]); j++) {
      const c = cells(lines[j]);
      const row = { _line: j };
      header.forEach((h, k) => { row[h] = c[k] ?? ""; });
      rows.push(row);
    }
    return { header, rows };
  }
  return null;
}

/** Expands "U1, U3-U5, K2–K4" into ids. Returns { ids, bad } (bad: tokens that are no id or range). */
export function expandRefs(cell) {
  const ids = [];
  const bad = [];
  for (const tok0 of cell.split(",")) {
    const tok = tok0.trim();
    if (!tok) continue;
    const r = /^([A-Z])(\d+)\s*[–-]\s*([A-Z]?)(\d+)$/.exec(tok);
    if (r) {
      const [, p, a, p2, b] = r;
      if ((p2 && p2 !== p) || Number(a) > Number(b)) { bad.push(tok); continue; }
      for (let n = Number(a); n <= Number(b); n++) ids.push(`${p}${n}`);
    } else if (ID_RE.test(tok)) ids.push(tok);
    else bad.push(tok);
  }
  return { ids, bad };
}

/**
 * Parses the rule file. Returns { errors, params (raw key/value rows), rules [{id,status,text}], deviations, log }.
 * errors are guard messages (without the "ux-check: ERROR [guard]" prefix).
 */
export function parseRules(text) {
  const errors = [];
  const out = { errors, params: [], rules: [], deviations: [], log: [] };
  const secs = sections(text);
  for (const name of REQUIRED) if (!secs[name]) errors.push(`section "${name}" is missing`);
  const tabs = {};
  for (const [name, cols] of Object.entries(TABLES)) {
    if (!secs[name]) continue;
    const tb = tableOf(secs[name].lines);
    if (!tb) { errors.push(`section "${name}" has no table`); continue; }
    const lack = cols.filter((c) => !tb.header.includes(c));
    if (lack.length) { errors.push(`table in "${name}" lacks column ${lack.map((c) => `"${c}"`).join(", ")}`); continue; }
    tabs[name] = tb.rows;
  }

  for (const r of tabs.Parameters ?? []) {
    out.params.push({ key: r.key, value: r.value });
    if (!(r.key in DEFAULTS)) { errors.push(`unknown parameter key "${r.key}"`); continue; }
    if (r.key === "widths_px") {
      const list = r.value.split(",").map((s) => s.trim());
      if (!list.length || !list.every((s) => /^\d+$/.test(s) && Number(s) > 0)) errors.push(`parameter widths_px must be a comma list of positive integers, got "${r.value}"`);
    } else if (!/^-?\d+(\.\d+)?$/.test(r.value)) errors.push(`parameter ${r.key} must be numeric, got "${r.value}"`);
  }

  const ids = new Set();
  for (const r of tabs.Rules ?? []) {
    const id = r.id;
    if (!ID_RE.test(id)) { errors.push(`malformed rule id "${id}" (expected a letter and digits, for example U1)`); continue; }
    if (ids.has(id)) errors.push(`duplicate rule id ${id}`);
    ids.add(id);
    if (r.status !== "confirmed" && r.status !== "proposed") errors.push(`rule ${id}: status must be confirmed or proposed, got "${r.status}"`);
    if (!r.rule) errors.push(`rule ${id}: rule text is empty`);
    else if (r.rule.length > 400) errors.push(`rule ${id}: rule text is longer than 400 characters (${r.rule.length})`);
    out.rules.push({ id, status: r.status, text: r.rule });
  }

  if (tabs.Rules) {
    const named = new Set();
    for (const r of tabs["Decision log"] ?? []) {
      const { ids: refs, bad } = expandRefs(r.rules);
      for (const b of bad) errors.push(`decision log row ${r.date || "(no date)"} names malformed rule reference "${b}"`);
      for (const id of refs) {
        if (!ids.has(id)) errors.push(`decision log row ${r.date || "(no date)"} names unknown rule ${id}`);
        named.add(id);
      }
      out.log.push({ date: r.date, decision: r.decision, rules: refs });
    }
    if (tabs["Decision log"]) for (const id of ids) if (!named.has(id)) errors.push(`rule ${id} is not named by any decision log row`);
    for (const r of tabs["Decided deviations"] ?? []) {
      out.deviations.push({ id: r.id, rule: r.rule, scope: r.scope, reason: r.reason, decided: r.decided });
      if (!ids.has(r.rule)) errors.push(`decided deviation ${r.id || "(no id)"} names unknown rule "${r.rule}"`);
    }
  } else {
    for (const r of tabs["Decided deviations"] ?? []) out.deviations.push({ id: r.id, rule: r.rule, scope: r.scope, reason: r.reason, decided: r.decided });
  }
  return out;
}

/** Context for measure/scan from a parsed rule file: parameters (defaults overridden), rule statuses, deviations. */
export function contextOf(parsed) {
  const params = { ...DEFAULTS, widths_px: [...DEFAULTS.widths_px] };
  for (const { key, value } of parsed.params) {
    if (!(key in DEFAULTS)) continue;
    if (key === "widths_px") {
      const list = value.split(",").map((s) => s.trim());
      if (list.length && list.every((s) => /^\d+$/.test(s) && Number(s) > 0)) params.widths_px = list.map(Number);
    } else if (/^-?\d+(\.\d+)?$/.test(value)) params[key] = Number(value);
  }
  return { params, status: new Map(parsed.rules.map((r) => [r.id, r.status])), deviations: parsed.deviations };
}

export const defaultContext = () => contextOf({ params: [], rules: [], deviations: [] });

// ---------------------------------------------------------------- findings

function dated(deviations) {
  const active = [];
  const notes = [];
  for (const d of deviations) {
    if (DATE_RE.test(d.decided ?? "")) active.push(d);
    else notes.push(`ux-check: NOTE decided deviation ${d.id} has no date, ignored`);
  }
  return { active, notes };
}

const viewMatches = (scope, view) => (scope.endsWith("*") ? view.startsWith(scope.slice(0, -1)) : scope === view);
const stripDot = (p) => p.replace(/^\.\//, "");
const pathMatches = (scope, path) => {
  const s = stripDot(scope);
  const p = stripDot(path);
  if (s.endsWith("*")) return p.startsWith(s.slice(0, -1));
  const base = s.replace(/\/+$/, "");
  return p === base || p.startsWith(`${base}/`);
};

/** Builds one output line, or a DECIDED line when a dated deviation covers it. Returns { kind, line }. */
function finding(ctx, active, rule, where, found, rec, matches) {
  const proposed = ctx.status.get(rule) === "proposed" ? " (proposed rule)" : "";
  const dev = active.find((d) => d.rule === rule && matches(d.scope));
  if (dev) return { kind: "DECIDED", rule, line: `ux-check: DECIDED [${rule}]${proposed} ${where}: ${found} (decided ${dev.id})` };
  return { kind: "HINT", rule, line: `ux-check: HINT [${rule}]${proposed} ${where}: ${found}. Recommend: ${rec}` };
}

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const has = (o, k) => o != null && o[k] !== undefined && o[k] !== null;
const arr = (v) => (Array.isArray(v) ? v : []);

/**
 * Checks a parsed measurements object. Returns { findings, lines, hints, decided, notMeasured, notes, summary }.
 * Throws an Error with .usage = true when the shape is wrong.
 */
export function checkMeasurements(data, ctx = defaultContext()) {
  if (!data || typeof data !== "object" || !Array.isArray(data.views)) throw usageError("measurements file needs a top-level \"views\" array");
  const { params: P } = ctx;
  const { active, notes } = dated(ctx.deviations);
  const findings = [];
  let notMeasured = 0;
  const first = P.widths_px[0];

  for (const [vi, v] of data.views.entries()) {
    if (!v || typeof v !== "object" || Array.isArray(v)) throw usageError(`views[${vi}] is not an object`);
    const view = String(v.view ?? `views[${vi}]`);
    const width = v.width;
    const where = `${view} @${has(v, "width") ? width : "?"}`;
    const add = (rule, found) => findings.push(finding(ctx, active, rule, where, found, REC[rule], (s) => viewMatches(s, view)));
    const miss = (o, keys) => { for (const k of keys) if (!has(o, k)) notMeasured++; };

    miss(v, ["primaryButtons", "headerActions", "navLevel", "disclosureLevels", "tabs", "sideColumn", "overflowX", "backKeepsState", "saveMethods", "rowDeleteIcons", "missingLabels", "emptyStatesWithoutAction", "focusLostToBody"]);
    for (const k of ["tables", "forms", "dialogs", "popovers", "iconButtons", "disabledButtons"]) if (!Array.isArray(v[k])) notMeasured++;

    // U1
    if (isNum(v.primaryButtons) && v.primaryButtons > P.primary_buttons_max) add("U1", `${v.primaryButtons} primary buttons (max ${P.primary_buttons_max})`);
    if (isNum(v.headerActions) && v.headerActions > P.header_actions_max) add("U1", `${v.headerActions} header actions (max ${P.header_actions_max})`);
    // U2
    if (isNum(v.navLevel)) {
      if (v.navLevel > P.nav_levels_max) add("U2", `navigation level ${v.navLevel} (max ${P.nav_levels_max})`);
      if (v.navLevel >= 2) {
        if (!has(v, "backLink")) notMeasured++;
        else if (v.backLink === false) add("U2", `navigation level ${v.navLevel} without back link`);
      }
    }
    // U3
    if (isNum(v.disclosureLevels) && v.disclosureLevels > P.disclosure_levels_max) add("U3", `${v.disclosureLevels} disclosure levels (max ${P.disclosure_levels_max})`);
    if (isNum(v.tabs) && v.tabs > P.tabs_max) add("U3", `${v.tabs} tabs (max ${P.tabs_max})`);
    // U4
    if (isNum(width) && width === first) {
      if (!has(v, "firstScreenBlocks")) notMeasured++;
      else if (v.firstScreenBlocks > P.first_screen_blocks_max) add("U4", `${v.firstScreenBlocks} blocks in the first screen at ${width} px (max ${P.first_screen_blocks_max})`);
    }
    // U5
    if (v.sideColumn === true) add("U5", "side column next to the content");
    // U6
    arr(v.tables).forEach((tb, i) => {
      const n = `table ${i + 1}`;
      miss(tb, ["columns", "rows", "wrapsCells", "showMore", "filter"]);
      if (isNum(tb.columns) && tb.columns > P.table_columns_max) add("U6", `${n} has ${tb.columns} columns (max ${P.table_columns_max})`);
      if (tb.wrapsCells === true) add("U6", `${n} wraps cells`);
      if (isNum(tb.rows) && tb.rows >= P.table_show_more_rows && tb.showMore === false) add("U6", `${n} has ${tb.rows} rows without "show more" (from ${P.table_show_more_rows})`);
      if (isNum(tb.rows) && tb.rows >= P.table_filter_rows && tb.filter === false) add("U6", `${n} has ${tb.rows} rows without a filter (from ${P.table_filter_rows})`);
    });
    // U7
    if (v.overflowX === true) add("U7", "horizontal overflow");
    // U8
    arr(v.forms).forEach((f, i) => {
      const n = `form ${i + 1}`;
      miss(f, ["columns", "maxWidthPx", "maxFieldsPerSection"]);
      if (isNum(f.columns) && f.columns > 1) add("U8", `${n} has ${f.columns} columns (max 1)`);
      if (isNum(f.maxWidthPx) && f.maxWidthPx > P.form_width_max_px) add("U8", `${n} is ${f.maxWidthPx} px wide (max ${P.form_width_max_px})`);
      if (isNum(f.maxFieldsPerSection) && f.maxFieldsPerSection > P.form_fields_per_section_max) add("U8", `${n} has ${f.maxFieldsPerSection} fields in a section (max ${P.form_fields_per_section_max})`);
    });
    // U9
    if (v.backKeepsState === false) add("U9", "back does not keep filter, scroll position and tab");
    // K2, N2
    if (arr(v.dialogs).length > 0 && !has(v, "width")) notMeasured++;
    arr(v.dialogs).forEach((d, i) => {
      const n = `dialog "${d.name ?? i + 1}"`;
      miss(d, ["widthPx", "border", "headerBand", "footerBand"]);
      if (isNum(d.widthPx) && isNum(width) && d.widthPx !== P.dialog_width_px && width > P.dialog_fullscreen_below_px) add("K2", `${n} is ${d.widthPx} px wide (expected ${P.dialog_width_px})`);
      const bad = ["border", "headerBand", "footerBand"].filter((k) => d[k] === true);
      if (bad.length) add("N2", `${n} has ${bad.join(", ")}`);
    });
    // K3
    if (isNum(v.rowDeleteIcons) && v.rowDeleteIcons > 0) add("K3", `${v.rowDeleteIcons} delete icons in rows`);
    // K4, K11
    arr(v.iconButtons).forEach((b, i) => {
      const n = `icon button "${b.name ?? i + 1}"`;
      miss(b, ["name", "sizePx", "iconPx", "contrast", "tooltip", "focusVisible"]);
      if (isNum(b.sizePx) && b.sizePx < P.icon_button_px) add("K4", `${n} is ${b.sizePx} px (min ${P.icon_button_px})`);
      if (isNum(b.iconPx) && b.iconPx !== P.icon_px) add("K4", `${n} has a ${b.iconPx} px icon (expected ${P.icon_px})`);
      const bad = [];
      if (typeof b.name === "string" && !b.name.trim()) bad.push("no name");
      if (b.tooltip === false) bad.push("no tooltip");
      if (b.focusVisible === false) bad.push("no visible focus");
      if (isNum(b.contrast) && b.contrast < P.icon_contrast_min) bad.push(`contrast ${b.contrast} (min ${P.icon_contrast_min})`);
      if (bad.length) add("K11", `${n}: ${bad.join(", ")}`);
    });
    // K7
    if (isNum(v.saveMethods) && v.saveMethods > 1) add("K7", `${v.saveMethods} save methods`);
    // N1
    const N1_OK = ["loading", "invalid-input", "no-right", "undo-redo"];
    arr(v.disabledButtons).forEach((b, i) => {
      if (typeof b.reason === "string" && N1_OK.includes(b.reason.trim().toLowerCase())) return;
      add("N1", `button "${b.name ?? i + 1}" is inactive${b.reason ? ` (reason: ${b.reason})` : " (no reason given)"}`);
    });
    // N3
    arr(v.popovers).forEach((p, i) => {
      miss(p, ["border"]);
      if (p.border === true) add("N3", `popover "${p.name ?? i + 1}" has a border`);
    });
    // S3, S6, S7
    if (isNum(v.emptyStatesWithoutAction) && v.emptyStatesWithoutAction > 0) add("S3", `${v.emptyStatesWithoutAction} empty states without action`);
    if (isNum(v.focusLostToBody) && v.focusLostToBody > 0) add("S6", `focus fell back to body ${v.focusLostToBody} times`);
    if (isNum(v.missingLabels) && v.missingLabels > 0) add("S7", `${v.missingLabels} fields without a visible label`);
  }

  const hints = findings.filter((f) => f.kind === "HINT").length;
  const decided = findings.length - hints;
  return {
    findings,
    lines: findings.map((f) => f.line),
    hints,
    decided,
    notMeasured,
    notes,
    summary: `ux-check: ${hints} hints, ${decided} decided, ${notMeasured} not measured, review-only rules: ${REVIEW_ONLY.join(", ")}`,
  };
}

const BUTTON_TAG = /<(?:[Bb]utton|[A-Za-z][\w.:-]*Button)(?=[\s>/]|$)/;
const DISABLED_ATTR = /(?<![\w-])(?:v-bind:|:)?disabled(?![\w-])|(?<![\w-])aria-disabled(?![\w-])/;

/** Line numbers (1-based) of source lines that have a button-like tag and a disabled attribute word. */
export function scanSource(text) {
  const hits = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (BUTTON_TAG.test(line) && DISABLED_ATTR.test(line)) hits.push(i + 1);
  });
  return hits;
}

/** Scans files and directories. Returns { findings, lines, hints, decided, notes, summary }. paths are displayed as given by relPath(). */
export function scanPaths(paths, ctx = defaultContext(), relPath = (p) => p) {
  const { active, notes } = dated(ctx.deviations);
  const findings = [];
  const visit = (p) => {
    const st = statSync(p);
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(basename(p))) return;
      for (const e of readdirSync(p, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
        if (e.isDirectory() && SKIP_DIRS.has(e.name)) continue;
        visit(join(p, e.name));
      }
    } else if (SCAN_EXT.has(extname(p))) {
      const shown = relPath(p);
      for (const line of scanSource(readFileSync(p, "utf8"))) {
        findings.push(finding(ctx, active, "N1", `${shown}:${line}`, "button that can be inactive", SCAN_REC, (s) => pathMatches(s, shown)));
      }
    }
  };
  for (const p of paths) visit(p);
  const hints = findings.filter((f) => f.kind === "HINT").length;
  const decided = findings.length - hints;
  return { findings, lines: findings.map((f) => f.line), hints, decided, notes, summary: `ux-check: ${hints} hints, ${decided} decided` };
}

// ---------------------------------------------------------------- CLI

function usageError(message) {
  const e = new Error(message);
  e.usage = true;
  return e;
}

const USAGE = "usage: ux-check.mjs rules | measure <file> | scan <path...> | gate [--measure <file>] [--scan <path...>] [--root <dir>]";

function parseArgs(argv) {
  const [cmd, ...rest] = argv;
  if (!cmd) throw usageError(USAGE);
  if (!["rules", "measure", "scan", "gate"].includes(cmd)) throw usageError(`unknown command "${cmd}". ${USAGE}`);
  const o = { cmd, root: null, measure: null, scan: null, pos: [] };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    const value = () => {
      const v = rest[i + 1];
      if (v === undefined || v.startsWith("--")) throw usageError(`option ${a} needs a value`);
      i++;
      return v;
    };
    if (a === "--root") o.root = value();
    else if (a === "--measure" && cmd === "gate") o.measure = value();
    else if (a === "--scan" && cmd === "gate") {
      const list = [];
      while (i + 1 < rest.length && !rest[i + 1].startsWith("--")) list.push(rest[++i]);
      if (!list.length) throw usageError("option --scan needs at least one path");
      o.scan = list;
    } else if (a.startsWith("--")) throw usageError(`unknown option ${a}`);
    else o.pos.push(a);
  }
  if (cmd === "rules" && o.pos.length) throw usageError(`rules takes no arguments. ${USAGE}`);
  if (cmd === "measure" && o.pos.length !== 1) throw usageError(`measure needs exactly one file. ${USAGE}`);
  if (cmd === "scan" && !o.pos.length) throw usageError(`scan needs at least one path. ${USAGE}`);
  if (cmd === "gate" && o.pos.length) throw usageError(`gate takes no arguments. ${USAGE}`);
  return o;
}

/** Runs the CLI. Returns { code, stdout: [lines], stderr: [lines] }. */
export function cli(argv, cwd = process.cwd()) {
  const stdout = [];
  const stderr = [];
  try {
    const o = parseArgs(argv);
    const root = resolve(cwd, o.root ?? ".");
    const ruleFile = join(root, "docs", "ux-rules.md");
    const readRules = () => parseRules(readFileSync(ruleFile, "utf8"));
    let code = 0;

    const doRules = () => {
      if (!existsSync(ruleFile)) { stdout.push(`ux-check: ERROR [guard] rule file missing: ${ruleFile}`); return false; }
      const p = readRules();
      if (p.errors.length) { for (const e of p.errors) stdout.push(`ux-check: ERROR [guard] ${e}`); return false; }
      stdout.push(`ux-check: rules ok (${p.rules.length} rules)`);
      return true;
    };
    const notes = new Set();
    const emit = (res) => {
      for (const n of res.notes) if (!notes.has(n)) { notes.add(n); stdout.push(n); }
      stdout.push(...res.lines, res.summary);
    };
    const doMeasure = (file) => {
      if (!existsSync(file)) throw usageError(`measurements file not found: ${file}`);
      let data;
      try { data = JSON.parse(readFileSync(file, "utf8")); } catch (e) { throw usageError(`invalid JSON in ${file}: ${e.message}`); }
      if (!existsSync(ruleFile)) throw usageError(`rule file missing: ${ruleFile}`);
      emit(checkMeasurements(data, contextOf(readRules())));
    };
    const doScan = (paths) => {
      for (const p of paths) if (!existsSync(resolve(cwd, p))) throw usageError(`path not found: ${p}`);
      const ctx = existsSync(ruleFile) ? contextOf(readRules()) : defaultContext();
      const shown = (abs) => {
        const rel = relative(root, abs);
        return rel && !rel.startsWith("..") && !isAbsolute(rel) ? rel.split(sep).join("/") : abs.split(sep).join("/");
      };
      emit(scanPaths(paths.map((p) => resolve(cwd, p)), ctx, shown));
    };

    if (o.cmd === "rules") code = doRules() ? 0 : 1;
    else if (o.cmd === "measure") doMeasure(resolve(cwd, o.pos[0]));
    else if (o.cmd === "scan") doScan(o.pos);
    else {
      const cfg = join(root, ".foreman.json");
      let enabled = false;
      try { enabled = JSON.parse(readFileSync(cfg, "utf8"))?.ux?.enabled === true; } catch { enabled = false; }
      if (!enabled) stdout.push("ux-check: not enabled (set ux.enabled in .foreman.json)");
      else {
        const ok = doRules();
        code = ok ? 0 : 1;
        if (existsSync(ruleFile)) {
          if (o.measure) doMeasure(resolve(cwd, o.measure));
          if (o.scan) doScan(o.scan);
        }
      }
    }
    return { code, stdout, stderr };
  } catch (e) {
    if (e.usage) return { code: 2, stdout, stderr: [`ux-check: ${e.message}`] };
    return { code: 2, stdout, stderr: [`ux-check: ${e.message}`] };
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = cli(process.argv.slice(2));
  if (r.stdout.length) process.stdout.write(r.stdout.join("\n") + "\n");
  if (r.stderr.length) process.stderr.write(r.stderr.join("\n") + "\n");
  process.exitCode = r.code;
}
