#!/usr/bin/env node
// Brief gate: checks that a milestone brief covers every capability with a board, an existing screen or "no surface".
//   node scripts/brief-check.mjs <brief.md> [--root <dir>] [--patterns <file>]
// --root: project root, boards are looked up under <root>/docs/design-reference/ (default: current directory).
// --patterns: file with one JavaScript regex source per line (blank and # lines ignored), case-insensitive, added to the forbidden patterns.
// Approval: "freigegeben am" / "approved on" in the board file, or in the board's title in canvas.json next to it (design canvas).
// Reads only. Every finding is one line "brief-check: ERROR [rule] message".
// Exit 0: ok. 1: at least one finding. 2: usage error (missing brief, unknown option, missing option value, unreadable patterns file; stderr starts with "brief-check:").
// Tests: node scripts/test-brief-check.mjs
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Words that mark a decision as still open. Only checked in the fixed decisions section.
export const FORBIDDEN = [
  "\\boffen\\b",
  "bis zur antwort",
  "bestätigung ausstehend",
  "ausstehend",
  "\\bannahme\\b",
  "vorläufig",
  "\\btbd\\b",
  "\\bto be confirmed\\b",
  "until (answered|confirmed)",
  "pending confirmation",
  "confirmation pending",
  "\\bassum(e|ed|ption)\\b",
  "\\bopen question\\b",
  "\\bstill open\\b",
  "\\bunconfirmed\\b",
];

const ALIASES = {
  capabilities: ["capabilities", "fähigkeiten"],
  surface: ["surface", "oberfläche"],
  coverage: ["coverage", "abdeckung"],
  clicks: ["click targets", "klickziele"],
  visibility: ["visibility", "sichtbarkeit"],
  decisions: ["fixed decisions", "feste entscheidungen"],
  success: ["success criteria", "erfolgskriterien"],
};
const WIDTHS = ["1280", "1024", "390", "320"];

const norm = (s) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** Splits the brief into sections keyed by name: { lines } from the "## " heading to the next one. */
function sections(text) {
  const found = {};
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const h = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (h) {
      const title = norm(h[2]);
      let hit = null;
      for (const [key, names] of Object.entries(ALIASES)) {
        if (names.some((n) => title.startsWith(n)) && !found[key]) { found[key] = { lines: [] }; hit = found[key]; break; }
      }
      // A "###" heading that is no section keeps the current section open; a "##" heading closes it.
      if (hit || h[1] === "##") cur = hit;
      continue;
    }
    if (cur) cur.lines.push(line);
  }
  return found;
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").trim());
const isSeparator = (line) => /^\s*\|/.test(line) && cells(line).every((c) => /^:?-+:?$/.test(c));

/** First table in the lines whose header has n columns and is followed by a separator row. Returns data rows (padded to n) or null. */
function table(lines, n) {
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!/^\s*\|/.test(lines[i]) || cells(lines[i]).length !== n || !isSeparator(lines[i + 1])) continue;
    const rows = [];
    for (let j = i + 2; j < lines.length && /^\s*\|/.test(lines[j]); j++) {
      const c = cells(lines[j]);
      while (c.length < n) c.push("");
      rows.push(c);
    }
    return rows;
  }
  return null;
}

function listFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(p));
    else out.push(p);
  }
  return out;
}

/** Board name -> file path: exact normalised base name first, then a base name that contains the full name as whole words.
 *  A design canvas board "<name>.dc.html" has the base name "<name>". */
function findBoard(files, name) {
  const slug = (s) => s.toLowerCase().replace(/[\s_-]+/g, " ").trim();
  const want = slug(name);
  const base = (f) => slug(basename(f, extname(f)).replace(/\.dc$/i, ""));
  return files.find((f) => base(f) === want) || files.find((f) => ` ${base(f)} `.includes(` ${want} `)) || null;
}

const APPROVAL = /freigegeben am|approved on/i;

/** Design canvas approval: canvas.json in the board's folder holds "<file>": { "title": "... approved on ..." } at any depth.
 *  Missing or broken canvas.json is no approval. */
function canvasApproved(file) {
  const p = join(dirname(file), "canvas.json");
  if (!existsSync(p)) return false;
  let data;
  try { data = JSON.parse(readFileSync(p, "utf8")); } catch { return false; }
  const want = basename(file).toLowerCase();
  const walk = (node) => {
    if (!node || typeof node !== "object") return false;
    for (const [k, v] of Object.entries(node)) {
      if (k.toLowerCase() === want && v && typeof v.title === "string" && APPROVAL.test(v.title)) return true;
      if (walk(v)) return true;
    }
    return false;
  };
  return walk(data);
}

