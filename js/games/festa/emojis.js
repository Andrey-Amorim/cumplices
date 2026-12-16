// Filme em Emojis: um celular na mesa, os dois veem os emojis e correm para falar o nome.
import { h, ico, fmtTime } from '../../core/util.js';
import { go, header, howTo, repaint, onCleanup } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { Rand, randomSeed } from '../../core/rng.js';
import { EMOJIS, CATS } from './emojis-data.js';
import { anotarResultado } from '../../core/resultado.js';

const T = { theme: 'festa' };
const RODADA = 12;
const SEGUNDOS = 30;
const cur = () => (S.current && S.current.game === 'emojis' ? S.current : null);
const st = () => (S.emojis ||= { vistos: [], partidas: 0, cats: ['f', 's', 'g'] });

export function emojisHome() {
  const s = st();
  const c = cur();
  const disponiveis = EMOJIS.filter(e => s.cats.includes(e[0])).length;
  return h('div', { class: 'screen' },
    header('Filme em Emojis'),
    h('div', { class: 'festa-capa emojis' },
      h('span', { class: 'kicker' }, 'Competitivo · um celular na mesa'),
      h('div', { class: 'em-exemplo', 'aria-hidden': 'true' }, '🚢🧊💔'),
      h('h2', null, 'Quem falar o nome primeiro leva o ponto.')),
    c && c.fase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), `Continuar (${c.i + 1} de ${RODADA})`),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Categorias'),
      h('div', { class: 'chips' }, Object.entries(CATS).map(([k, n]) => h('button', {
        class: 'chip', 'aria-pressed': String(s.cats.includes(k)),
        onclick: () => { s.cats = s.cats.includes(k) ? (s.cats.length > 1 ? s.cats.filter(x => x !== k) : s.cats) : [...s.cats, k]; save(); repaint(); }
      }, n)))),
    h('p', { class: 'small muted' }, `${disponiveis} desafios nessas categorias, ${RODADA} por partida.`),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: nova }, 'Começar'),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Deixem um celular entre vocês, onde os dois enxerguem.',
  `Aparecem emojis que formam o nome de um filme, série, desenho ou game. Quem falar o nome certo primeiro, em voz alta, leva o ponto. Cada desafio tem ${SEGUNDOS} segundos.`,
  'Travou? Toquem em Dica: aparece a categoria, o número de palavras e a primeira letra.',
  'Toquem em Ver a resposta para conferir e marquem quem acertou primeiro, ou Ninguém.',
  `São ${RODADA} desafios por partida. Os que já saíram só voltam depois que o banco inteiro passar.`
]);

function sortear() {
  const s = st();
  const ok = EMOJIS.map((e, i) => i).filter(i => s.cats.includes(EMOJIS[i][0]));
  let novos = ok.filter(i => !s.vistos.includes(i));
  if (novos.length < RODADA) { s.vistos = s.vistos.filter(i => !ok.includes(i)); novos = ok; }
  return new Rand(randomSeed(20)).sample(novos, Math.min(RODADA, novos.length));
}

function nova() {
  S.current = { game: 'emojis', fase: 'ver', lista: sortear(), i: 0, pts: [0, 0], nomes: [me(), par()], dica: false, ate: Date.now() + SEGUNDOS * 1000 };
  save();
  go(jogo, { ...T, replace: true });
}

function jogo() {
  const c = cur();
  if (!c) return emojisHome();
  const placar = h('div', { class: 'vd-placar' }, c.nomes.map((n, i) => h('span', null, n, h('b', null, c.pts[i]))),
    h('small', null, c.fase === 'fim' ? 'Fim' : `${c.i + 1} de ${c.lista.length}`));
  if (c.fase === 'fim') {
    const [a, b] = c.pts;
    return h('div', { class: 'screen' }, header('Filme em Emojis', { back: false }), placar,
      h('div', { class: 'panel center' }, h('h2', null, a === b ? 'Empate!' : `${c.nomes[a > b ? 0 : 1]} venceu!`),
        h('p', { class: 'muted' }, a + b === 0 ? 'Ninguém acertou nada. Os emojis venceram.' : 'Revanche?')),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: nova }, 'Jogar de novo'),
      h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(emojisHome, { replace: true, ...T }); } }, 'Sair'));
  }
  const [cat, resp, emo] = EMOJIS[c.lista[c.i]];
  const proximo = quem => {
    if (quem != null) { c.pts[quem]++; sfx.good(); vibrate(40); } else sfx.wrong();
    const s = st(); s.vistos.push(c.lista[c.i]);
    c.i++; c.dica = false; c.fase = 'ver'; c.ate = Date.now() + SEGUNDOS * 1000;
    if (c.i >= c.lista.length) { c.fase = 'fim'; s.partidas++; sfx.win(); anotarResultado('emojis', { vencedor: c.pts[0] === c.pts[1] ? 'empate' : c.pts[0] > c.pts[1] ? 'eu' : 'par' }); }
    save(); repaint();
  };
  const palavras = resp.replace(/[:!?.,()]/g, ' ').split(/\s+/).filter(Boolean).length;
  const dica = h('p', { class: 'em-dica' }, `${CATS[cat]} · ${palavras} ${palavras === 1 ? 'palavra' : 'palavras'} · começa com ${resp[0]}`);
  if (c.fase === 'ver') {
    const relogio = h('div', { class: 'rb-relogio' });
    const tick = () => {
      const s = (c.ate - Date.now()) / 1000;
      if (s <= 0) { relogio.textContent = '0:00'; clearInterval(iv); c.fase = 'resposta'; save(); sfx.alarm(); repaint(); return; }
      relogio.textContent = fmtTime(s);
      relogio.classList.toggle('low', s < 8);
    };
    const iv = setInterval(tick, 200);
    onCleanup(() => clearInterval(iv));
    tick();
    return h('div', { class: 'screen' }, header('Filme em Emojis'), placar,
      h('div', { class: 'rb-topo' }, h('span', { class: 'pill' }, 'Falem o nome em voz alta'), relogio),
      h('div', { class: 'em-grande' }, emo),
      c.dica ? dica : h('button', { class: 'btn ghost small', onclick: () => { c.dica = true; save(); repaint(); } }, 'Dica'),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => { c.fase = 'resposta'; save(); repaint(); } }, 'Ver a resposta'));
  }
  return h('div', { class: 'screen' }, header('Filme em Emojis'), placar,
    h('div', { class: 'em-grande pequeno' }, emo),
    h('div', { class: 'panel center' }, h('span', { class: 'kicker' }, CATS[cat]), h('h2', null, resp)),
    h('span', { class: 'lab' }, 'Quem falou primeiro?'),
    h('div', { class: 'row' }, c.nomes.map((n, i) => h('button', { class: 'btn soft', onclick: () => proximo(i) }, n))),
    h('button', { class: 'btn ghost', onclick: () => proximo(null) }, 'Ninguém'));
}

export { jogo as emojisJogo };
