#!/usr/bin/env node
// Board check: mechanical design rules on design boards (HTML) plus the evidence gate.
//   node scripts/design-board-check.mjs [--root <dir>] [--boards <a.html,b.html>] [--write-baseline]
// Rules come from `design.boardRules` in <root>/.foreman.json. A rule whose key is missing is off. Keys:
//   boardsDir        boards folder (default docs/design-reference)
//   evidenceDir      evidence files (default docs/design-reference/belege)
//   baselineFile     findings and boards that predate the check (default docs/design-reference/board-check-bestand.json)
//   since            YYYY-MM-DD; a board approved on or before this date needs no evidence
//   roundAllowed     selector parts that may be round (50%, 999px, rounded-full); anything else round is a finding
//   maxRadius        largest border-radius in px (rem = 16 px) for elements that are not round
//   surfaceSelectors + surfaceBorder:false   no border on these surfaces
//   accentToken + accentAllowed              the accent token (e.g. --accent) only in these selector parts
//   badgeSelectors + badgeDot:false          no dot in badges (pseudo-element or child with a "dot" class)
// Without a `design.boardRules` block the script checks nothing (exit 0). Selector parts are whole class or tag names of the
// element itself (".card" matches ".card" and ".x.card", not ".card-title" and not ".card .title").
// Project rules in docs/design.md win; this script only checks what the config says.
// Baseline: findings listed in the baseline file are old and ignored, every other finding is an error.
// Evidence: every board that is not in the baseline `boards` list (and not approved before `since`) must be named in a
// file under evidenceDir that has the table `| Element | Source | Script result | Skill check | Reason |` with a full row
// per new element, or the line "No new elements".
// Exit 0: ok. 1: at least one finding. 2: usage error (stderr starts with "design-board-check:").
// Output: one line per finding "design-board-check: ERROR [rule] board: message".
// Tests: node scripts/test-design-board-check.mjs
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULTS = {
  boardsDir: "docs/design-reference",
  evidenceDir: "docs/design-reference/belege",
  baselineFile: "docs/design-reference/board-check-bestand.json",
};
const EVIDENCE_COLUMNS = ["element", "source", "script result", "skill check", "reason"];
const APPROVAL = /(freigegeben am|approved on)\s*:?\s*(\d{4}-\d{2}-\d{2})/i;
const lc = (s) => String(s).toLowerCase();
const SEP = "[\\s.#>+~,:\\[\\]=\"']";
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Last compound of a selector: ".a .b" -> ".b". Only the element itself counts, not its ancestors. */
const subject = (name) => name.trim().split(/\s*[\s>+~]\s*/).filter(Boolean).pop() ?? name;
/** True when one of `parts` is a whole class, tag or word of the selector's last compound (".card" matches ".card" and ".x.card", not ".card-title"). */
const hasPart = (text, parts) => (parts ?? []).some((p) => new RegExp(`(?:^|${SEP})${esc(lc(p))}(?=$|${SEP})`).test(lc(subject(text))));

/** Reads design.boardRules from .foreman.json (missing file or block = defaults, no rules). */
export function loadRules(root) {
  const p = join(root, ".foreman.json");
  let cfg = {};
  if (existsSync(p)) {
    try { cfg = JSON.parse(readFileSync(p, "utf8")); } catch { throw new Error(`cannot parse ${p}`); }
  }
  return { ...DEFAULTS, ...(cfg.design?.boardRules ?? {}), configured: Boolean(cfg.design?.boardRules) };
}

/** CSS rules [{selector, props}] from <style> blocks. Comments removed, @media bodies flattened. */
export function cssRules(html) {
  const out = [];
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
    const css = m[1].replace(/\/\*[\s\S]*?\*\//g, "");
    for (const r of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const props = {};
      for (const d of r[2].split(";")) {
        const i = d.indexOf(":");
        if (i > 0) props[lc(d.slice(0, i).trim())] = d.slice(i + 1).trim();
      }
      for (const sel of r[1].split(",")) out.push({ selector: sel.trim(), props });
    }
  }
  return out;
}

/** Elements with class or style attribute: [{tag, classes, style}]. */
export function elements(html) {
  const out = [];
  for (const m of html.matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
    const cls = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[2]);
    const sty = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[2]);
    if (!cls && !sty) continue;
    const props = {};
    for (const d of (sty?.[1] ?? sty?.[2] ?? "").split(";")) {
      const i = d.indexOf(":");
      if (i > 0) props[lc(d.slice(0, i).trim())] = d.slice(i + 1).trim();
    }
    out.push({ tag: m[1], classes: (cls?.[1] ?? cls?.[2] ?? "").split(/\s+/).filter(Boolean), props });
  }
  return out;
}