/** Source cell -> { kind, board, frame, detail }. Backticks are dropped; "no surface" may carry a note in brackets. */
function classify(source) {
  const s = source.replace(/`/g, "").trim();
  if (!s || /^(missing|fehlt)$/i.test(s)) return { kind: "missing" };
  const ex = /^(existing|bestehend):\s*(.*)$/i.exec(s);
  if (ex) {
    const rest = ex[2];
    const at = rest.lastIndexOf("@");
    if (at < 0 || !rest.slice(0, at).trim() || !rest.slice(at + 1).trim()) return { kind: "commit" };
    return { kind: "existing" };
  }
  if (/^(no surface|keine oberfläche)(\s*\([^()]*[^()\s][^()]*\))?$/i.test(s)) return { kind: "nosurface" };
  const m = /^(.+?)\s*[›>]\s*(.+)$/.exec(s);
  if (m && m[1].trim() && m[2].trim()) return { kind: "board", board: m[1].trim(), frame: m[2].trim() };
  return { kind: "invalid" };
}

const oneLine = (s) => s.replace(/\s+/g, " ").trim();

export function checkBrief(briefPath, { root = process.cwd(), extraPatterns = [] } = {}) {
  const errors = [];
  const err = (rule, message) => errors.push({ rule, message: oneLine(message) });
  const text = readFileSync(briefPath, "utf8");
  const sec = sections(text);

  const capNumbers = [];
  for (const line of sec.capabilities?.lines || []) {
    const m = /^\s*(\d+)\.\s+\S/.exec(line);
    if (m) capNumbers.push(Number(m[1]));
  }

  const surfaceFirst = (sec.surface?.lines || []).map((l) => l.trim()).find(Boolean) || "";
  const noUi = /^(no ui|keine ui|no surface|keine oberfläche)/i.test(surfaceFirst.replace(/[*`]/g, "").trim());

  if (capNumbers.length === 0) err("no-capabilities", "capabilities section needs a numbered list");

  // Coverage rows
  const rawRows = sec.coverage ? table(sec.coverage.lines, 4) : null;
  const rows = (rawRows || []).map((c) => {
    const num = /^\s*[A-Za-z]?\s*(\d+)/.exec(c[0]);
    return {
      cap: num ? Number(num[1]) : null,
      capText: c[0],
      entry: /^(entry|einstieg)/i.test(c[1]),
      part: c[1],
      source: c[3],
      src: classify(c[3]),
    };
  });
  if (rows.length === 0) err("no-coverage", "coverage section is missing or has no data rows (expected table | Capability | Part | Width/State | Source |)");

  // Source forms
  for (const r of rows) {
    const label = `capability ${r.capText || "?"}, part "${r.part}"`;
    if (r.src.kind === "missing") err("source-missing", `${label}: source is missing ("${r.source}")`);
    else if (r.src.kind === "invalid") err("source-invalid", `${label}: source "${r.source}" is not "<Board> › <Frame>", "existing: <route> @ <commit>" or "no surface [(<note>)]"`);
    else if (r.src.kind === "commit") err("source-commit", `${label}: source "${r.source}" has no "@ <commit>"`);
  }

  // Entry rows
  if (rows.length > 0) {
    for (const n of capNumbers) {
      const entries = rows.filter((r) => r.cap === n && r.entry);
      if (noUi) {
        if (!entries.some((r) => r.src.kind === "nosurface")) err("no-ui-entry", `capability ${n}: no-UI brief needs an entry row with source "no surface"`);
      } else if (entries.length === 0) {
        err("no-entry", `capability ${n} has no entry row (Part "Entry"/"Einstieg")`);
      }
    }
  }
  if (noUi) {
    const vis = (sec.visibility?.lines || []).some((l) => l.trim());
    if (!vis) err("no-ui-visibility", "no-UI brief needs a visibility section with at least one sentence on what a user sees when the feature is on");
  }

  // Boards
  const boardRows = rows.filter((r) => r.src.kind === "board");
  if (boardRows.length > 0) {
    const files = listFiles(join(resolve(root), "docs", "design-reference"));
    const seenBoard = new Set();
    const seenFrame = new Set();
    for (const r of boardRows) {
      const { board, frame } = r.src;
      const key = board.toLowerCase();
      const file = findBoard(files, board);
      if (!file) {
        if (!seenBoard.has(key)) { seenBoard.add(key); err("board-file", `board "${board}" has no file under docs/design-reference/`); }
        continue;
      }
      const body = readFileSync(file, "utf8");
      if (!seenBoard.has(key)) {
        seenBoard.add(key);
        if (!APPROVAL.test(body) && !canvasApproved(file)) err("board-approval", `board "${board}" (${basename(file)}) has no "freigegeben am" / "approved on" approval text, neither in the file nor as its title in canvas.json`);
      }
      const fkey = `${key}\u0000${norm(frame)}`;
      if (!seenFrame.has(fkey)) {
        seenFrame.add(fkey);
        if (!norm(body).includes(norm(frame))) err("board-frame", `board "${board}" (${basename(file)}) does not contain frame/element "${frame}"`);
      }
    }

    // Click targets
    const clickRows = sec.clicks ? table(sec.clicks.lines, 3) : null;
    if (!clickRows) {
      err("click-targets-missing", "briefs that reference a board need a click targets section with table | Board | Element | Target |");
    } else {
      for (const [b, el, target] of clickRows) {
        const label = `board "${b}", element "${el}"`;
        if (!target || /^(missing|fehlt)$/i.test(target)) err("click-target", `${label}: click target is empty or missing`);
        else if (/^(not in this milestone|nicht in diesem milestone)/i.test(target) && !/^(not in this milestone|nicht in diesem milestone)\s*:\s*\S/i.test(target)) {
          err("click-target", `${label}: "${target}" needs a reason after a colon`);
        }
      }
    }
  }

  // Widths
  if (!noUi) {
    const hay = `${(sec.coverage?.lines || []).join("\n")}\n${(sec.success?.lines || []).join("\n")}`;
    for (const w of WIDTHS) {
      if (!new RegExp(`(?<!\\d)${w}(?!\\d)`).test(hay)) err("widths", `width ${w} appears neither in the coverage section nor in the success criteria`);
    }
  }

  // Forbidden patterns in fixed decisions
  const patterns = [...FORBIDDEN, ...extraPatterns].map((p) => (p instanceof RegExp ? new RegExp(p.source, "i") : new RegExp(p, "i")));
  for (const line of sec.decisions?.lines || []) {
    const hit = patterns.find((p) => p.test(line));
    if (hit) err("forbidden", `fixed decision "${line.trim()}" matches forbidden pattern /${hit.source}/`);
  }

  return { ok: errors.length === 0, errors, rows: rows.length };
}

