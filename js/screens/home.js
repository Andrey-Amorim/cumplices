import { h, ico } from '../core/util.js';
import { go, routes, tabbar } from '../core/ui.js';
import { S, me } from '../core/store.js';
import { bombaHome } from '../games/bomba/bomba.js';
import { menteHome } from '../games/mente/mente.js';
import { qvmcHome } from '../games/qvmc/qvmc.js';
import { vooHome, vooJogo } from '../games/escape/escape.js';
import { arqHome } from '../games/arq/arq.js';

const JOGOS = [
  { id: 'voo', nome: 'Voo 404', desc: 'Escape room: vocês acordam num avião em pleno voo, sem tripulação.', tags: ['Escape room', 'Difícil', '45 a 60 min'], icon: 'plane', cor: '#ffb020', tela: vooHome, retomar: vooJogo, tema: 'voo' },
  { id: 'bomba', nome: 'Desarme a Bomba', desc: 'Um segura a bomba, o outro lê o manual. Mímica, desenho e nervos.', tags: ['Cooperativo', '15 níveis', 'Infinito'], icon: 'bomb', cor: '#ff5a47', tela: bombaHome, tema: 'bomba' },
  { id: 'mente', nome: 'Mente Gêmea', desc: 'Pensem a mesma palavra antes das 8 tentativas.', tags: ['Cooperativo', '5 min'], icon: 'mind', cor: '#c7a4ff', tela: menteHome, tema: 'mente' },
  { id: 'arq', nome: 'Arquipélago', desc: 'Batalha naval entre ilhas, com tesouro, armadilhas, espião e cartas.', tags: ['Competitivo', '15 a 30 min'], icon: 'ship', cor: '#3fc1ff', tela: arqHome, tema: 'mar' },
  { id: 'qvmc2', nome: 'Quanto Você Me Conhece', desc: 'Responda sobre você, adivinhe o seu par e acompanhe a sintonia.', tags: ['Casal', '200 perguntas', 'Apostas'], icon: 'heart', cor: 'var(--me)', tela: qvmcHome, tema: 'qvmc' }
];

const EM_BREVE = [
  ['Mesma Onda', 'Uma pista, uma régua e um alvo escondido.', 'wave'],
  ['Duelo de Palavras', 'Cada um esconde uma palavra de 5 letras para o outro.', 'words'],
  ['Leilão do Blefe', '100 moedas, lances secretos e caixas misteriosas.', 'coins'],
  ['Caça ao Tesouro em Casa', 'Charadas em folha de caderno pela casa.', 'map'],
  ['Noite de Jogos', 'Três jogos curtos sorteados, valendo Vale.', 'night'],
  ['O Grande Golpe', 'O segundo escape room: um assalto, um cofre e alarmes.', 'lock']
];

export function home() {
  const c = S.current;
  const esc = S.escape && S.escape.voo404;
  const atual = c && !c.done && c.phase !== 'end' && c.phase !== 'fim' ? JOGOS.find(j => j.id === c.game)
    : esc && esc.role && !esc.fim ? JOGOS.find(j => j.id === 'voo') : null;
  return h('div', { class: 'screen tabs-pad' },
    h('div', { class: 'brand' },
      h('div', { class: 'wordmark' }, h('span', null, 'Cúm'), 'pli', h('em', null, 'ces')),
      h('div', { class: 'hello' }, `Olá, ${me()}`)),
    atual && h('button', { class: 'code-cta resume', onclick: () => go(atual.retomar || atual.tela, { theme: atual.tema }) },
      ico('play'), h('span', null, h('b', null, `Continuar: ${atual.nome}`), h('small', null, 'Vocês pararam no meio da partida'))),
    h('button', { class: 'code-cta', onclick: () => go(routes.codigo(null)) },
      ico('hash'), h('span', null, h('b', null, 'Tenho um código'), h('small', null, 'Série da bomba ou código de partida que seu par passou'))),
    h('div', { class: 'game-list' }, JOGOS.map(j => h('button', { class: 'game', style: `--gc:${j.cor}`, onclick: () => go(j.tela, { theme: j.tema }) },
      h('span', { class: 'gi' }, ico(j.icon)),
      h('span', null, h('h3', null, j.nome), h('p', null, j.desc), h('span', { class: 'tags' }, j.tags.map(t => h('span', null, t))))))),
    h('h2', { class: 'kicker', style: 'margin-top:8px' }, 'Em breve'),
    h('div', { class: 'game-list' }, EM_BREVE.map(([n, d, i]) => h('div', { class: 'game soon', 'aria-disabled': 'true' },
      h('span', { class: 'gi' }, ico(i)), h('span', null, h('h3', null, n), h('p', null, d))))),
    tabbar('home'));
}
