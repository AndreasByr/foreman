#!/usr/bin/env node
// Tests for design-board-check.mjs. Run: node scripts/test-design-board-check.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkBoard, checkEvidence, run } from "./design-board-check.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const queue = [];
const t = (name, fn) => queue.push([name, fn]);

const RULES = {
  boardsDir: "docs/design-reference",
  evidenceDir: "docs/design-reference/belege",
  baselineFile: "docs/design-reference/board-check-bestand.json",
  roundAllowed: ["avatar", "radio"],
  maxRadius: 8,
  surfaceSelectors: ["card", "panel"],
  surfaceBorder: false,
  accentToken: "--accent",
  accentAllowed: ["btn-primary", "now-line"],
  badgeSelectors: ["badge"],
  badgeDot: false,
};
const page = (css, body = "", approved = "2026-12-11") =>
  `<!doctype html><html><head><title>Event page · approved on ${approved}</title><style>${css}</style></head><body>${body}</body></html>`;
const rules = (f) => f.map((x) => x.rule);

const EVIDENCE = [
  "# Evidence 2026-12-11 event page", "", "Boards: event.html", "",
  "| Element | Source | Script result | Skill check | Reason |", "|---|---|---|---|---|",
  "| Status badge | design.md section Badges | 0 findings | foreman-ux-ui ok; better-ui not installed | Copied from the approved list board. |", "",
].join("\n");

