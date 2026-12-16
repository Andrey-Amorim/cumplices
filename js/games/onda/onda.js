import { h, ico } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes } from '../../core/ui.js';
import { S, save, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { Rand, randomSeed, hash } from '../../core/rng.js';
import { NIVEIS, ensureConsent, refuseText, ondaQuente } from '../../core/spice.js';
import { award, valeCard } from '../../core/vales.js';
import * as online from '../../online/rede.js';
import { CARTAS, PICANTES } from './onda-data.js';
import { anotarResultado } from '../../core/resultado.js';

const T = { theme: 'onda' };
export const RODADAS = 8;
export const META = 22;
let nivel = null;
let redeSel = true;
const nivelNow = () => { const m = S.settings.spiceMax; if (nivel == null || nivel > m) nivel = m; return nivel; };
const cur = () => (S.current && S.current.game === 'onda' ? S.current : null);
const stat = (v, l) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, l));

// As cartas e os alvos saem da semente: os dois celulares têm a mesma régua e o mesmo alvo.
function baralho(seed, spice) {
  const l = [...CARTAS, ...(spice >= 1 ? PICANTES : []), ...(spice >= 2 ? ondaQuente() : [])];
  return new Rand(hash('onda', seed)).shuffle(l).slice(0, RODADAS);
}
export const alvoDe = (seed, r) => 6 + (hash('onda-alvo', seed, r) % 89);
export const pontos = (alvo, chute) => { const d = Math.abs(alvo - chute); return d <= 4 ? 4 : d <= 10 ? 3 : d <= 17 ? 2 : 0; };
const douPista = c => (c.r % 2 === 0) === (c.role === 'host');

/* ---------- Menu do jogo ---------- */
export function ondaHome() {
  const c = cur();
  const O = S.onda;
  return h('div', { class: 'screen' },
    header('Mesma Onda'),
    h('div', { class: 'onda-capa' },
      h('span', { class: 'kicker' }, 'Cooperativo · 10 minutos'),
      h('h2', null, 'Uma pista, uma régua e um alvo escondido.'),
      h('p', null, 'Quem dá a pista vê onde está o alvo entre duas ideias, tipo Frio e Quente, e fala uma pista. Quem chuta tenta acertar o ponto na régua.')),
    c && c.fase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), `Continuar (rodada ${c.r + 1} de ${RODADAS})`),
    h('button', { class: 'btn big', onclick: () => go(criar, T) }, 'Criar partida'),
    h('button', { class: 'btn ghost big', onclick: () => go(routes.codigo('onda'), T) }, 'Entrar com código'),
    h('div', { class: 'stat-grid' }, stat(O.played, 'partidas'), stat(O.best ? `${O.best}/${RODADAS * 4}` : '—', 'recorde de pontos')),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Um cria a partida e passa o código. No modo online, o convite vai sozinho.',
  'Em cada rodada aparece uma régua com duas pontas, como Frio e Quente. Quem dá a pista vê o alvo escondido nela.',
  'Quem dá a pista fala uma palavra ou uma coisa que fique naquele ponto. Ex.: perto de Quente, "café"; no meio, "água da torneira". Sem números e sem apontar.',
  'Quem chuta arrasta o marcador na régua e trava. O centro do alvo vale 4 pontos; perto dele, 3 ou 2.',
  `São ${RODADAS} rodadas e vocês trocam de papel a cada uma. Com ${META} pontos ou mais, ganham um Vale do casal.`
]);

/* ---------- Criar e entrar ---------- */
function criar() {
  const max = S.settings.spiceMax;
  const n = nivelNow();
  const emRede = redeSel && online.ativo();
  return h('div', { class: 'screen' },
    header('Nova partida'),
    max > 0
      ? h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Cartas'),
        h('div', { class: 'chips' }, ['Leves', 'Picantes', 'Quentes'].slice(0, max + 1).map((t, i) =>
          h('button', { class: 'chip', 'aria-pressed': String(i === n), onclick: () => { nivel = i; repaint(); } }, t))))
      : h('p', { class: 'small muted' }, 'Cartas leves. Para cartas picantes, ligue o Modo Apimentado em Ajustes.'),
    online.pareado() && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Como jogar'),
      h('div', { class: 'chips' },
        h('button', { class: 'chip', 'aria-pressed': String(emRede), disabled: !online.ligado(), onclick: () => { redeSel = true; repaint(); } }, 'Online'),
        h('button', { class: 'chip', 'aria-pressed': String(!emRede), onclick: () => { redeSel = false; repaint(); } }, 'Por voz')),
      h('span', { class: 'hint' }, emRede ? `O chute de ${par()} aparece sozinho no seu celular.` : 'Quem chuta revela e fala quantos pontos fizeram.')),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => {
      const seed = randomSeed(14);
      const code = sessionCode({ game: GAME.ONDA, spice: n, opts: emRede ? 256 : 0, seed });
      comecar({ code, seed, spice: n, opts: emRede ? 256 : 0 }, 'host');
    } }, 'Gerar código'));
}

