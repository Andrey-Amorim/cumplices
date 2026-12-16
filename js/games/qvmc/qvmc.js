import { h, ico } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes, confirmDlg, toast } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { Rand, randomSeed, hash } from '../../core/rng.js';
import { NIVEIS, ensureConsent, refuseText, qvmcQuente } from '../../core/spice.js';
import { award, valeCard } from '../../core/vales.js';
import { CATS, BASICOS, TIPO_NOME, Q, DESAFIOS, IDEIAS } from './qvmc-data.js';
import * as online from '../../online/rede.js';
import { anotarResultado } from '../../core/resultado.js';

const T = { theme: 'qvmc' };
const SIZES = [6, 10, 15];
const LET = ['A', 'B', 'C', 'D'];
const sel = { temas: ['L', 'R', 'D'], apimentado: false, nivel: 1, n: 10, apostas: true, online: true };

/* ---------- Banco, códigos e estado ---------- */
const banco = c => (c === 'Q' ? qvmcQuente() : Q[c] || []);
const pergunta = id => banco(id[0])[parseInt(id.slice(1), 10)];
const cur = () => (S.current && S.current.game === 'qvmc2' ? S.current : null);
const QS = () => {
  const q = S.qvmc;
  q.hist ||= []; q.temas ||= {}; q.minhas ||= [];
  return q;
};

// Opções no código: 5 temas, tamanho, apostas e se é online. Os temas apimentados vêm do nível da partida.
function encOpts(temas, n, apostas, emRede) {
  let m = 0;
  BASICOS.forEach((c, i) => { if (temas.includes(c)) m |= 1 << i; });
  return m | (Math.max(0, SIZES.indexOf(n)) << 5) | (apostas ? 1 << 7 : 0) | (emRede ? 1 << 8 : 0);
}
function decOpts(o, spice) {
  const temas = BASICOS.filter((c, i) => o & (1 << i));
  if (spice >= 1) temas.push('P');
  if (spice >= 2) temas.push('Q');
  return { temas, n: SIZES[(o >> 5) & 3] || 10, apostas: !!(o & (1 << 7)), online: !!(o & (1 << 8)) };
}
function makeIds(seed, temas, n) {
  const pool = [];
  temas.forEach(c => banco(c).forEach((_, i) => pool.push(c + i)));
  return new Rand(hash('qvmc2', seed)).shuffle(pool).slice(0, Math.min(n, pool.length));
}
const pct = (g, m) => (m ? Math.round(g / m * 100) : 0);
const sintonia = c => pct(c.base + 2 * c.qOk, c.max + 2 * c.qN);
const sinal = v => (v > 0 ? `+${v}` : String(v));

/* ---------- Menu do jogo ---------- */
export function qvmcHome() {
  const c = cur();
  const q = QS();
  const ult = q.hist.slice(0, 10).reverse();
  const media = ult.length ? Math.round(ult.reduce((a, x) => a + x.s, 0) / ult.length) : null;
  const temas = Object.entries(q.temas).filter(([, v]) => v.m >= 6).map(([k, v]) => [k, pct(v.g, v.m)]).sort((a, b) => b[1] - a[1]);
  return h('div', { class: 'screen' },
    header('Quanto Você Me Conhece'),
    h('div', { class: 'qcard' },
      h('span', { class: 'cat' }, 'Casal · 10 a 20 minutos'),
      h('h2', null, 'Responda sobre você. Adivinhe o que seu par respondeu.'),
      h('p', null, 'Escolha, nota de 0 a 10, ordem de preferência e "quem é mais provável". Com apostas, se quiserem.')),
    c && c.phase !== 'end' && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), `Continuar partida (${Math.min(c.i + 1, c.ids.length)} de ${c.ids.length})`),
    h('button', { class: 'btn big', onclick: () => go(criar, T) }, 'Criar partida'),
    h('button', { class: 'btn ghost big', onclick: () => go(routes.codigo('qvmc'), T) }, 'Entrar com código'),
    h('button', { class: 'btn soft', onclick: () => go(minhas, T) }, ico('pencil'), 'Perguntas de vocês'),
    h('div', { class: 'stat-grid' },
      h('div', { class: 'stat' }, h('b', null, q.played), h('span', null, 'partidas')),
      h('div', { class: 'stat' }, h('b', null, q.won), h('span', null, 'vitórias suas'))),
    ult.length > 0 && h('section', { class: 'panel' },
      h('h3', null, 'Sintonia do casal'),
      h('p', { class: 'small muted' }, `Última partida: ${ult[ult.length - 1].s}% · média recente: ${media}%`),
      h('div', { class: 'sint-bars', role: 'img', 'aria-label': 'Sintonia das últimas partidas: ' + ult.map(x => x.s + '%').join(', ') },
        ult.map(x => h('span', null, h('b', null, h('i', { style: `height:${Math.max(4, x.s)}%` })), h('small', null, x.s)))),
      temas.length >= 2 && h('p', { class: 'small' }, `Vocês mais se conhecem em ${CATS[temas[0][0]].nome} (${temas[0][1]}%).`,
        temas[0][1] - temas[temas.length - 1][1] >= 10 ? ` Mais mistério em ${CATS[temas[temas.length - 1][0]].nome} (${temas[temas.length - 1][1]}%).` : '')),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Um cria a partida e passa o código. O outro entra com ele. As perguntas e a ordem são as mesmas nos dois celulares.',
  'São 4 tipos de pergunta: escolha, nota de 0 a 10, ordenar 4 itens e "quem é mais provável".',
  'Você responde sobre você, em segredo, e depois chuta a resposta do seu par. No "quem é mais provável", cada um só aponta uma pessoa.',
  'Acerto vale 2 pontos. Na nota e na ordem, chegar perto vale 1. No "quem é mais provável", apontar a mesma pessoa vale 1 para cada um.',
  'Com apostas, você diz o quanto confia no chute: acertar multiplica os pontos, errar custa a aposta menos 1.',
  'Toquem em Revelar juntos, falem as respostas em voz alta e cada um marca o próprio resultado.',
  'No fim, cada um diz os próprios pontos. Quem fez mais ganha um Vale, e a sintonia do casal entra no histórico.'
]);

