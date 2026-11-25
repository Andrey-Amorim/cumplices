import { h, fmtTime } from '../core/util.js';
import { tabbar, stars } from '../core/ui.js';
import { S, par } from '../core/store.js';
import { CASOS } from '../games/escape/escape.js';

const stat = (v, l) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, l));

export function placar() {
  const B = S.bomba, M = S.mente, Q = S.qvmc, A = S.arq;
  const O = S.onda, D = S.duelo, L = S.leilao, K = S.caca, NT = S.noite;
  const hist = Q.hist || [];
  const estrelas = Object.values(B.stars).reduce((a, b) => a + b, 0);
  const niveis = Object.keys(B.stars).length;
  const vales = S.vales.wallet;
  return h('div', { class: 'screen tabs-pad' },
    h('header', { class: 'bar' }, h('h1', null, 'Placar do casal')),
    h('p', { class: 'small muted' }, `Cada celular guarda o próprio placar. O de ${par()} pode estar um pouco diferente.`),
    h('section', { class: 'panel' },
      h('h3', null, 'Desarme a Bomba'),
      h('div', { class: 'stat-grid' },
        stat(`${niveis}/15`, 'níveis da campanha'), stat(estrelas + '★', 'estrelas de 45'),
        stat(B.infBest, 'recorde no Infinito'), stat(`${B.defused} / ${B.exploded}`, 'desarmadas / explodidas')),
      niveis > 0 && h('div', { class: 'chips', style: 'margin-top:8px' }, Object.entries(B.stars).map(([l, s]) =>
        h('span', { class: 'chip', style: 'min-height:34px' }, `Nível ${l}`, stars(s))))),
    h('section', { class: 'panel' },
      h('h3', null, 'Mente Gêmea'),
      h('div', { class: 'stat-grid' },
        stat(M.played, 'partidas'), stat(M.matched, 'vezes que pensaram igual'),
        stat(M.best || '—', 'menos tentativas'), stat(M.played ? Math.round(M.matched / M.played * 100) + '%' : '—', 'de acerto'))),
    h('section', { class: 'panel' },
      h('h3', null, 'Quanto Você Me Conhece'),
      h('div', { class: 'stat-grid' },
        stat(Q.played, 'partidas'), stat(`${Q.won} / ${Q.tied}`, 'vitórias / empates'),
        stat(hist.length ? Math.round(hist.slice(0, 5).reduce((a, x) => a + x.s, 0) / Math.min(5, hist.length)) + '%' : '—', 'sintonia recente'),
        stat(hist.length ? Math.max(...hist.map(x => x.s)) + '%' : '—', 'melhor sintonia')),
      hist.length > 0 && h('p', { class: 'small muted' }, 'Últimas partidas: ' + hist.slice(0, 5).map(x => `${x.p} × ${x.pp}`).join(' · '))),
    h('section', { class: 'panel' },
      h('h3', null, 'Arquipélago'),
      h('div', { class: 'stat-grid' },
        stat(A.played, 'batalhas'), stat(`${A.won} / ${A.played - A.won}`, 'vitórias / derrotas'))),
    h('section', { class: 'panel' },
      h('h3', null, 'Mesma Onda'),
      h('div', { class: 'stat-grid' }, stat(O.played, 'partidas'), stat(O.best ? `${O.best}/32` : '—', 'recorde de pontos'))),
    h('section', { class: 'panel' },
      h('h3', null, 'Duelo de Palavras'),
      h('div', { class: 'stat-grid' }, stat(D.played, 'duelos'), stat(`${D.won} / ${D.tied}`, 'vitórias / empates'))),
    h('section', { class: 'panel' },
      h('h3', null, 'Leilão do Blefe'),
      h('div', { class: 'stat-grid' }, stat(L.played, 'leilões'), stat(L.won, 'vitórias'))),
    h('section', { class: 'panel' },
      h('h3', null, 'Caça ao Tesouro'),
      h('div', { class: 'stat-grid tres' },
        stat(K.feitas, 'caças preparadas'), stat(K.melhor ? fmtTime(K.melhor / 1000) : '—', 'caça mais rápida'), stat(K.achados || 0, 'tesouros achados'))),
    h('section', { class: 'panel' },
      h('h3', null, 'Noite de Jogos'),
      h('div', { class: 'stat-grid' }, stat(NT.feitas, 'noites'), stat(NT.vencidas || 0, 'vitórias e metas batidas'))),
    h('section', { class: 'panel' },
      h('h3', null, 'Escape rooms'),
      (S.escape && S.escape.historico && S.escape.historico.length)
        ? h('div', { class: 'stack' }, S.escape.historico.map(x => {
          const K = CASOS[x.caso || 'voo404'];
          return h('p', { class: 'small' }, `${x.data.split('-').reverse().join('/')} · ${K ? (x.caso === 'golpe' ? 'O Grande Golpe' : 'Voo 404') : ''} · ${(K && K.caso().finais[x.id] || {}).titulo || 'Final'} · nota ${String(x.nota).replace('.', ',')} · ${Math.round(x.tempo / 60)} min`);
        }))
        : h('p', { class: 'small muted' }, 'Vocês ainda não terminaram nenhum caso.')),
    h('section', { class: 'panel' },
      h('h3', null, 'Vales'),
      h('div', { class: 'stat-grid' },
        stat(vales.filter(v => !v.used).length, 'para usar'), stat(vales.filter(v => v.used).length, 'já usados'))),
    tabbar('placar'));
}
