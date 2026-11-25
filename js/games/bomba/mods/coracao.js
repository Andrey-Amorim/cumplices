import { h } from '../../../core/util.js';
import { sfx, vibrate } from '../../../core/sfx.js';

// Coração: quem lê o manual bate o ritmo com palmas; quem segura a bomba repete tocando no coração.
// Um ritmo é a sequência de intervalos entre as batidas: c = curto, l = longo.
export const CORES = [
  { nome: 'vermelho', hex: '#ff4d5e' },
  { nome: 'roxo', hex: '#b26bff' },
  { nome: 'laranja', hex: '#ff9a3c' }
];
export const FAIXAS = [
  { nome: 'abaixo de 70', min: 48, max: 69 },
  { nome: 'de 70 a 99', min: 70, max: 99 },
  { nome: '100 ou mais', min: 100, max: 140 }
];

// Todos os ritmos com n intervalos, menos os que só diferem pelo andamento (lll = ccc).
export function ritmos(n) {
  const out = [];
  for (let m = 0; m < 2 ** n; m++) {
    const r = [...Array(n)].map((_, i) => ((m >> (n - 1 - i)) & 1 ? 'l' : 'c')).join('');
    if (!r.includes('c')) continue;
    out.push(r);
  }
  return out;
}

// Classifica as batidas que a pessoa tocou: intervalo longo é pelo menos 1,6 vez o menor e 180 ms a mais.
export function ler(tempos) {
  const gaps = tempos.slice(1).map((t, i) => t - tempos[i]);
  if (!gaps.length) return '';
  const min = Math.min(...gaps);
  return gaps.map(g => (g >= 1.6 * min && g - min >= 180 ? 'l' : 'c')).join('');
}

export const meta = { name: 'Coração', rule: () => 'manual-palmas' };

export function gen(R, diff) {
  const nc = diff === 1 ? 3 : 4;                    // intervalos: 4 ou 5 batidas
  const nf = diff === 1 ? 1 : diff === 2 ? 2 : 3;   // faixas de batimento na tabela
  const etapas = diff === 1 ? 1 : diff === 2 ? 2 : 3;
  const tabela = R.sample(ritmos(nc), CORES.length * nf);    // tabela[cor * nf + faixa]
  const lista = [];
  let antes = -1;
  for (let k = 0; k < etapas; k++) {
    let cor, faixa;
    do { cor = R.int(CORES.length); faixa = R.int(nf); } while (cor * nf + faixa === antes);
    antes = cor * nf + faixa;
    const F = nf === 1 ? FAIXAS[R.int(3)] : FAIXAS[nf === 2 ? [0, 2][faixa] : faixa];
    const bpm = F.min + R.int(F.max - F.min + 1);
    lista.push({ cor, faixa, bpm, ritmo: tabela[cor * nf + faixa] });
  }
  return { nc, nf, tabela, etapas: lista };
}

const HEART = 'M50 88 C20 66 4 48 4 30 C4 14 16 4 30 4 C40 4 46 10 50 17 C54 10 60 4 70 4 C84 4 96 14 96 30 C96 48 80 66 50 88 Z';