/* ---------- Criar partida ---------- */
function criar() {
  const max = S.settings.spiceMax;
  if (max < 1) sel.apimentado = false;
  if (sel.nivel > max) sel.nivel = Math.max(1, max);
  const nTemas = sel.temas.length + (sel.apimentado ? 1 : 0);
  const toggle = c => {
    const i = sel.temas.indexOf(c);
    if (i > -1) { if (sel.temas.length + (sel.apimentado ? 1 : 0) > 1) sel.temas.splice(i, 1); }
    else sel.temas.push(c);
    sel.temas = BASICOS.filter(x => sel.temas.includes(x));
    repaint();
  };
  const descs = [...sel.temas, ...(sel.apimentado ? (sel.nivel >= 2 ? ['P', 'Q'] : ['P']) : [])];
  return h('div', { class: 'screen' },
    header('Nova partida'),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Temas'),
      h('div', { class: 'chips' },
        BASICOS.map(c => h('button', { class: 'chip', 'aria-pressed': String(sel.temas.includes(c)), onclick: () => toggle(c) }, CATS[c].nome)),
        max >= 1 && h('button', { class: 'chip', 'aria-pressed': String(sel.apimentado), onclick: () => {
          if (sel.apimentado && nTemas <= 1) return;
          sel.apimentado = !sel.apimentado; repaint();
        } }, ico('flame'), 'Apimentado')),
      sel.apimentado && max >= 2 && h('div', { class: 'chips compact' }, [1, 2].map(l =>
        h('button', { class: 'chip', 'aria-pressed': String(sel.nivel === l), onclick: () => { sel.nivel = l; repaint(); } }, NIVEIS[l]))),
      h('span', { class: 'hint' }, descs.map(c => `${CATS[c].nome}: ${CATS[c].desc}`).join(' · ')),
      max < 1 && h('span', { class: 'hint' }, 'Os temas apimentados aparecem quando o Modo Apimentado estiver ligado em Ajustes.')),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Tamanho'),
      h('div', { class: 'chips' }, SIZES.map(n => h('button', { class: 'chip', 'aria-pressed': String(sel.n === n), onclick: () => { sel.n = n; repaint(); } }, `${n} perguntas`)))),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Apostas'),
      h('div', { class: 'chips' },
        h('button', { class: 'chip', 'aria-pressed': String(sel.apostas), onclick: () => { sel.apostas = true; repaint(); } }, 'Com apostas'),
        h('button', { class: 'chip', 'aria-pressed': String(!sel.apostas), onclick: () => { sel.apostas = false; repaint(); } }, 'Sem apostas')),
      h('span', { class: 'hint' }, sel.apostas ? 'A cada chute, você aposta 1, 2 ou 3 vezes os pontos.' : 'Cada acerto vale os pontos normais.')),
    escolhaRede(),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => {
      const seed = randomSeed(14);
      const spice = sel.apimentado ? Math.min(sel.nivel, max) : 0;
      const opts = encOpts(sel.temas, sel.n, sel.apostas, sel.online && online.ativo());
      const code = sessionCode({ game: GAME.QVMC2, spice, opts, seed });
      comecar({ code, seed, spice, opts }, 'host');
    } }, 'Gerar código'));
}

// Online ou por voz, na hora de criar (só aparece se os celulares estiverem conectados).
function escolhaRede() {
  if (!online.pareado()) return null;
  const on = sel.online && online.ativo();
  return h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Como jogar'),
    h('div', { class: 'chips' },
      h('button', { class: 'chip', 'aria-pressed': String(on), disabled: !online.ligado(), onclick: () => { sel.online = true; repaint(); } }, 'Online'),
      h('button', { class: 'chip', 'aria-pressed': String(!on), onclick: () => { sel.online = false; repaint(); } }, 'Por voz')),
    h('span', { class: 'hint' }, on ? `O convite vai direto para o celular de ${par()}, e as respostas passam sozinhas.` : 'Sem internet: vocês passam o código e comparam as respostas em voz alta.'));
}

