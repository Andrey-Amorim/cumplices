import { h, ico } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes, toast, confirmDlg, onCleanup, limparAvisos } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx, vibrate, keepAwake } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { randomSeed } from '../../core/rng.js';
import { NIVEIS, ensureConsent, refuseText, castigoFor } from '../../core/spice.js';
import { award, valeCard } from '../../core/vales.js';
import * as R from './regras.js';
import * as online from '../../online/rede.js';
import { anotarResultado } from '../../core/resultado.js';

const T = { theme: 'mar' };
let nivel = null;
let classicoSel = false;
let redeSel = true;
// No modo online não há o que falar: o texto vira só aviso.
const fala = (c, t) => (c.online ? t : `Diga: "${t}"`);
let ui = novoUi();
function novoUi() {
  return { modo: null, aba: null, sel: null, peca: 'g', vert: false, navio: null, passos: [], mare: false, sonar: false, eixo: null, valor: null, resp: null, anotar: null, voz: false };
}
const cur = () => (S.current && S.current.game === 'arq' ? S.current : null);
let terraCache = { seed: -1, l: [] };
const terra = c => { if (terraCache.seed !== c.seed) terraCache = { seed: c.seed, l: R.ilhas(c.seed) }; return terraCache.l; };
const nivelNow = () => { const m = S.settings.spiceMax; if (nivel == null || nivel > m) nivel = m; return nivel; };
const stat = (v, l) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, l));

const SVG = {
  tesouro: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="10" width="18" height="10" rx="2" fill="#c98a2b"/><path d="M3 12a9 6 0 0 1 18 0z" fill="#e7b04a"/><rect x="10.5" y="12" width="3" height="4" rx="1" fill="#ffe08a"/></svg>',
  arm: '<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#c9a6ff" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></g><circle cx="12" cy="12" r="5.5" fill="#9b6cff"/></svg>',
  espiao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10l1.6-5h8.8L18 10z" fill="#eef1f7"/><rect x="3" y="10" width="18" height="2.2" rx="1.1" fill="#eef1f7"/><g fill="none" stroke="#eef1f7" stroke-width="2"><circle cx="8.2" cy="16.5" r="2.8"/><circle cx="15.8" cy="16.5" r="2.8"/></g><path d="M11 16.5h2" stroke="#eef1f7" stroke-width="2"/></svg>',
  escudo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l7.5 3v6c0 4.8-3.2 8.6-7.5 10.3C7.7 20.1 4.5 16.3 4.5 11.5v-6z" fill="#7fd8ff"/></svg>'
};
const RES = {
  agua: 'Água', hit: 'Acertou', afundou: 'Afundou', tesouro: 'Tesouro', arm: 'Armadilha', espiao: 'Espião', escudo: 'Escudo'
};

/* ---------- Menu do jogo ---------- */
export function arqHome() {
  const c = cur();
  const A = S.arq;
  return h('div', { class: 'screen' },
    header('Arquipélago'),
    h('div', { class: 'mar-capa' },
      h('span', { class: 'kicker' }, 'Competitivo · 15 a 30 minutos'),
      h('h2', null, 'Batalha naval entre ilhas.'),
      h('p', null, 'Cada um esconde 3 navios, um tesouro, 2 armadilhas e um espião no próprio mar. Tiros em voz alta, radar, cartas de poder e pistas de espião.')),
    c && c.phase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), 'Continuar partida'),
    h('button', { class: 'btn big', onclick: () => go(criar, T) }, 'Criar partida'),
    h('button', { class: 'btn ghost big', onclick: () => go(routes.codigo('arq'), T) }, 'Entrar com código'),
    h('div', { class: 'stat-grid' }, stat(A.played, 'partidas'), stat(A.won, 'vitórias suas')),
    h('div', { class: 'row' },
      h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'),
      h('button', { class: 'link-btn', onclick: () => go(cartasTela, T) }, 'Cartas de poder')));
}

const comoJogar = howTo('Como jogar', [
  'Um cria a partida e passa o código. O outro entra com ele. Os dois mares têm as mesmas ilhas.',
  'Cada um esconde no próprio mar 3 navios (Galeão de 3 casas, Escuna e Saveiro de 2), 1 tesouro, 2 armadilhas e 1 espião. Ninguém vê o mar do outro.',
  'Na sua vez, escolha uma ação: tiro, radar (de 3 em 3 vezes), mover um navio sem dano ou usar uma carta. Fale em voz alta, como "Tiro em C5!".',
  'Quem recebe toca na casa no próprio celular e lê a resposta em voz alta. Quem atirou marca essa resposta no seu celular.',
  'Acertou um navio? Atire de novo. Achou o tesouro? Ganhe 2 cartas. Caiu numa armadilha? Perca a próxima vez. Pegou o espião? Ganhe uma pista.',
  'O seu espião, enquanto livre, manda um recado de 4 em 4 vezes: peça e seu par lê uma pista sobre os navios dele.',
  'Quem afunda os 3 navios do outro vence e ganha um Vale. Quem perde paga um castigo. No modo Clássico, é só navio e tiro.'
]);

function cartasTela() {
  return h('div', { class: 'screen' },
    header('Cartas de poder'),
    h('p', { class: 'muted' }, 'Todo mundo começa com 1 carta. O tesouro do seu par dá mais 2, e cada navio seu que afunda dá 1 de consolo.'),
    h('div', { class: 'stack' }, R.TIPOS_CARTA.map(k => h('div', { class: 'carta' }, h('b', null, R.CARTAS[k].nome), h('p', null, R.CARTAS[k].txt)))));
}

/* ---------- Criar e entrar ---------- */
function criar() {
  const max = S.settings.spiceMax;
  const n = nivelNow();
  return h('div', { class: 'screen' },
    header('Nova partida'),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Modo'),
      h('div', { class: 'chips' },
        h('button', { class: 'chip', 'aria-pressed': String(!classicoSel), onclick: () => { classicoSel = false; repaint(); } }, 'Turbinado'),
        h('button', { class: 'chip', 'aria-pressed': String(classicoSel), onclick: () => { classicoSel = true; repaint(); } }, 'Clássico')),
      h('span', { class: 'hint' }, classicoSel ? 'Só navios e tiros. Bom para a primeira partida.' : 'Com tesouro, armadilhas, espião, radar, mover navio e cartas de poder.')),
    max > 0
      ? h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Castigo de quem perder'),
        h('div', { class: 'chips' }, ['Leve', 'Picante', 'Quente'].slice(0, max + 1).map((t, i) =>
          h('button', { class: 'chip', 'aria-pressed': String(i === n), onclick: () => { nivel = i; repaint(); } }, t))))
      : h('p', { class: 'small muted' }, 'Quem perder paga um castigo leve. Para castigos picantes, ligue o Modo Apimentado em Ajustes.'),
    online.pareado() && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Como jogar'),
      h('div', { class: 'chips' },
        h('button', { class: 'chip', 'aria-pressed': String(redeSel && online.ativo()), disabled: !online.ligado(), onclick: () => { redeSel = true; repaint(); } }, 'Online'),
        h('button', { class: 'chip', 'aria-pressed': String(!(redeSel && online.ativo())), onclick: () => { redeSel = false; repaint(); } }, 'Por voz')),
      h('span', { class: 'hint' }, redeSel && online.ativo() ? `O convite vai direto para ${par()}. Os tiros e as respostas passam sozinhos.` : 'Sem internet: vocês falam os tiros e as respostas.')),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => {
      const seed = randomSeed(14);
      const opts = (classicoSel ? 1 : 0) | (redeSel && online.ativo() ? 256 : 0);
      const code = sessionCode({ game: GAME.ARQ, spice: n, opts, seed });
      comecar({ code, seed, spice: n, opts }, 'host');
    } }, 'Gerar código'));
}