export function bomb({ params, api }) {
  let k = 0, toques = [], espera = null;
  const dots = h('div', { class: 'dots' });
  const status = h('p', { class: 'cor-status', 'aria-live': 'polite' }, 'Toque no coração no ritmo que seu par bater.');
  const bpm = h('span', { class: 'cor-bpm' });
  const svg = h('div', { class: 'cor-svg' });
  const btn = h('button', { class: 'cor-btn', 'aria-label': 'Coração: toque no ritmo' }, svg);
  const desenhar = () => {
    const et = params.etapas[k];
    dots.replaceChildren(...params.etapas.map((_, i) => h('i', { class: i < k ? 'on' : '' })));
    svg.innerHTML = `<svg viewBox="0 0 100 92" role="img" aria-label="Coração ${CORES[et.cor].nome}"><path d="${HEART}" fill="${CORES[et.cor].hex}"/><path d="M18 46 h18 l6 -14 l8 28 l7 -20 l5 6 h20" fill="none" stroke="#2a0f14" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/></svg>`;
    btn.style.setProperty('--batida', (60 / et.bpm).toFixed(3) + 's');
    bpm.textContent = `${et.bpm} BPM`;
  };
  const avaliar = () => {
    espera = null;
    const tempos = toques; toques = [];
    btn.classList.remove('ouvindo');
    if (!api.alive()) return;
    if (tempos.length < 3) { status.textContent = 'Bata o ritmo inteiro, do começo ao fim.'; return; }
    const et = params.etapas[k];
    if (tempos.length !== params.nc + 1) {
      api.penalty(5);
      status.textContent = `${tempos.length} batidas não é o ritmo. Peça para seu par bater de novo.`;
      return;
    }
    if (ler(tempos) !== et.ritmo) { api.strike('Arritmia'); status.textContent = 'Arritmia! O número de batidas estava certo, o ritmo não.'; return; }
    k++;
    if (k >= params.etapas.length) {
      dots.replaceChildren(...params.etapas.map(() => h('i', { class: 'on' })));
      btn.classList.add('estavel'); status.textContent = 'Batimento estável.';
      api.solve();
    } else { api.tap(); status.textContent = 'Isso! O coração mudou. Descreva de novo.'; desenhar(); }
  };
  btn.addEventListener('pointerdown', ev => {
    ev.preventDefault();
    if (!api.alive()) return;
    toques.push(performance.now());
    btn.classList.add('ouvindo');
    btn.classList.remove('tum'); void btn.offsetWidth; btn.classList.add('tum');
    sfx.batida(0); vibrate(25);
    status.textContent = `${toques.length} ${toques.length === 1 ? 'batida' : 'batidas'}…`;
    clearTimeout(espera);
    espera = setTimeout(avaliar, 1700);
  });
  api.onStop(() => clearTimeout(espera));
  desenhar();
  return h('div', { class: 'cor' },
    h('p', { class: 'mod-hint' }, 'Diga a cor do coração e o batimento. Seu par só pode bater palmas: repita o ritmo tocando no coração.'),
    dots, h('div', { class: 'cor-monitor' }, btn, bpm), status);
}

export function desenhoRitmo(r) {
  const parts = [h('i', { class: 'b' })];
  for (const c of r) parts.push(h('span', { class: c === 'l' ? 'gap l' : 'gap' }), h('i', { class: 'b' }));
  return h('span', { class: 'ritmo', 'aria-label': `Ritmo: ${[...r].map(c => (c === 'l' ? 'pausa longa' : 'pausa curta')).join(', ')}` }, parts);
}

export function manual({ params }) {
  const { nf } = params;
  const faixas = nf === 1 ? [] : nf === 2 ? [FAIXAS[0], FAIXAS[2]] : FAIXAS;
  return h('div', { class: 'man-cor' },
    h('p', null, `Seu par descreve o coração: a cor${nf > 1 ? ' e o batimento (BPM)' : ''}. Ache o ritmo abaixo e bata palmas, sem falar nada: cada bolinha é uma palma, e o espaço entre elas é a pausa, curta ou longa. Repita quantas vezes for preciso.`),
    nf === 2 && h('p', { class: 'small' }, 'Batimento de 70 a 99? Esta bomba não usa: se aparecer, confira de novo.'),
    h('table', { class: 'cor-tab' },
      h('thead', null, h('tr', null, h('th', null, 'Cor'), nf > 1 && h('th', null, 'Batimento'), h('th', null, 'Ritmo'))),
      h('tbody', null, CORES.flatMap((c, ci) => [...Array(nf)].map((_, fi) => h('tr', { class: fi === nf - 1 ? 'fim-cor' : '' },
        h('th', null, fi === 0 && h('span', null, h('span', { class: 'cm-tinta', style: `background:${c.hex}` }), c.nome)),
        nf > 1 && h('td', { class: 'faixa' }, faixas[fi].nome),
        h('td', null, desenhoRitmo(params.tabela[ci * nf + fi]))))))),
    h('p', { class: 'small' }, `${params.etapas.length > 1 ? `São ${params.etapas.length} corações seguidos. ` : ''}O andamento não importa: só a diferença entre pausa curta e longa. Pausa longa é mais ou menos o dobro da curta.`));
}
