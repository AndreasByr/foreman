// Tests for the prompt builder page in site/: prompt logic, static style rules, Pages workflow.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0, passes = 0;
const ok = (cond, name) => { if (cond) passes++; else { fails++; console.log('FAIL: ' + name); } };
const read = (p) => existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : '';

const mod = await import(pathToFileURL(join(root, 'site/prompt.js')).href).catch((e) => ({ _err: e }));
const { QUESTIONS, visibleQuestions, buildPrompt } = mod;
ok(Array.isArray(QUESTIONS), 'site/prompt.js exports QUESTIONS');
ok(typeof visibleQuestions === 'function', 'exports visibleQuestions');
ok(typeof buildPrompt === 'function', 'exports buildPrompt');

if (Array.isArray(QUESTIONS) && typeof visibleQuestions === 'function' && typeof buildPrompt === 'function') {
  const ids = QUESTIONS.map((q) => q.id).join(',');
  ok(ids === 'lang,path,profile,skill,agent,github,tracker,workers,ui,release,project', 'question order: ' + ids);
  for (const q of QUESTIONS) {
    ok(q.title && q.hint, `question ${q.id} has title and hint`);
    if (q.opts) {
      ok(q.opts.filter((o) => o.rec).length <= 1, `question ${q.id} has at most one recommended option`);
      ok(q.opts.every((o) => o.v && o.label && o.desc && o.line), `options of ${q.id} have v, label, desc, line`);
    }
  }
  ok(QUESTIONS.filter((q) => q.opts && !q.opts.some((o) => o.rec)).map((q) => q.id).join(',') === 'lang', 'every choice question but language has a recommendation');
  ok(visibleQuestions({}).length === 11, 'eleven questions by default');
  const quickIds = visibleQuestions({ profile: 'quick' }).map((q) => q.id);
  ok(quickIds.length === 9 && !quickIds.includes('tracker') && !quickIds.includes('release'), 'quick hides tracker and release');

  const full = { lang: 'de', path: 'a', profile: 'repo', skill: 'some', agent: 'cc', github: 'yes', tracker: 'none', workers: 'claude', ui: 'yes', release: 'free' };
  const fields = { name: 'Recipe Box', goal: 'A small web app where a family collects and plans meals.', tz: 'Europe/Berlin' };
  const p = buildPrompt(full, fields);
  const lines = p.split('\n');
  ok(lines[0] === 'I want to start a new project with foreman (https://github.com/AndreasByr/foreman).', 'path A first line matches README: ' + lines[0]);
  ok(p.includes('https://github.com/AndreasByr/foreman/blob/main/docs/agent-install.md'), 'links agent-install.md');
  ok(p.includes('and follow path A (new project).'), 'path A named');
  ok(lines.includes('Install the plugin if needed. If you cannot install it yourself, tell me so and give me the steps to install it myself.'), 'install line matches README');
  ok(!/\bopen$/m.test(p), 'full answers leave nothing open');
  for (const l of ['Language: German', 'Path: A', 'Profile: Repo (product that stays; I start each run)', 'Coding agent: Claude Code', 'GitHub: yes',
    'Tracker: none (questions, answers and UAT as files in the repo)', 'Workers: Claude builds itself (no delegate module)',
    'UI: yes: design boards before any screen, WCAG 2.2 AA, UX rules on', 'Release: no staging, no fixed release day',
    'Project name: Recipe Box', 'Time zone: Europe/Berlin', '2. Then run foreman-project for this project.',
    'Never ask for keys or tokens. I set them as environment variables myself.']) ok(lines.includes(l), 'line present: ' + l);

  const b = buildPrompt({ ...full, path: 'b' }, fields);
  ok(b.startsWith('This project already has a repo and I want to switch it to foreman\n(https://github.com/AndreasByr/foreman). Read'), 'path B opening matches README');
  ok(b.includes('and follow path B (existing project). First inventory the repo and show me the result.'), 'path B inventory line');
  ok(b.includes('Install foreman without overwriting my files and keep my CLAUDE.md.'), 'path B keeps CLAUDE.md');
  ok(b.includes('No roast.'), 'path B skips the roast');

  const empty = buildPrompt({}, { name: '', goal: '', tz: '' });
  ok((empty.match(/: open$/gm) || []).length === 13, 'empty answers: 13 open values, got ' + (empty.match(/: open$/gm) || []).length);
  ok(empty.split('\n')[0] === 'I want to use foreman (https://github.com/AndreasByr/foreman) for this project.', 'no path: neutral opening');

  const rel = mod.QUESTIONS.find((x) => x.id === 'release');
  ok(!JSON.stringify(rel.opts).includes('Friday') && !rel.hint.includes('Friday'), 'release options name no fixed weekday');
  ok(rel.opts.some((o) => o.v === 'days') && rel.opts.find((o) => o.rec).v === 'free', 'release offers "days", "free" stays recommended');
  ok(Array.isArray(rel.days) && rel.days.join() === 'Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday', 'release question lists the seven weekdays');
  const rd = buildPrompt({ ...full, release: 'days', releaseDays: ['Thursday', 'Monday'] }, fields);
  ok(rd.includes('Release: staging before production, releaseDay: ["Monday","Thursday"]'), 'several days in week order as a list');
  const r1 = buildPrompt({ ...full, release: 'days', releaseDays: ['Friday'] }, fields);
  ok(r1.includes('releaseDay: ["Friday"]'), 'one day still written as a list');
  const r0 = buildPrompt({ ...full, release: 'days' }, fields);
  ok(/^Release: staging before production, releaseDay: open$/m.test(r0), 'no day picked: releaseDay open');
  const q = buildPrompt({ ...full, profile: 'quick', tracker: 'itsaplan', release: 'days' }, fields);
  ok(!q.includes('Tracker:') && !q.includes('Release:'), 'quick prompt has no tracker or release line');
  ok(q.includes('Next: run foreman-quick with these answers and write the prompt file.'), 'quick ends with foreman-quick');

  const ap = buildPrompt({ ...full, profile: 'autopilot' }, fields);
  ok(ap.includes('Always-on machine for the dispatcher: open'), 'autopilot asks for the machine');
  ok(buildPrompt({ ...full, workers: 'gateway' }, fields).includes('show the risk notice'), 'gateway answer carries the risk notice');
}