export async function joinArq(p, opts = {}) {
  if ((p.opts & 256) && !online.ativo()) {
    await dialog({ title: 'Partida online', text: `Esta batalha foi criada no modo online. Conectem os celulares em Ajustes > Modo online, ou peçam para ${par()} criar uma partida por voz.` });
    return;
  }
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  comecar(p, 'guest', opts);
}

function comecar(p, role, opts = {}) {
  S.current = {
    game: 'arq', code: p.code, seed: p.seed, spice: p.spice, role, classico: !!(p.opts & 1),
    phase: 'lobby', frota: R.frotaVazia(), rec: {}, alvo: {}, radares: [], pistas: [],
    vez: null, turno: 0, radarEm: 3, espiaoEm: 4, pulaEu: 0, pulaPar: 0, extra: 0, parExtra: 0,
    mao: [], compras: 0, escudo: false, espiaoPego: false, pegueiEspiao: false,
    achados: { tesouro: false, arm1: false, arm2: false },
    afundei: 0, perdi: 0, tiros: 0, acertos: 0, aviso: '', log: [], fim: null, frase: null, vale: null, castigo: null, contado: false, undo: [],
    online: !!(p.opts & 256) && online.ativo(), parEntrou: false, euPronto: false, parPronto: false, esperando: null
  };
  const c = S.current;
  ui = novoUi();
  if (c.online) {
    c.phase = 'montar';
    online.sintonizar(c.code, 'arq');
    if (role === 'host') online.convidar('arq', c.code);
    else { c.parEntrou = true; online.enviar(c.code, 'entrei'); }
  }
  save();
  go(jogo, { ...T, replace: true, ...opts });
}

/* ---------- Online: o que chega do celular do par ---------- */
function aoEvento(ev) {
  const c = cur();
  if (!c || !c.online) return;
  const t = ev.t;
  const esp = c.esperando;
  if (t === 'entrei') { c.parEntrou = true; if (c.phase === 'lobby') { c.phase = 'montar'; ui = novoUi(); } }
  else if (t === 'pronto') { c.parPronto = true; if (c.euPronto && c.phase === 'pronto') { iniciar(c); return; } }
  else if (t === 'desistiu') { if (c.phase !== 'fim') terminar(c, true, `${par()} desistiu da batalha.`); }
  else if (c.phase !== 'jogo') return;
  // defesa: o seu celular calcula e responde
  else if (t === 'tiro') { const r = receberTiro(c, ev.i); online.enviar(c.code, 'res', { i: ev.i, res: r.res, pista: r.pista || null }); return; }
  else if (t === 'radar') {
    if (ev.sonar) anotar(c, `${par()} usou Sonar.`);
    const n = receberRadar(c, ev.i);
    online.enviar(c.code, 'radarRes', { i: ev.i, n });
    return;
  } else if (t === 'farol') {
    const n = R.farol(c.frota, ev.e, ev.v);
    anotar(c, `${par()} usou Farol na ${R.eixoTexto(ev.e, ev.v)}: ${n}.`);
    ui.resp = { t: 'Farol', frase: `${par()} viu ${n} ${n === 1 ? 'parte' : 'partes'} de navio na ${R.eixoTexto(ev.e, ev.v)}.` };
    fimVezPar(c);
    online.enviar(c.code, 'farolRes', { e: ev.e, v: ev.v, n });
  } else if (t === 'moveu') { anotar(c, `${par()} moveu um navio.`); fimVezPar(c); }
  else if (t === 'reparo') { anotar(c, `${par()} consertou uma parte de navio.`); fimVezPar(c); }
  else if (t === 'carta') {
    anotar(c, `${par()} usou ${R.CARTAS[ev.k].nome}.`);
    if (ev.k === 'duplo') c.parExtra++;
    toast(`${par()} usou ${R.CARTAS[ev.k].nome}`, 1600);
  } else if (t === 'recado') {
    const p = c.pegueiEspiao ? null : R.pista(c.frota);
    anotar(c, `${par()} recebeu um recado do espião.`);
    online.enviar(c.code, 'recadoRes', { p });
  }
  // ataque: a resposta do par chegou
  else if (t === 'res' && esp && esp.t === 'tiro' && esp.i === ev.i) { c.esperando = null; registrarTiro(c, ev.i, ev.res, ev.pista); return; }
  else if (t === 'radarRes' && esp && esp.t === 'radar') { c.esperando = null; gravarRadar(c, ev.i, ev.n, esp.sonar); return; }
  else if (t === 'farolRes' && esp && esp.t === 'farol') { c.esperando = null; gravarFarol(c, ev.e, ev.v, ev.n); return; }
  else if (t === 'recadoRes' && esp && esp.t === 'recado') { c.esperando = null; gravarRecado(c, ev.p); return; }
  save(); repaint();
}
online.registrar('arq', aoEvento);

/* ---------- Ajudantes de estado ---------- */
function foto(c) {
  const { undo, ...resto } = c;
  c.undo = [JSON.stringify(resto), ...(undo || [])].slice(0, 6);
}
function desfazer(c) {
  if (!c.undo || !c.undo.length) return false;
  const [ult, ...resto] = c.undo;
  S.current = { ...JSON.parse(ult), undo: resto };
  ui = novoUi();
  save();
  return true;
}
const anotar = (c, txt) => { c.log = [txt, ...c.log].slice(0, 30); };
function comprar(c, n) { for (let k = 0; k < n; k++) c.mao.push(R.carta(c.code, c.role, c.compras++)); }
function gastar(c, tipo) { const i = c.mao.indexOf(tipo); if (i > -1) c.mao.splice(i, 1); }

function inicioMinhaVez(c, msg) {
  c.vez = 'eu'; c.turno++; c.extra = 0; c.aviso = msg || '';
  ui = { ...novoUi(), modo: 'tiro', aba: 'alvo', resp: ui.resp, anotar: ui.anotar };
  sfx.beep(); vibrate(60);
}
function fimMinhaVez(c) {
  c.extra = 0; c.aviso = '';
  if (c.pulaPar > 0) { c.pulaPar--; inicioMinhaVez(c, `${par()} perdeu esta vez por causa da armadilha. Jogue de novo.`); return; }
  c.vez = 'par'; c.parExtra = 0;
  ui = { ...novoUi(), modo: 'tiro', aba: 'meu', resp: ui.resp, anotar: ui.anotar };
}
function fimVezPar(c) {
  c.parExtra = 0;
  if (c.pulaEu > 0) {
    c.pulaEu--;
    c.aviso = `Você perdeu esta vez por causa da armadilha. Continua a vez de ${par()}.`;
    ui = { ...novoUi(), modo: 'tiro', aba: 'meu', resp: ui.resp };
    return;
  }
  inicioMinhaVez(c, '');
}
function terminar(c, ganhei, frase) {
  c.phase = 'fim'; c.fim = ganhei ? 'ganhei' : 'perdi'; c.frase = frase || null;
  if (!c.contado) {
    c.contado = true;
    anotarResultado('arq', { vencedor: ganhei ? 'eu' : 'par' });
    S.arq.played++;
    if (ganhei) { S.arq.won++; c.vale = award('personal', 'arq-' + c.code, c.spice, 'arq-' + c.code + S.profile.me); }
    else c.castigo = castigoFor('arq-' + c.code, c.spice);
  }
  ui = novoUi();
  if (ganhei) sfx.win(); else sfx.boom();
  vibrate([80, 60, 200]);
}

