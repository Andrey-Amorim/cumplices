// Dupla em Ação: jogos cooperativos em que cada celular mostra uma parte diferente.
// Os dois celulares geram o mesmo conteúdo a partir do código da partida; o modo online só sincroniza os lances.
import { h, ico, fmtTime } from '../../core/util.js';
import { go, header, howTo, repaint, dialog, routes, onCleanup, stars } from '../../core/ui.js';
import { S, save, par } from '../../core/store.js';
import { sfx, vibrate, keepAwake } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME } from '../../core/code.js';
import { randomSeed } from '../../core/rng.js';
import { anotarResultado } from '../../core/resultado.js';
import * as online from '../../online/rede.js';
import { CODIGO } from './codigo2.js';
import { LABIRINTO } from './labirinto.js';
import { COZINHA } from './cozinha.js';

const T = { theme: 'dupla' };
export const JOGOS_DUPLA = [CODIGO, LABIRINTO, COZINHA]; // tipo no código = posição + 1
const MARCA = 128, DUPLA = 64, ONLINE = 256;
const cur = () => (S.current && S.current.game === 'dupla' ? S.current : null);
const jogoDe = c => JOGOS_DUPLA.find(j => j.id === c.tipo);
const st = () => (S.dupla ||= {});
const stJ = id => (st()[id] ||= { j: 0, v: 0, dif: 0 });
let redeSel = true;

/* ---------- Menus ---------- */
export function duplaHome() {
  const c = cur();
  return h('div', { class: 'screen' },
    header('Dupla em Ação'),
    h('div', { class: 'dupla-capa' },
      h('span', { class: 'kicker' }, 'Cooperativo · cada um no seu celular'),
      h('h2', null, 'Cada celular mostra uma parte. Só juntos dá certo.'),
      h('p', null, 'Um cria a partida e passa o código; o outro entra com ele. No modo online, o convite chega sozinho.')),
    c && c.fase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), `Continuar: ${jogoDe(c).nome}`),
    h('div', { class: 'game-list' }, JOGOS_DUPLA.map(J => h('button', { class: 'game', style: '--gc:var(--accent)', onclick: () => go(menuJogo(J), T) },
      h('span', { class: 'gi' }, ico(J.icon)),
      h('span', null, h('h3', null, J.nome), h('p', null, J.desc),
        h('span', { class: 'tags' }, h('span', null, `${stJ(J.id).j} partidas`), stJ(J.id).j > 0 && h('span', null, `${stJ(J.id).v} vitórias`)))))),
    h('button', { class: 'btn ghost', onclick: () => go(routes.codigo('dupla'), T) }, 'Tenho um código'));
}

function menuJogo(J) {
  return () => {
    const s = stJ(J.id);
    const emRede = redeSel && online.ativo();
    return h('div', { class: 'screen' },
      header(J.nome),
      h('div', { class: 'dupla-capa' }, h('span', { class: 'kicker' }, 'Dupla em Ação'), h('h2', null, J.nome), h('p', null, J.desc)),
      h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Dificuldade'),
        h('div', { class: 'chips' }, J.difs.map((t, i) => h('button', { class: 'chip', 'aria-pressed': String(i === s.dif), onclick: () => { s.dif = i; save(); repaint(); } }, t)))),
      h('p', { class: 'small muted' }, J.difDesc[s.dif]),
      online.pareado() && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Como conectar'),
        h('div', { class: 'chips' },
          h('button', { class: 'chip', 'aria-pressed': String(emRede), disabled: !online.ligado(), onclick: () => { redeSel = true; repaint(); } }, 'Online'),
          h('button', { class: 'chip', 'aria-pressed': String(!emRede), onclick: () => { redeSel = false; repaint(); } }, 'Com código, sem internet'))),
      h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Criar a partida como…'),
        h('div', { class: 'stack' }, J.papeis.map((p, i) => h('button', { class: 'opt', onclick: () => criar(J, i, s.dif, emRede) },
          h('span', null, h('b', null, p.nome), h('br'), h('small', { class: 'muted' }, p.desc)))))),
      h('p', { class: 'small muted' }, `${par()} fica com o outro papel ao entrar com o código.`),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn ghost', onclick: () => go(routes.codigo('dupla'), T) }, 'Entrar com código'),
      h('button', { class: 'link-btn', onclick: () => go(howTo('Como jogar ' + J.nome, J.regras), T) }, 'Como jogar'));
  };
}

/* ---------- Criar e entrar ---------- */
function criar(J, papel, dif, emRede) {
  const seed = randomSeed(14);
  const tipo = JOGOS_DUPLA.indexOf(J) + 1;
  const opts = MARCA | DUPLA | (tipo << 3) | (papel & 1) | (emRede ? ONLINE : 0);
  const code = sessionCode({ game: GAME.NOITE, spice: dif, opts, seed });
  iniciar({ code, seed, opts, spice: dif }, 'host');
}

export const ehDupla = p => !!(p && p.kind === 'sessao' && p.game === GAME.NOITE && (p.opts & MARCA) && (p.opts & DUPLA));

export async function joinDupla(p, opts = {}) {
  const J = JOGOS_DUPLA[((p.opts >> 3) & 7) - 1];
  if (!J) { await dialog({ title: 'Código', text: 'Esse código é de um jogo que esta versão do app não conhece. Atualizem o app nos dois celulares.' }); return; }
  iniciar(p, 'guest', opts);
}

