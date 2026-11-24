import { h, norm } from '../../../core/util.js';
import { SENHAS } from '../words.js';

export const meta = { name: 'Senha de 5 Chances', rule: p => (p.variant === 'desenho' ? 'manual-desenho' : 'manual-mimica') };

const mostra = w => w.split('|')[0];
const singular = s => s.replace(/s$/, '');
export function confere(guess, w) {
  const g = norm(guess);
  if (!g) return false;
  return w.split('|').map(norm).some(a => a === g || singular(a) === singular(g));
}

export function gen(R, diff, { variant }) {
  return { variant, words: R.sample(SENHAS[diff], 3) };
}

export function bomb({ params, api }) {
  let i = 0, left = 5;
  const dots = h('div', { class: 'dots', 'aria-label': 'Chances' });
  const msg = h('p', { class: 'mod-hint', 'aria-live': 'polite' }, 'Você tem 5 chances. Cada erro tira 10 segundos.');
  const inp = h('input', { class: 'senha-in', placeholder: 'Digite a palavra', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Senha' });
  const btn = h('button', { class: 'btn small' }, 'Tentar');
  const draw = () => dots.replaceChildren(...Array.from({ length: 5 }, (_, k) => h('i', { class: k < left ? 'on' : '' })));
  const tentar = () => {
    if (!api.alive()) return;
    if (!inp.value.trim()) return;
    if (confere(inp.value, params.words[i])) {
      inp.disabled = true; btn.disabled = true;
      msg.textContent = 'Senha certa!';
      api.solve();
      return;
    }
    left--;
    api.penalty(10);
    inp.value = '';
    inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
    if (left <= 0) {
      api.strike('As 5 chances acabaram');
      if (i < 2) { i++; msg.textContent = 'Chances esgotadas. Peça ao seu par a próxima palavra do manual.'; }
      else msg.textContent = 'Chances esgotadas. Continuem na mesma palavra.';
      left = 5;
    } else {
      msg.textContent = `Errou: menos 10 segundos. Restam ${left} chances.`;
    }
    draw();
  };
  btn.addEventListener('click', tentar);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') tentar(); });
  draw();
  return h('div', { class: 'senha' },
    h('p', { class: 'variant' }, params.variant === 'desenho' ? 'Seu par vai DESENHAR a palavra no próprio celular.' : 'Seu par vai fazer MÍMICA da palavra.'),
    dots, h('div', { class: 'senha-row' }, inp, btn), msg);
}

export function manual({ params }) {
  let shown = 1;
  const list = h('div', { class: 'senha-words' });
  const more = h('button', { class: 'btn small ghost' }, 'As chances acabaram: mostrar a próxima palavra');
  const render = () => {
    list.replaceChildren(...params.words.slice(0, shown).map((w, k) => h('div', { class: 'senha-word' },
      h('small', null, k === 0 ? 'Palavra secreta' : `Palavra ${k + 1}`), h('b', null, mostra(w).toUpperCase()))));
    more.hidden = shown >= 3;
  };
  more.addEventListener('click', () => { shown = Math.min(3, shown + 1); render(); });
  render();
  const desenho = params.variant === 'desenho';
  return h('div', { class: 'man-senha' },
    h('p', null, desenho
      ? 'Desenhe a palavra no quadro e mostre a tela para seu par. Sem letras, sem números e sem falar.'
      : 'Faça mímica da palavra. Sem falar, sem soletrar e sem desenhar letras no ar.'),
    list, more, desenho && drawPad());
}

function drawPad() {
  const c = h('canvas', { class: 'pad', 'aria-label': 'Quadro de desenho' });
  let ctx = null, drawing = false, last = null;
  const fit = () => {
    const r = c.getBoundingClientRect();
    if (!r.width) return;
    const d = window.devicePixelRatio || 1;
    c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
    ctx = c.getContext('2d');
    ctx.scale(d, d);
    ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = '#211c15';
  };
  const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener('pointerdown', e => {
    if (!ctx) fit();
    if (!ctx) return;
    drawing = true; last = pos(e);
    try { c.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ }
    ctx.beginPath(); ctx.arc(last[0], last[1], 2.5, 0, Math.PI * 2); ctx.fill();
  });
  c.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e);
    ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
    last = p;
  });
  const end = () => { drawing = false; };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);
  const limpar = h('button', { class: 'btn small ghost', onclick: () => { if (!ctx) fit(); if (ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.restore(); } } }, 'Limpar');
  requestAnimationFrame(() => requestAnimationFrame(fit));
  return h('div', { class: 'pad-wrap' }, c, h('div', { class: 'pad-tools' }, limpar));
}