export async function joinQvmc(p, opts = {}) {
  const o = decOpts(p.opts, p.spice);
  if (o.online && !online.ativo()) {
    await dialog({ title: 'Partida online', text: `Esta partida foi criada no modo online. Conectem os celulares em Ajustes > Modo online, ou peçam para ${par()} criar uma partida por voz.` });
    return;
  }
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  comecar(p, 'guest', opts);
}

function comecar(p, role, opts = {}) {
  const o = decOpts(p.opts, p.spice);
  const emRede = o.online && online.ativo();
  S.current = {
    game: 'qvmc2', code: p.code, seed: p.seed, spice: p.spice, role, temas: o.temas, apostas: o.apostas,
    ids: makeIds(p.seed, o.temas, o.n), i: 0, phase: role === 'guest' && emRede ? 'answer' : 'lobby',
    sel: null, mine: null, guess: null, bet: 1,
    pts: 0, base: 0, max: 0, qOk: 0, qN: 0, porTema: {}, parPts: null, result: null,
    online: emRede, parResp: {}, parPulou: {}
  };
  save();
  if (emRede) {
    online.sintonizar(p.code, 'qvmc2');
    if (role === 'host') online.convidar('qvmc', p.code);
    else online.enviar(p.code, 'entrei');
  }
  go(jogo, { ...T, replace: true, ...opts });
}

/* ---------- Online: o que chega do celular do par ---------- */
function aoEvento(ev) {
  const c = cur();
  if (!c || !c.online) return;
  c.parResp ||= {}; c.parPulou ||= {};
  if (ev.t === 'entrei') { if (c.phase === 'lobby') c.phase = 'answer'; }
  else if (ev.t === 'resp') { c.parResp[ev.i] = { mine: ev.mine, guess: ev.guess }; if (c.i === ev.i && c.phase === 'wait') c.phase = 'reveal'; }
  else if (ev.t === 'pular') {
    c.parPulou[ev.i] = true;
    if (c.i === ev.i && c.phase !== 'end' && c.phase !== 'reveal') { toast(`${par()} pulou esta pergunta.`, 1600); proxima(c); return; }
  } else if (ev.t === 'fim') {
    c.parPts = ev.pts;
    if (c.phase === 'end' && !c.result) { decidir(c, ev.pts); return; }
  }
  save(); repaint();
}
online.registrar('qvmc2', aoEvento);

// Resultado calculado com a resposta de verdade do par.
function baseAuto(q, mine, guess, parMine) {
  if (q.t === 'q') return (mine === 'eu' && parMine === 'par') || (mine === 'par' && parMine === 'eu') ? 1 : 0;
  if (q.t === 'e') return guess === parMine ? 2 : 0;
  if (q.t === 'n') { const d = Math.abs(guess - parMine); return d === 0 ? 2 : d === 1 ? 1 : 0; }
  const certas = (guess || []).filter((x, k) => (parMine || [])[k] === x).length;
  return certas === 4 ? 2 : certas >= 2 ? 1 : 0;
}

/* ---------- Partida ---------- */
function topo(c) {
  const n = c.ids.length;
  return [
    h('header', { class: 'top' },
      h('div', { class: 'who' }, h('span', { class: 'dot' }), h('div', null, h('b', null, me()), h('small', null, `chutando sobre ${par()}`))),
      h('div', { class: 'score' }, h('span', null, c.pts), c.ultimo != null
        ? h('small', { class: 'delta ' + (c.ultimo > 0 ? 'pos' : c.ultimo < 0 ? 'neg' : '') }, c.ultimo ? `${sinal(c.ultimo)} agora` : '±0 agora')
        : h('small', null, 'pontos'))),
    h('div', { class: 'prog', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(c.i) }, h('i', { style: `width:${Math.round(c.i / n * 100)}%` }))
  ];
}

const escolher = (c, v) => { c.sel = v; c.ultimo = null; save(); repaint(); };

function opcoes(c, q) {
  return h('div', { class: 'opts' }, q.o.map((t, i) => h('button', {
    class: 'opt', 'aria-pressed': String(c.sel === i), onclick: () => escolher(c, i)
  }, h('span', { class: 'l' }, LET[i]), h('span', null, t))));
}

function escala(c, q) {
  return h('div', { class: 'escala' },
    h('div', { class: 'esc-grid' }, Array.from({ length: 11 }, (_, v) => h('button', {
      class: 'esc-n', 'aria-pressed': String(c.sel === v), 'aria-label': `Nota ${v}`, onclick: () => escolher(c, v)
    }, String(v)))),
    h('div', { class: 'esc-rot' }, h('span', null, `0 = ${q.a[0]}`), h('span', null, `10 = ${q.a[1]}`)));
}