/* ---------- Jogo ---------- */
function jogo() {
  const c = cur();
  if (!c) return arqHome();
  if (c.online) online.sintonizar(c.code, 'arq');
  if (c.phase === 'lobby') return lobby(c);
  if (c.phase === 'montar') return montar(c);
  if (c.phase === 'pronto') return pronto(c);
  if (c.phase === 'fim') return fim(c);
  return batalha(c);
}

function lobby(c) {
  return h('div', { class: 'screen' },
    header('Arquipélago'),
    h('span', { class: 'pill' }, c.role === 'host' ? 'Você criou a partida' : 'Código conferido'),
    h('div', { class: 'codebox' }, h('small', null, c.role === 'host' ? `Passe para ${par()}` : 'Partida'), fmtCode(c.code)),
    h('p', { class: 'muted' }, c.role === 'host'
      ? `${par()} toca em "Entrar com código" neste jogo, ou em "Tenho um código" no menu, e digita esse código.`
      : 'O código traz as ilhas e o modo da partida. Os dois mares ficam com as mesmas ilhas.'),
    h('div', { class: 'panel' },
      h('h3', null, c.classico ? 'Modo Clássico' : 'Modo Turbinado'),
      h('p', { class: 'small muted' }, c.classico ? 'Só navios e tiros.' : 'Tesouro, armadilhas, espião, radar, mover navio e cartas de poder.'),
      c.spice > 0 && h('p', { class: 'small' }, ico('flame'), ` Castigo ${NIVEIS[c.spice]} para quem perder.`)),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { c.phase = 'montar'; ui = novoUi(); save(); repaint(); } }, 'Arrumar meu mar'));
}

/* ---------- Mapas ---------- */
function grade(celula, extra = '') {
  const out = [h('span', { class: 'gl' })];
  for (let col = 0; col < R.N; col++) out.push(h('span', { class: 'gl' }, R.COLS[col]));
  for (let r = 0; r < R.N; r++) {
    out.push(h('span', { class: 'gl' }, String(r + 1)));
    for (let col = 0; col < R.N; col++) {
      const i = R.idx(r, col);
      const x = celula(i);
      out.push(h('button', {
        class: 'cel ' + x.cls.join(' '), 'aria-label': R.nome(i) + (x.label ? ', ' + x.label : ''),
        disabled: !x.on, onclick: x.on ? () => x.on(i) : null, html: x.html || null
      }, x.html ? null : x.txt || null));
    }
  }
  return h('div', { class: 'mar ' + extra }, out);
}

function celMeu(c, i, on, preview) {
  const f = c.frota;
  if (terra(c).includes(i)) return { cls: ['terra'], label: 'ilha' };
  const cls = [];
  let html = null, label = '';
  const nv = R.navioEm(f, i);
  if (nv && !(preview && preview.id === nv.id)) {
    const navio = f.navios[nv.id];
    const k = navio.cells.indexOf(i);
    cls.push('navio', navio.v ? 'v' : 'h', k === 0 ? 'ini' : k === navio.cells.length - 1 ? 'fim' : 'meio');
    if (navio.hits.includes(i)) { cls.push(R.afundado(navio) ? 'afund' : 'hit'); label = `${nv.nome}, atingido`; } else label = nv.nome;
    if (ui.navio === nv.id) cls.push('escolhido');
  } else {
    for (const k of R.EXTRAS) {
      if (f[k] !== i) continue;
      html = SVG[k.startsWith('arm') ? 'arm' : k];
      cls.push('extra');
      if ((k === 'espiao' && c.espiaoPego) || c.achados[k]) cls.push('gasto');
      label = R.EXTRA_NOME[k];
    }
    if (!html && c.rec[i] === 'agua') { cls.push('agua'); label = 'tiro na água'; }
  }
  if (c.rec[i] === 'escudo') { html = SVG.escudo; cls.push('extra'); label = 'escudo'; }
  if (preview && preview.cells.includes(i)) cls.push('prev');
  if (ui.sel === i) cls.push('sel');
  return { cls, html, label, on };
}

function celAlvo(c, i, on) {
  if (terra(c).includes(i)) return { cls: ['terra'], label: 'ilha' };
  const cls = [];
  let html = null, txt = null, label = '';
  const m = c.alvo[i];
  if (m === 'agua') { cls.push('agua'); label = 'água'; }
  else if (m === 'hit') { cls.push('hit'); label = 'acertou'; }
  else if (m === 'afundou') { cls.push('afund'); label = 'afundou'; }
  else if (m) { html = SVG[m]; cls.push('extra'); label = RES[m]; }
  const rd = c.radares.filter(x => x.c === i);
  if (rd.length && !m) { txt = String(rd[rd.length - 1].n); cls.push('radar'); label = `radar: ${txt}`; }
  else if (c.radares.some(x => R.areaRadar(x.c).includes(i))) cls.push('area');
  const [r, col] = R.rc(i);
  if (c.pistas.some(p => (p.t === 'L' ? p.v === r : p.v === col))) cls.push('pista');
  if (ui.sel === i) cls.push('sel');
  if (ui.modo === 'radar' && ui.sel != null && R.areaRadar(ui.sel).includes(i)) cls.push('mira');
  return { cls, html, txt, label, on };
}

/* ---------- Arrumar o mar ---------- */
const pecas = c => [...R.NAVIOS.map(n => ({ k: n.id, nome: `${n.nome} · ${n.tam}`, navio: n })), ...(c.classico ? [] : R.EXTRAS.map(k => ({ k, nome: R.EXTRA_NOME[k] })))];
const colocada = (f, k) => (R.NAVIOS.some(n => n.id === k) ? !!f.navios[k] : f[k] != null);
const proximaPeca = c => (pecas(c).find(p => !colocada(c.frota, p.k)) || {}).k || null;

function tirarPeca(c, k) {
  if (R.NAVIOS.some(n => n.id === k)) { if (c.frota.navios[k]) ui.vert = !!c.frota.navios[k].v; delete c.frota.navios[k]; }
  else c.frota[k] = null;
  ui.peca = k;
}

