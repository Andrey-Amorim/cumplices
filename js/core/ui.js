import { h, ico } from './util.js';
import { sfx } from './sfx.js';
import { cleanCode, fmtCode } from './code.js';

// Navegação simples: uma pilha de telas, ligada ao botão Voltar do celular.
export const routes = {};
let stack = [];
let current = null;
let skip = 0;

function leave() {
  if (current && current.cleanups) {
    for (const f of current.cleanups) { try { f(); } catch (e) { /* ignora */ } }
    current.cleanups = null;
  }
}

function paint(animate = true) {
  document.body.dataset.theme = current.opts.theme || '';
  const app = document.getElementById('app');
  const node = current.render();
  if (animate && node.classList) node.classList.add('enter');
  app.replaceChildren(node);
  if (animate) window.scrollTo(0, 0);
}

export function go(render, opts = {}) {
  leave();
  if (opts.root) stack = [];
  else if (current && !opts.replace) stack.push(current);
  current = { render, opts };
  paint();
  if (!opts.root && !opts.replace) {
    try { history.pushState({ d: stack.length }, ''); } catch (e) { /* ignora */ }
  }
}

export function repaint() {
  const y = window.scrollY;
  leave();
  paint(false);
  window.scrollTo(0, y);
}

export function onCleanup(fn) {
  if (current) (current.cleanups ||= []).push(fn);
}

export function goHome() { go(routes.home, { root: true }); }

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', async () => {
    if (skip) { skip--; return; }
    if (!stack.length) { semPilha(); return; }
    const guard = current && current.opts.guard;
    if (guard) {
      try { history.pushState({ d: stack.length }, ''); } catch (e) { /* ignora */ }
      if (!(await guard())) return;
      skip++;
      history.back();
    }
    leave();
    current = stack.pop();
    paint();
  });
}

// Sem tela anterior (ex.: depois de "Menu do jogo"), Voltar leva ao início em vez de não fazer nada.
function semPilha() {
  if (!current || !routes.home || current.render === routes.home || current.render === routes.onboarding) return;
  leave();
  current = { render: routes.home, opts: { root: true } };
  paint();
}

export function back() { if (stack.length) history.back(); else semPilha(); }

export function header(title, { back: showBack = true, right = null } = {}) {
  return h('header', { class: 'bar' },
    showBack
      ? h('button', { class: 'icon-btn', 'aria-label': 'Voltar', onclick: () => back() }, ico('back'))
      : h('span', { class: 'icon-gap' }),
    h('h1', null, title),
    right || h('span', { class: 'icon-gap' }));
}

export function tabbar(active) {
  const items = [['home', 'Jogos', 'games'], ['placar', 'Placar', 'trophy'], ['vales', 'Vales', 'ticket'], ['ajustes', 'Ajustes', 'gear']];
  return h('nav', { class: 'tabbar', 'aria-label': 'Seções' },
    items.map(([r, label, i]) => h('button', {
      class: 'tab' + (r === active ? ' on' : ''),
      'aria-current': r === active ? 'page' : null,
      onclick: () => { if (r !== active) go(routes[r], { root: true }); }
    }, ico(i), h('span', null, label))));
}

export function dialog({ title, text, buttons = [{ label: 'Ok', value: true }] }) {
  return new Promise(res => {
    const close = v => { wrap.remove(); res(v); };
    const wrap = h('div', { class: 'dlg-wrap' },
      h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true' },
        title && h('h2', null, title),
        text && (typeof text === 'string' ? h('p', null, text) : text),
        h('div', { class: 'dlg-btns' }, buttons.map(b => h('button', { class: 'btn ' + (b.cls || ''), onclick: () => close(b.value) }, b.label)))));
    document.getElementById('layer').append(wrap);
    const first = wrap.querySelector('.btn:last-child');
    if (first) first.focus();
  });
}

export const confirmDlg = (title, text, yes = 'Sim', no = 'Cancelar') =>
  dialog({ title, text, buttons: [{ label: no, value: false, cls: 'ghost' }, { label: yes, value: true }] });

// Some com os avisos que ainda estão na tela (ex.: ao trocar de etapa).
export const limparAvisos = () => document.querySelectorAll('#layer .toast').forEach(t => t.remove());

export function toast(msg, ms = 2600) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.getElementById('layer').append(t);
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 450);
}

export function countdown(n = 3) {
  return new Promise(res => {
    const el = h('div', { class: 'count', 'aria-live': 'assertive' }, String(n));
    document.getElementById('layer').append(el);
    sfx.beep();
    let k = n;
    const t = setInterval(() => {
      k--;
      if (k <= 0) { clearInterval(t); el.remove(); sfx.go(); res(); }
      else { el.textContent = k; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; sfx.beep(); }
    }, 850);
  });
}

// Aceita meia estrela (ex.: 4.5).
export function stars(n, max = 3, cls = '') {
  const cheias = Math.floor(n), meia = n - cheias >= 0.5;
  return h('span', { class: 'stars ' + cls, role: 'img', 'aria-label': `${String(n).replace('.', ',')} de ${max} estrelas` },
    Array.from({ length: max }, (_, i) => h('i', { class: i < cheias ? 'on' : i === cheias && meia ? 'half' : '' }, '★')));
}

// Campo de código com formatação automática (XXX-XXXX).
export function codeField(id, value, onInput) {
  const inp = h('input', {
    id, class: 'code-input', inputmode: 'text', autocomplete: 'off', autocapitalize: 'characters',
    spellcheck: 'false', maxlength: '8', placeholder: 'XXX-XXXX', value: value ? fmtCode(cleanCode(value)) : ''
  });
  inp.addEventListener('input', () => {
    const c = cleanCode(inp.value).slice(0, 7);
    const f = fmtCode(c);
    if (inp.value !== f) inp.value = f;
    if (onInput) onInput(c);
  });
  return inp;
}

export function howTo(title, steps, theme) {
  return () => h('div', { class: 'screen' },
    header(title),
    h('ol', { class: 'howto' }, steps.map(s => h('li', null, h('p', null, s)))),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn', onclick: () => back() }, 'Entendi'));
}
