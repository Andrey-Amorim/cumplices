import { h } from '../../../core/util.js';
import { vibrate } from '../../../core/sfx.js';

// "." = piscada curta, "-" = piscada longa.
export const T3 = [['...', 'LUA'], ['..-', 'SOL'], ['.-.', 'MAR'], ['.--', 'RIO'], ['-..', 'CÉU'], ['-.-', 'MEL'], ['--.', 'FOGO'], ['---', 'GELO']];
export const T4 = [['....', 'NEVE'], ['...-', 'VENTO'], ['..-.', 'PEDRA'], ['..--', 'OURO'], ['.-..', 'NUVEM'], ['.-.-', 'TROVÃO'],
  ['.--.', 'AREIA'], ['-...', 'LAGO'], ['-.-.', 'FLOR'], ['-..-', 'PRATA'], ['--..', 'FOLHA'], ['----', 'BRASA']];

export const meta = { name: 'Pulso', rule: () => 'fala' };

export function gen(R, diff) {
  const tb = diff === 1 ? T3 : T4;
  const idx = R.int(tb.length);
  const n = diff === 3 ? 6 : 4;
  const others = R.sample([...tb.keys()].filter(i => i !== idx), n - 1);
  return { t: diff === 1 ? 3 : 4, idx, opts: R.shuffle([idx, ...others]), fast: diff === 3 };
}

export function bomb({ params, api }) {
  const tb = params.t === 3 ? T3 : T4;
  const pat = tb[params.idx][0];
  const sh = params.fast ? 170 : 240, lg = params.fast ? 500 : 700, gap = params.fast ? 200 : 270, pause = params.fast ? 1200 : 1600;
  const seq = [];
  for (const c of pat) seq.push(c === '.' ? sh : lg, gap);
  seq[seq.length - 1] = pause;
  const lamp = h('button', { class: 'lamp', 'aria-label': 'Luz do pulso. Toque para sentir a vibração.' });
  let on = true, k = 0, timer = null;
  const stop = () => { on = false; clearTimeout(timer); lamp.classList.remove('on'); };
  const step = () => {
    if (!on) return;
    lamp.classList.toggle('on', k % 2 === 0);
    timer = setTimeout(() => { k = (k + 1) % seq.length; step(); }, seq[k]);
  };
  step();
  lamp.addEventListener('click', () => vibrate(seq.slice(0, -1)));
  api.onStop(stop);
  const opts = h('div', { class: 'pulse-opts' }, params.opts.map(i => {
    const b = h('button', { class: 'word' }, tb[i][1]);
    b.addEventListener('click', () => {
      if (!api.alive() || b.disabled) return;
      if (i === params.idx) { b.classList.add('ok'); stop(); api.solve(); }
      else { b.disabled = true; b.classList.add('bad'); api.strike('Palavra errada'); }
    });
    return b;
  }));
  return h('div', { class: 'pulso' },
    h('p', { class: 'mod-hint' }, 'Descreva o ritmo da luz: cada piscada é curta ou longa? Toque na luz para sentir a vibração.'),
    lamp, opts);
}

export function manual({ params }) {
  const tb = params.t === 3 ? T3 : T4;
  return h('div', { class: 'man-pulso' },
    h('p', null, `Seu par descreve o ritmo da luz: ${params.t} piscadas, curtas (bolinha) ou longas (traço). Ache o ritmo na tabela e diga a palavra.`),
    h('table', { class: 'pulse-table' }, h('tbody', null, tb.map(([p, w]) =>
      h('tr', null, h('td', null, h('span', { class: 'pat' }, [...p].map(c => h('i', { class: c === '.' ? 's' : 'l' })))), h('td', null, w))))));
}
