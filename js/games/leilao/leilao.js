import { h, ico } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes, limparAvisos } from '../../core/ui.js';
import { S, save, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { Rand, randomSeed, hash } from '../../core/rng.js';
import { NIVEIS, ensureConsent, refuseText, leilaoQuente } from '../../core/spice.js';
import { award, awardText, valeCard } from '../../core/vales.js';
import * as online from '../../online/rede.js';
import { LOTES, LOTES_PICANTES, VALORES_CAIXA } from './leilao-data.js';

const T = { theme: 'leilao' };
export const MOEDAS = 100;
export const NLOTES = 7;
let nivel = null;
let redeSel = true;
const nivelNow = () => { const m = S.settings.spiceMax; if (nivel == null || nivel > m) nivel = m; return nivel; };
const cur = () => (S.current && S.current.game === 'leilao' ? S.current : null);
const stat = (v, l) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, l));
const moedasTxt = n => `${n} ${n === 1 ? 'moeda' : 'moedas'}`;
const pontosTxt = n => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;

// Os lotes saem da semente: 5 lotes abertos e 2 caixas misteriosas.
// Quem cria a partida sabe o valor da caixa 1; quem entra, o da caixa 2.
export function montarLotes(seed, spice) {
  const R = new Rand(hash('leilao', seed));
  const pool = [...LOTES, ...(spice >= 1 ? LOTES_PICANTES : []), ...(spice >= 2 ? leilaoQuente() : [])];
  const esc = R.sample(pool, NLOTES);
  const vals = R.sample(VALORES_CAIXA, 2);
  const lotes = esc.map(([t, v], k) => (k < 5 ? { t, v } : { t: vals[k - 5] ? t : null, v: vals[k - 5], caixa: k - 4 }));
  const ordem = R.shuffle(lotes);
  // uma caixa nunca abre o leilão: primeiro vocês sentem quanto vale uma moeda
  if (ordem[0].caixa) { const j = ordem.findIndex(l => !l.caixa); [ordem[0], ordem[j]] = [ordem[j], ordem[0]]; }
  return ordem;
}

const minhaCaixa = c => (c.role === 'host' ? 1 : 2);
const sei = (c, l) => !l.caixa || l.caixa === minhaCaixa(c);
const pago = (c, q) => c.ganhos.reduce((s, g, i) => s + (g === q ? (q === 'eu' ? c.meus[i] : c.dele[i]) : 0), 0);
export const moedas = (c, q) => MOEDAS - pago(c, q);
const lotesDe = (c, q) => c.lotes.filter((_, i) => c.ganhos[i] === q);
export function pontuacao(c, q) {
  const l = lotesDe(c, q).reduce((s, x) => s + x.v, 0);
  const m = moedas(c, q);
  return { lotes: l, moedas: m, bonus: Math.floor(m / 5), total: l + Math.floor(m / 5) };
}

/* ---------- Menu do jogo ---------- */
export function leilaoHome() {
  const c = cur();
  const L = S.leilao;
  return h('div', { class: 'screen' },
    header('Leilão do Blefe'),
    h('div', { class: 'leilao-capa' },
      h('span', { class: 'kicker' }, 'Competitivo · 10 minutos'),
      h('h2', null, '100 moedas, 7 lotes e duas caixas misteriosas.'),
      h('p', null, 'Os dois dão lances secretos ao mesmo tempo. Cada um sabe quanto vale uma das caixas, e o outro não. Blefar é permitido.')),
    c && c.fase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => go(leilaoJogo, T) }, ico('play'), `Continuar (lote ${Math.min(c.i + 1, NLOTES)} de ${NLOTES})`),
    h('button', { class: 'btn big', onclick: () => go(criar, T) }, 'Criar leilão'),
    h('button', { class: 'btn ghost big', onclick: () => go(routes.codigo('leilao'), T) }, 'Entrar com código'),
    h('div', { class: 'stat-grid' }, stat(L.played, 'leilões'), stat(L.won, 'vitórias')),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Um cria o leilão e passa o código. No modo online, o convite vai sozinho.',
  `Cada um começa com ${MOEDAS} moedas. São ${NLOTES} lotes, um por vez. Cada lote vale pontos e é um mimo de verdade, tipo "Café da manhã na cama".`,
  'Os dois escolhem o lance em segredo e travam. Por voz, contem 3, 2, 1, mostrem os celulares e cada um digita o lance do outro. No online, aparece sozinho.',
  'O lance maior leva o lote e paga o que ofereceu. Empate: ninguém leva e ninguém paga.',
  'Duas caixas misteriosas valem de 0 a 25 pontos. Cada um sabe o valor de uma caixa só, então dá para blefar à vontade.',
  'No fim, cada lote vale seus pontos e cada 5 moedas que sobraram valem 1 ponto. Quem fizer mais pontos vence e ganha o melhor lote que arrematou como Vale.'
]);