export async function joinOnda(p, opts = {}) {
  const emRede = !!(p.opts & 256);
  if (emRede && !online.ativo()) {
    await dialog({ title: 'Partida online', text: `Esta partida foi criada no modo online. Conectem os celulares em Ajustes > Modo online, ou peçam para ${par()} criar uma partida por voz.` });
    return;
  }
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  comecar(p, 'guest', opts);
}

function comecar(p, role, opts = {}) {
  const emRede = !!(p.opts & 256) && online.ativo();
  S.current = {
    game: 'onda', code: p.code, seed: p.seed, spice: p.spice, role, cartas: baralho(p.seed, p.spice),
    r: 0, fase: emRede && role === 'guest' ? 'jogando' : 'lobby', chute: 50, ultimoChute: null, ultimosPts: 0,
    pts: 0, hist: [], online: emRede, parChutes: {}, vale: null
  };
  save();
  if (emRede) {
    online.sintonizar(p.code, 'onda');
    if (role === 'host') online.convidar('onda', p.code);
    else online.enviar(p.code, 'entrei');
  }
  go(jogo, { ...T, replace: true, ...opts });
}

function aoEvento(ev) {
  const c = cur();
  if (!c || !c.online) return;
  c.parChutes ||= {};
  if (ev.t === 'entrei') { if (c.fase === 'lobby') c.fase = 'jogando'; }
  else if (ev.t === 'chute') {
    c.parChutes[ev.r] = ev.v;
    if (ev.r === c.r && c.fase === 'jogando' && douPista(c)) { receberChute(c, ev.v); return; }
  }
  save(); repaint();
}
online.registrar('onda', aoEvento);

function receberChute(c, v) {
  c.ultimoChute = v;
  registrar(c, pontos(alvoDe(c.seed, c.r), v));
}

function registrar(c, p) {
  c.pts += p; c.hist.push(p); c.ultimosPts = p; c.fase = 'revelado';
  save();
  if (p >= 3) { sfx.win(); vibrate([40, 40, 40]); } else if (p) sfx.good(); else sfx.wrong();
  repaint();
}

function proxima(c) {
  c.r++; c.chute = 50; c.ultimoChute = null;
  if (c.r >= RODADAS) {
    c.fase = 'fim';
    const O = S.onda;
    O.played++;
    if (c.pts > O.best) O.best = c.pts;
    if (c.pts >= META) c.vale = award('couple', 'onda-' + c.code, c.spice);
    anotarResultado('onda', { pontos: c.pts });
    save(); sfx.win(); repaint();
    return;
  }
  c.fase = 'jogando';
  if (c.online && douPista(c) && c.parChutes && c.parChutes[c.r] != null) { receberChute(c, c.parChutes[c.r]); return; }
  save(); repaint();
}

/* ---------- A régua ---------- */
function regua(carta, { alvo = null, chute = null, editar = null }) {
  const faixa = (w, cls, txt) => h('span', { class: 'faixa ' + cls, style: `left:${Math.max(0, alvo - w)}%;width:${Math.min(100, alvo + w) - Math.max(0, alvo - w)}%` }, txt);
  const marcador = chute != null ? h('i', { class: 'marcador', style: `left:${chute}%` }) : null;
  const bar = h('div', { class: 'regua' + (editar ? ' mexe' : '') },
    alvo != null && [faixa(17, 'f2', ''), faixa(10, 'f3', ''), faixa(4, 'f4', '4')],
    marcador);
  if (editar) {
    let arrastando = false;
    const mover = e => {
      const r = bar.getBoundingClientRect();
      const v = Math.round(Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)));
      marcador.style.left = v + '%';
      editar(v);
    };
    bar.addEventListener('pointerdown', e => { e.preventDefault(); arrastando = true; try { bar.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } mover(e); });
    bar.addEventListener('pointermove', e => { if (arrastando) mover(e); });
    bar.addEventListener('pointerup', () => { arrastando = false; });
    bar.addEventListener('pointercancel', () => { arrastando = false; });
  }
  return h('div', { class: 'regua-box' }, bar,
    h('div', { class: 'regua-pontas' }, h('span', null, '◀ ' + carta[0]), h('span', null, carta[1] + ' ▶')));
}

