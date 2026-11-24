import { h, ico } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { Rand, randomSeed, hash } from '../../core/rng.js';
import { ensureConsent, refuseText } from '../../core/spice.js';
import { award, valeCard } from '../../core/vales.js';
import { CATS, ORDER, Q, DESAFIOS } from './qvmc-data.js';

const T = { theme: 'qvmc' };
const SIZES = [6, 10, 15];
const LET = ['A', 'B', 'C', 'D'];
const sel = { cats: ['L', 'R', 'D'], n: 10 };

const cur = () => (S.current && S.current.game === 'qvmc' ? S.current : null);
const sortCats = cats => ORDER.filter(c => cats.includes(c));
function encOpts(cats, n) {
  let m = 0;
  ORDER.forEach((c, i) => { if (cats.includes(c)) m |= 1 << i; });
  return m | (Math.max(0, SIZES.indexOf(n)) << 4);
}
function decOpts(o) {
  return { cats: ORDER.filter((c, i) => o & (1 << i)), n: SIZES[(o >> 4) & 3] || 10 };
}
function makeIds(seed, cats, n) {
  const pool = [];
  sortCats(cats).forEach(c => Q[c].forEach((_, i) => pool.push(c + i)));
  return new Rand(hash('qvmc', seed)).shuffle(pool).slice(0, Math.min(n, pool.length));
}
const pergunta = id => Q[id[0]][parseInt(id.slice(1), 10)];

export function qvmcHome() {
  const c = cur();
  const QS = S.qvmc;
  return h('div', { class: 'screen' },
    header('Quanto Você Me Conhece'),
    h('div', { class: 'qcard' },
      h('span', { class: 'cat' }, 'Casal · 10 a 15 minutos'),
      h('h2', null, 'Responda sobre você. Adivinhe o que seu par respondeu.'),
      h('p', null, 'Cada um no seu celular, em segredo. Depois vocês revelam juntos e comparam em voz alta.')),
    c && c.phase !== 'end' && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), `Continuar partida (${c.i + 1} de ${c.ids.length})`),
    h('button', { class: 'btn big', onclick: () => go(criar, T) }, 'Criar partida'),
    h('button', { class: 'btn ghost big', onclick: () => go(routes.codigo('qvmc'), T) }, 'Entrar com código'),
    h('div', { class: 'stat-grid' },
      h('div', { class: 'stat' }, h('b', null, QS.played), h('span', null, 'partidas')),
      h('div', { class: 'stat' }, h('b', null, QS.won), h('span', null, 'vitórias suas'))),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Um cria a partida e passa o código. O outro entra com ele. As perguntas e a ordem são as mesmas nos dois celulares.',
  'Em cada pergunta, você responde sobre você, em segredo.',
  'Depois, chuta o que seu par respondeu.',
  'Toquem em Revelar juntos, falem as letras em voz alta e cada um marca se acertou o chute.',
  'No fim, quem acertou mais sobre o outro vence e ganha um Vale.'
]);

function criar() {
  const pic = S.settings.spiceMax >= 1;
  if (!pic) sel.cats = sel.cats.filter(c => c !== 'P');
  if (!sel.cats.length) sel.cats = ['L'];
  const toggle = c => {
    const i = sel.cats.indexOf(c);
    if (i > -1) { if (sel.cats.length > 1) sel.cats.splice(i, 1); }
    else sel.cats.push(c);
    sel.cats = sortCats(sel.cats);
    repaint();
  };
  return h('div', { class: 'screen' },
    header('Nova partida'),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Temas'),
      h('div', { class: 'chips' }, ORDER.map(c => h('button', {
        class: 'chip', 'aria-pressed': String(sel.cats.includes(c)), disabled: c === 'P' && !pic, onclick: () => toggle(c)
      }, c === 'P' && ico('flame'), CATS[c].nome))),
      h('span', { class: 'hint' }, sel.cats.map(c => `${CATS[c].nome}: ${CATS[c].desc}`).join(' · ')),
      !pic && h('span', { class: 'hint' }, 'O tema Picante aparece quando o Modo Apimentado estiver ligado em Ajustes.')),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Tamanho'),
      h('div', { class: 'chips' }, SIZES.map(n => h('button', { class: 'chip', 'aria-pressed': String(sel.n === n), onclick: () => { sel.n = n; repaint(); } }, `${n} perguntas`)))),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => {
      const seed = randomSeed(14);
      const spice = sel.cats.includes('P') ? 1 : 0;
      const code = sessionCode({ game: GAME.QVMC, spice, opts: encOpts(sel.cats, sel.n), seed });
      comecar({ code, seed, spice, opts: encOpts(sel.cats, sel.n) }, 'host');
    } }, 'Gerar código'));
}

