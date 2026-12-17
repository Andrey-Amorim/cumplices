import { h, ico } from '../core/util.js';
import { go, routes, tabbar } from '../core/ui.js';
import { S, me } from '../core/store.js';
import { bombaHome } from '../games/bomba/bomba.js';
import { menteHome } from '../games/mente/mente.js';
import { qvmcHome } from '../games/qvmc/qvmc.js';
import { vooHome, vooJogo, golpeHome, golpeJogo } from '../games/escape/escape.js';
import { arqHome } from '../games/arq/arq.js';
import { ondaHome, ondaJogo } from '../games/onda/onda.js';
import { dueloHome, dueloJogo } from '../games/duelo/duelo.js';
import { leilaoHome, leilaoJogo } from '../games/leilao/leilao.js';
import { cacaHome, abrirCaca } from '../games/caca/caca.js';
import { noiteHome, noiteAndamento, rodadaAtual, RODADAS as NOITE_RODADAS } from '../games/noite/noite.js';
import { tabHome, tabJogo } from '../games/tab/tab.js';
import { ilhaHome, ilhaProgresso, NFASES } from '../games/ilha/ilha.js';
import { festaHome } from '../games/festa/festa.js';
import { duplaHome, duplaJogo } from '../games/dupla/dupla.js';
import { verdadeJogo } from '../games/festa/verdade.js';
import { verdadesJogo } from '../games/festa/verdades.js';
import { emojisJogo } from '../games/festa/emojis.js';

const JOGOS = [
  { id: 'ilha', nome: 'A Ilha', desc: 'Modo aventura: 15 fases numa ilha misteriosa, cada uma com um jogo do app e um pedaço da história.', tags: ['Aventura', '15 fases', 'Chefes'], icon: 'island', cor: '#3fbf8f', tela: ilhaHome, tema: 'ilha' },
  { id: 'voo', nome: 'Voo 404', desc: 'Escape room: vocês acordam num avião em pleno voo, sem tripulação.', tags: ['Escape room', 'Difícil', '45 a 60 min'], icon: 'plane', cor: '#ffb020', tela: vooHome, retomar: vooJogo, tema: 'voo' },
  { id: 'golpe', nome: 'O Grande Golpe', desc: 'Escape room: um assalto numa festa de gala, um cofre secreto e alguém jogando contra vocês.', tags: ['Escape room', 'Difícil', '50 a 70 min'], icon: 'gem', cor: '#e5b85c', tela: golpeHome, retomar: golpeJogo, tema: 'golpe' },
  { id: 'bomba', nome: 'Desarme a Bomba', desc: 'Um segura a bomba, o outro lê o manual. Mímica, desenho e nervos.', tags: ['Cooperativo', '20 níveis', 'Infinito'], icon: 'bomb', cor: '#ff5a47', tela: bombaHome, tema: 'bomba' },
  { id: 'mente', nome: 'Mente Gêmea', desc: 'Pensem a mesma palavra antes das 8 tentativas.', tags: ['Cooperativo', '5 min'], icon: 'mind', cor: '#c7a4ff', tela: menteHome, tema: 'mente' },
  { id: 'arq', nome: 'Arquipélago', desc: 'Batalha naval entre ilhas, com tesouro, armadilhas, espião e cartas.', tags: ['Competitivo', '15 a 30 min'], icon: 'ship', cor: '#3fc1ff', tela: arqHome, tema: 'mar' },
  { id: 'qvmc2', nome: 'Quanto Você Me Conhece', desc: 'Responda sobre você, adivinhe o seu par e acompanhe a sintonia.', tags: ['Casal', '200 perguntas', 'Apostas'], icon: 'heart', cor: 'var(--me)', tela: qvmcHome, tema: 'qvmc' },
  { id: 'onda', nome: 'Mesma Onda', desc: 'Uma pista, uma régua e um alvo escondido entre duas ideias.', tags: ['Cooperativo', '10 min'], icon: 'wave', cor: '#7ee0d0', tela: ondaHome, retomar: ondaJogo, tema: 'onda' },
  { id: 'duelo', nome: 'Duelo de Palavras', desc: 'Cada um esconde uma palavra de 5 letras para o outro adivinhar.', tags: ['Competitivo', '5 min'], icon: 'words', cor: '#ff9b71', tela: dueloHome, retomar: dueloJogo, tema: 'duelo' },
  { id: 'leilao', nome: 'Leilão do Blefe', desc: '100 moedas, lances secretos e duas caixas misteriosas.', tags: ['Competitivo', 'Blefe', '10 min'], icon: 'coins', cor: '#f2c14e', tela: leilaoHome, retomar: leilaoJogo, tema: 'leilao' },
  { id: 'caca', nome: 'Caça ao Tesouro em Casa', desc: 'Charadas em folha de caderno pela casa, com um tesouro no fim.', tags: ['Pela casa', 'Para imprimir', '30 min'], icon: 'map', cor: '#e8c15a', tela: cacaHome, abrir: abrirCaca, tema: 'caca' },
  { id: 'tab', nome: 'Tabuleiro a Dois', desc: 'Lig 4, Damas e Velha Turbinada, num celular só ou cada um no seu.', tags: ['Competitivo', '3 jogos', 'Online'], icon: 'board', cor: '#f2c14e', tela: tabHome, retomar: tabJogo, tema: 'tab' },
  { id: 'dupla', nome: 'Dupla em Ação', desc: 'Código a Dois, Labirinto Cego e Cozinha Maluca: cada celular mostra uma parte.', tags: ['Cooperativo', '3 jogos', 'Cada um no seu'], icon: 'key', cor: '#7c9cff', tela: duplaHome, retomar: duplaJogo, tema: 'dupla' },
  { id: 'festa', nome: 'Jogos de Festa', desc: 'Rabisco às Cegas, Duas Verdades e uma Mentira, Filme em Emojis e Verdade ou Desafio.', tags: ['Rápidos', '4 jogos', 'Sem código'], icon: 'party', cor: '#ff7ab6', tela: festaHome, tema: 'festa' },
  { id: 'noite', nome: 'Noite de Jogos', desc: 'Três jogos sorteados numa noite só, com placar e Vale no fim.', tags: ['Duelo ou Parceria', '3 jogos'], icon: 'night', cor: '#a78bfa', tela: noiteHome, tema: 'noite' }
];

