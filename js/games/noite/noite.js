import { h, ico } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes, confirmDlg } from '../../core/ui.js';
import { S, save, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { Rand, randomSeed, hash } from '../../core/rng.js';
import { ensureConsent, refuseText } from '../../core/spice.js';
import { award, valeCard } from '../../core/vales.js';
import * as online from '../../online/rede.js';
import { bombaHome } from '../bomba/bomba.js';
import { menteHome } from '../mente/mente.js';
import { qvmcHome } from '../qvmc/qvmc.js';
import { arqHome } from '../arq/arq.js';
import { ondaHome } from '../onda/onda.js';
import { dueloHome } from '../duelo/duelo.js';
import { leilaoHome } from '../leilao/leilao.js';

const T = { theme: 'noite' };
export const RODADAS = 3;
const NIVEL_VALE = ['Leve', 'Picante', 'Quente'];

// Jogos que entram no sorteio. Cada um abre no próprio menu; o resultado é marcado aqui.
export const COMPETITIVOS = [
  { id: 'duelo', nome: 'Duelo de Palavras', icon: 'words', tema: 'duelo', tela: dueloHome, tempo: '5 min', obs: 'Quem acertar com menos tentativas leva a rodada.' },
  { id: 'leilao', nome: 'Leilão do Blefe', icon: 'coins', tema: 'leilao', tela: leilaoHome, tempo: '10 min', obs: 'Quem fizer mais pontos no leilão leva a rodada.' },
  { id: 'arq', nome: 'Arquipélago', icon: 'ship', tema: 'mar', tela: arqHome, tempo: '15 min', obs: 'Dica: o modo Clássico é o mais rápido.' },
  { id: 'qvmc2', nome: 'Quanto Você Me Conhece', icon: 'heart', tema: 'qvmc', tela: qvmcHome, tempo: '15 min', obs: 'Quem fizer mais pontos leva a rodada.' }
];
export const COOPERATIVOS = [
  { id: 'bomba', nome: 'Desarme a Bomba', icon: 'bomb', tema: 'bomba', tela: bombaHome, tempo: '5 min', meta: 'Desarmem uma bomba sem explodir.' },
  { id: 'mente', nome: 'Mente Gêmea', icon: 'mind', tema: 'mente', tela: menteHome, tempo: '5 min', meta: 'Pensem a mesma palavra em até 4 rodadas.' },
  { id: 'onda', nome: 'Mesma Onda', icon: 'wave', tema: 'onda', tela: ondaHome, tempo: '10 min', meta: 'Façam 20 pontos ou mais.' },
  { id: 'qvmc2', nome: 'Quanto Você Me Conhece', icon: 'heart', tema: 'qvmc', tela: qvmcHome, tempo: '15 min', meta: 'Fechem a partida com sintonia de 60% ou mais.' }
];

let modoSel = 'duelo';
let editando = null;
let redeSel = true;
let nivel = null;
const nivelNow = () => { const m = S.settings.spiceMax; if (nivel == null || nivel > m) nivel = m; return nivel; };
const N = () => (S.noite.atual && S.noite.atual.code ? S.noite.atual : null);
const stat = (v, l) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, l));

export function jogosDa(seed, modo) {
  return new Rand(hash('noite', seed)).sample(modo === 'parceria' ? COOPERATIVOS : COMPETITIVOS, RODADAS).map(j => j.id);
}
const info = (n, id) => (n.modo === 'parceria' ? COOPERATIVOS : COMPETITIVOS).find(j => j.id === id);
export const noiteAndamento = () => { const n = N(); return n && !n.fim ? n : null; };
export const rodadaAtual = n => n.res.findIndex(r => r == null);

/* ---------- Tela principal: cria a noite ou mostra a que está rolando ---------- */
export function noiteHome() {
  const n = N();
  if (n) {
    if (n.online) online.sintonizar(n.code, 'noite');
    return quadro(n);
  }
  return criar();
}