/* ---------- Criar e entrar ---------- */
function criar() {
  const max = S.settings.spiceMax;
  const n = nivelNow();
  const emRede = redeSel && online.ativo();
  return h('div', { class: 'screen' },
    header('Novo leilão'),
    max > 0
      ? h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Lotes'),
        h('div', { class: 'chips' }, ['Leves', 'Picantes', 'Quentes'].slice(0, max + 1).map((t, i) =>
          h('button', { class: 'chip', 'aria-pressed': String(i === n), onclick: () => { nivel = i; repaint(); } }, t))))
      : h('p', { class: 'small muted' }, 'Lotes leves. Para lotes picantes, ligue o Modo Apimentado em Ajustes.'),
    online.pareado() && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Como jogar'),
      h('div', { class: 'chips' },
        h('button', { class: 'chip', 'aria-pressed': String(emRede), disabled: !online.ligado(), onclick: () => { redeSel = true; repaint(); } }, 'Online'),
        h('button', { class: 'chip', 'aria-pressed': String(!emRede), onclick: () => { redeSel = false; repaint(); } }, 'Por voz')),
      h('span', { class: 'hint' }, emRede ? `Os lances de ${par()} chegam sozinhos, só depois que você travar o seu.` : 'Vocês mostram os lances um para o outro e cada um digita o lance do outro.')),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => {
      const seed = randomSeed(14);
      const opts = emRede ? 256 : 0;
      const code = sessionCode({ game: GAME.LEILAO, spice: n, opts, seed });
      comecar({ code, seed, spice: n, opts }, 'host');
    } }, 'Gerar código'));
}

export async function joinLeilao(p, opts = {}) {
  const emRede = !!(p.opts & 256);
  if (emRede && !online.ativo()) {
    await dialog({ title: 'Leilão online', text: `Este leilão foi criado no modo online. Conectem os celulares em Ajustes > Modo online, ou peçam para ${par()} criar um leilão por voz.` });
    return;
  }
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  comecar(p, 'guest', opts);
}

function comecar(p, role, opts = {}) {
  const emRede = !!(p.opts & 256) && online.ativo();
  S.current = {
    game: 'leilao', code: p.code, seed: p.seed, spice: p.spice, role, online: emRede,
    lotes: montarLotes(p.seed, p.spice), i: 0, fase: emRede && role === 'guest' ? 'lance' : 'lobby',
    lance: 0, meus: [], dele: [], ganhos: [], parLances: {}, digitado: '', resultado: null, vale: null
  };
  save();
  if (emRede) {
    online.sintonizar(p.code, 'leilao');
    if (role === 'host') online.convidar('leilao', p.code);
    else online.enviar(p.code, 'entrei');
  }
  go(leilaoJogo, { ...T, replace: true, ...opts });
}

function aoEvento(ev) {
  const c = cur();
  if (!c || !c.online) return;
  if (ev.t === 'entrei') { if (c.fase === 'lobby') c.fase = 'lance'; }
  else if (ev.t === 'lance') {
    c.parLances[ev.i] = ev.v;
    if (ev.i === c.i && c.meus[c.i] != null && (c.fase === 'travado' || c.fase === 'mostrar')) { resolver(c, ev.v); return; }
  }
  save(); repaint();
}
online.registrar('leilao', aoEvento);

function travar(c) {
  const v = Math.max(0, Math.min(moedas(c, 'eu'), c.lance | 0));
  c.meus[c.i] = v;
  sfx.click();
  if (c.online) {
    online.enviar(c.code, 'lance', { i: c.i, v });
    if (c.parLances[c.i] != null) { resolver(c, c.parLances[c.i]); return; }
    c.fase = 'travado';
  } else {
    c.fase = 'mostrar'; c.digitado = '';
  }
  save(); repaint();
}