const EM_BREVE = [];
const ESCAPES = [['voo404', 'voo'], ['golpe', 'golpe']];
// Jogos que moram dentro de outro cartão do menu: a partida em andamento volta direto para eles.
const DENTRO = {
  verdades: { nome: 'Duas Verdades e uma Mentira', retomar: verdadesJogo, tema: 'festa' },
  emojis: { nome: 'Filme em Emojis', retomar: emojisJogo, tema: 'festa' },
  verdade: { nome: 'Verdade ou Desafio', retomar: verdadeJogo, tema: 'festa' }
};

export function home() {
  const c = S.current;
  const esc = ESCAPES.find(([id]) => { const e = S.escape && S.escape[id]; return e && e.role && !e.fim; });
  const emCurso = c && !c.done && c.phase !== 'end' && c.phase !== 'fim' && c.fase !== 'fim';
  const atual = emCurso ? JOGOS.find(j => j.id === c.game) || DENTRO[c.game]
    : esc ? JOGOS.find(j => j.id === esc[1]) : null;
  const noite = noiteAndamento();
  return h('div', { class: 'screen tabs-pad' },
    h('div', { class: 'brand' },
      h('div', { class: 'wordmark' }, h('span', null, 'Cúm'), 'pli', h('em', null, 'ces')),
      h('div', { class: 'hello' }, `Olá, ${me()}`)),
    atual && h('button', { class: 'code-cta resume', onclick: () => (atual.abrir ? atual.abrir() : go(atual.retomar || atual.tela, { theme: atual.tema })) },
      ico('play'), h('span', null, h('b', null, `Continuar: ${atual.nome}`), h('small', null, 'Vocês pararam no meio da partida'))),
    noite && h('button', { class: 'code-cta resume noite', onclick: () => go(noiteHome, { theme: 'noite' }) },
      ico('night'), h('span', null, h('b', null, 'Noite de Jogos em andamento'),
        h('small', null, rodadaAtual(noite) === -1 ? 'Falta o desempate' : `Rodada ${rodadaAtual(noite) + 1} de ${NOITE_RODADAS}: marquem o resultado aqui`))),
    h('button', { class: 'code-cta', onclick: () => go(routes.codigo(null)) },
      ico('hash'), h('span', null, h('b', null, 'Tenho um código'), h('small', null, 'Série da bomba, código de partida ou do tesouro'))),
    h('div', { class: 'game-list' }, JOGOS.map(j => h('button', { class: 'game', style: `--gc:${j.cor}`, onclick: () => go(j.tela, { theme: j.tema }) },
      h('span', { class: 'gi' }, ico(j.icon)),
      h('span', null, h('h3', null, j.nome), h('p', null, j.desc), h('span', { class: 'tags' }, (j.id === 'ilha' && ilhaProgresso() ? [`Fase ${ilhaProgresso().fase} de ${NFASES}`, ...j.tags.slice(0, 1)] : j.tags).map(t => h('span', null, t))))))),
    EM_BREVE.length > 0 && h('h2', { class: 'kicker', style: 'margin-top:8px' }, 'Em breve'),
    EM_BREVE.length > 0 && h('div', { class: 'game-list' }, EM_BREVE.map(([n, d, i]) => h('div', { class: 'game soon', 'aria-disabled': 'true' },
      h('span', { class: 'gi' }, ico(i)), h('span', null, h('h3', null, n), h('p', null, d))))),
    tabbar('home'));
}