function project({ boards = {}, evidence = {}, baseline = null, config = { design: { boardRules: RULES } } } = {}, fn) {
  const dir = mkdtempSync(join(tmpdir(), "board-check-"));
  const put = (rel, body) => { mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), body); };
  try {
    put(".foreman.json", JSON.stringify(config));
    for (const [n, b] of Object.entries(boards)) put(`docs/design-reference/${n}`, b);
    for (const [n, b] of Object.entries(evidence)) put(`docs/design-reference/belege/${n}`, b);
    if (baseline) put("docs/design-reference/board-check-bestand.json", JSON.stringify(baseline));
    return fn(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

t("clean board has no findings", () => {
  assert.deepEqual(checkBoard(page(".card{background:#fff;border-radius:8px}.avatar{border-radius:50%}.btn-primary{background:var(--accent)}"), RULES), []);
});
t("round element outside the allowed list is a finding", () => {
  const f = checkBoard(page(".now-dot{border-radius:50%}"), RULES);
  assert.deepEqual(rules(f), ["round"]);
});
t("round via 999px and rounded-full class", () => {
  assert.deepEqual(rules(checkBoard(page(".pill{border-radius:999px}"), RULES)), ["round"]);
  assert.deepEqual(rules(checkBoard(page("", '<span class="rounded-full">x</span>'), RULES)), ["round"]);
  assert.deepEqual(checkBoard(page("", '<img class="avatar rounded-full">'), RULES), []);
});
t("radius above the limit", () => {
  assert.deepEqual(rules(checkBoard(page(".box{border-radius:0.75rem}"), RULES)), ["radius"]);
  assert.deepEqual(checkBoard(page(".box{border-radius:0.5rem}"), RULES), []);
});
t("border on a surface", () => {
  assert.deepEqual(rules(checkBoard(page(".card{border:1px solid #ccc}"), RULES)), ["surface-border"]);
  assert.deepEqual(checkBoard(page(".card{border:none}"), RULES), []);
});
t("accent token outside allowed places", () => {
  assert.deepEqual(rules(checkBoard(page(".title{color:var(--accent)}"), RULES)), ["accent"]);
  assert.deepEqual(checkBoard(page(".now-line{background:var(--accent)}"), RULES), []);
});
t("dot in a badge: pseudo-element and child", () => {
  assert.deepEqual(rules(checkBoard(page(".badge::before{content:'';width:6px;height:6px;background:red}"), RULES)), ["badge-dot"]);
  assert.deepEqual(rules(checkBoard(page("", '<span class="badge"><i class="status-dot"></i>Open</span>'), RULES)), ["badge-dot"]);
  assert.deepEqual(checkBoard(page("", '<span class="badge">Open</span>'), RULES), []);
});
t("rules that are not configured are off", () => {
  assert.deepEqual(checkBoard(page(".x{border-radius:50%;border:1px solid red}.card{border:1px solid}"), {}), []);
});
t("evidence table: complete, no new elements, missing, empty cell", () => {
  assert.deepEqual(checkEvidence(EVIDENCE), []);
  assert.deepEqual(checkEvidence("No new elements\n"), []);
  assert.equal(checkEvidence("just text").length, 1);
  assert.match(checkEvidence(EVIDENCE.replace("Copied from the approved list board.", "")).join(), /empty cells: reason/);
});
t("new board without evidence file is an error, with evidence it passes", () => {
  project({ boards: { "event.html": page(".card{background:#fff}") } }, (dir) => {
    assert.deepEqual(rules(run(dir).findings), ["evidence"]);
  });
  project({ boards: { "event.html": page(".card{background:#fff}") }, evidence: { "2026-12-11-event.md": EVIDENCE } }, (dir) => {
    assert.deepEqual(run(dir).findings, []);
  });
});
t("baseline exempts old boards and old findings, new findings stay errors", () => {
  const old = page(".dot{border-radius:50%}", "", "2026-01-01");
  const baseline = { findings: ["old.html|round|.dot"], boards: ["old.html"] };
  project({ boards: { "old.html": old }, baseline }, (dir) => assert.deepEqual(run(dir).findings, []));
  project({ boards: { "old.html": old.replace("</style>", ".more{border-radius:50%}</style>") }, baseline }, (dir) => {
    assert.deepEqual(run(dir).findings.map((f) => f.key), ["old.html|round|.more"]);
  });
  project({ boards: { "old.html": page("", "", "2026-01-01") }, baseline }, (dir) => assert.deepEqual(run(dir).stale, ["old.html|round|.dot"]));
});
t("approval date on or before `since` needs no evidence", () => {
  const config = { design: { boardRules: { ...RULES, since: "2026-12-10" } } };
  project({ boards: { "a.html": page("", "", "2026-12-09") }, config }, (dir) => assert.deepEqual(run(dir).findings, []));
  project({ boards: { "a.html": page("", "", "2026-12-11") }, config }, (dir) => assert.deepEqual(rules(run(dir).findings), ["evidence"]));
});
t("whole-name matching: .card-title is no surface, ancestors do not count", () => {
  assert.deepEqual(checkBoard(page(".card-title{border-bottom:1px solid #ccc}"), RULES), []);
  assert.deepEqual(rules(checkBoard(page(".avatar-row .dot{border-radius:50%}"), RULES)), ["round"]);
  assert.deepEqual(rules(checkBoard(page(".btn-primary .title{color:var(--accent)}"), RULES)), ["accent"]);
  assert.deepEqual(checkBoard(page(".title{color:var(--accent-soft)}"), RULES), []);
});
t("hairline border on a surface is still a border", () => {
  assert.deepEqual(rules(checkBoard(page(".card{border:0.5px solid #ccc}"), RULES)), ["surface-border"]);
  assert.deepEqual(checkBoard(page(".card{border:0 none}"), RULES), []);
});
t("round via var() token and single-quoted attributes", () => {
  assert.deepEqual(rules(checkBoard(page(".chip{border-radius:var(--radius-full)}"), RULES)), ["round"]);
  assert.deepEqual(rules(checkBoard(page("", "<span class='rounded-full'>x</span>"), RULES)), ["round"]);
  assert.deepEqual(rules(checkBoard(page("", "<span class='badge'><i class='dot'></i></span>"), RULES)), ["badge-dot"]);
});
t("dot in a badge with nested markup of the same tag", () => {
  assert.deepEqual(rules(checkBoard(page("", '<span class="badge"><span class="ic">x</span><span class="dot"></span></span>'), RULES)), ["badge-dot"]);
  assert.deepEqual(checkBoard(page("", '<span class="badge"><span class="ic">x</span></span><span class="dot"></span>'), RULES), []);
});
t("no design.boardRules: nothing is checked, even with boards", () => {
  project({ boards: { "event.html": page(".x{border-radius:50%}") }, config: {} }, (dir) => {
    const r = run(dir);
    assert.deepEqual(r.findings, []);
    assert.equal(r.skipped, true);
    const cli = spawnSync("node", [join(HERE, "design-board-check.mjs"), "--root", dir], { encoding: "utf8" });
    assert.equal(cli.status, 0);
    assert.match(cli.stdout, /nothing checked/);
  });
});
t("evidence file must name the whole board file name", () => {
  project({ boards: { "event.html": page("") }, evidence: { "e.md": EVIDENCE.replace("event.html", "old-event.html") } }, (dir) => {
    assert.deepEqual(rules(run(dir).findings), ["evidence"]);
  });
});
t("--write-baseline does not exempt boards that have no evidence", () => {
  const script = join(HERE, "design-board-check.mjs");
  project({ boards: { "new.html": page(".dot{border-radius:50%}") } }, (dir) => {
    assert.equal(spawnSync("node", [script, "--root", dir, "--write-baseline"], { encoding: "utf8" }).status, 0);
    assert.deepEqual(run(dir).findings.map((f) => f.key), ["new.html|evidence|missing"]);
  });
});
t("CLI: exit 1 with finding line, 0 when clean, 2 on bad option, --write-baseline", () => {
  const script = join(HERE, "design-board-check.mjs");
  const cli = (dir, ...a) => spawnSync("node", [script, "--root", dir, ...a], { encoding: "utf8" });
  project({ boards: { "event.html": page(".now-dot{border-radius:50%}") }, evidence: { "e.md": EVIDENCE } }, (dir) => {
    const r = cli(dir);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /design-board-check: ERROR \[round\] event\.html/);
    assert.equal(cli(dir, "--write-baseline").status, 0);
    assert.equal(cli(dir).status, 0);
  });
  assert.equal(spawnSync("node", [script, "--nope"], { encoding: "utf8" }).status, 2);
  project({}, (dir) => assert.equal(spawnSync("node", [script, "--root", dir, "--boards", "x.html"], { encoding: "utf8" }).status, 2));
});

let failed = 0;
for (const [name, fn] of queue) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.error(`FAIL ${name}\n${e.stack}`); }
}
console.log(`design-board-check tests: ${queue.length - failed}/${queue.length} passed`);
process.exit(failed ? 1 : 0);
