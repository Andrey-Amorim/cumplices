// Tabuleiro a Dois: Lig 4, Damas e Velha Turbinada.
// Num celular só (passando a vez) ou online, cada um no seu celular.
import { h, ico } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes, confirmDlg } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { randomSeed } from '../../core/rng.js';
import * as online from '../../online/rede.js';
import { JOGOS_TAB, TIPOS_TAB } from './regras.js';
import { anotarResultado } from '../../core/resultado.js';

const T = { theme: 'tab' };
const ONLINE = 256, MARCA = 128; // bits de "opções" no código da Noite de Jogos (número 0)
const INFO = {
  lig4: {
    nome: 'Lig 4', icon: 'lig4', desc: 'Soltem as fichas nas colunas. Quem fizer 4 em linha primeiro ganha.',
    regras: [
      'Cada um, na sua vez, toca numa coluna e a ficha cai até a casa livre mais baixa.',
      'Ganha quem formar 4 fichas seguidas: na horizontal, na vertical ou na diagonal.',
      'Se o tabuleiro encher sem ninguém fazer 4, dá empate.'
    ]
  },
  damas: {
    nome: 'Damas', icon: 'damas', desc: 'Regra brasileira: captura obrigatória, pela maioria, e dama que voa.',
    regras: [
      'As brancas começam. As pedras andam uma casa na diagonal, para a frente.',
      'Capturar é obrigatório, inclusive para trás, e dá para emendar várias capturas no mesmo lance.',
      'Lei da maioria: se houver mais de um jeito de capturar, vale o que leva mais peças. O app só mostra esses.',
      'A pedra que termina o lance na última fileira vira dama. A dama anda e captura em qualquer distância na diagonal.',
      'Ganha quem capturar todas as peças do outro ou deixar o outro sem lance. Vinte lances seguidos só de damas, sem captura, dão empate.'
    ]
  },
  velha: {
    nome: 'Velha Turbinada', icon: 'velha', desc: 'Nove jogos da velha dentro de um. Cada lance escolhe onde o outro joga.',
    regras: [
      'O tabuleiro tem 9 velhas pequenas. Ganhar uma velha pequena marca aquele quadro.',
      'A casa onde você joga manda o outro para o quadro na mesma posição. Ex.: jogou no canto de cima à direita, o outro joga no quadro de cima à direita.',
      'Se esse quadro já estiver decidido, o outro escolhe qualquer quadro aberto.',
      'Ganha quem marcar 3 quadros em linha. Se todos os quadros se decidirem sem isso, ganha quem tiver mais quadros.'
    ]
  }
};
const MARCAS = { lig4: ['amarela', 'vermelha'], damas: ['brancas', 'pretas'], velha: ['X', 'O'] };

const cur = () => (S.current && S.current.game === 'tab' ? S.current : null);
const st = () => (S.tab ||= { lig4: { j: 0, v: 0 }, damas: { j: 0, v: 0 }, velha: { j: 0, v: 0 }, comeca: 0 });
let redeSel = true;

/* ---------- Menus ---------- */
export function tabHome() {
  const c = cur();
  return h('div', { class: 'screen' },
    header('Tabuleiro a Dois'),
    h('div', { class: 'tab-capa' },
      h('span', { class: 'kicker' }, 'Competitivo · um celular ou dois'),
      h('h2', null, 'Três clássicos para um duelo rápido.'),
      h('p', null, 'Num celular só, passando a vez, ou online, cada um no seu.')),
    c && !c.res && h('button', { class: 'btn soft resume', onclick: () => go(partida, T) }, ico('play'), `Continuar: ${INFO[c.tipo].nome}`),
    h('div', { class: 'game-list' }, TIPOS_TAB.map(t => h('button', { class: 'game', style: '--gc:var(--accent)', onclick: () => go(menuJogo(t), T) },
      h('span', { class: 'gi' }, ico(INFO[t].icon)),
      h('span', null, h('h3', null, INFO[t].nome), h('p', null, INFO[t].desc),
        h('span', { class: 'tags' }, h('span', null, `${st()[t].j} partidas`), st()[t].j > 0 && h('span', null, `${st()[t].v} vitórias suas`)))))));
}