function resolver(c, v) {
  const meu = c.meus[c.i];
  c.dele[c.i] = v;
  c.ganhos[c.i] = meu > v ? 'eu' : v > meu ? 'par' : 'empate';
  c.fase = 'revelado';
  limparAvisos();
  if (c.ganhos[c.i] === 'eu') { sfx.win(); vibrate([40, 40, 40]); } else if (c.ganhos[c.i] === 'par') sfx.strike(); else sfx.wrong();
  save(); repaint();
}

function proximo(c) {
  c.i++;
  c.lance = 0;
  if (c.i >= NLOTES) { terminar(c); return; }
  c.fase = 'lance';
  save(); repaint();
}

function terminar(c) {
  c.fase = 'fim';
  const eu = pontuacao(c, 'eu'), ele = pontuacao(c, 'par');
  c.resultado = eu.total > ele.total ? 'eu' : ele.total > eu.total ? 'par'
    : eu.moedas > ele.moedas ? 'eu' : ele.moedas > eu.moedas ? 'par' : 'empate';
  const L = S.leilao;
  L.played++;
  if (c.resultado === 'eu') {
    L.won++;
    const melhor = lotesDe(c, 'eu').filter(l => l.t).sort((a, b) => b.v - a.v)[0];
    const id = 'leilao-' + c.code;
    c.vale = melhor ? awardText('personal', id, melhor.t) : award('personal', id, c.spice, id + S.profile.me);
  }
  save(); sfx.win(); repaint();
}

/* ---------- Telas ---------- */
export function leilaoJogo() {
  const c = cur();
  if (!c) return leilaoHome();
  if (c.online) online.sintonizar(c.code, 'leilao');
  if (c.fase === 'lobby') return lobby(c);
  if (c.fase === 'fim') return fim(c);
  const l = c.lotes[c.i];
  const topo = [header('Leilão do Blefe'),
    h('div', { class: 'leilao-topo' }, h('span', null, `Lote ${c.i + 1} de ${NLOTES}`), c.online && online.selo()),
    h('div', { class: 'carteiras' },
      h('div', { class: 'cart eu' }, h('small', null, 'Você'), h('b', null, moedasTxt(moedas(c, 'eu')))),
      h('div', { class: 'cart par' }, h('small', null, par()), h('b', null, moedasTxt(moedas(c, 'par')))))];
  if (c.fase === 'lance') return lance(c, l, topo);
  if (c.fase === 'travado') {
    return h('div', { class: 'screen' }, topo, cartaLote(c, l),
      h('div', { class: 'panel center' },
        h('p', { class: 'muted' }, 'Seu lance'), h('div', { class: 'lance-num' }, c.meus[c.i]),
        h('p', { class: 'muted' }, `Esperando o lance de ${par()}. Ele aparece sozinho.`),
        h('button', { class: 'link-btn', onclick: () => { c.fase = 'mostrar'; c.digitado = ''; save(); repaint(); } }, 'Está demorando? Mostrar os lances por voz')));
  }
  if (c.fase === 'mostrar') return mostrar(c, l, topo);
  return revelado(c, l, topo);
}

function cartaLote(c, l) {
  if (!l.caixa) {
    return h('div', { class: 'lote' },
      h('span', { class: 'kicker' }, 'Lote'),
      h('h2', null, l.t),
      h('span', { class: 'lote-val' }, pontosTxt(l.v)));
  }
  const euSei = sei(c, l);
  return h('div', { class: 'lote caixa' },
    h('span', { class: 'kicker' }, `Caixa misteriosa ${l.caixa}`),
    h('div', { class: 'caixa-ico', 'aria-hidden': 'true' }, '?'),
    euSei
      ? h('div', { class: 'stack' },
        h('span', { class: 'lote-val' }, `Só você sabe: ${pontosTxt(l.v)}`),
        h('p', { class: 'small' }, l.t ? `Dentro: ${l.t}` : 'Está vazia. Ninguém precisa saber disso.'))
      : h('p', { class: 'small' }, `Só ${par()} sabe o que tem dentro. Pode valer de 0 a 25 pontos.`),
    h('p', { class: 'hint' }, 'Pode blefar à vontade sobre esta caixa.'));
}

