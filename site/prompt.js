// Prompt builder data and logic. ES module, no dependencies, no DOM.
// Questions and prompt lines are taken unchanged from docs/design-reference/prompt-builder/Main.dc.html.

export const QUESTIONS = [
 {id:'lang', title:'Which language should the agent use?', hint:'For the chat and the project documents. The skill files stay in English.', opts:[
  {v:'de', label:'Deutsch', desc:'Replies, requirements and reports in German.', line:'German'},
  {v:'en', label:'English', desc:'Replies, requirements and reports in English.', line:'English'}]},
 {id:'path', title:'New project or an existing repo?', hint:'This picks the install path. An existing repo is inventoried first and none of your files are overwritten.', opts:[
  {v:'a', rec:true, label:'New project', desc:'No repo yet, or an empty one. The agent starts with the idea and the requirements.', line:'A'},
  {v:'b', label:'Existing repo', desc:'Code, history, maybe a CLAUDE.md and CI. The agent lists what it finds before it installs.', line:'B'}]},
 {id:'profile', title:'What are you building?', hint:'This picks the profile. You can move up later; requirements and roadmap carry over.', opts:[
  {v:'quick', label:'A quick prototype', desc:'Demo or throwaway, under two weeks, one person. One prompt, one session builds it all. No server, no tracker.', line:'Quick (prototype, one session builds it all)'},
  {v:'repo', rec:true, label:'A product that stays', desc:'It gets updates, maybe someone else tests. Branches, checks and briefs live in your repo. You start each run.', line:'Repo (product that stays; I start each run)'},
  {v:'autopilot', label:'Work that runs while I sleep', desc:'A small script on an always-on machine starts runs every 10 minutes. You approve. Needs GitHub and that machine.', line:'Autopilot (unattended runs; I approve)'}]},
 {id:'skill', title:'How well do you know git and the terminal?', hint:'This only sets how much the agent explains.', opts:[
  {v:'new', label:'New to it', desc:'Every command in its own block, with what it does and what success looks like.', line:'beginner: one command at a time, say what it does and what success looks like'},
  {v:'some', rec:true, label:'I copy and paste commands', desc:'Commands in blocks, one line of purpose each.', line:'intermediate: commands in blocks, one line of purpose each'},
  {v:'pro', label:'Comfortable', desc:'Command list and checklist, no explanations unless asked.', line:'comfortable: command list and checklist only'}]},
 {id:'agent', title:'Which coding agent does the work?', hint:'foreman also works with other agents through AGENTS.md.', opts:[
  {v:'cc', rec:true, label:'Claude Code', desc:'Its routines can be started by API, which the autopilot uses.', line:'Claude Code'},
  {v:'other', label:'OpenCode or another agent', desc:'Works through AGENTS.md. Resuming and parallel runs are then up to you.', line:'OpenCode or another agent (AGENTS.md)'}]},
 {id:'github', title:'Do you have GitHub and a repo for this?', hint:'Needed for pull requests, CI guards and the autopilot.', opts:[
  {v:'yes', rec:true, label:'Yes', desc:'Branches dev and main, pull requests, CI checks.', line:'yes'},
  {v:'no', label:'Not yet', desc:'Local git works. The agent lists the steps to add GitHub later.', line:'no, local git for now'}]},
 {id:'tracker', full:true, title:'Where do questions and approvals live?', hint:'One tracker at a time. "In the repo" is fully supported.', opts:[
  {v:'none', rec:true, label:'In the repo', desc:'Questions, answers and test checklists as files under docs/. Nothing to host.', line:'none (questions, answers and UAT as files in the repo)'},
  {v:'itsaplan', label:'itsaplan', desc:'Self-hosted tracker with a dashboard. You answer and approve by comment.', line:'itsaplan'},
  {v:'linear', label:'Linear', desc:'Hosted tracker, one project per version.', line:'Linear'}]},
 {id:'workers', title:'Who writes the code?', hint:'Claude plans and checks the work in every case.', opts:[
  {v:'claude', rec:true, label:'Claude itself', desc:'Nothing extra to set up. Uses your Claude plan only.', line:'Claude builds itself (no delegate module)'},
  {v:'ollama', label:'Cheap workers via Ollama Cloud', desc:'Module delegate. Needs an Ollama Cloud key as an environment variable.', line:'module delegate with Ollama Cloud'},
  {v:'gateway', label:'Workers via a LiteLLM gateway', desc:'Routes to several providers, about 45 min to set up. A ChatGPT plan used this way is not an official client and may break its terms.', line:'modules delegate and gateway (LiteLLM); ask me once about ChatGPT via the gateway and show the risk notice'}]},
 {id:'ui', title:'Does the project have a screen?', hint:'Anything people click: web app, desktop app, mobile app.', opts:[
  {v:'yes', rec:true, label:'Yes, it has a UI', desc:'Design boards come first and you approve them. WCAG 2.2 AA and the UX rules are on.', line:'yes: design boards before any screen, WCAG 2.2 AA, UX rules on'},
  {v:'no', label:'No UI', desc:'Command line tool, library, API or scripts. No boards, no UX rules.', line:'no'}]},
 {id:'release', full:true, title:'How do releases work?', hint:'main only moves on your go, whichever you pick.', days:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], opts:[
  {v:'free', rec:true, label:'Whenever it is ready', desc:'No staging, no fixed day. Fits one person and early versions.', line:'no staging, no fixed release day'},
  {v:'days', label:'Fixed days with staging', desc:'A test environment before production. You pick one or more release days below.', line:'staging before production, releaseDay: open'}]},
 {id:'project', form:true, title:'About the project', hint:'Name, goal and time zone. Leave a field empty and the agent asks only for that.'}
];
export function visibleQuestions(answers) {
  const quick = (answers || {}).profile === 'quick';
  return QUESTIONS.filter((q) => !(quick && q.full));
}

