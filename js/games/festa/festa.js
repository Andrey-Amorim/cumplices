// Jogos de Festa: rápidos, sem código e sem preparo.
import { h, ico } from '../../core/util.js';
import { go, header } from '../../core/ui.js';
import { rabiscoHome } from './rabisco.js';
import { verdadesHome } from './verdades.js';
import { emojisHome } from './emojis.js';
import { verdadeHome } from './verdade.js';

const T = { theme: 'festa' };
const JOGOS = [
  { nome: 'Rabisco às Cegas', desc: 'Um descreve uma figura, o outro desenha sem ver.', tags: ['Cooperativo', 'Cada um no seu'], icon: 'pencil', tela: rabiscoHome },
  { nome: 'Duas Verdades e uma Mentira', desc: 'Três frases sobre você. Seu par acha a mentira?', tags: ['Competitivo', 'Um celular'], icon: 'mask', tela: verdadesHome },
  { nome: 'Filme em Emojis', desc: 'Filmes, séries e games em emojis. Quem falar primeiro leva.', tags: ['Competitivo', 'Um celular'], icon: 'smile', tela: emojisHome },
  { nome: 'Verdade ou Desafio', desc: 'Leve, Picante ou Quente: perguntas e desafios do casal.', tags: ['Do casal', 'Um celular'], icon: 'flame', tela: verdadeHome }
];

export function festaHome() {
  return h('div', { class: 'screen' },
    header('Jogos de Festa'),
    h('div', { class: 'festa-capa' },
      h('span', { class: 'kicker' }, '5 a 15 minutos cada'),
      h('h2', null, 'Rápidos, barulhentos e sem preparo.'),
      h('p', null, 'Sem código e sem internet. É só abrir e jogar.')),
    h('div', { class: 'game-list' }, JOGOS.map(j => h('button', { class: 'game', style: '--gc:var(--accent)', onclick: () => go(j.tela, T) },
      h('span', { class: 'gi' }, ico(j.icon)),
      h('span', null, h('h3', null, j.nome), h('p', null, j.desc), h('span', { class: 'tags' }, j.tags.map(t => h('span', null, t))))))));
}
