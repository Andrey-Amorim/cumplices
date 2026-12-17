// Verdade ou Desafio do casal: num celular só, revezando a vez, com os níveis de picância do app.
import { h, ico } from '../../core/util.js';
import { go, header, howTo, repaint, confirmDlg } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { Rand, randomSeed } from '../../core/rng.js';
import { NIVEIS, ensureConsent, verdadeQuente } from '../../core/spice.js';
import { anotarResultado } from '../../core/resultado.js';
import { VERDADES_LEVES, DESAFIOS_LEVES, VERDADES_PICANTES, DESAFIOS_PICANTES } from './verdade-data.js';

const T = { theme: 'festa' };
const RODADAS = 6, PASSES = 2;
const cur = () => (S.current && S.current.game === 'verdade' ? S.current : null);
const st = () => (S.verdade ||= { nivel: 0, vistas: {}, partidas: 0 });

// Cartas de cada nível: o Picante mistura Leve, e o Quente mistura Picante.
function baralho(nivel, tipo) {
  const q = verdadeQuente();
  const leve = tipo === 'v' ? VERDADES_LEVES : DESAFIOS_LEVES;
  const pic = tipo === 'v' ? VERDADES_PICANTES : DESAFIOS_PICANTES;
  const que = tipo === 'v' ? q.verdades : q.desafios;
  if (nivel >= 2) return [...que.map(t => 'q:' + t), ...pic.map(t => 'p:' + t)];
  if (nivel === 1) return [...pic.map(t => 'p:' + t), ...leve.map(t => 'l:' + t)];
  return leve.map(t => 'l:' + t);
}

function sortear(nivel, tipo) {
  const s = st(), chave = nivel + tipo;
  const todas = baralho(nivel, tipo);
  let vistas = s.vistas[chave] || [];
  let livres = todas.filter(t => !vistas.includes(t));
  if (!livres.length) { vistas = []; livres = todas; }
  // No Picante e no Quente, as cartas do próprio nível saem mais.
  const fortes = livres.filter(t => t.startsWith(nivel >= 2 ? 'q:' : nivel === 1 ? 'p:' : 'l:'));
  const R = new Rand(randomSeed(20));
  const carta = fortes.length && R.int(10) < 7 ? R.pick(fortes) : R.pick(livres);
  s.vistas[chave] = [...vistas, carta].slice(-200);
  return carta;
}

export function verdadeHome() {
  const s = st(), c = cur();
  return h('div', { class: 'screen' },
    header('Verdade ou Desafio'),
    h('div', { class: 'festa-capa verdade' },
      h('span', { class: 'kicker' }, 'Um celular só · vocês dois'),
      h('h2', null, 'Verdade ou desafio?'),
      h('p', null, `${RODADAS} rodadas para cada um. Quem cumprir mais, vence. Cada um pode passar ${PASSES} vezes.`)),
    c && c.fase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), 'Continuar a partida'),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Nível'),
      h('div', { class: 'chips' }, ['Leve', NIVEIS[1], NIVEIS[2]].map((t, i) => h('button', {
        class: 'chip', 'aria-pressed': String(s.nivel === i),
        onclick: async () => { if (await ensureConsent(i)) { s.nivel = i; save(); repaint(); } }
      }, t)))),
    h('p', { class: 'small muted' }, ['Perguntas e desafios de brincadeira, para qualquer hora.', 'Paquera, beijo, massagem e clima a dois.', 'Desafios sensuais e perguntas sobre desejos. Nada explícito.'][s.nivel]),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: nova }, 'Começar'),
    h('p', { class: 'small muted center' }, `${s.partidas} partidas jogadas`),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Um celular só, passado de mão em mão. Na sua vez, escolha Verdade ou Desafio.',
  'Verdade: responda com sinceridade. Desafio: cumpra na hora.',
  `Cumpriu? Toque em Cumpri e ganhe 1 ponto. Não quer? Cada um pode passar ${PASSES} vezes por partida, sem ponto.`,
  'Qualquer um pode pular uma carta que não combine com vocês, sem gastar passe: vale o combinado entre os dois.',
  `São ${RODADAS} rodadas para cada um. Quem cumprir mais, vence.`
]);