function criar() {
  const max = S.settings.spiceMax;
  const nv = nivelNow();
  const emRede = redeSel && online.ativo();
  const K = S.noite;
  return h('div', { class: 'screen' },
    header('Noite de Jogos'),
    h('div', { class: 'noite-capa' },
      h('span', { class: 'kicker' }, '3 jogos · 30 a 50 min'),
      h('h2', null, 'Hoje a noite é de vocês dois.'),
      h('p', null, 'O app sorteia três jogos curtos, vocês jogam um depois do outro e marcam aqui quem levou cada rodada. No fim, tem Vale.')),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Tipo de noite'),
      h('div', { class: 'seg', role: 'group' },
        h('button', { 'aria-pressed': String(modoSel === 'duelo'), onclick: () => { modoSel = 'duelo'; repaint(); } }, 'Duelo'),
        h('button', { 'aria-pressed': String(modoSel === 'parceria'), onclick: () => { modoSel = 'parceria'; repaint(); } }, 'Parceria')),
      h('span', { class: 'hint' }, modoSel === 'duelo' ? 'Três jogos competitivos. Quem vencer mais rodadas ganha um Vale.' : 'Três jogos cooperativos, cada um com uma meta. Batendo 2 das 3 metas, os dois ganham um Vale do casal.')),
    max > 0 && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Vale da noite'),
      h('div', { class: 'chips' }, NIVEL_VALE.slice(0, max + 1).map((t, i) =>
        h('button', { class: 'chip', 'aria-pressed': String(i === nv), onclick: () => { nivel = i; repaint(); } }, t)))),
    online.pareado() && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Placar da noite'),
      h('div', { class: 'chips' },
        h('button', { class: 'chip', 'aria-pressed': String(emRede), disabled: !online.ligado(), onclick: () => { redeSel = true; repaint(); } }, 'Online'),
        h('button', { class: 'chip', 'aria-pressed': String(!emRede), onclick: () => { redeSel = false; repaint(); } }, 'Por voz')),
      h('span', { class: 'hint' }, emRede ? `O que um marcar aparece no celular de ${par()}.` : 'Cada um marca os resultados no próprio celular.')),
    h('div', { class: 'stat-grid' }, stat(K.feitas, K.feitas === 1 ? 'noite jogada' : 'noites jogadas'), stat(K.vencidas || 0, 'vitórias e metas')),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => {
      const seed = randomSeed(14);
      const opts = (modoSel === 'parceria' ? 1 : 0) | (emRede ? 256 : 0);
      const code = sessionCode({ game: GAME.NOITE, spice: nv, opts, seed });
      comecar({ code, seed, spice: nv, opts }, 'host');
    } }, 'Sortear a noite'),
    h('button', { class: 'btn ghost', onclick: () => go(routes.codigo('noite'), T) }, `Entrar na noite de ${par()}`),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como funciona'));
}

const comoJogar = howTo('Como funciona', [
  'Escolham Duelo (jogos competitivos) ou Parceria (jogos cooperativos, cada um com uma meta). O app sorteia três jogos.',
  `Quem sorteou pode passar o código para ${par()} ver a mesma noite no outro celular. No modo online, o convite vai sozinho e o placar fica igual nos dois.`,
  'Toque em "Jogar agora" para abrir o jogo da rodada. Joguem normalmente e voltem aqui pela tela inicial para marcar o resultado.',
  'Duelo: quem vencer mais rodadas leva um Vale. Empatou? Desempate no pedra, papel e tesoura.',
  'Parceria: batendo pelo menos 2 das 3 metas, os dois ganham um Vale do casal.'
]);

function comecar(p, role, opts = {}) {
  const emRede = !!(p.opts & 256) && online.ativo();
  const modo = p.opts & 1 ? 'parceria' : 'duelo';
  S.noite.atual = { code: p.code, seed: p.seed, spice: p.spice, modo, role, online: emRede, jogos: jogosDa(p.seed, modo), res: Array(RODADAS).fill(null), desempate: null, fim: false, vale: null };
  save();
  if (emRede) {
    online.sintonizar(p.code, 'noite');
    if (role === 'host') online.convidar('noite', p.code);
  }
  sfx.good();
  go(noiteHome, { ...T, replace: true, ...opts });
}