/* ---------- Partida ---------- */
function jogo() {
  const c = cur();
  if (!c) return ondaHome();
  if (c.online) online.sintonizar(c.code, 'onda');
  if (c.fase === 'lobby') return lobby(c);
  if (c.fase === 'fim') return fim(c);
  const carta = c.cartas[c.r];
  const alvo = alvoDe(c.seed, c.r);
  const dou = douPista(c);
  const topo = [header('Mesma Onda'),
    h('div', { class: 'onda-topo' }, h('span', null, `Rodada ${c.r + 1} de ${RODADAS}`), c.online && online.selo(), h('b', null, `${c.pts} pontos`))];

  if (c.fase === 'jogando' && dou) {
    return h('div', { class: 'screen' }, topo,
      h('span', { class: 'pill' }, 'Você dá a pista · só você vê o alvo'),
      regua(carta, { alvo }),
      h('p', null, `Fale uma pista que fique neste ponto, entre "${carta[0]}" e "${carta[1]}". Uma palavra ou uma coisa, sem números e sem apontar.`),
      h('div', { class: 'grow' }),
      c.online
        ? h('div', { class: 'panel center' }, h('p', { class: 'muted' }, `Esperando ${par()} chutar. O chute aparece aqui sozinho.`),
          h('button', { class: 'link-btn', onclick: () => { c.fase = 'contar'; save(); repaint(); } }, 'Está demorando? Contar os pontos por voz'))
        : h('button', { class: 'btn big', onclick: () => { c.fase = 'contar'; save(); repaint(); } }, `${par()} já revelou`));
  }
  if (c.fase === 'jogando') {
    const ajustar = d => { c.chute = Math.max(0, Math.min(100, (c.chute ?? 50) + d)); save(); repaint(); };
    return h('div', { class: 'screen' }, topo,
      h('span', { class: 'pill par' }, `Ouça a pista de ${par()}`),
      regua(carta, { chute: c.chute ?? 50, editar: v => { c.chute = v; save(); } }),
      h('div', { class: 'row ajuste' },
        h('button', { class: 'btn soft small', 'aria-label': 'Mais para a esquerda', onclick: () => ajustar(-2) }, '◀'),
        h('button', { class: 'btn soft small', 'aria-label': 'Mais para a direita', onclick: () => ajustar(2) }, '▶')),
      h('p', { class: 'hint center' }, 'Arraste o marcador pela régua. As setas fazem o ajuste fino.'),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => {
        const v = c.chute ?? 50;
        c.ultimoChute = v;
        if (c.online) online.enviar(c.code, 'chute', { r: c.r, v });
        registrar(c, pontos(alvo, v));
      } }, 'Travar e revelar'));
  }
  if (c.fase === 'contar') {
    return h('div', { class: 'screen' }, topo,
      regua(carta, { alvo }),
      h('h3', null, `Quantos pontos ${par()} fez?`),
      h('div', { class: 'nums' }, [0, 2, 3, 4].map(p => h('button', { class: 'btn soft small', onclick: () => registrar(c, p) }, String(p)))));
  }
  const p = c.ultimosPts;
  return h('div', { class: 'screen' }, topo,
    regua(carta, { alvo, chute: c.ultimoChute }),
    h('div', { class: 'panel center resultado ' + (p ? 'bom' : 'ruim') },
      h('h2', null, p === 4 ? 'Na mosca! +4' : p === 3 ? 'Quase lá! +3' : p === 2 ? 'Perto! +2' : 'Passou longe'),
      c.ultimoChute == null && h('p', { class: 'small muted' }, 'Pontos contados por voz.')),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => proxima(c) }, c.r + 1 >= RODADAS ? 'Ver o resultado' : 'Próxima rodada'));
}

function lobby(c) {
  return h('div', { class: 'screen' },
    header('Mesma Onda'),
    h('span', { class: 'pill' }, c.online ? 'Partida online' : c.role === 'host' ? 'Você criou a partida' : 'Código conferido'),
    c.online && h('div', { class: 'panel center' }, h('h3', null, `Convite enviado para ${par()}`), h('p', { class: 'muted' }, `A partida começa sozinha quando ${par()} entrar.`), online.selo()),
    h('div', { class: 'codebox' }, h('small', null, c.online ? 'Se o convite não chegar, passe o código' : `Passe para ${par()}`), fmtCode(c.code)),
    !c.online && h('p', { class: 'muted' }, `${par()} toca em "Entrar com código" na Mesma Onda, ou em "Tenho um código" no menu, e digita esse código.`),
    c.spice > 0 && h('span', { class: 'pill' }, ico('flame'), 'Cartas ' + NIVEIS[c.spice].toLowerCase() + 's'),
    h('div', { class: 'grow' }),
    h('button', { class: c.online ? 'btn ghost' : 'btn big', onclick: () => { c.fase = 'jogando'; save(); repaint(); } }, c.online ? 'Começar sem esperar' : 'Começar'));
}

function fim(c) {
  const max = RODADAS * 4;
  const frase = c.pts >= 26 ? 'Mesma onda!' : c.pts >= META ? 'Quase telepatia' : c.pts >= 12 ? 'Sintonizando' : 'Ondas diferentes, e tudo bem';
  return h('div', { class: 'screen' },
    header('Mesma Onda', { back: false }),
    h('div', { class: 'stack center' },
      h('p', { class: 'muted' }, 'Pontos do casal'),
      h('div', { class: 'bignum' }, c.pts, h('span', { style: 'font-size:2rem;color:var(--muted)' }, `/${max}`)),
      h('h2', null, frase),
      h('div', { class: 'onda-hist' }, c.hist.map(p => h('i', { class: 'p' + p }, String(p))))),
    c.vale ? valeCard(c.vale) : h('p', { class: 'center muted' }, `A meta do Vale é ${META} pontos. Na próxima!`),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { S.current = null; save(); go(criar, { ...T, replace: true }); } }, 'Jogar de novo'),
    h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(ondaHome, { root: true, ...T }); } }, 'Menu da Mesma Onda'));
}

export { jogo as ondaJogo };
