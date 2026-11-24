import { h, ico } from '../../core/util.js';
import { go, header, dialog, stars, howTo, repaint, confirmDlg, routes } from '../../core/ui.js';
import { S, save, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { randomSeed, hash } from '../../core/rng.js';
import { NIVEIS, temasMente, ensureConsent, refuseText } from '../../core/spice.js';
import { award, valeCard } from '../../core/vales.js';

const T = { theme: 'mente' };
const MAX = 8;
let nivel = null;

const nivelNow = () => {
  const m = S.settings.spiceMax;
  if (nivel == null || nivel > m) nivel = m;
  return nivel;
};
const cur = () => (S.current && S.current.game === 'mente' ? S.current : null);
const temaDe = (code, spice, pulos = 0) => { const l = temasMente(spice); return l[hash('tema', code, pulos) % l.length]; };
const estrelas = n => (n <= 2 ? 3 : n <= 4 ? 2 : 1);

export function menteHome() {
  const M = S.mente;
  const c = cur();
  return h('div', { class: 'screen' },
    header('Mente Gêmea'),
    h('div', { class: 'theme-card' },
      h('span', { class: 'kicker' }, 'Cooperativo · 5 minutos'),
      h('h2', null, 'Pensem a mesma palavra.'),
      h('p', { class: 'muted' }, 'Cada um escreve uma palavra em segredo. Se forem diferentes, a próxima tem que ligar as duas. Vocês têm 8 tentativas para pensar igual.')),
    c && !c.done && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), `Continuar partida (tentativa ${c.round})`),
    h('button', { class: 'btn big', onclick: () => go(criar, T) }, 'Criar partida'),
    h('button', { class: 'btn ghost big', onclick: () => go(routes.codigo('mente'), T) }, 'Entrar com código'),
    h('div', { class: 'stat-grid' },
      h('div', { class: 'stat' }, h('b', null, M.played), h('span', null, 'partidas')),
      h('div', { class: 'stat' }, h('b', null, M.best ? M.best : '—'), h('span', null, 'menos tentativas para acertar'))),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Um cria a partida e passa o código. O outro entra com ele. Os dois celulares mostram o mesmo tema.',
  'Cada um escreve uma palavra que combine com o tema, sem mostrar, e trava.',
  'Contem 3, 2, 1 e falem as palavras juntos. Pensaram a mesma coisa? Venceram!',
  'Foram diferentes? A próxima palavra tem que ligar as duas que vocês falaram. Ex.: "sol" e "areia" podem virar "praia".',
  'Vocês têm 8 tentativas. Acertar em até 2 vale um Vale do casal.'
]);

function criar() {
  const max = S.settings.spiceMax;
  const n = nivelNow();
  const nomes = ['Leves', 'Picantes', 'Quentes'];
  return h('div', { class: 'screen' },
    header('Nova partida'),
    max > 0
      ? h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Temas'),
        h('div', { class: 'chips' }, nomes.slice(0, max + 1).map((t, i) =>
          h('button', { class: 'chip', 'aria-pressed': String(i === n), onclick: () => { nivel = i; repaint(); } }, t))))
      : h('p', { class: 'small muted' }, 'Temas leves. Para temas picantes, ligue o Modo Apimentado em Ajustes.'),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => {
      const seed = randomSeed(14);
      const code = sessionCode({ game: GAME.MENTE, spice: n, opts: 0, seed });
      comecar(code, n, 'host');
    } }, 'Gerar código'));
}

export async function joinMente(p, opts = {}) {
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  comecar(p.code, p.spice, 'guest', opts);
}

function comecar(code, spice, role, opts = {}) {
  S.current = { game: 'mente', code, spice, role, round: 1, phase: 'lobby', mine: [], theirs: [], word: '', done: false, won: false };
  save();
  go(jogo, { ...T, replace: true, ...opts });
}