function ordem(c, q) {
  const arr = Array.isArray(c.sel) ? c.sel : [];
  const tocar = i => {
    const a = [...arr];
    const k = a.indexOf(i);
    if (k > -1) a.splice(k, a.length - k);
    else a.push(i);
    if (a.length === 3) a.push([0, 1, 2, 3].find(x => !a.includes(x)));
    c.sel = a; save(); repaint();
  };
  return h('div', { class: 'stack' },
    h('p', { class: 'small muted' }, `Toque na ordem: 1º = ${q.a[0]}, 4º = ${q.a[1]}. Tocar de novo desfaz dali para baixo.`),
    h('div', { class: 'opts' }, q.o.map((t, i) => {
      const pos = arr.indexOf(i);
      return h('button', { class: 'opt', 'aria-pressed': String(pos > -1), onclick: () => tocar(i) },
        h('span', { class: 'l' }, pos > -1 ? `${pos + 1}º` : '·'), h('span', null, t));
    })));
}

function quem(c) {
  return h('div', { class: 'quem' },
    h('button', { class: 'quem-b eu', 'aria-pressed': String(c.sel === 'eu'), onclick: () => escolher(c, 'eu') }, h('small', null, 'Eu'), me()),
    h('button', { class: 'quem-b par', 'aria-pressed': String(c.sel === 'par'), onclick: () => escolher(c, 'par') }, h('small', null, 'Meu par'), par()));
}

const entrada = (c, q) => (q.t === 'e' ? opcoes(c, q) : q.t === 'n' ? escala(c, q) : q.t === 'o' ? ordem(c, q) : quem(c));
const pronto = (c, q) => (q.t === 'o' ? Array.isArray(c.sel) && c.sel.length === 4 : c.sel !== null && c.sel !== undefined);

function apostaBox(c, q) {
  const parcial = q.t === 'n' || q.t === 'o';
  return h('div', { class: 'panel aposta' },
    h('span', { class: 'lab' }, 'Quanto você confia no chute?'),
    h('div', { class: 'chips' }, [1, 2, 3].map(b => h('button', { class: 'chip', 'aria-pressed': String(c.bet === b), onclick: () => { c.bet = b; save(); repaint(); } }, `${b}×`))),
    h('span', { class: 'hint' }, c.bet === 1
      ? `Acertou: +2${parcial ? ' (perto: +1)' : ''}. Errou: 0.`
      : `Acertou: +${2 * c.bet}${parcial ? ` (perto: +${c.bet})` : ''}. Errou: −${c.bet - 1}.`));
}

function mostrar(q, v) {
  if (q.t === 'e') return `${LET[v]} · ${q.o[v]}`;
  if (q.t === 'n') return String(v);
  if (q.t === 'o') return h('ol', { class: 'rev-ordem' }, v.map(i => h('li', null, q.o[i])));
  return v === 'eu' ? me() : par();
}