function menuJogo(tipo) {
  return () => {
    const emRede = redeSel && online.ativo();
    return h('div', { class: 'screen' },
      header(INFO[tipo].nome),
      h('div', { class: 'tab-capa' }, h('span', { class: 'kicker' }, 'Tabuleiro a Dois'), h('h2', null, INFO[tipo].nome), h('p', null, INFO[tipo].desc)),
      online.pareado() && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Como jogar'),
        h('div', { class: 'chips' },
          h('button', { class: 'chip', 'aria-pressed': String(emRede), disabled: !online.ligado(), onclick: () => { redeSel = true; repaint(); } }, 'Online, cada um no seu'),
          h('button', { class: 'chip', 'aria-pressed': String(!emRede), onclick: () => { redeSel = false; repaint(); } }, 'Num celular só'))),
      !online.pareado() && h('p', { class: 'small muted' }, 'Num celular só: vocês passam o celular a cada lance. Para jogar cada um no seu, liguem o modo online em Ajustes.'),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => (emRede ? criarOnline(tipo) : comecarLocal(tipo)) }, emRede ? 'Convidar e começar' : 'Começar'),
      online.pareado() && h('button', { class: 'btn ghost', onclick: () => go(routes.codigo('tab'), T) }, 'Entrar com código'),
      h('button', { class: 'link-btn', onclick: () => go(howTo('Como jogar ' + INFO[tipo].nome, INFO[tipo].regras), T) }, 'Como jogar'));
  };
}

/* ---------- Começar ---------- */
function novaPartida(tipo, extra) {
  S.current = { game: 'tab', tipo, estado: JOGOS_TAB[tipo].novo(), res: null, sel: null, pend: {}, ...extra };
  save();
  go(partida, { ...T, replace: true });
}

function comecarLocal(tipo) {
  const s = st();
  const nomes = s.comeca === 0 ? [me(), par()] : [par(), me()];
  s.comeca = 1 - s.comeca;
  novaPartida(tipo, { online: false, nomes, eu: null });
}

function criarOnline(tipo) {
  const seed = randomSeed(14);
  const opts = ONLINE | MARCA | ((TIPOS_TAB.indexOf(tipo) + 1) << 1);
  const code = sessionCode({ game: GAME.NOITE, spice: 0, opts, seed });
  comecarOnline({ code, seed, opts }, 'host');
}

export const ehTabuleiro = p => p && p.kind === 'sessao' && p.game === GAME.NOITE && !!(p.opts & MARCA) && !(p.opts & 64);

export async function joinTab(p, opts = {}) {
  const tipo = TIPOS_TAB[((p.opts >> 1) & 3) - 1];
  if (!tipo) { await dialog({ title: 'Código', text: 'Esse código é de um tabuleiro que esta versão do app não conhece. Atualizem o app nos dois celulares.' }); return; }
  if (!online.ativo()) {
    await dialog({ title: 'Partida online', text: `Esta partida é online. Conectem os celulares em Ajustes > Modo online, ou joguem num celular só.` });
    return;
  }
  comecarOnline(p, 'guest', opts);
}

function comecarOnline(p, role, opts = {}) {
  const tipo = TIPOS_TAB[((p.opts >> 1) & 3) - 1];
  // A semente decide quem começa; os dois celulares fazem a mesma conta.
  const hostComeca = p.seed % 2 === 0;
  const eu = (role === 'host') === hostComeca ? 0 : 1;
  const nomes = eu === 0 ? [me(), par()] : [par(), me()];
  S.current = { game: 'tab', tipo, code: p.code, online: true, role, eu, nomes, estado: JOGOS_TAB[tipo].novo(), res: null, sel: null, pend: {}, fase: role === 'host' ? 'lobby' : 'jogando' };
  save();
  online.sintonizar(p.code, 'tab');
  if (role === 'host') online.convidar('tab', p.code);
  else online.enviar(p.code, 'entrei');
  go(partida, { ...T, replace: true, ...opts });
}

/* ---------- Rede ---------- */
function aoEvento(ev) {
  const c = cur();
  if (!c || !c.online) return;
  if (ev.t === 'entrei') { if (c.fase === 'lobby') c.fase = 'jogando'; }
  else if (ev.t === 'lance') { c.pend[ev.n] = ev.k; aplicarPendentes(c); }
  else if (ev.t === 'desisto' && !c.res) { terminar(c, { vencedor: c.eu, motivo: `${par()} desistiu` }); return; }
  save(); repaint();
}
online.registrar('tab', aoEvento);

function aplicarPendentes(c) {
  const J = JOGOS_TAB[c.tipo];
  while (!c.res && c.pend[c.estado.n] != null && c.estado.vez !== c.eu) {
    const k = c.pend[c.estado.n];
    delete c.pend[c.estado.n];
    const m = J.lances(c.estado).find(x => J.chave(x) === k);
    if (!m) break;
    jogarLance(c, m, false);
  }
}