export async function joinQvmc(p, opts = {}) {
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  comecar(p, 'guest', opts);
}

function comecar(p, role, opts = {}) {
  const { cats, n } = decOpts(p.opts);
  S.current = { game: 'qvmc', code: p.code, seed: p.seed, spice: p.spice, role, cats, ids: makeIds(p.seed, cats, n), i: 0, phase: 'lobby', sel: null, mine: null, guess: null, score: 0, result: null };
  save();
  go(jogo, { ...T, replace: true, ...opts });
}

function topo(c) {
  const n = c.ids.length;
  return [
    h('header', { class: 'top' },
      h('div', { class: 'who' }, h('span', { class: 'dot' }), h('div', null, h('b', null, me()), h('small', null, `chutando sobre ${par()}`))),
      h('div', { class: 'score' }, h('span', null, c.score), h('small', null, 'acertos'))),
    h('div', { class: 'prog', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(c.i) }, h('i', { style: `width:${Math.round(c.i / n * 100)}%` }))
  ];
}

function opcoes(c, q) {
  return h('div', { class: 'opts' }, q.o.map((t, i) => h('button', {
    class: 'opt', 'aria-pressed': String(c.sel === i), onclick: () => { c.sel = i; save(); repaint(); }
  }, h('span', { class: 'l' }, LET[i]), h('span', null, t))));
}

function jogo() {
  const c = cur();
  if (!c) return qvmcHome();
  if (c.phase === 'lobby') return lobby(c);
  if (c.phase === 'end') return fim(c);
  const q = pergunta(c.ids[c.i]);
  const card = h('div', { class: 'qcard' },
    h('span', { class: 'cat' }, `${CATS[c.ids[c.i][0]].nome} · pergunta ${c.i + 1} de ${c.ids.length}`),
    h('h2', null, q.q));
  const voltar = header('Quanto Você Me Conhece');
  if (c.phase === 'answer' || c.phase === 'guess') {
    const travar = h('button', { class: 'btn big', disabled: c.sel === null, onclick: () => {
      if (c.phase === 'answer') { c.mine = c.sel; c.phase = 'guess'; }
      else { c.guess = c.sel; c.phase = 'wait'; }
      c.sel = null; save(); sfx.click(); repaint();
    } }, c.phase === 'answer' ? 'Travar minha resposta' : 'Travar meu chute');
    const pular = c.phase === 'answer' && h('button', { class: 'link-btn', onclick: () => {
      c.i++; c.sel = null; c.mine = null; c.guess = null;
      c.phase = c.i >= c.ids.length ? 'end' : 'answer';
      save(); repaint();
    } }, 'Pular esta pergunta (os dois tocam aqui)');
    return h('div', { class: 'screen' }, voltar, topo(c),
      h('span', { class: 'pill' }, c.phase === 'answer' ? 'Sua resposta · só você vê' : `Chute: o que ${par()} respondeu?`),
      card, opcoes(c, q), pular, h('div', { class: 'grow' }), travar);
  }
  if (c.phase === 'wait') {
    return h('div', { class: 'screen' }, voltar, topo(c), card,
      h('div', { class: 'panel center' }, h('h3', null, 'Respostas travadas'),
        h('p', { class: 'muted' }, 'Esperem os dois terminarem e toquem em Revelar ao mesmo tempo.')),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => { c.phase = 'reveal'; save(); sfx.go(); repaint(); } }, 'Revelar'));
  }
  return h('div', { class: 'screen' }, voltar, topo(c), card,
    h('div', { class: 'panel mine' }, h('small', { class: 'muted' }, 'Você respondeu'), h('span', { class: 'big' }, `${LET[c.mine]} · ${q.o[c.mine]}`)),
    h('div', { class: 'panel guess' }, h('small', { class: 'muted' }, `Seu chute sobre ${par()}`), h('span', { class: 'big' }, `${LET[c.guess]} · ${q.o[c.guess]}`)),
    h('p', { class: 'muted center' }, 'Digam as letras em voz alta e comparem.'),
    h('div', { class: 'papo' }, h('b', null, 'Papo rápido'), q.p),
    h('div', { class: 'grow' }),
    h('div', { class: 'row' },
      h('button', { class: 'btn bad', onclick: () => julgar(c, false) }, 'Errei'),
      h('button', { class: 'btn good', onclick: () => julgar(c, true) }, 'Acertei')));
}