export function main(argv = process.argv.slice(2)) {
  const usage = (m) => { console.error(`brief-check: ${m}\nbrief-check: usage: brief-check.mjs <brief.md> [--root <dir>] [--patterns <file>]`); return 2; };
  let briefPath = "";
  let root = process.cwd();
  let patternsFile = "";
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--root" || a === "--patterns") {
      const v = argv[i + 1];
      if (!v || v.startsWith("--")) return usage(`${a} needs a value`);
      if (a === "--root") root = v; else patternsFile = v;
      i++;
    } else if (a.startsWith("--")) {
      return usage(`unknown option ${a}`);
    } else if (!briefPath) {
      briefPath = a;
    } else {
      return usage(`unexpected argument ${a}`);
    }
  }
  if (!briefPath) return usage("missing brief file");
  if (!existsSync(briefPath) || !statSync(briefPath).isFile()) return usage(`brief file not found: ${briefPath}`);
  const extraPatterns = [];
  if (patternsFile) {
    let body;
    try { body = readFileSync(patternsFile, "utf8"); } catch (e) { return usage(`cannot read patterns file ${patternsFile}: ${e.message}`); }
    for (const line of body.split(/\r?\n/)) {
      const p = line.trim();
      if (!p || p.startsWith("#")) continue;
      try { new RegExp(p, "i"); } catch (e) { return usage(`invalid pattern "${p}" in ${patternsFile}: ${e.message}`); }
      extraPatterns.push(p);
    }
  }
  const res = checkBrief(briefPath, { root, extraPatterns });
  if (res.ok) { console.log(`brief-check: ok (${res.rows} coverage rows)`); return 0; }
  for (const e of res.errors) console.error(`brief-check: ERROR [${e.rule}] ${e.message}`);
  return 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main());
