import { QUESTIONS, visibleQuestions, buildPrompt } from './prompt.js';

const state = { step: 0, answers: {}, fields: { name: '', goal: '', tz: '' }, copied: false };
let moved = false;

const $ = (id) => document.getElementById(id);
const navMount = $('nav-mount');
const panelMount = $('panel-mount');
const copyMount = $('copy-mount');
const promptOut = $('prompt-out');
const statusLine = $('status');
const hintLine = $('hint');

function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const c of kids) if (c) n.append(c);
  return n;
}

const checkSvg = () => {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('width', '14'); s.setAttribute('height', '14'); s.setAttribute('viewBox', '0 0 14 14'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M2.5 7.5l3 3 6-7');
  p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2'); p.setAttribute('fill', 'none');
  p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  s.append(p);
  return s;
};

const vis = () => visibleQuestions(state.answers);
const currentStep = () => Math.min(state.step, vis().length);
const isDone = (q) => (q.form ? !!(state.fields.name || state.fields.goal) : !!state.answers[q.id]);
const promptText = () => buildPrompt(state.answers, state.fields);

function go(i) {
  moved = true;
  state.step = i;
  state.copied = false;
  renderAll();
}

function copy() {
  const text = promptText();
  const fail = () => { state.copied = 'fail'; renderLive(); };
  try {
    navigator.clipboard.writeText(text).then(() => { state.copied = true; renderLive(); }, fail);
  } catch (e) {
    fail();
  }
}

function renderNav() {
  const list = vis();
  const step = currentStep();
  navMount.replaceChildren();
  const chip = (cur, done) => 'step' + (cur ? ' is-current' : done ? ' is-done' : '');
  list.forEach((q, i) => {
    const cur = i === step, done = isDone(q);
    const inner = el('span', { class: 'step-in' }, String(i + 1), done ? checkSvg() : null);
    const b = el('button', {
      type: 'button', class: chip(cur, done), 'aria-current': cur ? 'step' : 'false',
      'aria-label': 'Question ' + (i + 1) + ': ' + q.title + (done ? ', answered' : ''), onclick: () => go(i),
    }, inner);
    navMount.append(el('li', {}, b));
  });
  const cur = step === list.length;
  navMount.append(el('li', {}, el('button', {
    type: 'button', class: chip(cur, false), 'aria-current': cur ? 'step' : 'false', 'aria-label': 'Your prompt', onclick: () => go(list.length),
  }, el('span', { class: 'step-in' }, 'Prompt'))));
}

function renderQuestion(q, step, total) {
  const legend = el('legend', { id: 'step-h', tabindex: '-1', class: 'q-title', text: q.title });
  const hint = el('p', { class: 'q-hint', text: 'Question ' + (step + 1) + ' of ' + total + '. ' + q.hint });
  const fs = el('fieldset', { class: 'q' }, legend, hint);

  if (q.form) {
    const field = (label, control) => el('label', { class: 'field' }, label, control);
    const bind = (node, key) => node.addEventListener('input', () => { state.fields[key] = node.value; state.copied = false; renderNav(); renderLive(); });
    const name = el('input', { type: 'text', name: 'project-name', autocomplete: 'off', placeholder: 'Recipe Box' });
    const goal = el('textarea', { name: 'project-goal', rows: '3', placeholder: 'A small web app where a family collects and plans meals.' });
    const tz = el('input', { type: 'text', name: 'time-zone', autocomplete: 'off', placeholder: 'Europe/Berlin' });
    name.value = state.fields.name; goal.value = state.fields.goal; tz.value = state.fields.tz;
    bind(name, 'name'); bind(goal, 'goal'); bind(tz, 'tz');
    fs.append(el('div', { class: 'form' }, field('Project name', name), field('Goal in one sentence', goal), field('Time zone', tz)));
  } else if (q.opts) {
    const wrap = el('div', { class: 'opts' });
    for (const o of q.opts) {
      const sel = state.answers[q.id] === o.v;
      const input = el('input', { type: 'radio', name: q.id, value: o.v });
      input.checked = sel;
      const top = el('span', { class: 'opt-top' }, el('span', { class: 'opt-label', text: o.label }), o.rec ? el('span', { class: 'rec', text: 'recommended' }) : null);
      const label = el('label', { class: 'opt' + (sel ? ' is-sel' : '') }, input,
        el('span', { class: 'opt-text' }, top, el('span', { class: 'opt-desc', text: o.desc })));
      input.addEventListener('change', () => {
        state.answers[q.id] = o.v;
        state.copied = false;
        wrap.querySelectorAll('.opt').forEach((l) => l.classList.toggle('is-sel', l.contains(input)));
        renderNav();
        renderLive();
      });
      wrap.append(label);
    }
    fs.append(wrap);
    if (q.days) {
      const daysBox = el('div', { class: 'days-mount' });
      const fill = () => {
        daysBox.replaceChildren();
        if (state.answers[q.id] !== 'days') return;
        const group = el('div', { role: 'group', 'aria-label': 'Release days', class: 'days' });
        for (const d of q.days) {
          const cb = el('input', { type: 'checkbox', name: 'release-day', value: d });
          cb.checked = (state.answers.releaseDays || []).includes(d);
          cb.addEventListener('change', () => {
            const cur = new Set(state.answers.releaseDays || []);
            if (cb.checked) cur.add(d); else cur.delete(d);
            state.answers.releaseDays = q.days.filter((x) => cur.has(x));
            state.copied = false;
            renderNav();
            renderLive();
          });
          group.append(el('label', { class: 'day' }, cb, d));
        }
        daysBox.append(group);
      };
      fill();
      wrap.querySelectorAll('input[type=radio]').forEach((r) => r.addEventListener('change', fill));
      fs.append(daysBox);
    }
  }

  const skip = () => {
    if (q.opts) { delete state.answers[q.id]; if (q.days) delete state.answers.releaseDays; }
    go(step + 1);
  };
  fs.append(el('div', { class: 'actions' },
    el('button', { type: 'button', class: 'btn' + (step === 0 ? ' hidden-btn' : ''), onclick: () => go(Math.max(0, step - 1)), text: 'Back' }),
    el('div', { class: 'actions-right' },
      el('button', { type: 'button', class: 'btn btn-quiet', onclick: skip, text: 'Leave open' }),
      el('button', { type: 'button', class: 'btn btn-go', onclick: () => go(step + 1), text: step === total - 1 ? 'Show my prompt' : 'Next' }))));
  return fs;
}

function renderResult() {
  const open = (promptText().match(/open$/gm) || []).length;
  const note = open === 0 ? 'Nothing left open.' : open === 1 ? 'One value left open. The agent asks only for that one.' : open + ' values left open. The agent asks only for those.';
  const guide = el('a', { href: 'https://github.com/AndreasByr/foreman/blob/main/docs/agent-install.md', text: 'install guide' });
  return el('div', {},
    el('h2', { id: 'step-h', tabindex: '-1', class: 'result-h', text: 'Your prompt is ready' }),
    el('p', { class: 'result-note', text: note }),
    el('ol', { class: 'paste' },
      el('li', { text: 'Open your Claude project, or create one for this repo.' }),
      el('li', { text: 'Paste the prompt into the project chat and send it.' }),
      el('li', {}, 'If the agent cannot install the plugin, it gives you the steps from the ', guide, '.')),
    el('div', { class: 'result-actions' },
      el('button', { type: 'button', class: 'btn btn-go btn-big', 'data-copy': '1', onclick: copy, text: 'Copy prompt' }),
      el('button', { type: 'button', class: 'btn btn-big', onclick: () => go(0), text: 'Change answers' })));
}

function renderPanel() {
  const list = vis();
  const step = currentStep();
  panelMount.replaceChildren(step < list.length ? renderQuestion(list[step], step, list.length) : renderResult());
}

let lastStatus = null;
function renderLive() {
  promptOut.textContent = promptText();
  const label = state.copied === true ? 'Copied' : 'Copy prompt';
  document.querySelectorAll('[data-copy]').forEach((b) => { b.textContent = label; });
  const note = state.copied === 'fail'
    ? 'Copy did not work in this browser. Click into the prompt, select all and copy it by hand.'
    : state.copied ? 'Copied to the clipboard. Paste it into your project agent.' : '';
  hintLine.hidden = !!state.copied;
  if (note !== lastStatus) { statusLine.textContent = note; lastStatus = note; }
  if (currentStep() >= vis().length) {
    const n = panelMount.querySelector('.result-note');
    if (n) {
      const open = (promptText().match(/open$/gm) || []).length;
      n.textContent = open === 0 ? 'Nothing left open.' : open === 1 ? 'One value left open. The agent asks only for that one.' : open + ' values left open. The agent asks only for those.';
    }
  }
}

function renderAll() {
  state.step = currentStep();
  renderNav();
  renderPanel();
  renderLive();
  if (moved) { moved = false; const h = $('step-h'); if (h) h.focus(); }
}

copyMount.append(el('button', { type: 'button', class: 'btn btn-small', 'data-copy': '1', onclick: copy, text: 'Copy prompt' }));
renderAll();