export function buildPrompt(answers, fields) {
 const vis = visibleQuestions(answers);
 const a = answers || {}, f = fields || {}, L = [];
 const val = (q) => { const o = (q.opts||[]).find(x => x.v === a[q.id]); return o ? o.line : 'open'; };
 const get = (id) => { const q = vis.find(x => x.id === id); return q ? val(q) : null; };
 const guide = 'https://github.com/AndreasByr/foreman/blob/main/docs/agent-install.md';
 if (a.path === 'b') {
  L.push('This project already has a repo and I want to switch it to foreman');
  L.push('(https://github.com/AndreasByr/foreman). Read');
  L.push(guide);
  L.push('and follow path B (existing project). First inventory the repo and show me the result.');
  L.push('Install foreman without overwriting my files and keep my CLAUDE.md.');
 } else {
  L.push(a.path === 'a' ? 'I want to start a new project with foreman (https://github.com/AndreasByr/foreman).' : 'I want to use foreman (https://github.com/AndreasByr/foreman) for this project.');
  L.push('Read');
  L.push(guide);
  L.push(a.path === 'a' ? 'and follow path A (new project).' : 'and pick path A (new project) or path B (existing repo) after one look at the repo.');
 }
 L.push('Install the plugin if needed. If you cannot install it yourself, tell me so and give me the steps to install it myself.');
 L.push('');
 L.push('My setup answers are below.');
 L.push('Do not ask them again. Ask only for values marked "open", in one round.');
 L.push('');
 L.push('Language: ' + get('lang'));
 L.push('Path: ' + get('path'));
  L.push('Setup: a Claude project; the project chat is the coordinator, each piece of work runs in its own thread.');
 L.push('Profile: ' + get('profile'));
 L.push('Explanation depth: ' + get('skill'));
 L.push('Coding agent: ' + get('agent'));
 L.push('GitHub: ' + get('github'));
 if (get('tracker')) L.push('Tracker: ' + get('tracker'));
 L.push('Workers: ' + get('workers'));
 L.push('UI: ' + get('ui'));
 if (get('release')) {
  const rq = QUESTIONS.find(x => x.id === 'release');
  const picked = Array.isArray(a.releaseDays) ? rq.days.filter(d => a.releaseDays.includes(d)) : [];
  L.push('Release: ' + (a.release === 'days' && picked.length ? 'staging before production, releaseDay: ' + JSON.stringify(picked) : get('release')));
 }
 if (a.profile === 'autopilot') L.push('Always-on machine for the dispatcher: open');
 L.push('Project name: ' + (String(f.name || '').trim() || 'open'));
 L.push('Goal: ' + (String(f.goal || '').trim() || 'open'));
 L.push('Time zone: ' + (String(f.tz || '').trim() || 'open'));
 L.push('');
 if (a.profile === 'quick') {
  L.push('Next: run foreman-quick with these answers and write the prompt file.');
 } else {
  L.push('Next:');
  L.push('1. Run foreman-setup with these answers. Skip every question they settle. Show the summary once for my confirmation.');
  L.push(a.path === 'b' ? '2. Then inventory the repo and install as the guide says for path B. No roast.' : '2. Then run foreman-project for this project.');
  L.push('3. Finish with foreman-project-mode, so the project chat and every thread follow the foreman rules.');
 }
 L.push('Never ask for keys or tokens. I set them as environment variables myself.');
 return L.join('\n');
}