function jogo() {
  const c = cur();
  if (!c) return qvmcHome();
  if (c.online) online.sintonizar(c.code, 'qvmc2');
  if (c.phase === 'lobby') return lobby(c);
  if (c.phase === 'end') return fim(c);
  const id = c.ids[c.i];
  const q = pergunta(id);
  if (!q) { c.i++; c.phase = c.i >= c.ids.length ? 'end' : 'answer'; save(); return jogo(); }
  const card = h('div', { class: 'qcard' },
    h('span', { class: 'cat' }, `${CATS[id[0]].nome} · ${TIPO_NOME[q.t]} · ${c.i + 1} de ${c.ids.length}`),
    h('h2', null, q.q));
  const voltar = header('Quanto Você Me Conhece');

  if (c.phase === 'answer' || c.phase === 'guess') {
    const chute = c.phase === 'guess';
    const pill = !chute ? (q.t === 'q' ? 'Quem você aponta? · só você vê' : 'Sua resposta · só você vê')
      : q.t === 'n' ? `Chute: que nota ${par()} deu?` : q.t === 'o' ? `Chute: qual foi a ordem de ${par()}?` : `Chute: o que ${par()} respondeu?`;
    const travar = h('button', { class: 'btn big', disabled: !pronto(c, q), onclick: () => {
      if (!chute) {
        c.mine = c.sel;
        c.phase = q.t === 'q' ? 'wait' : 'guess';
      } else { c.guess = c.sel; c.phase = 'wait'; }
      c.sel = null;
      if (c.online && c.phase === 'wait') {
        online.enviar(c.code, 'resp', { i: c.i, mine: c.mine, guess: c.guess });
        if (c.parPulou && c.parPulou[c.i]) { proxima(c); return; }
        if (c.parResp && c.parResp[c.i]) c.phase = 'reveal';
      }
      save(); sfx.click(); repaint();
    } }, !chute ? (q.t === 'q' ? 'Travar' : 'Travar minha resposta') : 'Travar meu chute');
    const pular = !chute && h('button', { class: 'link-btn', onclick: () => {
      if (c.online) online.enviar(c.code, 'pular', { i: c.i });
      proxima(c);
    } }, c.online ? 'Pular esta pergunta (pula para os dois)' : 'Pular esta pergunta (os dois tocam aqui)');
    return h('div', { class: 'screen' }, voltar, topo(c),
      h('span', { class: 'pill' + (chute ? ' par' : '') }, pill),
      card, entrada(c, q),
      chute && c.apostas && apostaBox(c, q),
      pular, h('div', { class: 'grow' }), travar);
  }
  if (c.phase === 'wait' && c.online) {
    return h('div', { class: 'screen' }, voltar, topo(c), card,
      h('div', { class: 'panel center' }, h('h3', null, 'Resposta enviada'),
        h('p', { class: 'muted' }, `Esperando ${par()} responder. A revelação aparece sozinha.`), online.selo()),
      h('div', { class: 'grow' }),
      h('button', { class: 'link-btn', onclick: () => { c.phase = 'reveal'; c.porVoz = c.i; save(); repaint(); } }, 'Está demorando? Revelar por voz'));
  }
  if (c.phase === 'wait') {
    return h('div', { class: 'screen' }, voltar, topo(c), card,
      h('div', { class: 'panel center' }, h('h3', null, 'Respostas travadas'),
        h('p', { class: 'muted' }, 'Esperem os dois terminarem e toquem em Revelar ao mesmo tempo.')),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => { c.phase = 'reveal'; save(); sfx.go(); repaint(); } }, 'Revelar'));
  }
  if (c.online && c.porVoz !== c.i && c.parResp && c.parResp[c.i]) return revelarOnline(c, q, card, voltar);
  // Revelar e marcar o resultado.
  const b = c.apostas && q.t !== 'q' ? c.bet : 1;
  const botoes = q.t === 'e' ? [['Errei', 0, 'bad'], ['Acertei', 2, 'good']]
    : q.t === 'n' ? [['Errei', 0, 'bad'], ['Errei por 1', 1, 'soft'], ['Na mosca', 2, 'good']]
    : q.t === 'o' ? [['Menos que isso', 0, 'bad'], ['2 posições certas', 1, 'soft'], ['Ordem toda certa', 2, 'good']]
    : [['Apontamos diferente', 0, 'soft'], ['A mesma pessoa', 1, 'good']];
  const dica = q.t === 'e' ? 'Digam as letras em voz alta e comparem.'
    : q.t === 'n' ? 'Digam as notas em voz alta.'
    : q.t === 'o' ? 'Leiam as ordens em voz alta, do 1º ao 4º.'
    : 'Contem 3, 2, 1 e apontem para a pessoa ao mesmo tempo.';
  return h('div', { class: 'screen' }, voltar, topo(c), card,
    h('div', { class: 'panel mine' }, h('small', { class: 'muted' }, q.t === 'q' ? 'Você apontou' : 'Você respondeu'), h('span', { class: 'big' }, mostrar(q, c.mine))),
    q.t !== 'q' && h('div', { class: 'panel guess' }, h('small', { class: 'muted' }, `Seu chute sobre ${par()}${b > 1 ? ` · aposta ${b}×` : ''}`), h('span', { class: 'big' }, mostrar(q, c.guess))),
    h('p', { class: 'muted center' }, dica),
    q.p && h('div', { class: 'papo' }, h('b', null, 'Papo rápido'), q.p),
    h('div', { class: 'grow' }),
    h('div', { class: 'row julgar' }, botoes.map(([l, v, cls]) => h('button', { class: `btn ${cls}`, onclick: () => julgar(c, q, v) }, l))));
}