function lance(c, l, topo) {
  const max = moedas(c, 'eu');
  if (c.lance > max) c.lance = max;
  const num = h('div', { class: 'lance-num', 'aria-live': 'polite' }, String(c.lance));
  const faixa = h('input', { type: 'range', min: '0', max: String(max), step: '1', value: String(c.lance), 'aria-label': 'Seu lance', class: 'lance-faixa' });
  const mudar = v => { c.lance = Math.max(0, Math.min(max, v)); num.textContent = String(c.lance); faixa.value = String(c.lance); save(); };
  faixa.addEventListener('input', () => mudar(parseInt(faixa.value, 10) || 0));
  const passo = d => h('button', { class: 'btn soft small', 'aria-label': (d > 0 ? 'Mais ' : 'Menos ') + Math.abs(d), onclick: () => mudar(c.lance + d) }, (d > 0 ? '+' : '−') + Math.abs(d));
  return h('div', { class: 'screen' }, topo,
    cartaLote(c, l),
    c.online && c.parLances[c.i] != null && h('span', { class: 'pill par' }, `${par()} já travou o lance`),
    h('div', { class: 'panel stack' },
      h('span', { class: 'lab' }, 'Seu lance secreto'),
      num, faixa,
      h('div', { class: 'row lance-passos' }, passo(-10), passo(-1), passo(1), passo(10)),
      h('div', { class: 'chips center' },
        h('button', { class: 'chip', onclick: () => mudar(0) }, 'Passar (0)'),
        h('button', { class: 'chip', onclick: () => mudar(Math.floor(max / 2)) }, 'Metade'),
        h('button', { class: 'chip', onclick: () => mudar(max) }, 'Tudo'))),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => travar(c) }, 'Travar lance'));
}

function mostrar(c, l, topo) {
  const max = moedas(c, 'par');
  const err = h('p', { class: 'err', 'aria-live': 'polite' });
  const visor = h('div', { class: 'lance-num par' }, c.digitado || '0');
  const tecla = k => {
    err.textContent = '';
    if (k === '⌫') c.digitado = c.digitado.slice(0, -1);
    else if (c.digitado.length < 3) c.digitado = (c.digitado === '0' ? '' : c.digitado) + k;
    visor.textContent = c.digitado || '0';
    save();
  };
  const ok = () => {
    const v = parseInt(c.digitado || '0', 10);
    if (v > max) { err.textContent = `${par()} só tem ${moedasTxt(max)}.`; return; }
    resolver(c, v);
  };
  return h('div', { class: 'screen' }, topo,
    h('div', { class: 'panel center mostra' },
      h('p', { class: 'muted' }, 'Seu lance'), h('div', { class: 'lance-num' }, c.meus[c.i]),
      h('p', { class: 'small' }, 'Contem 3, 2, 1 e virem os celulares um para o outro.')),
    h('div', { class: 'panel stack' },
      h('span', { class: 'lab' }, `Lance de ${par()}`),
      visor,
      h('div', { class: 'teclado-num' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'].map(k =>
        h('button', { class: 'btn soft', 'aria-label': k === '⌫' ? 'Apagar' : k, onclick: () => tecla(k) }, k)),
      h('button', { class: 'btn', onclick: ok }, 'Ok')), err),
    c.online && h('p', { class: 'hint center' }, `Se o lance de ${par()} chegar pela internet, ele entra sozinho.`));
}

function revelado(c, l, topo) {
  const g = c.ganhos[c.i];
  const meu = c.meus[c.i], dele = c.dele[c.i];
  const caixaSecreta = l.caixa && !sei(c, l);
  return h('div', { class: 'screen' }, topo,
    cartaLote(c, l),
    h('div', { class: 'lances' },
      h('div', { class: 'cart eu' + (g === 'eu' ? ' venceu' : '') }, h('small', null, 'Você'), h('b', null, String(meu))),
      h('div', { class: 'cart par' + (g === 'par' ? ' venceu' : '') }, h('small', null, par()), h('b', null, String(dele)))),
    h('div', { class: 'panel center resultado ' + (g === 'eu' ? 'bom' : g === 'par' ? 'ruim' : '') },
      h('h2', null, g === 'eu' ? 'Arrematado por você!' : g === 'par' ? `${par()} levou` : 'Empate: o lote sai do leilão'),
      h('p', { class: 'small muted' }, g === 'empate' ? 'Ninguém paga nada.'
        : `${g === 'eu' ? 'Você paga' : par() + ' paga'} ${moedasTxt(g === 'eu' ? meu : dele)}.${caixaSecreta ? ' O valor da caixa só aparece no fim.' : ''}`)),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => proximo(c) }, c.i + 1 >= NLOTES ? 'Abrir as caixas e ver o resultado' : 'Próximo lote'));
}