function jogo() {
  const c = cur();
  if (!c) return menteHome();
  if (c.phase === 'lobby') return lobby(c);
  if (c.phase === 'end') return fim(c);
  const tentativas = h('div', { class: 'attempts', 'aria-label': `Tentativa ${c.round} de ${MAX}` },
    Array.from({ length: MAX }, (_, i) => h('i', { class: i < c.round ? 'used' : '' })));
  const ultimo = c.round > 1 ? [c.mine[c.round - 2], c.theirs[c.round - 2]] : null;
  const alvo = ultimo
    ? h('div', { class: 'theme-card' }, h('span', { class: 'kicker' }, `Tentativa ${c.round}: liguem as duas`),
      h('div', { class: 'link-words' }, h('span', null, ultimo[0]), h('i', null, '+'), h('span', null, ultimo[1] || `a de ${par()}`)))
    : h('div', { class: 'theme-card' }, h('span', { class: 'kicker' }, 'Tema'), h('h2', null, temaDe(c.code, c.spice, c.pulos || 0)));

  if (c.phase === 'write') {
    const inp = h('input', { id: 'palavra', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '30', enterkeyhint: 'done', value: c.word || '' });
    const btn = h('button', { class: 'btn big', disabled: !c.word }, ico('lock'), 'Travar minha palavra');
    inp.addEventListener('input', () => { c.word = inp.value; btn.disabled = !inp.value.trim(); save(); });
    const travar = () => {
      if (!inp.value.trim()) return;
      c.mine[c.round - 1] = inp.value.trim();
      c.phase = 'locked'; c.word = '';
      save(); sfx.click(); repaint();
    };
    btn.addEventListener('click', travar);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') travar(); });
    setTimeout(() => inp.focus(), 80);
    const trocar = c.round === 1 && h('button', { class: 'link-btn', onclick: () => { c.pulos = (c.pulos || 0) + 1; c.word = ''; save(); repaint(); } }, 'Trocar tema (os dois tocam aqui)');
    return h('div', { class: 'screen' }, header('Mente Gêmea'), tentativas, alvo, trocar,
      h('div', { class: 'field' }, h('label', { for: 'palavra' }, 'Sua palavra, em segredo'), inp),
      h('div', { class: 'grow' }), btn);
  }
  if (c.phase === 'locked') {
    return h('div', { class: 'screen' }, header('Mente Gêmea'), tentativas, alvo,
      h('div', { class: 'panel center' }, h('h3', null, 'Palavra travada'),
        h('p', { class: 'muted' }, `Quando ${par()} também travar, contem 3, 2, 1 e toquem em Revelar.`)),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => { c.phase = 'reveal'; save(); sfx.go(); repaint(); } }, 'Revelar'));
  }
  if (c.phase === 'reveal') {
    return h('div', { class: 'screen' }, header('Mente Gêmea'), tentativas,
      h('p', { class: 'center muted' }, 'Falem as palavras ao mesmo tempo!'),
      h('div', { class: 'my-word' }, c.mine[c.round - 1]),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big good', onclick: () => acertou(c) }, 'Pensamos igual!'),
      h('button', { class: 'btn ghost', onclick: () => { c.phase = 'partner'; save(); repaint(); } }, 'Foram diferentes'));
  }
  // partner: guarda a palavra do outro para montar a próxima rodada
  const inp = h('input', { id: 'dele', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '30', enterkeyhint: 'next' });
  const seguir = () => {
    c.theirs[c.round - 1] = inp.value.trim();
    if (c.round >= MAX) { c.phase = 'end'; c.done = true; c.won = false; registrar(c); }
    else { c.round++; c.phase = 'write'; }
    save(); repaint();
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') seguir(); });
  setTimeout(() => inp.focus(), 80);
  return h('div', { class: 'screen' }, header('Mente Gêmea'), tentativas,
    h('div', { class: 'panel' }, h('span', { class: 'kicker' }, 'Você falou'), h('h3', null, c.mine[c.round - 1])),
    h('div', { class: 'field' }, h('label', { for: 'dele' }, `Qual foi a palavra de ${par()}? (opcional)`), inp,
      h('span', { class: 'hint' }, 'Ela aparece na próxima rodada, junto com a sua.')),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: seguir }, c.round >= MAX ? 'Ver resultado' : `Próxima tentativa (${c.round + 1} de ${MAX})`));
}

function lobby(c) {
  return h('div', { class: 'screen' },
    header('Mente Gêmea'),
    h('span', { class: 'pill' }, c.role === 'host' ? 'Você criou a partida' : 'Código conferido'),
    c.role === 'host'
      ? h('div', { class: 'codebox' }, h('small', null, `Passe para ${par()}`), fmtCode(c.code))
      : h('div', { class: 'codebox' }, h('small', null, 'Partida'), fmtCode(c.code)),
    h('p', { class: 'muted' }, c.role === 'host'
      ? `${par()} toca em "Entrar com código" na Mente Gêmea, ou em "Tenho um código" no menu, e digita esse código.`
      : 'Os dois celulares vão mostrar o mesmo tema.'),
    c.spice > 0 && h('span', { class: 'pill' }, ico('flame'), 'Temas ' + NIVEIS[c.spice].toLowerCase() + 's'),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { c.phase = 'write'; save(); repaint(); } }, 'Começar'));
}

function acertou(c) {
  c.phase = 'end'; c.done = true; c.won = true;
  sfx.win(); vibrate([40, 40, 40]);
  registrar(c);
  save(); repaint();
}

function registrar(c) {
  const M = S.mente;
  M.played++;
  if (c.won) {
    M.matched++;
    if (!M.best || c.round < M.best) M.best = c.round;
    if (c.round <= 2) c.vale = award('couple', 'mente-' + c.code, c.spice);
  }
  save();
}

function fim(c) {
  return h('div', { class: 'screen' },
    header('Mente Gêmea', { back: false }),
    h('div', { class: 'result ' + (c.won ? 'win' : 'lose') },
      h('h2', null, c.won ? 'Mente gêmea!' : 'Quase!'),
      c.won && stars(estrelas(c.round), 3, 'big'),
      h('p', null, c.won
        ? `Vocês pensaram igual na tentativa ${c.round}: ${c.mine[c.round - 1].toUpperCase()}.`
        : `Oito tentativas e as mentes ainda não se encontraram. A última sua foi ${String(c.mine[MAX - 1] || '').toUpperCase()}.`)),
    c.vale && valeCard(c.vale),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { S.current = null; save(); go(criar, { ...T, replace: true }); } }, 'Jogar de novo'),
    h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(menteHome, { root: true, ...T }); } }, 'Menu da Mente Gêmea'));
}

export async function sairMente() {
  return confirmDlg('Sair da partida?', 'Vocês podem continuar depois pelo menu.', 'Sair', 'Ficar');
}