function revelarOnline(c, q, card, voltar) {
  const pr = c.parResp[c.i];
  const base = baseAuto(q, c.mine, c.guess, pr.mine);
  const b = c.apostas && q.t !== 'q' ? c.bet : 1;
  const ganho = q.t === 'q' ? base : base > 0 ? base * b : -(b - 1);
  const parAcertou = q.t !== 'q' && pr.guess != null ? baseAuto(q, pr.mine, pr.guess, c.mine) : null;
  const marca = v => (v === 2 ? ' ✓' : v === 1 ? ' (perto)' : ' ✗');
  const resultado = q.t === 'q'
    ? (base ? 'Apontaram para a mesma pessoa: +1 para cada um.' : 'Apontaram pessoas diferentes.')
    : `${base === 2 ? 'Você acertou' : base === 1 ? 'Você chegou perto' : 'Você errou'}: ${ganho ? `${sinal(ganho)} ${Math.abs(ganho) === 1 ? 'ponto' : 'pontos'}` : 'nenhum ponto'}${b > 1 ? ` (aposta ${b}×)` : ''}.`;
  return h('div', { class: 'screen' }, voltar, topo(c), card,
    h('div', { class: 'panel mine' }, h('small', { class: 'muted' }, q.t === 'q' ? 'Você apontou' : 'Você respondeu'), h('span', { class: 'big' }, mostrar(q, c.mine))),
    h('div', { class: 'panel guess' }, h('small', { class: 'muted' }, q.t === 'q' ? `${par()} apontou` : `${par()} respondeu`),
      h('span', { class: 'big' }, q.t === 'q' ? (pr.mine === 'eu' ? par() : me()) : mostrar(q, pr.mine))),
    q.t !== 'q' && h('p', { class: 'small' }, `Seu chute: `, h('b', null, q.t === 'o' ? c.guess.map(i => q.o[i]).join(', ') : q.t === 'e' ? q.o[c.guess] : String(c.guess)), marca(base),
      parAcertou != null ? ` · ${par()} chutou sobre você: ` : '', parAcertou != null ? h('b', null, q.t === 'o' ? pr.guess.map(i => q.o[i]).join(', ') : q.t === 'e' ? q.o[pr.guess] : String(pr.guess)) : '', parAcertou != null ? marca(parAcertou) : ''),
    h('div', { class: 'panel center resultado ' + (base ? 'bom' : 'ruim') }, h('b', null, resultado)),
    q.p && h('div', { class: 'papo' }, h('b', null, 'Papo rápido'), q.p),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => julgar(c, q, base) }, c.i + 1 >= c.ids.length ? 'Ver o resultado' : 'Próxima pergunta'));
}

function julgar(c, q, base) {
  const tema = c.ids[c.i][0];
  const pt = c.porTema[tema] || (c.porTema[tema] = { g: 0, m: 0 });
  let ganho;
  if (q.t === 'q') {
    c.qN++; if (base) c.qOk++;
    pt.m += 2; pt.g += base ? 2 : 0;
    ganho = base ? 1 : 0;
  } else {
    c.max += 2; c.base += base;
    pt.m += 2; pt.g += base;
    const b = c.apostas ? c.bet : 1;
    ganho = base > 0 ? base * b : -(b - 1);
  }
  c.pts += ganho;
  c.ultimo = ganho;
  if (base > 0) sfx.good(); else sfx.wrong();
  proxima(c, true);
}

function proxima(c, manterDelta = false) {
  if (!manterDelta) c.ultimo = null;
  c.i++; c.mine = null; c.guess = null; c.sel = null; c.bet = 1;
  while (c.online && c.parPulou && c.parPulou[c.i] && c.i < c.ids.length) c.i++;
  c.phase = c.i >= c.ids.length ? 'end' : 'answer';
  if (c.phase === 'end' && c.online && !c.fimEnviado) {
    c.fimEnviado = true;
    online.enviar(c.code, 'fim', { pts: c.pts });
    if (c.parPts != null && !c.result) { decidir(c, c.parPts); return; }
  }
  save(); repaint();
}