/** Radius in px for one value ("8px", "0.5rem", "50%"); percent is returned as {percent}. */
function radiusPx(v) {
  const first = String(v).trim().split(/[\s/]+/)[0];
  const m = /^(-?[\d.]+)(px|rem|em|%)?$/.exec(first);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (m[2] === "%") return { percent: n };
  return { px: m[2] === "rem" || m[2] === "em" ? n * 16 : n };
}
const isRound = (v) => {
  if (/var\(\s*--[\w-]*(full|pill|circle|round)/i.test(v)) return true;
  const r = radiusPx(v);
  return r !== null && (r.percent !== undefined ? r.percent >= 50 : r.px >= 500);
};

/** Inner markup of every element whose class is one of `names` (nested elements of the same tag are balanced). */
function badgeBodies(html, names) {
  const out = [];
  for (const m of html.matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
    const cls = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[2]);
    if (!cls || !hasPart(`.${(cls[1] ?? cls[2]).trim().split(/\s+/).join(".")}`, names)) continue;
    const tag = m[1];
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
    re.lastIndex = m.index + m[0].length;
    let depth = 1;
    for (let t = re.exec(html); t; t = re.exec(html)) {
      depth += t[1] ? -1 : 1;
      if (depth === 0) { out.push(html.slice(m.index + m[0].length, t.index)); break; }
    }
  }
  return out;
}

/** Mechanical findings of one board: [{rule, detail, message}]. */
export function checkBoard(html, rules) {
  const f = [];
  const add = (rule, detail, message) => f.push({ rule, detail, message });
  const items = [
    ...cssRules(html).map((r) => ({ name: r.selector, props: r.props })),
    ...elements(html).map((e) => ({ name: `${e.tag}.${e.classes.join(".")}`, props: e.props, classes: e.classes })),
  ];
  for (const it of items) {
    const radius = it.props["border-radius"];
    if (rules.roundAllowed && radius !== undefined && isRound(radius) && !hasPart(it.name, rules.roundAllowed)) {
      add("round", it.name, `${it.name} is round (${radius}); allowed only for: ${rules.roundAllowed.join(", ") || "nothing"}`);
    } else if (rules.maxRadius !== undefined && radius !== undefined && !isRound(radius)) {
      const r = radiusPx(radius);
      if (r?.px !== undefined && r.px > rules.maxRadius) add("radius", it.name, `${it.name} has radius ${radius}, limit is ${rules.maxRadius}px`);
    }
    if (rules.roundAllowed && it.classes?.includes("rounded-full") && !hasPart(it.name, rules.roundAllowed)) {
      add("round", it.name, `${it.name} uses rounded-full; allowed only for: ${rules.roundAllowed.join(", ") || "nothing"}`);
    }
    if (rules.surfaceBorder === false && hasPart(it.name, rules.surfaceSelectors)) {
      const b = [it.props.border, it.props["border-width"], it.props["border-top"], it.props["border-bottom"], it.props["border-left"], it.props["border-right"]]
        .filter((v) => v !== undefined);
      if (b.some((v) => !/^(none|0|0px|0 none|transparent)(?![\w.])/i.test(v.trim()))) add("surface-border", it.name, `${it.name} is a surface and has a border; surfaces separate by fill, not by border`);
    }
    if (rules.accentToken && !hasPart(it.name, rules.accentAllowed)) {
      const token = lc(rules.accentToken).replace(/^(?!--)/, "--");
      if (Object.values(it.props).some((v) => lc(v).match(new RegExp(`var\\(\\s*${esc(token)}\\s*[,)]`)))) add("accent", it.name, `${it.name} uses ${rules.accentToken}; allowed only in: ${(rules.accentAllowed ?? []).join(", ") || "nowhere"}`);
    }
    if (rules.badgeDot === false && hasPart(it.name, rules.badgeSelectors) && /::?(before|after)/i.test(it.name)
        && it.props.content !== undefined && (it.props["border-radius"] !== undefined || it.props.background !== undefined || it.props["background-color"] !== undefined)) {
      add("badge-dot", it.name, `${it.name} draws a dot in a badge`);
    }
  }
  if (rules.badgeDot === false && rules.badgeSelectors?.length) {
    for (const b of badgeBodies(html, rules.badgeSelectors)) {
      if (/class\s*=\s*(?:"|')(?:[^"']*[\s_-])?dot(?=["'\s_-])/i.test(b)) add("badge-dot", b.slice(0, 40).replace(/\s+/g, " "), "a badge contains a dot element");
    }
  }
  return f;
}

/** Evidence problems of one evidence file: [message]. */
export function checkEvidence(text) {
  if (/^\s*no new elements\b/im.test(text)) return [];
  const rows = [];
  let header = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    if (!header) {
      if (EVIDENCE_COLUMNS.every((c, i) => lc(cells[i] ?? "") === c)) header = cells;
      continue;
    }
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
    rows.push(cells);
  }
  if (!header) return [`table header "| ${EVIDENCE_COLUMNS.join(" | ")} |" missing (or the line "No new elements")`];
  if (!rows.length) return ["no row in the evidence table (or the line \"No new elements\")"];
  const bad = [];
  rows.forEach((r, i) => {
    const empty = EVIDENCE_COLUMNS.filter((c, j) => !r[j] || /^(-|tbd|todo|\?)$/i.test(r[j]));
    if (empty.length) bad.push(`row ${i + 1} (${r[0] || "?"}) has empty cells: ${empty.join(", ")}`);
  });
  return bad;
}