/* ---------- Jogar ---------- */
function jogarLance(c, m, meu) {
  const J = JOGOS_TAB[c.tipo];
  const n = c.estado.n;
  c.estado = J.jogar(c.estado, m);
  c.sel = null;
  if (meu && c.online) online.enviar(c.code, 'lance', { n, k: J.chave(m) });
  const r = J.fim(c.estado);
  if (r) { terminar(c, r); return; }
  if (c.tipo === 'damas' && m.capt.length) sfx.good(); else sfx.click();
  if (!meu) vibrate(30);
}

function terminar(c, r) {
  c.res = r;
  c.fase = 'fim';
  const s = st()[c.tipo];
  s.j++;
  const euGanhei = c.online ? r.vencedor === c.eu : r.vencedor != null && c.nomes[r.vencedor] === me();
  if (euGanhei) s.v++;
  anotarResultado('tab-' + c.tipo, { vencedor: r.vencedor == null ? 'empate' : euGanhei ? 'eu' : 'par' });
  if (r.vencedor == null) sfx.beep(); else if (!c.online || euGanhei) { sfx.win(); vibrate([40, 40, 40]); } else sfx.wrong();
  save();
}

const minhaVez = c => !c.res && (c.online ? c.estado.vez === c.eu && c.fase !== 'lobby' : true);

function tocar(c, m) {
  if (!minhaVez(c)) return;
  jogarLance(c, m, true);
  save(); repaint();
}

/* ---------- Tela da partida ---------- */
function partida() {
  const c = cur();
  if (!c) return tabHome();
  if (c.online) online.sintonizar(c.code, 'tab');
  if (c.online && c.fase === 'lobby') return lobby(c);
  const J = JOGOS_TAB[c.tipo];
  const e = c.estado;
  const vez = e.vez;
  const quem = c.online ? (vez === c.eu ? 'Sua vez' : `Vez de ${par()}`) : `Vez de ${c.nomes[vez]}`;
  const placa = h('div', { class: 'tab-placa' },
    [0, 1].map(j => h('span', { class: `tab-jog j${j}` + (!c.res && vez === j ? ' davez' : '') },
      h('i', { class: `peca ${c.tipo} j${j}` }), c.nomes[j], c.online && j === c.eu ? ' (você)' : '')));
  const status = c.res
    ? h('div', { class: 'panel center tab-fim' },
      h('h2', null, c.res.vencedor == null ? 'Empate!' : c.online ? (c.res.vencedor === c.eu ? 'Você ganhou!' : `${par()} ganhou`) : `${c.nomes[c.res.vencedor]} ganhou!`),
      h('p', { class: 'muted' }, c.res.motivo))
    : h('p', { class: 'tab-vez j' + vez }, quem, ` · ${MARCAS[c.tipo][vez]}`);
  const tab = c.tipo === 'lig4' ? lig4(c) : c.tipo === 'damas' ? damas(c) : velha(c);
  const acoes = c.res
    ? [h('button', { class: 'btn big', onclick: () => { const t = c.tipo, on = c.online; S.current = null; save(); if (on && online.ativo()) criarOnline(t); else comecarLocal(t); } }, 'Jogar de novo'),
      h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(tabHome, { replace: true, ...T }); } }, 'Outro tabuleiro')]
    : [h('button', { class: 'link-btn', onclick: async () => {
      if (!(await confirmDlg('Desistir?', 'A partida acaba e conta como derrota de quem desistiu.', 'Desistir'))) return;
      if (c.online) { online.enviar(c.code, 'desisto'); terminar(c, { vencedor: 1 - c.eu, motivo: 'Você desistiu' }); }
      else terminar(c, { vencedor: 1 - vez, motivo: `${c.nomes[vez]} desistiu` });
      save(); repaint();
    } }, 'Desistir')];
  return h('div', { class: 'screen' }, header(J.nome, { right: c.online ? online.selo() : null }), placa, status, tab, ...acoes);
}