export async function joinNoite(p, opts = {}) {
  const emRede = !!(p.opts & 256);
  if (emRede && !online.ativo()) {
    await dialog({ title: 'Noite online', text: `Esta noite foi criada no modo online. Conectem os celulares em Ajustes > Modo online, ou peçam para ${par()} sortear uma noite por voz.` });
    return;
  }
  const n = N();
  if (n && n.code === p.code) { go(noiteHome, { ...T, ...opts }); return; }
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  comecar(p, 'guest', opts);
}

// O resultado chega do ponto de vista de quem marcou: "eu" lá é "par" aqui.
const inverter = v => (v === 'eu' ? 'par' : v === 'par' ? 'eu' : v);
function aoEvento(ev) {
  const n = N();
  if (!n || !n.online) return;
  if (ev.t === 'res' && ev.r >= 0 && ev.r < RODADAS) { n.res[ev.r] = ev.v == null ? null : inverter(ev.v); conferir(n); }
  else if (ev.t === 'desempate') { n.desempate = inverter(ev.v); conferir(n); }
  save(); repaint();
}
online.registrar('noite', aoEvento);

function marcar(n, r, v) {
  n.res[r] = v;
  if (n.online) online.enviar(n.code, 'res', { r, v });
  if (v === 'eu' || v === 'ok') { sfx.good(); vibrate(30); } else sfx.click();
  conferir(n);
  save(); repaint();
}

// Fecha a noite quando todas as rodadas (e o desempate, se precisar) estão marcadas.
function conferir(n) {
  if (n.fim || n.res.some(r => r == null)) return;
  const K = S.noite;
  if (n.modo === 'parceria') {
    const ok = n.res.filter(r => r === 'ok').length;
    n.resultado = ok >= 2 ? 'ok' : 'nao';
    if (n.resultado === 'ok') { n.vale = award('couple', 'noite-' + n.code, n.spice); K.vencidas = (K.vencidas || 0) + 1; }
  } else {
    const eu = n.res.filter(r => r === 'eu').length, ele = n.res.filter(r => r === 'par').length;
    n.resultado = eu > ele ? 'eu' : ele > eu ? 'par' : n.desempate;
    if (!n.resultado) return;
    if (n.resultado === 'eu') { n.vale = award('personal', 'noite-' + n.code, n.spice, 'noite-' + n.code + S.profile.me); K.vencidas = (K.vencidas || 0) + 1; }
  }
  n.fim = true;
  K.feitas++;
  setTimeout(() => { sfx.win(); vibrate([40, 40, 40]); }, 60);
}

function placar(n) {
  if (n.modo === 'parceria') {
    const ok = n.res.filter(r => r === 'ok').length;
    return h('div', { class: 'noite-placar' }, h('b', null, `${ok} de ${RODADAS}`), h('span', null, 'metas batidas · precisam de 2'));
  }
  const eu = n.res.filter(r => r === 'eu').length, ele = n.res.filter(r => r === 'par').length;
  return h('div', { class: 'noite-placar duelo' },
    h('span', { class: 'lado eu' }, h('small', null, 'Você'), h('b', null, String(eu))),
    h('i', null, '×'),
    h('span', { class: 'lado par' }, h('small', null, par()), h('b', null, String(ele))));
}

const ROTULO = { eu: 'Você venceu', par: null, empate: 'Empate', ok: 'Meta batida', nao: 'Meta não batida' };
const rotulo = v => (v === 'par' ? `${par()} venceu` : ROTULO[v]);