function julgar(c, ok) {
  if (ok) { c.score++; sfx.good(); } else sfx.wrong();
  c.i++; c.mine = null; c.guess = null; c.sel = null;
  c.phase = c.i >= c.ids.length ? 'end' : 'answer';
  save(); repaint();
}

function lobby(c) {
  return h('div', { class: 'screen' },
    header('Quanto Você Me Conhece'),
    h('span', { class: 'pill' }, c.role === 'host' ? 'Você criou a partida' : 'Código conferido'),
    h('div', { class: 'codebox' }, h('small', null, c.role === 'host' ? `Passe para ${par()}` : 'Partida'), fmtCode(c.code)),
    h('p', { class: 'muted' }, c.role === 'host'
      ? `${par()} toca em "Entrar com código" neste jogo, ou em "Tenho um código" no menu, e digita esse código.`
      : 'As perguntas e a ordem são as mesmas nos dois celulares.'),
    h('div', { class: 'panel' }, h('h3', null, `${c.ids.length} perguntas · ${c.cats.map(x => CATS[x].nome).join(', ')}`),
      h('p', { class: 'muted small' }, '1. Você responde sobre você. 2. Chuta o que seu par respondeu. 3. Os dois revelam juntos e marcam se acertaram.')),
    h('div', { class: 'grow' }),
    h('p', { class: 'hint center' }, 'Quando os dois estiverem nesta tela, toquem juntos.'),
    h('button', { class: 'btn big', onclick: () => { c.phase = 'answer'; save(); repaint(); } }, 'Começar'));
}

function fim(c) {
  const n = c.ids.length, pct = Math.round(c.score / n * 100);
  const frase = pct >= 90 ? 'Você lê a alma do seu par' : pct >= 70 ? 'Conhecimento de casal veterano' : pct >= 50 ? 'Nada mal, ainda há mistérios' : pct >= 30 ? 'Hora de conversar mais' : 'Tem muito para descobrir, e isso é bom';
  const decidir = r => {
    c.result = r;
    const QS = S.qvmc;
    QS.played++;
    if (r === 'eu') { QS.won++; c.vale = award('personal', 'qvmc-' + c.code, c.spice, 'qvmc-' + c.code + S.profile.me); }
    if (r === 'empate') QS.tied++;
    QS.last = [{ date: new Date().toISOString().slice(0, 10), score: c.score, n }, ...QS.last].slice(0, 10);
    save(); sfx.win(); repaint();
  };
  return h('div', { class: 'screen' },
    header('Fim de jogo', { back: false }),
    h('div', { class: 'stack center' },
      h('p', { class: 'muted' }, `${me()} acertou sobre ${par()}`),
      h('div', { class: 'bignum' }, c.score, h('span', { style: 'font-size:2rem;color:var(--muted)' }, `/${n}`)),
      h('h2', null, frase)),
    !c.result && h('div', { class: 'panel' },
      h('h3', null, 'Comparem os placares: quem acertou mais?'),
      h('div', { class: 'row' },
        h('button', { class: 'btn small me', onclick: () => decidir('eu') }, 'Eu'),
        h('button', { class: 'btn small soft', onclick: () => decidir('empate') }, 'Empate'),
        h('button', { class: 'btn small soft', onclick: () => decidir('par') }, par()))),
    c.result && c.vale && valeCard(c.vale),
    c.result === 'par' && h('p', { class: 'center muted' }, `O Vale de ${par()} aparece no próprio celular.`),
    c.result && h('div', { class: 'papo' }, h('b', null, 'Desafio final'), DESAFIOS[hash(c.code) % DESAFIOS.length]),
    h('div', { class: 'grow' }),
    c.result && h('button', { class: 'btn big', onclick: () => { S.current = null; save(); go(criar, { ...T, replace: true }); } }, 'Nova partida'),
    c.result && h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(qvmcHome, { root: true, ...T }); } }, 'Menu do jogo'));
}