function lobby(c) {
  if (c.online) {
    return h('div', { class: 'screen' },
      header('Quanto Você Me Conhece'),
      h('span', { class: 'pill' }, 'Partida online'),
      h('div', { class: 'panel center' },
        h('h3', null, `Convite enviado para ${par()}`),
        h('p', { class: 'muted' }, `A partida começa sozinha quando ${par()} entrar.`), online.selo()),
      h('div', { class: 'codebox' }, h('small', null, 'Se o convite não chegar, passe o código'), fmtCode(c.code)),
      h('p', { class: 'small muted center' }, `${c.ids.length} perguntas · ${c.temas.map(x => CATS[x].nome).join(', ')}${c.apostas ? ' · com apostas' : ''}`),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn ghost', onclick: () => { c.phase = 'answer'; save(); repaint(); } }, 'Começar sem esperar'));
  }
  return h('div', { class: 'screen' },
    header('Quanto Você Me Conhece'),
    h('span', { class: 'pill' }, c.role === 'host' ? 'Você criou a partida' : 'Código conferido'),
    h('div', { class: 'codebox' }, h('small', null, c.role === 'host' ? `Passe para ${par()}` : 'Partida'), fmtCode(c.code)),
    h('p', { class: 'muted' }, c.role === 'host'
      ? `${par()} toca em "Entrar com código" neste jogo, ou em "Tenho um código" no menu, e digita esse código.`
      : 'As perguntas e a ordem são as mesmas nos dois celulares.'),
    h('div', { class: 'panel' },
      h('h3', null, `${c.ids.length} perguntas · ${c.temas.map(x => CATS[x].nome).join(', ')}`),
      h('p', { class: 'muted small' }, c.apostas ? 'Com apostas: a cada chute, escolham 1×, 2× ou 3×.' : 'Sem apostas.'),
      c.spice > 0 && h('p', { class: 'small' }, ico('flame'), ` Nível ${NIVEIS[c.spice]}. Qualquer pergunta pode ser pulada.`)),
    h('div', { class: 'grow' }),
    h('p', { class: 'hint center' }, 'Quando os dois estiverem nesta tela, toquem juntos.'),
    h('button', { class: 'btn big', onclick: () => { c.phase = 'answer'; save(); repaint(); } }, 'Começar'));
}

function decidir(c, valor) {
  if (c.result) return;
  const q = QS();
  const s = sintonia(c);
  c.parPts = valor;
  c.result = c.pts > valor ? 'eu' : c.pts < valor ? 'par' : 'empate';
  anotarResultado('qvmc', { sintonia: s, vencedor: c.result });
  q.played++;
  if (c.result === 'eu') { q.won++; c.vale = award('personal', 'qvmc-' + c.code, c.spice, 'qvmc-' + c.code + S.profile.me); }
  if (c.result === 'empate') q.tied++;
  q.hist = [{ d: new Date().toISOString().slice(0, 10), s, p: c.pts, pp: valor, n: c.ids.length }, ...q.hist].slice(0, 20);
  for (const [t, v] of Object.entries(c.porTema)) {
    const acc = q.temas[t] || (q.temas[t] = { g: 0, m: 0 });
    acc.g += v.g; acc.m += v.m;
  }
  save(); sfx.win(); repaint();
}

function fim(c) {
  const acerto = pct(c.base, c.max);
  const s = sintonia(c);
  const frase = s >= 90 ? 'Vocês leem a alma um do outro' : s >= 70 ? 'Sintonia de casal veterano' : s >= 50 ? 'Nada mal, ainda há mistérios' : s >= 30 ? 'Hora de conversar mais' : 'Tem muito para descobrir, e isso é bom';
  let valor = c.parPts ?? 0;
  const campo = h('input', { class: 'num-input', type: 'number', inputmode: 'numeric', value: String(valor), 'aria-label': `Pontos de ${par()}` });
  campo.addEventListener('input', () => { valor = parseInt(campo.value, 10) || 0; });
  const passo = d => { valor = (parseInt(campo.value, 10) || 0) + d; campo.value = String(valor); };
  const digitar = !c.online || c.digitarPts;
  return h('div', { class: 'screen' },
    header('Fim de jogo', { back: false }),
    h('div', { class: 'stack center' },
      h('p', { class: 'muted' }, `Pontos de ${me()}`),
      h('div', { class: 'bignum' }, c.pts),
      h('h2', null, frase),
      h('p', { class: 'small muted' }, [
        c.max ? `Você acertou ${acerto}% sobre ${par()}.` : '',
        c.qN ? ` Apontaram para a mesma pessoa em ${c.qOk} de ${c.qN}.` : '',
        ` Sintonia desta partida: ${s}%.`].join(''))),
    !c.result && !digitar && h('div', { class: 'panel center' },
      h('h3', null, `Esperando os pontos de ${par()}`), online.selo(),
      h('button', { class: 'link-btn', onclick: () => { c.digitarPts = true; save(); repaint(); } }, 'Está demorando? Digitar os pontos')),
    !c.result && digitar && h('div', { class: 'panel' },
      h('h3', null, `Quantos pontos ${par()} fez?`),
      h('p', { class: 'small muted' }, 'Cada um diz os próprios pontos em voz alta.'),
      h('div', { class: 'stepper' },
        h('button', { class: 'btn soft small', 'aria-label': 'Menos 1', onclick: () => passo(-1) }, '−'),
        campo,
        h('button', { class: 'btn soft small', 'aria-label': 'Mais 1', onclick: () => passo(1) }, '+')),
      h('button', { class: 'btn', onclick: () => decidir(c, valor) }, 'Confirmar')),
    c.result && h('div', { class: 'panel center' },
      h('h3', null, c.result === 'eu' ? 'Você venceu!' : c.result === 'par' ? `${par()} venceu!` : 'Empate!'),
      h('p', { class: 'muted' }, `${me()} ${c.pts} × ${c.parPts} ${par()}`)),
    c.result && c.vale && valeCard(c.vale),
    c.result === 'par' && h('p', { class: 'center muted' }, `O Vale de ${par()} aparece no próprio celular.`),
    c.result && h('div', { class: 'papo' }, h('b', null, 'Desafio final'), DESAFIOS[hash(c.code) % DESAFIOS.length]),
    h('div', { class: 'grow' }),
    c.result && h('button', { class: 'btn big', onclick: () => { S.current = null; save(); go(criar, { ...T, replace: true }); } }, 'Nova partida'),
    c.result && h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(qvmcHome, { root: true, ...T }); } }, 'Menu do jogo'));
}