function lobby(c) {
  return h('div', { class: 'screen' },
    header(INFO[c.tipo].nome),
    h('div', { class: 'panel center' }, h('h3', null, `Convite enviado para ${par()}`), h('p', { class: 'muted' }, `A partida começa sozinha quando ${par()} entrar.`), online.selo()),
    h('div', { class: 'codebox' }, h('small', null, 'Se o convite não chegar, passe o código'), fmtCode(c.code)),
    h('p', { class: 'muted' }, `${par()} toca em "Tenho um código", no menu, e digita esse código.`),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn ghost', onclick: () => { c.fase = 'jogando'; save(); repaint(); } }, 'Começar sem esperar'));
}

/* ---------- Lig 4 ---------- */
function lig4(c) {
  const J = JOGOS_TAB.lig4, e = c.estado;
  const pode = new Set(minhaVez(c) ? J.lances(e) : []);
  const linha = new Set(e.linha || []);
  const cols = [...Array(J.C).keys()].map(col => h('button', {
    class: 'l4-col' + (pode.has(col) ? ' pode' : ''), 'aria-label': `Coluna ${col + 1}`, disabled: !pode.has(col),
    onclick: () => tocar(c, col)
  }, [...Array(J.L).keys()].map(r => {
    const i = r * J.C + col, v = e.b[i];
    return h('span', { class: 'l4-cas' }, v ? h('i', { class: `peca lig4 j${v - 1}` + (i === e.ult ? ' cai' : '') + (linha.has(i) ? ' brilha' : '') }) : null);
  })));
  return h('div', { class: 'l4' }, cols);
}

/* ---------- Velha Turbinada ---------- */
function velha(c) {
  const J = JOGOS_TAB.velha, e = c.estado;
  const pode = new Set(minhaVez(c) ? J.lances(e) : []);
  const linha = new Set(e.linha || []);
  const simb = v => (v === 1 ? 'X' : v === 2 ? 'O' : '');
  return h('div', { class: 'vt' }, [...Array(9).keys()].map(q => {
    const aberto = [...Array(9).keys()].some(k => pode.has(q * 9 + k));
    return h('div', { class: 'vt-q' + (aberto ? ' aberto' : '') + (e.g[q] ? ' g' + e.g[q] : '') + (linha.has(q) ? ' brilha' : '') },
      [...Array(9).keys()].map(k => {
        const i = q * 9 + k, v = e.b[i];
        return h('button', { class: 'vt-c' + (v ? ' j' + (v - 1) : '') + (i === e.ult ? ' ult' : ''), disabled: !pode.has(i), 'aria-label': `Quadro ${q + 1}, casa ${k + 1}`, onclick: () => tocar(c, i) }, simb(v));
      }),
      e.g[q] === 1 || e.g[q] === 2 ? h('span', { class: 'vt-grande j' + (e.g[q] - 1) }, simb(e.g[q])) : null);
  }));
}

/* ---------- Damas ---------- */
function damas(c) {
  const J = JOGOS_TAB.damas, e = c.estado;
  const lances = minhaVez(c) ? J.lances(e) : [];
  const origens = new Set(lances.map(m => m.de));
  const destinos = c.sel != null ? lances.filter(m => m.de === c.sel) : [];
  const alvo = new Map(destinos.map(m => [m.para, m]));
  const virar = c.online ? c.eu === 1 : false;
  const ult = e.ult || {};
  const casas = [];
  for (let k = 0; k < 64; k++) {
    const i = virar ? 63 - k : k;
    const r = Math.floor(i / 8), col = i % 8, escura = (r + col) % 2 === 1;
    const v = e.b[i];
    const cls = ['dm-c', escura ? 'esc' : 'cla'];
    if (origens.has(i)) cls.push('pode');
    if (c.sel === i) cls.push('sel');
    if (alvo.has(i)) cls.push('alvo');
    if (i === ult.de || i === ult.para) cls.push('ult');
    const peca = v ? h('i', { class: `peca damas j${v <= 2 ? 0 : 1}` + (v === 2 || v === 4 ? ' dama' : '') }) : null;
    casas.push(h('button', {
      class: cls.join(' '), disabled: !escura, 'aria-label': `Casa ${'abcdefgh'[col]}${8 - r}`,
      onclick: () => {
        if (alvo.has(i)) { tocar(c, alvo.get(i)); return; }
        if (origens.has(i)) { c.sel = c.sel === i ? null : i; sfx.click(); repaint(); }
      }
    }, peca));
  }
  const obrig = lances.length && lances[0].capt.length;
  return h('div', null, h('div', { class: 'dm' }, casas),
    obrig ? h('p', { class: 'hint center' }, `Captura obrigatória: ${lances[0].capt.length > 1 ? `${lances[0].capt.length} peças` : '1 peça'}. Toque na sua peça marcada.`) : null);
}

export { partida as tabJogo };
export const tabMenu = tipo => menuJogo(tipo);