function nova() {
  const quem = new Rand(randomSeed(20)).int(2);
  S.current = { game: 'verdade', fase: 'escolher', vez: quem, r: 0, pts: [0, 0], passes: [PASSES, PASSES], carta: null, tipo: null, nivel: st().nivel, nomes: [me(), par()] };
  save();
  go(jogo, { ...T, replace: true });
}

function proxima(c) {
  c.r++;
  c.carta = null; c.tipo = null;
  if (c.r >= RODADAS * 2) {
    c.fase = 'fim'; st().partidas++;
    const [a, b] = c.pts;
    anotarResultado('verdade', { vencedor: a === b ? 'empate' : (a > b ? c.nomes[0] : c.nomes[1]) === me() ? 'eu' : 'par' });
    sfx.win();
  } else { c.vez = 1 - c.vez; c.fase = 'escolher'; }
  save(); repaint();
}

function jogo() {
  const c = cur();
  if (!c) return verdadeHome();
  const quem = c.nomes[c.vez], outro = c.nomes[1 - c.vez];
  const placar = h('div', { class: 'vd-placar' }, c.nomes.map((n, i) => h('span', { class: i === c.vez && c.fase !== 'fim' ? 'davez' : '' }, n, h('b', null, c.pts[i]))),
    h('small', null, c.fase === 'fim' ? 'Fim' : `Rodada ${Math.floor(c.r / 2) + 1} de ${RODADAS}`));
  if (c.fase === 'fim') {
    const [a, b] = c.pts;
    return h('div', { class: 'screen' }, header('Verdade ou Desafio', { back: false }), placar,
      h('div', { class: 'panel center' }, h('h2', null, a === b ? 'Empate!' : `${c.nomes[a > b ? 0 : 1]} venceu!`),
        h('p', { class: 'muted' }, a === b ? 'Desempate: cada um escolhe um desafio para o outro.' : 'Quem perdeu escolhe o próximo filme. Ou o contrário. Combinem.')),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: nova }, 'Jogar de novo'),
      h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(verdadeHome, { replace: true, ...T }); } }, 'Sair'));
  }
  if (c.fase === 'escolher') {
    const escolher = tipo => { c.tipo = tipo; c.carta = sortear(c.nivel, tipo); c.fase = 'carta'; sfx.click(); vibrate(30); save(); repaint(); };
    return h('div', { class: 'screen' }, header('Verdade ou Desafio'), placar,
      h('h2', { class: 'center' }, `Vez de ${quem}`),
      h('p', { class: 'muted center' }, `Passes restantes: ${c.passes[c.vez]}`),
      h('div', { class: 'vdd-escolha' },
        h('button', { class: 'vdd-bt verdade', onclick: () => escolher('v') }, h('b', null, 'Verdade'), h('small', null, 'Uma pergunta')),
        h('button', { class: 'vdd-bt desafio', onclick: () => escolher('d') }, h('b', null, 'Desafio'), h('small', null, 'Uma tarefa'))));
  }
  const texto = c.carta.slice(2).replaceAll('{par}', outro);
  const nivelCarta = { l: 'Leve', p: 'Picante', q: 'Quente' }[c.carta[0]];
  return h('div', { class: 'screen' }, header('Verdade ou Desafio'), placar,
    h('div', { class: 'vdd-carta ' + (c.tipo === 'v' ? 'verdade' : 'desafio') + ' n' + c.carta[0] },
      h('span', { class: 'kicker' }, `${c.tipo === 'v' ? 'Verdade' : 'Desafio'} · ${nivelCarta} · para ${quem}`),
      h('p', null, texto)),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { c.pts[c.vez]++; sfx.good(); vibrate(40); proxima(c); } }, 'Cumpri!'),
    h('div', { class: 'row' },
      h('button', { class: 'btn soft', disabled: c.passes[c.vez] <= 0, onclick: () => { c.passes[c.vez]--; sfx.wrong(); proxima(c); } }, `Passar (${c.passes[c.vez]})`),
      h('button', { class: 'btn ghost', onclick: () => { c.carta = sortear(c.nivel, c.tipo); sfx.click(); save(); repaint(); } }, 'Trocar a carta')),
    h('p', { class: 'small muted center' }, 'Trocar a carta não gasta passe: use quando ela não combinar com vocês.'));
}

export { jogo as verdadeJogo };