/* ---------- Perguntas de vocês (ficam só neste celular) ---------- */
function minhas() {
  const q = QS();
  const perg = h('textarea', { id: 'mq', rows: '2', maxlength: '140', placeholder: 'Ex.: Qual foi meu primeiro emprego?' });
  const resp = h('input', { id: 'ma', maxlength: '80', placeholder: 'A resposta certa (só você vê)' });
  const err = h('p', { class: 'err', 'aria-live': 'polite' });
  const add = () => {
    const pq = perg.value.trim(), pa = resp.value.trim();
    if (pq.length < 5) { err.textContent = 'Escreva a pergunta.'; return; }
    if (!pa) { err.textContent = 'Escreva a resposta certa, para conferir na hora.'; return; }
    q.minhas.unshift({ q: pq, a: pa });
    save(); sfx.click(); repaint();
  };
  const ideia = () => {
    const usadas = new Set(q.minhas.map(x => x.q));
    const livres = IDEIAS.filter(x => !usadas.has(x));
    const l = livres.length ? livres : IDEIAS;
    perg.value = l[Math.floor(Math.random() * l.length)];
    resp.focus();
  };
  return h('div', { class: 'screen' },
    header('Perguntas de vocês'),
    h('p', null, `Escreva perguntas sobre você, com a resposta certa. Na hora de jogar, você lê em voz alta e ${par()} tenta acertar.`),
    h('p', { class: 'small muted' }, `As perguntas ficam só neste celular. ${par()} pode escrever as próprias no outro.`),
    h('div', { class: 'panel' },
      h('div', { class: 'field' }, h('label', { for: 'mq' }, 'Pergunta'), perg),
      h('div', { class: 'field' }, h('label', { for: 'ma' }, 'Sua resposta'), resp),
      err,
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost small', onclick: ideia }, 'Me dá uma ideia'),
        h('button', { class: 'btn small', onclick: add }, ico('plus'), 'Adicionar'))),
    q.minhas.length > 0 && h('button', { class: 'btn big', onclick: () => { mj = novoMj(); go(jogarMinhas, T); } }, ico('play'), `Jogar com ${q.minhas.length} ${q.minhas.length === 1 ? 'pergunta' : 'perguntas'}`),
    q.minhas.length > 0 && h('div', { class: 'stack' }, q.minhas.map((x, i) => h('div', { class: 'minha' },
      h('div', null, h('b', null, x.q), h('small', { class: 'muted' }, `Resposta: ${x.a}`)),
      h('button', { class: 'icon-btn', 'aria-label': 'Apagar pergunta', onclick: async () => {
        if (!(await confirmDlg('Apagar pergunta?', x.q, 'Apagar'))) return;
        q.minhas.splice(i, 1); save(); repaint();
      } }, ico('trash'))))),
    q.minhas.length === 0 && h('p', { class: 'hint center' }, 'Nenhuma pergunta ainda.'));
}

let mj = null;
const novoMj = () => ({ ordem: new Rand(Date.now() >>> 0).shuffle(QS().minhas.map((_, i) => i)), i: 0, aberta: false, ok: 0 });

function jogarMinhas() {
  const q = QS();
  if (!mj || !q.minhas.length) return minhas();
  if (mj.i >= mj.ordem.length) {
    return h('div', { class: 'screen' },
      header('Perguntas de vocês', { back: false }),
      h('div', { class: 'stack center' },
        h('p', { class: 'muted' }, `${par()} acertou`),
        h('div', { class: 'bignum' }, mj.ok, h('span', { style: 'font-size:2rem;color:var(--muted)' }, `/${mj.ordem.length}`)),
        h('h2', null, mj.ok === mj.ordem.length ? 'Sabe tudo sobre você!' : mj.ok >= mj.ordem.length / 2 ? 'Conhece bem você' : 'Ainda tem história para contar')),
      h('p', { class: 'center muted' }, `Agora é a vez de ${par()} ler as próprias perguntas.`),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => { mj = novoMj(); repaint(); } }, 'Jogar de novo'),
      h('button', { class: 'btn ghost', onclick: () => go(minhas, { ...T, replace: true }) }, 'Voltar'));
  }
  const x = q.minhas[mj.ordem[mj.i]];
  if (!x) { mj.i++; return jogarMinhas(); }
  const marcar = ok => { if (ok) { mj.ok++; sfx.good(); } else sfx.wrong(); mj.i++; mj.aberta = false; repaint(); };
  return h('div', { class: 'screen' },
    header('Perguntas de vocês'),
    h('span', { class: 'pill' }, `Pergunta ${mj.i + 1} de ${mj.ordem.length} · leia em voz alta`),
    h('div', { class: 'qcard' }, h('span', { class: 'cat' }, `Sobre ${me()}`), h('h2', null, x.q)),
    mj.aberta
      ? h('div', { class: 'panel mine' }, h('small', { class: 'muted' }, 'Resposta certa'), h('span', { class: 'big' }, x.a))
      : h('p', { class: 'muted center' }, `${par()} responde em voz alta. Depois, mostre a resposta.`),
    h('div', { class: 'grow' }),
    !mj.aberta && h('button', { class: 'btn big', onclick: () => { mj.aberta = true; repaint(); } }, 'Mostrar a resposta'),
    mj.aberta && h('div', { class: 'row' },
      h('button', { class: 'btn bad', onclick: () => marcar(false) }, 'Errou'),
      h('button', { class: 'btn good', onclick: () => marcar(true) }, 'Acertou')));
}