function listFiles(dir, ext) {
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(ext)).sort() : [];
}

/** Whole check. Returns {findings: [{key, rule, board, message}], stale: [key], boards: [name]}. */
export function run(root, { boards: only, rules: given } = {}) {
  const rules = given ? { configured: true, ...given } : loadRules(root);
  if (!rules.configured) return { findings: [], stale: [], boards: [], rules, all: [], skipped: true };
  const boardDir = join(root, rules.boardsDir);
  const baselinePath = join(root, rules.baselineFile);
  let baseline = { findings: [], boards: [] };
  if (existsSync(baselinePath)) {
    try { baseline = { ...baseline, ...JSON.parse(readFileSync(baselinePath, "utf8")) }; } catch { throw new Error(`cannot parse ${rules.baselineFile}`); }
  }
  const boards = (only ?? listFiles(boardDir, ".html"));
  const evidenceDir = join(root, rules.evidenceDir);
  const evidence = listFiles(evidenceDir, ".md").map((f) => ({ f, text: readFileSync(join(evidenceDir, f), "utf8") }));
  const known = new Set(baseline.findings);
  const seen = new Set();
  const findings = [];
  for (const b of boards) {
    const p = join(boardDir, b);
    if (!existsSync(p)) throw new Error(`board not found: ${join(rules.boardsDir, b)}`);
    const html = readFileSync(p, "utf8");
    for (const x of checkBoard(html, rules)) {
      const key = `${b}|${x.rule}|${x.detail}`;
      seen.add(key);
      if (!known.has(key)) findings.push({ key, rule: x.rule, board: b, message: x.message });
    }
    const date = APPROVAL.exec(html)?.[2];
    const exempt = baseline.boards.includes(b) || (rules.since && date && date <= rules.since);
    if (!exempt && !evidence.some((e) => new RegExp(`(?:^|[^\\w.-])${b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(e.text))) {
      findings.push({ key: `${b}|evidence|missing`, rule: "evidence", board: b, message: `evidence missing: no file in ${rules.evidenceDir}/ names this board` });
    }
  }
  for (const e of evidence) {
    for (const msg of checkEvidence(e.text)) findings.push({ key: `${e.f}|evidence|${msg}`, rule: "evidence", board: `${rules.evidenceDir}/${e.f}`, message: msg });
  }
  const stale = only ? [] : baseline.findings.filter((k) => !seen.has(k));
  return { findings, stale, boards, rules, all: [...seen] };
}

function main(argv) {
  let root = process.cwd();
  let only = null;
  let write = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--root" || a === "--boards") {
      if (argv[i + 1] === undefined) { console.error(`design-board-check: ${a} needs a value`); return 2; }
      if (a === "--root") root = resolve(argv[++i]); else only = argv[++i].split(",").map((s) => basename(s.trim())).filter(Boolean);
    } else if (a === "--write-baseline") write = true;
    else { console.error(`design-board-check: unknown option ${a}\nusage: node scripts/design-board-check.mjs [--root <dir>] [--boards a.html,b.html] [--write-baseline]`); return 2; }
  }
  let res;
  try { res = run(root, { boards: only }); } catch (e) { console.error(`design-board-check: ${e.message}`); return 2; }
  if (write && res.skipped) { console.error("design-board-check: no design.boardRules in .foreman.json, nothing to write"); return 2; }
  if (write) {
    // Old state: every current mechanical finding and every board that already has evidence or is exempt. Evidence files stay required for new boards.
    const mech = res.findings.filter((f) => f.rule !== "evidence").map((f) => f.key);
    const p = join(root, res.rules.baselineFile);
    const prev = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : {};
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, JSON.stringify({ findings: [...new Set([...(prev.findings ?? []), ...mech])].sort(), boards: [...new Set([...(prev.boards ?? []), ...res.boards.filter((b) => !res.findings.some((f) => f.key === `${b}|evidence|missing`))])].sort() }, null, 2) + "\n");
    console.log(`design-board-check: baseline written (${mech.length} new findings, ${res.boards.length} boards): ${res.rules.baselineFile}`);
    return 0;
  }
  for (const f of res.findings) console.log(`design-board-check: ERROR [${f.rule}] ${f.board}: ${f.message}`);
  for (const k of res.stale) console.log(`design-board-check: note: baseline entry no longer found, can be removed: ${k}`);
  if (res.skipped) { console.log("design-board-check: no design.boardRules in .foreman.json, nothing checked"); return 0; }
  console.log(`design-board-check: ${res.boards.length} boards, ${res.findings.length} findings`);
  return res.findings.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
