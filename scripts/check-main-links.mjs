#!/usr/bin/env node
// Checks that every link of the form https://github.com/AndreasByr/foreman/blob/main/<path> in README.md and site/*.{js,html}
// points to a file that exists.
//   node scripts/check-main-links.mjs            files must exist in the working tree (CI, release PR: the tree is what main will hold)
//   node scripts/check-main-links.mjs --ref <r>  files must exist on that git ref (for example origin/main: use before publishing the site)
// Exit 0: ok. 1: a linked file is missing. 2: usage error.
// Tests: node scripts/test-check-main-links.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const LINK = /https:\/\/github\.com\/AndreasByr\/foreman\/blob\/main\/([A-Za-z0-9_./-]+)/g;

/** Linked paths of a text, without duplicates. */
export function linkedPaths(text) {
  return [...new Set([...String(text).matchAll(LINK)].map((m) => m[1].replace(/[.]+$/, "")))];
}

function sources(root) {
  const files = ["README.md"].filter((f) => existsSync(join(root, f)));
  const site = join(root, "site");
  if (existsSync(site)) for (const f of readdirSync(site)) if (/\.(js|html)$/.test(f)) files.push(`site/${f}`);
  return files;
}

/** Returns the list of "<source>: <path>" problems. exists(path) says whether the target exists. */
export function check(root, exists) {
  const problems = [];
  for (const f of sources(root)) {
    for (const p of linkedPaths(readFileSync(join(root, f), "utf8"))) {
      if (!exists(p)) problems.push(`${f}: ${p}`);
    }
  }
  return problems;
}

function main(argv) {
  const i = argv.indexOf("--ref");
  const ref = i >= 0 ? argv[i + 1] : "";
  if (i >= 0 && !ref) { console.error("check-main-links: --ref needs a git ref"); return 2; }
  const root = ".";
  const exists = ref
    ? (p) => { try { execFileSync("git", ["cat-file", "-e", `${ref}:${p}`], { stdio: "ignore" }); return true; } catch { return false; } }
    : (p) => existsSync(join(root, p));
  const problems = check(root, exists);
  if (problems.length) {
    for (const p of problems) console.error(`check-main-links: FAIL: linked file missing${ref ? ` on ${ref}` : ""}: ${p}`);
    return 1;
  }
  console.log(`check-main-links: ok${ref ? ` (on ${ref})` : ""}`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