function montar(c) {
  const f = c.frota;
  const t = terra(c);
  if (ui.peca && colocada(f, ui.peca)) ui.peca = proximaPeca(c);
  const tocar = i => {
    const nv = R.navioEm(f, i);
    const ex = R.EXTRAS.find(x => f[x] === i);
    if (nv || ex) { tirarPeca(c, nv ? nv.id : ex); save(); repaint(); return; }
    const k = ui.peca;
    if (!k) return;
    const navio = R.NAVIOS.find(n => n.id === k);
    if (navio) {
      const cells = R.celulasNavio(i, navio.tam, ui.vert);
      if (!R.podeNavio(f, t, k, cells)) { toast(ui.vert ? 'Não cabe aí para baixo. Tente outra casa ou gire.' : 'Não cabe aí para a direita. Tente outra casa ou gire.', 1800); return; }
      f.navios[k] = { cells, hits: [], v: ui.vert };
    } else {
      if (!R.podeExtra(f, t, k, i)) return;
      f[k] = i;
    }
    sfx.click();
    ui.peca = proximaPeca(c);
    save(); repaint();
  };
  const sel = pecas(c).find(p => p.k === ui.peca);
  const pronta = R.completa(f, c.classico);
  return h('div', { class: 'screen arq' },
    header('Arrume seu mar'),
    c.online && !c.parEntrou && h('div', { class: 'panel center' }, h('b', null, `Convite enviado para ${par()}`),
      h('span', { class: 'small muted' }, `Se não chegar, ${par()} entra com o código ${fmtCode(c.code)}.`), online.selo()),
    h('p', { class: 'small muted' }, `Esconda tudo do jeito que quiser. ${par()} não vê o seu mar.`),
    grade(i => celMeu(c, i, tocar), 'meu'),
    h('div', { class: 'chips compact pecas' }, pecas(c).map(p => h('button', {
      class: 'chip', 'aria-pressed': String(ui.peca === p.k),
      onclick: () => { if (colocada(f, p.k)) tirarPeca(c, p.k); else ui.peca = p.k; save(); repaint(); }
    }, colocada(f, p.k) && ico('check'), p.nome))),
    h('p', { class: 'hint' }, sel
      ? (sel.navio ? `Toque na casa inicial: ${sel.navio.nome} ocupa ${sel.navio.tam} casas ${ui.vert ? 'para baixo' : 'para a direita'}.` : `Toque numa casa de mar para pôr ${sel.k === 'espiao' ? 'o espião' : sel.k === 'tesouro' ? 'o tesouro' : 'a armadilha'}.`)
      : 'Tudo no lugar. Toque numa peça do mapa para mudar de lugar.'),
    h('div', { class: 'row' },
      sel && sel.navio && h('button', { class: 'btn soft small', onclick: () => { ui.vert = !ui.vert; repaint(); } }, ico('swap'), ui.vert ? 'Deitar' : 'Girar'),
      h('button', { class: 'btn soft small', onclick: () => {
        const nova = R.sortear(t, c.classico);
        if (nova) { c.frota = nova; ui.peca = null; save(); sfx.click(); repaint(); }
      } }, 'Sortear tudo'),
      h('button', { class: 'btn soft small', onclick: () => { c.frota = R.frotaVazia(); ui.peca = 'g'; save(); repaint(); } }, 'Limpar')),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', disabled: !pronta, onclick: () => { c.phase = 'pronto'; ui = novoUi(); save(); repaint(); } }, 'Pronto'));
}

function iniciar(c) {
  c.phase = 'jogo';
  if (!c.classico && !c.mao.length && !c.compras) comprar(c, 1);
  if (R.quemComeca(c.seed) === c.role) inicioMinhaVez(c, 'Você começa. Boa caçada!');
  else { c.vez = 'par'; c.aviso = `${par()} começa.`; ui = { ...novoUi(), modo: 'tiro', aba: 'meu' }; }
  save(); sfx.go(); repaint();
}

function pronto(c) {
  const eu = R.quemComeca(c.seed) === c.role;
  const texto = !c.online ? 'Quando os dois estiverem prontos, toquem juntos em Começar a batalha.'
    : c.euPronto ? `Esperando ${par()} terminar de arrumar o mar. A batalha começa sozinha.`
    : c.parPronto ? `${par()} já terminou de arrumar. Toque em Estou pronto.` : 'Quando os dois tocarem em Estou pronto, a batalha começa sozinha.';
  return h('div', { class: 'screen arq' },
    header('Arquipélago'),
    h('span', { class: 'pill' }, 'Seu mar está pronto'),
    grade(i => celMeu(c, i, null), 'meu'),
    h('div', { class: 'panel center' },
      h('h3', null, eu ? 'Você começa atirando' : `${par()} começa atirando`),
      h('p', { class: 'small muted' }, texto),
      c.online && online.selo()),
    h('div', { class: 'grow' }),
    !c.euPronto && h('button', { class: 'btn ghost', onclick: () => { c.phase = 'montar'; save(); repaint(); } }, 'Mudar posições'),
    h('button', { class: 'btn big', disabled: c.online && c.euPronto, onclick: () => {
      if (!c.online) return iniciar(c);
      c.euPronto = true;
      online.enviar(c.code, 'pronto');
      if (c.parPronto) iniciar(c); else { save(); repaint(); }
    } }, !c.online ? 'Começar a batalha' : c.euPronto ? 'Esperando…' : 'Estou pronto'));
}

/* ---------- Batalha ---------- */
function batalha(c) {
  const minha = c.vez === 'eu';
  if (!ui.aba) ui.aba = minha ? 'alvo' : 'meu';
  if (!ui.modo) ui.modo = 'tiro';
  // Tela acesa durante a batalha; apaga quando sair dela.
  keepAwake(true);
  onCleanup(() => setTimeout(() => { if (!document.querySelector('.batalha')) keepAwake(false); }, 60));
  if (ui.resp) limparAvisos();
  const painel = ui.resp ? painelResp(c) : ui.anotar ? painelAnotar(c) : minha ? painelMeu(c) : painelPar(c);
  return h('div', { class: 'screen arq batalha' },
    header('Arquipélago', { right: h('button', { class: 'icon-btn', 'aria-label': 'Regras e correções', onclick: () => go(mais, T) }, ico('book')) }),
    h('div', { class: 'arq-placar' },
      h('span', { class: 'eu' }, `Você afundou ${c.afundei}/3`),
      c.online && online.selo(),
      h('span', { class: 'par' }, `${par()} afundou ${c.perdi}/3`)),
    h('div', { class: 'vez ' + (minha ? 'eu' : 'par'), role: 'status' },
      h('b', null, minha ? 'Sua vez' : `Vez de ${par()}`),
      c.aviso && h('span', null, c.aviso)),
    h('div', { class: 'abas', role: 'tablist' },
      h('button', { role: 'tab', 'aria-selected': String(ui.aba === 'alvo'), onclick: () => { ui.aba = 'alvo'; repaint(); } }, `Mar de ${par()}`),
      h('button', { role: 'tab', 'aria-selected': String(ui.aba === 'meu'), onclick: () => { ui.aba = 'meu'; repaint(); } }, 'Seu mar')),
    ui.aba === 'alvo' ? gradeAlvo(c, minha) : gradeMeu(c, minha),
    legenda(c),
    painel,
    c.log.length > 0 && h('div', { class: 'arq-log' }, c.log.slice(0, 3).map(l => h('p', null, l))));
}

function gradeAlvo(c, minha) {
  const ativo = minha && !ui.resp && !ui.anotar && !c.esperando && (ui.modo === 'tiro' || ui.modo === 'radar');
  const tocar = j => {
    ui.sel = j; sfx.click();
    if (c.online && !ui.voz) {
      if (ui.modo === 'tiro') { c.esperando = { t: 'tiro', i: j }; online.enviar(c.code, 'tiro', { i: j }); }
      else { c.esperando = { t: 'radar', i: j, sonar: ui.sonar }; online.enviar(c.code, 'radar', { i: j, sonar: ui.sonar }); }
      save();
    }
    repaint();
  };
  return grade(i => celAlvo(c, i, ativo ? tocar : null), 'alvo');
}

function gradeMeu(c, minha) {
  let on = null, preview = null;
  if (!ui.resp && !ui.anotar) {
    if (minha && ui.modo === 'mover') {
      on = i => {
        const nv = R.navioEm(c.frota, i);
        if (!nv) return;
        if (c.frota.navios[nv.id].hits.length) { toast('Navio atingido não se move.', 1500); return; }
        ui.navio = nv.id; ui.passos = []; repaint();
      };
      if (ui.navio && ui.passos.length) preview = { id: ui.navio, cells: previa(c).cells };
    } else if (minha && ui.modo === 'reparo') {
      on = i => {
        const nv = R.navioEm(c.frota, i);
        const navio = nv && c.frota.navios[nv.id];
        if (!navio || !navio.hits.includes(i) || R.afundado(navio)) { toast('Escolha uma parte atingida de um navio que ainda flutua.', 1800); return; }
        foto(c);
        navio.hits = navio.hits.filter(x => x !== i);
        gastar(c, 'reparo');
        anotar(c, `Você consertou ${nv.art} ${nv.nome}.`);
        ui.resp = { t: 'Reparo feito', frase: fala(c, 'Consertei um navio.') };
        if (c.online) online.enviar(c.code, 'reparo');
        fimMinhaVez(c);
        save(); sfx.good(); repaint();
      };
    } else if (!minha && (ui.modo === 'tiro' || ui.modo === 'radar')) {
      on = i => (ui.modo === 'tiro' ? receberTiro(c, i) : receberRadar(c, i));
    }
  }
  return grade(i => celMeu(c, i, on, preview), 'meu');
}

function legenda(c) {
  if (ui.aba === 'alvo') {
    const itens = [
      ...c.radares.map(x => `Radar em ${R.nome(x.c)}: ${x.n}`),
      ...c.pistas.map(p => p.n != null ? `Farol na ${R.eixoTexto(p.t, p.v)}: ${p.n}` : `Espião: ${R.pistaTexto(p)}`)
    ];
    return itens.length ? h('p', { class: 'small muted legenda' }, itens.join(' · ')) : null;
  }
  const itens = [];
  if (c.escudo) itens.push('Escudo ativo');
  if (!c.classico) itens.push(c.espiaoPego ? 'Seu espião foi pego' : 'Seu espião está livre');
  if (!c.classico && c.mao.length) {
    const cont = {};
    c.mao.forEach(k => { cont[k] = (cont[k] || 0) + 1; });
    itens.push(`Cartas: ${Object.entries(cont).map(([k, n]) => R.CARTAS[k].nome + (n > 1 ? ` ×${n}` : '')).join(', ')}`);
  }
  return itens.length ? h('p', { class: 'small muted legenda' }, itens.join(' · ')) : null;
}

function setModo(m, extra = {}) {
  const c = cur();
  ui = { ...ui, modo: m, sel: null, navio: null, passos: [], eixo: null, valor: null, mare: false, sonar: false, ...extra };
  ui.aba = (m === 'mover' || m === 'reparo') ? 'meu' : (c && c.vez === 'eu' ? 'alvo' : 'meu');
  repaint();
}

const chip = (m, label, off = false, extra) => h('button', { class: 'chip', 'aria-pressed': String(ui.modo === m), disabled: off, onclick: () => setModo(m, extra) }, label);

function numeros(max, fn) {
  return h('div', { class: 'nums' }, Array.from({ length: max + 1 }, (_, n) => h('button', { class: 'btn soft small', onclick: () => fn(n) }, String(n))));
}

function eixoEscolha(fn, rotulo) {
  if (!ui.eixo) {
    return h('div', { class: 'stack' }, h('p', null, rotulo),
      h('div', { class: 'row' },
        h('button', { class: 'btn soft', onclick: () => { ui.eixo = 'L'; repaint(); } }, 'Linha (1 a 8)'),
        h('button', { class: 'btn soft', onclick: () => { ui.eixo = 'C'; repaint(); } }, 'Coluna (A a H)')));
  }
  return h('div', { class: 'stack' }, h('p', null, ui.eixo === 'L' ? 'Qual linha?' : 'Qual coluna?'),
    h('div', { class: 'nums' }, Array.from({ length: 8 }, (_, v) => h('button', { class: 'btn soft small', onclick: () => fn(ui.eixo, v) }, ui.eixo === 'L' ? String(v + 1) : R.COLS[v]))),
    h('button', { class: 'link-btn', onclick: () => { ui.eixo = null; repaint(); } }, 'Trocar linha/coluna'));
}

/* ---------- Minha vez ---------- */
function painelMeu(c) {
  const radarOk = c.turno >= c.radarEm;
  const espOk = !c.classico && !c.espiaoPego && c.turno >= c.espiaoEm;
  const acoes = h('div', { class: 'chips compact acoes' },
    chip('tiro', 'Tiro'),
    !c.classico && chip('radar', radarOk ? 'Radar' : `Radar em ${c.radarEm - c.turno}`, !radarOk),
    !c.classico && chip('mover', 'Mover'),
    !c.classico && chip('cartas', `Cartas (${c.mao.length})`, !c.mao.length),
    !c.classico && (c.online && !ui.voz
      ? h('button', { class: 'chip', disabled: !espOk || !!c.esperando, onclick: () => { c.esperando = { t: 'recado' }; online.enviar(c.code, 'recado'); save(); repaint(); } }, espOk ? 'Espião' : c.espiaoPego ? 'Espião pego' : `Espião em ${c.espiaoEm - c.turno}`)
      : chip('recado', espOk ? 'Espião' : c.espiaoPego ? 'Espião pego' : `Espião em ${c.espiaoEm - c.turno}`, !espOk)));
  if (c.esperando) {
    const e = c.esperando;
    const oQue = e.t === 'tiro' ? `Tiro em ${R.nome(e.i)}` : e.t === 'radar' ? `Radar em ${R.nome(e.i)}` : e.t === 'farol' ? `Farol na ${R.eixoTexto(e.e, e.v)}` : 'Recado do espião';
    return h('div', { class: 'panel acao' },
      h('h3', null, oQue),
      h('p', { class: 'muted' }, `Esperando o celular de ${par()} responder…`),
      online.selo(),
      h('button', { class: 'link-btn', onclick: () => {
        // sem resposta: continua por voz esta jogada
        const ee = c.esperando;
        c.esperando = null; ui.voz = true;
        if (ee.t === 'tiro') { ui.modo = 'tiro'; ui.sel = ee.i; }
        else if (ee.t === 'radar') { ui.modo = 'radar'; ui.sel = ee.i; ui.sonar = ee.sonar; }
        else if (ee.t === 'farol') { ui.modo = 'farol'; ui.eixo = ee.e; ui.valor = ee.v; }
        else ui.modo = 'recado';
        save(); repaint();
      } }, 'Está demorando? Continuar por voz'));
  }
  const corpo = corpoMeu(c);
  return h('div', { class: 'panel acao' }, acoes, corpo);
}

function corpoMeu(c) {
  const m = ui.modo;
  const cancelar = h('button', { class: 'link-btn', onclick: () => setModo('tiro') }, 'Cancelar');
  if (m === 'tiro') {
    if (ui.sel == null || (c.online && !ui.voz)) return h('p', { class: 'hint' }, c.extra ? 'Tiro duplo ativo. ' : '', `Toque na casa do mar de ${par()} onde vai atirar.`);
    const res = c.classico ? ['agua', 'hit', 'afundou'] : ['agua', 'hit', 'afundou', 'tesouro', 'arm', 'espiao', 'escudo'];
    return h('div', { class: 'stack' },
      h('h3', null, `Diga: "Tiro em ${R.nome(ui.sel)}!"`),
      h('p', { class: 'small muted' }, `Toque na resposta que ${par()} der:`),
      h('div', { class: 'resps' }, res.map(r => h('button', { class: 'btn soft small r-' + r, onclick: () => registrarTiro(c, ui.sel, r) }, RES[r]))),
      h('button', { class: 'link-btn', onclick: () => { ui.sel = null; repaint(); } }, 'Escolher outra casa'));
  }
  if (m === 'radar') {
    if (ui.sel == null || (c.online && !ui.voz)) return h('div', { class: 'stack' }, h('p', { class: 'hint' }, ui.sonar ? 'Sonar: ' : '', 'Toque no centro da área do radar (3×3).'), cancelar);
    return h('div', { class: 'stack' },
      h('h3', null, `Diga: "Radar em ${R.nome(ui.sel)}!"`),
      h('p', { class: 'small muted' }, `Quantas partes de navio ${par()} disse que tem na área?`),
      numeros(9, n => { foto(c); gravarRadar(c, ui.sel, n, ui.sonar); }),
      cancelar);
  }
  if (m === 'mover') {
    if (!ui.navio) return h('div', { class: 'stack' }, h('p', { class: 'hint' }, ui.mare ? 'Maré alta: toque num navio sem dano. Ele anda até 2 casas.' : 'Toque num navio sem dano no seu mar. Ele anda 1 casa.'), cancelar);
    const maxP = ui.mare ? 2 : 1;
    const pv = previa(c);
    const seta = (dr, dc, s, l) => h('button', { class: 'btn soft small', 'aria-label': l, disabled: ui.passos.length >= maxP || !podePasso(c, dr, dc), onclick: () => { ui.passos.push([dr, dc]); repaint(); } }, s);
    return h('div', { class: 'stack' },
      h('p', null, `${R.NAVIOS.find(n => n.id === ui.navio).nome}: escolha a direção (${ui.passos.length}/${maxP}).`),
      h('div', { class: 'setas' }, seta(-1, 0, '↑', 'Para cima'), seta(0, -1, '←', 'Para a esquerda'), seta(0, 1, '→', 'Para a direita'), seta(1, 0, '↓', 'Para baixo')),
      h('div', { class: 'row' },
        h('button', { class: 'btn soft small', disabled: !ui.passos.length, onclick: () => { ui.passos.pop(); repaint(); } }, 'Voltar passo'),
        h('button', { class: 'btn small', disabled: !ui.passos.length || !pv.ok, onclick: () => {
          foto(c);
          c.frota.navios[ui.navio].cells = pv.cells;
          if (ui.mare) {
            gastar(c, 'mare');
            anotar(c, 'Você usou Maré alta.');
            c.aviso = c.online ? 'Maré alta: agora atire.' : 'Diga: "Maré alta!" e atire.';
            if (c.online) online.enviar(c.code, 'carta', { k: 'mare' });
            save(); setModo('tiro');
          } else {
            anotar(c, 'Você moveu um navio.');
            ui.resp = { t: 'Navio movido', frase: fala(c, 'Movi um navio.') };
            if (c.online) online.enviar(c.code, 'moveu');
            fimMinhaVez(c); save(); repaint();
          }
        } }, 'Confirmar')),
      cancelar);
  }
  if (m === 'cartas') {
    if (!c.mao.length) return h('p', { class: 'hint' }, 'Sem cartas na mão.');
    const tipos = [...new Set(c.mao)];
    return h('div', { class: 'stack' }, tipos.map(k => h('div', { class: 'carta' },
      h('b', null, R.CARTAS[k].nome + (c.mao.filter(x => x === k).length > 1 ? ` ×${c.mao.filter(x => x === k).length}` : '')),
      h('p', null, R.CARTAS[k].txt),
      h('button', { class: 'btn small', onclick: () => usarCarta(c, k) }, 'Usar'))));
  }
  if (m === 'reparo') return h('div', { class: 'stack' }, h('p', { class: 'hint' }, 'Toque numa parte atingida de um navio seu que ainda não afundou.'), cancelar);
  if (m === 'farol') {
    if (ui.valor == null) return h('div', { class: 'stack' }, eixoEscolha((t, v) => {
      if (c.online && !ui.voz) { c.esperando = { t: 'farol', e: t, v }; online.enviar(c.code, 'farol', { e: t, v }); save(); repaint(); return; }
      ui.eixo = t; ui.valor = v; repaint();
    }, 'Farol: escolha uma linha ou uma coluna do mar do seu par.'), cancelar);
    return h('div', { class: 'stack' },
      h('h3', null, `Diga: "Farol na ${R.eixoTexto(ui.eixo, ui.valor)}!"`),
      h('p', { class: 'small muted' }, `Quantas partes de navio inteiras ${par()} disse?`),
      numeros(8, n => { foto(c); gravarFarol(c, ui.eixo, ui.valor, n); }),
      cancelar);
  }
  if (m === 'recado') {
    return h('div', { class: 'stack' },
      h('h3', null, 'Diga: "Recado do espião!"'),
      h('p', { class: 'small muted' }, `${par()} lê a pista no celular. Anote aqui:`),
      eixoEscolha((t, v) => { foto(c); gravarRecado(c, { t, v }); }, 'A pista é de linha ou de coluna?'),
      cancelar);
  }
  return null;
}

function previa(c) {
  const f = JSON.parse(JSON.stringify(c.frota));
  let ok = true;
  for (const [dr, dc] of ui.passos) {
    const cells = R.moverCelulas(f, terra(c), ui.navio, dr, dc);
    if (!cells) { ok = false; break; }
    f.navios[ui.navio].cells = cells;
  }
  return { ok, cells: f.navios[ui.navio].cells };
}
function podePasso(c, dr, dc) {
  const pv = previa(c);
  if (!pv.ok) return false;
  const f = JSON.parse(JSON.stringify(c.frota));
  f.navios[ui.navio].cells = pv.cells;
  return !!R.moverCelulas(f, terra(c), ui.navio, dr, dc);
}

function gravarRadar(c, i, n, sonar) {
  c.radares.push({ c: i, n });
  if (sonar) gastar(c, 'sonar'); else c.radarEm = c.turno + 3;
  anotar(c, `Radar em ${R.nome(i)}: ${n}.`);
  ui.voz = false;
  fimMinhaVez(c); save(); sfx.click(); repaint();
}
function gravarFarol(c, e, v, n) {
  c.pistas.push({ t: e, v, n });
  gastar(c, 'farol');
  anotar(c, `Farol na ${R.eixoTexto(e, v)}: ${n}.`);
  ui.voz = false;
  fimMinhaVez(c); save(); sfx.click(); repaint();
}
function gravarRecado(c, p) {
  if (p) c.pistas.push({ t: p.t, v: p.v });
  c.espiaoEm = c.turno + 4;
  anotar(c, p ? `Recado do espião: ${R.pistaTexto(p)}.` : 'O espião não mandou recado.');
  c.aviso = p ? `Pista nova: ${R.pistaTexto(p)}. Continue a sua vez.` : 'Sem recado. Continue a sua vez.';
  ui.voz = false;
  save(); setModo('tiro');
}

function usarCarta(c, k) {
  if (k === 'duplo') {
    foto(c); gastar(c, 'duplo'); c.extra++;
    anotar(c, 'Você usou Tiro duplo.');
    c.aviso = c.online ? 'Tiro duplo ativo: atire.' : 'Diga: "Tiro duplo!" e atire.';
    if (c.online) online.enviar(c.code, 'carta', { k: 'duplo' });
    save(); setModo('tiro'); return;
  }
  if (k === 'escudo') {
    foto(c); gastar(c, 'escudo'); c.escudo = true;
    anotar(c, 'Você ativou um escudo.');
    c.aviso = c.online ? 'Escudo ativo. Continue a sua vez.' : 'Diga: "Ativei um escudo." e continue a sua vez.';
    if (c.online) online.enviar(c.code, 'carta', { k: 'escudo' });
    save(); setModo('tiro'); return;
  }
  if (k === 'sonar') return setModo('radar', { sonar: true });
  if (k === 'mare') return setModo('mover', { mare: true });
  if (k === 'farol') return setModo('farol');
  if (k === 'reparo') {
    const pode = R.NAVIOS.some(n => { const nv = c.frota.navios[n.id]; return nv && nv.hits.length && !R.afundado(nv); });
    if (!pode) { toast('Nenhum navio seu precisa de reparo agora.', 1800); return; }
    setModo('reparo');
  }
}

function registrarTiro(c, i, r, pistaOnline) {
  foto(c);
  ui.voz = false;
  c.tiros++;
  const casa = R.nome(i);
  ui.sel = null;
  if (r === 'agua' || r === 'escudo') {
    c.alvo[i] = r;
    anotar(c, `Tiro em ${casa}: ${r === 'agua' ? 'água' : 'bateu no escudo'}.`);
    sfx.click();
    if (c.extra > 0) { c.extra--; c.aviso = 'Tiro duplo: atire mais uma vez.'; } else fimMinhaVez(c);
  } else if (r === 'hit' || r === 'afundou') {
    c.alvo[i] = r; c.acertos++;
    if (r === 'afundou') {
      c.afundei++;
      anotar(c, `Tiro em ${casa}: afundou um navio!`);
      if (c.afundei >= 3) { terminar(c, true); save(); repaint(); return; }
      sfx.boom(); vibrate([60, 40, 120]);
      c.aviso = 'Afundou! Atire de novo.';
    } else { anotar(c, `Tiro em ${casa}: acertou!`); sfx.good(); vibrate(80); c.aviso = 'Acertou! Atire de novo.'; }
  } else if (r === 'tesouro') {
    c.alvo[i] = r; comprar(c, 2);
    anotar(c, `Tiro em ${casa}: achou o tesouro (+2 cartas).`);
    sfx.win();
    c.aviso = '';
    ui.resp = { t: 'Tesouro!', frase: `Você ganhou 2 cartas: ${c.mao.slice(-2).map(k => R.CARTAS[k].nome).join(' e ')}.` };
    fimMinhaVez(c);
  } else if (r === 'arm') {
    c.alvo[i] = r; c.pulaEu++;
    anotar(c, `Tiro em ${casa}: armadilha! Você perde a próxima vez.`);
    sfx.strike(); vibrate(200);
    fimMinhaVez(c);
    if (c.vez === 'par') c.aviso = 'Você caiu numa armadilha e vai perder a próxima vez.';
  } else if (r === 'espiao') {
    c.alvo[i] = r; c.pegueiEspiao = true;
    anotar(c, `Tiro em ${casa}: pegou o espião de ${par()}!`);
    sfx.good();
    if (pistaOnline) {
      c.pistas.push({ t: pistaOnline.t, v: pistaOnline.v });
      anotar(c, `Espião capturado contou: ${R.pistaTexto(pistaOnline)}.`);
      ui.resp = { t: 'Espião capturado', frase: `Ele contou: ${R.pistaTexto(pistaOnline)}.` };
    } else if (!c.online) ui.anotar = { origem: 'espiao' };
    fimMinhaVez(c);
  }
  save(); repaint();
}

function painelAnotar(c) {
  return h('div', { class: 'panel acao' },
    h('h3', null, `Anote a pista que ${par()} leu`),
    eixoEscolha((t, v) => {
      c.pistas.push({ t, v });
      anotar(c, `Espião capturado contou: ${R.pistaTexto({ t, v })}.`);
      ui.anotar = null; ui.eixo = null;
      save(); repaint();
    }, 'A pista é de linha ou de coluna?'),
    h('button', { class: 'link-btn', onclick: () => { ui.anotar = null; ui.eixo = null; repaint(); } }, 'Pular'));
}

function painelResp(c) {
  const r = ui.resp;
  return h('div', { class: 'panel acao resp ' + (r.cls || '') },
    h('span', { class: 'kicker' }, r.t),
    h('h3', { class: 'frase' }, r.frase),
    r.sub && h('p', { class: 'small muted' }, r.sub),
    h('button', { class: 'btn', onclick: () => { ui.resp = null; repaint(); } }, 'Ok'));
}

/* ---------- Vez do par: o seu celular responde ---------- */
function painelPar(c) {
  if (c.online && !ui.voz) {
    return h('div', { class: 'panel acao' },
      h('p', { class: 'muted' }, `${par()} está escolhendo a jogada. O seu celular responde sozinho.`),
      online.selo(),
      h('button', { class: 'link-btn', onclick: () => { ui.voz = true; repaint(); } }, `${par()} está jogando por voz? Responder por voz`));
  }
  const acoes = h('div', { class: 'chips compact acoes' },
    chip('tiro', 'Tiro'),
    !c.classico && chip('radar', 'Radar'),
    !c.classico && chip('moveu', 'Moveu'),
    !c.classico && chip('carta', 'Carta'),
    !c.classico && chip('espiao', 'Espião'));
  let corpo = null;
  const m = ui.modo;
  if (m === 'tiro') corpo = h('p', { class: 'hint' }, `Quando ${par()} disser a casa, toque nela no seu mar.`);
  else if (m === 'radar') corpo = h('p', { class: 'hint' }, `Toque no centro do radar que ${par()} disse.`);
  else if (m === 'moveu') corpo = h('button', { class: 'btn', onclick: () => {
    foto(c); anotar(c, `${par()} moveu um navio.`); fimVezPar(c); save(); repaint();
  } }, `${par()} moveu um navio`);
  else if (m === 'carta') corpo = h('div', { class: 'stack' }, h('p', { class: 'small muted' }, `Qual carta ${par()} usou?`),
    h('div', { class: 'resps' }, R.TIPOS_CARTA.map(k => h('button', { class: 'btn soft small', onclick: () => cartaDoPar(c, k) }, R.CARTAS[k].nome))));
  else if (m === 'farolPar') {
    corpo = eixoEscolha((t, v) => {
      foto(c);
      const n = R.farol(c.frota, t, v);
      anotar(c, `${par()} usou Farol na ${R.eixoTexto(t, v)}.`);
      ui.resp = { t: 'Farol', frase: `Diga: "${n}"`, sub: `partes de navio inteiras na ${R.eixoTexto(t, v)}` };
      fimVezPar(c); save(); repaint();
    }, `Qual linha ou coluna ${par()} escolheu?`);
  } else if (m === 'espiao') corpo = h('button', { class: 'btn', onclick: () => {
    if (c.pegueiEspiao) {
      ui.resp = { t: 'Recado do espião', frase: 'Diga: "Seu espião já foi pego. Sem recado."' };
    } else {
      const p = R.pista(c.frota);
      anotar(c, `${par()} recebeu um recado do espião.`);
      ui.resp = { t: 'Recado do espião', frase: p ? `Diga: "${R.pistaTexto(p)}."` : 'Diga: "Sem recado."' };
    }
    save(); repaint();
  } }, `${par()} pediu um recado do espião`);
  return h('div', { class: 'panel acao' }, acoes, corpo);
}

function cartaDoPar(c, k) {
  foto(c);
  anotar(c, `${par()} usou ${R.CARTAS[k].nome}.`);
  if (k === 'duplo') c.parExtra++;
  save();
  if (k === 'duplo' || k === 'escudo' || k === 'mare') { toast(`Anotado: ${R.CARTAS[k].nome}`, 1400); setModo('tiro'); return; }
  if (k === 'sonar') { setModo('radar'); return; }
  if (k === 'farol') { setModo('farolPar'); return; }
  fimVezPar(c); save(); repaint();
}

function receberTiro(c, i) {
  foto(c);
  const f = c.frota;
  const nv = R.navioEm(f, i);
  let res, frase, continua = false, cls = '', pista = null;
  if (nv && !f.navios[nv.id].hits.includes(i)) {
    const navio = f.navios[nv.id];
    if (c.escudo) { c.escudo = false; res = 'escudo'; frase = fala(c, 'Escudo! O tiro não pegou.'); }
    else {
      navio.hits.push(i);
      continua = true;
      if (R.afundado(navio)) {
        res = 'afundou'; c.perdi++; cls = 'ruim';
        frase = fala(c, `Afundou ${nv.meu} ${nv.nome}!`);
        if (!c.classico && c.perdi < 3) comprar(c, 1);
      } else { res = 'hit'; frase = fala(c, 'Acertou!'); cls = 'ruim'; }
    }
  } else if (!c.classico && i === f.tesouro && !c.achados.tesouro) {
    c.achados.tesouro = true; res = 'tesouro'; frase = fala(c, 'Achou meu tesouro! Pegue 2 cartas.');
  } else if (!c.classico && ((i === f.arm1 && !c.achados.arm1) || (i === f.arm2 && !c.achados.arm2))) {
    c.achados[i === f.arm1 ? 'arm1' : 'arm2'] = true; res = 'arm'; c.pulaPar++; cls = 'bom';
    frase = fala(c, 'Caiu na minha armadilha! Você perde a próxima vez.');
  } else if (!c.classico && i === f.espiao && !c.espiaoPego) {
    c.espiaoPego = true; res = 'espiao';
    pista = R.pista(f);
    frase = fala(c, `Pegou meu espião! Ele contou: ${pista ? R.pistaTexto(pista) : 'nada'}.`);
  } else {
    res = 'agua'; frase = fala(c, 'Água.'); cls = 'bom';
  }
  if ((res === 'agua' || res === 'escudo') && c.parExtra > 0) { c.parExtra--; continua = true; }
  c.rec[i] = res;
  anotar(c, `${par()} atirou em ${R.nome(i)}: ${RES[res].toLowerCase()}.`);
  if (res === 'hit' || res === 'afundou') { sfx.strike(); vibrate(res === 'afundou' ? [120, 60, 240] : 120); } else sfx.click();
  if (c.perdi >= 3) { terminar(c, false, fala(c, `Afundou ${nv.meu} ${nv.nome}! Você venceu.`)); save(); repaint(); return { res, pista }; }
  const sub = res === 'afundou' && !c.classico ? `Você ganhou 1 carta de consolo: ${R.CARTAS[c.mao[c.mao.length - 1]].nome}.` : continua ? `${par()} atira de novo.` : null;
  ui.resp = { t: `${c.online ? `${par()} atirou em ` : ''}${R.nome(i)} · ${RES[res]}`, frase, sub, cls };
  if (!continua) fimVezPar(c);
  save(); repaint();
  return { res, pista };
}

function receberRadar(c, i) {
  foto(c);
  const n = R.radar(c.frota, i);
  anotar(c, `${par()} usou o radar em ${R.nome(i)}.`);
  ui.resp = c.online
    ? { t: `${par()} usou o radar em ${R.nome(i)}`, frase: `${n} ${n === 1 ? 'parte' : 'partes'} de navio na área.` }
    : { t: `Radar em ${R.nome(i)}`, frase: `Diga: "${n}"`, sub: 'partes de navio inteiras na área 3×3' };
  fimVezPar(c);
  save(); sfx.click(); repaint();
  return n;
}

/* ---------- Regras e correções ---------- */
function mais() {
  const c = cur();
  return h('div', { class: 'screen' },
    header('Regras e correções'),
    h('ol', { class: 'howto' }, [
      'Tiro: acertou um navio, atire de novo. Água encerra a vez.',
      'Radar (de 3 em 3 vezes): seu par diz quantas partes de navio inteiras há na área 3×3.',
      'Mover: um navio sem dano anda 1 casa, sem girar. Gasta a vez.',
      'Tesouro dá 2 cartas. Armadilha faz perder a próxima vez. Espião capturado conta uma pista.',
      'Recado do espião: de 4 em 4 vezes, enquanto o seu espião estiver livre. Não gasta a vez.'
    ].map(s => h('li', null, h('p', null, s)))),
    h('div', { class: 'stack' }, R.TIPOS_CARTA.map(k => h('div', { class: 'carta' }, h('b', null, R.CARTAS[k].nome), h('p', null, R.CARTAS[k].txt)))),
    c && c.phase === 'jogo' && c.online && h('section', { class: 'panel' },
      h('h3', null, 'Partida online'),
      h('p', { class: 'small muted' }, 'Os dois celulares contam os tiros e a vez sozinhos.'),
      h('button', { class: 'btn ghost', onclick: async () => {
        if (!(await confirmDlg('Desistir da batalha?', `${par()} vence esta partida.`, 'Desistir'))) return;
        const cc = cur();
        online.enviar(cc.code, 'desistiu');
        terminar(cc, false, null); save(); history.back();
      } }, 'Desistir')),
    c && c.phase === 'jogo' && !c.online && h('section', { class: 'panel' },
      h('h3', null, 'Algo saiu errado?'),
      h('p', { class: 'small muted' }, 'Use se alguém tocou na resposta errada. Combinem antes em voz alta.'),
      h('button', { class: 'btn soft', disabled: !(c.undo && c.undo.length), onclick: async () => {
        if (!(await confirmDlg('Desfazer?', 'Volta o último registro deste celular.', 'Desfazer'))) return;
        if (desfazer(cur())) { toast('Desfeito.', 1400); history.back(); }
      } }, 'Desfazer o último registro'),
      h('button', { class: 'btn soft', onclick: async () => {
        if (!(await confirmDlg('Trocar a vez?', 'Só se os dois celulares estiverem mostrando a vez errada.', 'Trocar'))) return;
        const cc = cur();
        if (cc.vez === 'eu') { cc.vez = 'par'; ui = { ...novoUi(), modo: 'tiro', aba: 'meu' }; } else inicioMinhaVez(cc, 'Vez trocada.');
        save(); history.back();
      } }, 'Trocar a vez'),
      h('button', { class: 'btn ghost', onclick: async () => {
        if (!(await confirmDlg('Desistir da batalha?', `${par()} vence esta partida.`, 'Desistir'))) return;
        terminar(cur(), false, null); save(); history.back();
      } }, 'Desistir')));
}

/* ---------- Fim ---------- */
function fim(c) {
  const ganhei = c.fim === 'ganhei';
  const prec = c.tiros ? Math.round(c.acertos / c.tiros * 100) : 0;
  return h('div', { class: 'screen arq' },
    header('Fim da batalha', { back: false }),
    c.frase && h('div', { class: 'panel acao resp ruim' }, h('span', { class: 'kicker' }, 'Último tiro'), h('h3', { class: 'frase' }, c.frase)),
    h('div', { class: 'stack center' },
      h('h2', { class: 'fim-titulo' }, ganhei ? 'Você venceu!' : `${par()} venceu!`),
      h('p', { class: 'muted' }, ganhei ? 'Os 3 navios do seu par estão no fundo do mar.' : 'Seus 3 navios afundaram.')),
    h('div', { class: 'stat-grid' },
      stat(c.tiros, 'tiros seus'), stat(`${prec}%`, 'de acerto'),
      stat(`${c.afundei}/3`, 'navios que você afundou'), stat(`${3 - c.perdi}/3`, 'navios seus de pé')),
    ganhei && c.vale && valeCard(c.vale),
    !ganhei && c.castigo && h('div', { class: 'papo' }, h('b', null, 'Castigo de quem perdeu'), c.castigo === 'pulado' ? 'Castigo pulado.' : c.castigo,
      c.castigo !== 'pulado' && h('button', { class: 'link-btn', onclick: () => { c.castigo = 'pulado'; save(); repaint(); } }, 'Pular este castigo')),
    !ganhei && h('p', { class: 'center muted small' }, `O Vale de ${par()} aparece no próprio celular.`),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { S.current = null; save(); go(criar, { ...T, replace: true }); } }, 'Nova partida'),
    h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(arqHome, { root: true, ...T }); } }, 'Menu do jogo'));
}