// static page rules
const html = read('site/index.html'), css = read('site/style.css'), js = read('site/app.js');
ok(/<html lang="en">/.test(html), 'index.html has lang="en"');
ok(/<script type="module" src="\.\/app\.js"><\/script>/.test(html), 'index.html loads app.js as module');
ok(html.includes('Answer the setup questions once.'), 'h1 text from the board');
ok(html.includes('What foreman is'), 'explanation section present');
ok(html.includes('built for a Claude project') && html.includes('coordinator'), 'explanation names the Claude project and the coordinator');
ok(/project chat/.test(js), 'paste steps name the project chat');
ok(/<main\b/.test(html) && /class="skip"/.test(html), 'main landmark and skip link');
ok(!/fonts\.(googleapis|gstatic)\.com/.test(html + css), 'fonts are self-hosted, no Google requests');
ok(/@font-face/.test(css) && /url\(['"]?\.\/fonts\//.test(css), 'style.css loads fonts from ./fonts/');
ok(!/<pre(?![^>]*role="region")[^>]*aria-labelledby/.test(html), 'no aria-labelledby on a bare pre');
const noteExpr = (js.match(/const note = (state\.copied[\s\S]*?);\n/) || [])[1] || '';
ok(/<p[^>]*id="status"[^>]*role="status"|<p[^>]*role="status"[^>]*id="status"/.test(html) && /:\s*''\s*$/.test(noteExpr) && !/Skipped/.test(noteExpr), 'status region only speaks after a copy (note defaults to empty)');
ok(/<p id="hint"(?![^>]*(role=|aria-live))[^>]*>Skipped/.test(html), 'hint is a plain paragraph, not a live region');
ok(/hintLine\.hidden\s*=\s*!!state\.copied/.test(js), 'hint comes back when the prompt changes after a copy');
const ofl = existsSync(new URL('../site/fonts/OFL.txt', import.meta.url)) ? readFileSync(new URL('../site/fonts/OFL.txt', import.meta.url), 'utf8') : '';
ok(/SIL OPEN FONT LICENSE Version 1\.1/.test(ofl) && /PERMISSION & CONDITIONS/.test(ofl) && /DISCLAIMER/.test(ofl), 'site/fonts/OFL.txt carries the full OFL 1.1 text');
ok(['Copyright 2016 The Inter Project Authors', 'Copyright 2020 The Space Grotesk Project Authors', 'Copyright 2020-2024 The Atkinson Hyperlegible Mono Project Authors'].every((c) => ofl.includes(c)), 'OFL.txt names all three copyright holders');
ok(css.length > 0 && !/border(-[a-z]+)?\s*:\s*(?!0\b|none\b)[^;]*\d+px[^;]*(solid|dashed|dotted)/.test(css), 'no borders in style.css');
ok(!/transition\s*:\s*all/.test(css), 'no transition: all');
ok(/prefers-reduced-motion/.test(css), 'reduced motion handled');
ok(/:focus-visible/.test(css), 'focus-visible styled');
ok(/overflow-x:\s*clip/.test(css), 'overflow-x: clip on html and body');
ok(!/Host Grotesk/i.test(html + css), 'no Host Grotesk');
ok(/#080F0F/i.test(css), 'onyx black #080F0F used');
const literalColors = css.replace(/:root\s*\{[^}]*\}/, '').match(/#[0-9a-fA-F]{3,8}\b/g) || [];
ok(literalColors.length === 0, 'colors only as tokens outside :root: ' + literalColors.join(' '));
ok(/type:\s*'checkbox'/.test(js) && /role:\s*'group'/.test(js), 'day picker uses native checkboxes in a named group');
ok(/input\[type=checkbox\]/.test(css), 'checkboxes styled');
ok(/navigator\.clipboard/.test(js) && /import\s*\{[^}]*buildPrompt[^}]*\}\s*from\s*'\.\/prompt\.js'/.test(js), 'app.js copies and imports buildPrompt');

// Pages workflow: manual only
const wf = read('.github/workflows/pages.yml');
ok(/workflow_dispatch/.test(wf), 'pages workflow runs by hand');
const onBlock = (wf.match(/^on:\s*\n((?:[ \t]+.*\n?)*)/m) || [, ''])[1];
const triggers = [...onBlock.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]);
ok(triggers.join(',') === 'workflow_dispatch', 'pages workflow triggers only on workflow_dispatch: ' + triggers.join(','));
ok((wf.match(/uses:\s*\S+/g) || []).every((u) => /@[0-9a-f]{40}\b/.test(u)) && /uses:/.test(wf), 'pages workflow pins actions to commit SHAs');
ok(/path:\s*\.?\/?site/.test(wf), 'pages workflow uploads site/');

console.log(`prompt builder: ${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