function iniciar(p, role, nav = {}) {
  const J = JOGOS_DUPLA[((p.opts >> 3) & 7) - 1];
  const papelHost = p.opts & 1;
  const papel = role === 'host' ? papelHost : 1 - papelHost;
  const emRede = !!(p.opts & ONLINE) && online.ativo();
  S.current = { game: 'dupla', tipo: J.id, code: p.code, seed: p.seed, dif: p.spice, role, papel, online: emRede, fase: 'pronto', parEntrou: false, ...J.novo(p.seed, p.spice, papel) };
  save();
  if (emRede) {
    online.sintonizar(p.code, 'dupla');
    if (role === 'host') online.convidar('dupla', p.code);
    else online.enviar(p.code, 'entrei');
  }
  go(jogo, { ...T, replace: true, ...nav });
}

/* ---------- Rede ---------- */
function api(c) {
  return {
    salvar: save,
    repaint,
    enviar: (t, d = {}) => { if (c.online) online.enviar(c.code, t, d); },
    terminar: res => terminar(c, res)
  };
}
online.registrar('dupla', ev => {
  const c = cur();
  if (!c || !c.online) return;
  if (ev.t === 'entrei') c.parEntrou = true;
  else if (ev.t === 'valendo') { if (c.fase === 'pronto') comecar(c, false); }
  else if (c.fase === 'jogando') jogoDe(c).aoEvento?.(c, ev, api(c));
  save(); repaint();
});

function comecar(c, avisar = true) {
  c.fase = 'jogando';
  c.inicio = Date.now();
  if (c.tempo) c.ate = c.inicio + c.tempo * 1000;
  if (avisar && c.online) online.enviar(c.code, 'valendo');
  sfx.go(); vibrate(80);
  save(); repaint();
}

function terminar(c, res) {
  if (c.fase === 'fim') return;
  c.fase = 'fim';
  c.res = res;
  const s = stJ(c.tipo);
  s.j++; if (res.venceu) s.v++;
  anotarResultado(c.tipo, { venceu: !!res.venceu, estrelas: res.estrelas || 0 });
  if (res.venceu) { sfx.win(); vibrate([40, 40, 40]); } else sfx.wrong();
  save(); repaint();
}

/* ---------- Tela ---------- */
function jogo() {
  const c = cur();
  if (!c) return duplaHome();
  const J = jogoDe(c);
  if (c.online) online.sintonizar(c.code, 'dupla');
  const papel = J.papeis[c.papel].nome;
  if (c.fase === 'pronto') return pronto(c, J, papel);
  if (c.fase === 'fim') return fim(c, J);
  const A = api(c);
  let relogio = null;
  if (J.cronometrado) {
    relogio = h('div', { class: 'rb-relogio' });
    const tick = () => {
      const s = (c.ate - Date.now()) / 1000;
      relogio.textContent = fmtTime(Math.max(0, s));
      relogio.classList.toggle('low', s < 20);
      if (s <= 0 && c.fase === 'jogando' && !c.tempoAcabou) { c.tempoAcabou = true; save(); sfx.alarm(); J.aoTempo(c, A); return; }
      J.tick?.(c, A);
    };
    const iv = setInterval(tick, 250);
    onCleanup(() => clearInterval(iv));
    setTimeout(tick, 0);
    keepAwake(true); onCleanup(() => keepAwake(false));
  }
  return h('div', { class: 'screen dupla-jogo ' + J.id },
    header(J.nome, { right: c.online ? online.selo() : null }),
    h('div', { class: 'rb-topo' }, h('span', { class: 'pill' }, papel), relogio),
    ...J.tela(c, A).filter(Boolean));
}

function pronto(c, J, papel) {
  const host = c.role === 'host';
  return h('div', { class: 'screen' },
    header(J.nome),
    h('div', { class: 'panel center' },
      h('span', { class: 'kicker' }, 'Seu papel'), h('h2', null, papel), h('p', { class: 'muted' }, J.papeis[c.papel].desc + ` · ${J.difs[c.dif]}`)),
    c.online
      ? h('div', { class: 'panel center' },
        h('h3', null, c.parEntrou || !host ? `${par()} está na partida` : `Convite enviado para ${par()}`),
        h('p', { class: 'muted' }, J.cronometrado ? 'Quando um tocar em Valendo, o outro celular começa junto.' : 'Quando um tocar em Começar, o outro celular começa junto.'),
        online.selo())
      : h('p', { class: 'muted' }, host ? `Mostre o código para ${par()}. No outro celular: "Tenho um código", no menu, e digitar.` : 'Vocês estão com o mesmo código. Combinem e comecem juntos.'),
    h('div', { class: 'codebox' }, h('small', null, host ? 'Código da partida' : 'Partida'), fmtCode(c.code)),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => comecar(c) }, J.cronometrado ? 'Valendo!' : 'Começar'),
    !c.online && J.cronometrado && h('p', { class: 'small muted center' }, 'Toquem em Valendo ao mesmo tempo: "um, dois, três, já!".'),
    h('button', { class: 'link-btn', onclick: () => go(howTo('Como jogar ' + J.nome, J.regras), T) }, 'Como jogar'));
}

function fim(c, J) {
  const r = c.res || {};
  return h('div', { class: 'screen' },
    header(J.nome, { back: false }),
    h('div', { class: 'panel center resultado ' + (r.venceu ? 'bom' : 'ruim') },
      h('h2', null, r.titulo || (r.venceu ? 'Conseguiram!' : 'Não foi desta vez')),
      r.venceu ? stars(r.estrelas || 1, 3, 'big') : null,
      h('p', { class: 'muted' }, r.texto || '')),
    J.fim ? J.fim(c) : null,
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { const papel = c.papel, dif = c.dif, rede = c.online && online.ativo(); S.current = null; save(); criar(J, papel, dif, rede); } }, 'Jogar de novo'),
    h('p', { class: 'small muted center' }, 'O jogo novo gera outro código. Para trocar de papel, escolham no menu do jogo.'),
    h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(duplaHome, { ...T, replace: true }); } }, 'Outro jogo'));
}

export { jogo as duplaJogo };