function quadro(n) {
  const atual = rodadaAtual(n);
  const precisaDesempate = n.modo === 'duelo' && !n.fim && atual === -1;
  return h('div', { class: 'screen' },
    header('Noite de Jogos'),
    h('div', { class: 'row noite-tags' },
      h('span', { class: 'pill' }, n.modo === 'duelo' ? 'Duelo · melhor de 3' : 'Parceria · 2 de 3 metas'),
      n.online && online.selo()),
    placar(n),
    h('ol', { class: 'noite-rodadas' }, n.jogos.map((id, r) => {
      const j = info(n, id);
      const v = n.res[r];
      const agora = r === atual && !n.fim;
      return h('li', { class: 'rodada' + (agora ? ' agora' : '') + (v ? ' feita ' + v : '') },
        h('div', { class: 'rodada-topo' },
          h('span', { class: 'gi' }, ico(j.icon)),
          h('span', { class: 'rodada-nome' }, h('small', null, `Rodada ${r + 1} · ${j.tempo}`), h('b', null, j.nome)),
          v && h('span', { class: 'rodada-res' }, rotulo(v))),
        h('p', { class: 'small muted' }, n.modo === 'parceria' ? `Meta: ${j.meta}` : j.obs),
        !n.fim && v && editando !== r && h('button', { class: 'link-btn rodada-mudar', onclick: () => { editando = r; repaint(); } }, 'Mudar o resultado'),
        !n.fim && (agora || (v && editando === r)) && h('div', { class: 'rodada-acoes' },
          agora && h('button', { class: 'btn small', onclick: () => go(j.tela, { theme: j.tema }) }, ico('play'), 'Jogar agora'),
          h('div', { class: 'chips' }, (n.modo === 'parceria' ? ['ok', 'nao'] : ['eu', 'par', 'empate']).map(x =>
            h('button', { class: 'chip', 'aria-pressed': String(v === x), onclick: () => { editando = null; marcar(n, r, x); } },
              x === 'ok' ? 'Batemos a meta' : x === 'nao' ? 'Não deu' : x === 'par' ? `${par()} venceu` : x === 'eu' ? 'Eu venci' : 'Empate')))));
    })),
    precisaDesempate && h('div', { class: 'panel center' },
      h('h3', null, 'Empate na noite!'),
      h('p', { class: 'muted' }, 'Desempate rápido: pedra, papel e tesoura, melhor de 3. Quem levou?'),
      h('div', { class: 'row' },
        h('button', { class: 'btn soft', onclick: () => desempatar(n, 'eu') }, 'Eu'),
        h('button', { class: 'btn soft', onclick: () => desempatar(n, 'par') }, par()))),
    n.fim && h('div', { class: 'panel center resultado ' + (n.resultado === 'eu' || n.resultado === 'ok' ? 'bom' : 'ruim') },
      h('h2', null, n.resultado === 'eu' ? 'A noite é sua!' : n.resultado === 'par' ? `A noite é de ${par()}!` : n.resultado === 'ok' ? 'Parceria de respeito!' : 'Fica para a próxima'),
      h('p', { class: 'small muted' }, msgFim(n))),
    n.fim && n.vale && valeCard(n.vale),
    !n.online && !n.fim && n.role === 'host' && h('div', { class: 'codebox' }, h('small', null, `Código para ${par()} ver esta noite`), fmtCode(n.code)),
    h('div', { class: 'grow' }),
    n.fim && h('button', { class: 'btn big', onclick: () => { S.noite.atual = null; save(); go(noiteHome, { ...T, replace: true }); } }, 'Nova noite'),
    !n.fim && h('button', { class: 'link-btn', onclick: async () => {
      if (await confirmDlg('Encerrar esta noite?', 'O placar desta noite some. Os Vales já ganhos ficam.', 'Encerrar', 'Continuar')) { S.noite.atual = null; save(); go(noiteHome, { ...T, replace: true }); }
    } }, 'Encerrar esta noite'));
}

function msgFim(n) {
  if (n.modo === 'parceria') return n.resultado === 'ok' ? 'Vocês bateram as metas e ganharam um Vale do casal.' : 'Faltou bater 2 metas. Revanche?';
  const quem = n.resultado === 'eu' ? 'Você ganhou o Vale da noite.'
    : n.online ? `O Vale da noite fica no celular de ${par()}.` : `O Vale fica no celular de ${par()}, se a noite estiver marcada lá também.`;
  return (n.desempate ? 'Decidido no desempate. ' : '') + quem;
}

function desempatar(n, v) {
  n.desempate = v;
  if (n.online) online.enviar(n.code, 'desempate', { v });
  conferir(n);
  save(); repaint();
}