function lobby(c) {
  return h('div', { class: 'screen' },
    header('Leilão do Blefe'),
    h('span', { class: 'pill' }, c.online ? 'Leilão online' : c.role === 'host' ? 'Você criou o leilão' : 'Código conferido'),
    c.online && h('div', { class: 'panel center' }, h('h3', null, `Convite enviado para ${par()}`), h('p', { class: 'muted' }, `O leilão começa sozinho quando ${par()} entrar.`), online.selo()),
    h('div', { class: 'codebox' }, h('small', null, c.online ? 'Se o convite não chegar, passe o código' : `Passe para ${par()}`), fmtCode(c.code)),
    !c.online && h('p', { class: 'muted' }, `${par()} toca em "Entrar com código" no Leilão do Blefe, ou em "Tenho um código" no menu, e digita esse código.`),
    c.spice > 0 && h('span', { class: 'pill' }, ico('flame'), 'Lotes ' + NIVEIS[c.spice].toLowerCase() + 's'),
    h('div', { class: 'grow' }),
    h('button', { class: c.online ? 'btn ghost' : 'btn big', onclick: () => { c.fase = 'lance'; save(); repaint(); } }, c.online ? 'Começar sem esperar' : 'Começar'));
}

function fim(c) {
  const eu = pontuacao(c, 'eu'), ele = pontuacao(c, 'par');
  const caixas = c.lotes.filter(l => l.caixa).sort((a, b) => a.caixa - b.caixa);
  const dono = l => { const i = c.lotes.indexOf(l); return c.ganhos[i] === 'eu' ? 'ficou com você' : c.ganhos[i] === 'par' ? `ficou com ${par()}` : 'ninguém levou'; };
  const linha = (rot, a, b) => h('tr', null, h('th', null, rot), h('td', null, a), h('td', null, b));
  return h('div', { class: 'screen' },
    header('Fim do leilão', { back: false }),
    h('h2', { class: 'center' }, c.resultado === 'eu' ? 'Você venceu o leilão!' : c.resultado === 'par' ? `${par()} venceu o leilão!` : 'Empate!'),
    h('div', { class: 'caixas-fim' }, caixas.map(l => h('div', { class: 'lote caixa aberta' },
      h('span', { class: 'kicker' }, `Caixa ${l.caixa} · ${l.caixa === minhaCaixa(c) ? 'você sabia' : par() + ' sabia'}`),
      h('b', null, pontosTxt(l.v)),
      h('p', { class: 'small' }, l.t || 'Vazia!'),
      h('small', { class: 'muted' }, dono(l))))),
    h('table', { class: 'leilao-placar' },
      h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Você'), h('th', null, par()))),
      h('tbody', null,
        linha('Lotes', String(eu.lotes), String(ele.lotes)),
        linha('Moedas ÷ 5', `${eu.moedas} → +${eu.bonus}`, `${ele.moedas} → +${ele.bonus}`),
        linha('Total', String(eu.total), String(ele.total)))),
    eu.total === ele.total && c.resultado !== 'empate' && h('p', { class: 'small muted center' }, 'Empate nos pontos: venceu quem guardou mais moedas.'),
    h('div', { class: 'stack' }, h('span', { class: 'lab' }, 'Seus lotes'),
      lotesDe(c, 'eu').length
        ? h('ul', { class: 'meus-lotes' }, lotesDe(c, 'eu').map(l => h('li', null, h('span', null, l.t || 'Caixa vazia'), h('b', null, String(l.v)))))
        : h('p', { class: 'small muted' }, 'Você não arrematou nenhum lote.')),
    c.vale && valeCard(c.vale),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { S.current = null; save(); go(criar, { ...T, replace: true }); } }, 'Outro leilão'),
    h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(leilaoHome, { root: true, ...T }); } }, 'Menu do leilão'));
}
