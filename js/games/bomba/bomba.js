import { h, ico, fmtTime } from '../../core/util.js';
import { go, goHome, header, dialog, confirmDlg, toast, countdown, stars, codeField, howTo, onCleanup, repaint, back, limparAvisos } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx, vibrate, keepAwake, unlockAudio } from '../../core/sfx.js';
import { readCode, fmtCode } from '../../core/code.js';
import { randomSeed } from '../../core/rng.js';
import { NIVEIS, castigoFor, ensureConsent, refuseText } from '../../core/spice.js';
import { award, valeCard } from '../../core/vales.js';
import { buildBomb, starsFor } from './gen.js';
import { CAMPANHA, MODS, DIFF, cfgFor, trainingValue, ULTIMO_NIVEL, MARCOS } from './levels.js';
import { MODULES, RULES } from './mods/index.js';
import * as online from '../../online/rede.js';
import { anotarResultado } from '../../core/resultado.js';

// Online: a série vai sozinha para o celular do par.
let avisada = null;
let caosAberto = null;
let caosParceiro = null;
export function conviteBomba(cv) {
  if (cv.jogo !== 'caos' || !caosAberto) return false;
  const r = readCode(cv.code);
  if (!r || r.kind !== 'bomba' || r.code === caosAberto) return false;
  caosParceiro = r.code;
  repaint();
  return true;
}

const T = { theme: 'bomba' };
let spiceChoice = null;
const treino = { mod: 'fios', diff: 1, desenho: false, apagao: false };

const spiceNow = () => {
  const m = S.settings.spiceMax;
  if (spiceChoice == null || spiceChoice > m) spiceChoice = m;
  return spiceChoice;
};
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const leaveGuard = () => confirmDlg('Sair da bomba?', 'Se sair agora, a partida termina sem resultado.', 'Sair', 'Ficar');
const stat = (v, l) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, l));

/* ---------- Início do jogo ---------- */
export function bombaHome() {
  const B = S.bomba;
  if (B.stars[15] && B.unlocked < 16) { B.unlocked = 16; B.done = false; save(); }
  const total = Object.values(B.stars).reduce((a, b) => a + b, 0);
  const done = Object.keys(B.stars).length;
  return h('div', { class: 'screen' },
    header('Desarme a Bomba'),
    h('div', { class: 'bomb-hero' },
      ico('bomb'),
      h('h2', null, 'Um segura. O outro lê.'),
      h('p', { class: 'muted' }, 'Quem segura a bomba não vê o manual. Quem lê o manual não vê a bomba. Falem, façam mímica, desenhem, e troquem de papel a cada nível.')),
    h('button', { class: 'btn big', onclick: () => go(holdScreen('campanha'), T) }, ico('bomb'), 'Segurar a bomba'),
    h('button', { class: 'btn ghost big', onclick: () => go(readSerial(), T) }, ico('book'), 'Ler o manual'),
    h('div', { class: 'stat-grid' },
      stat(`${done}/${ULTIMO_NIVEL}`, 'níveis da campanha'), stat(`${total}★`, 'estrelas'),
      stat(B.infBest, 'recorde no Infinito'), stat(B.defused, 'bombas desarmadas')),
    h('button', { class: 'link-btn', onclick: () => go(howToBomba, T) }, 'Como jogar'));
}

const howToBomba = howTo('Como jogar', [
  'Um segura a bomba e o outro lê o manual. Quem tem a bomba não vê o manual, e quem tem o manual não vê a bomba.',
  'Quem segura a bomba escolhe o nível e lê em voz alta o número de série. Quem lê o manual toca em "Ler o manual" e digita a série.',
  'Toquem em ARMAR. Cada módulo diz como vocês podem se comunicar: às vezes os dois falam, às vezes um só faz mímica ou só desenha.',
  'Cada erro acende uma luz vermelha e tira 15 segundos. Na terceira luz, ou se o tempo acabar, a bomba explode e quem segurava paga um castigo.',
  'Desarmaram? Troquem de papel e sigam para o próximo nível. Nos níveis 13 a 15 e no 20 (Modo Caos), os dois seguram uma bomba ao mesmo tempo.',
  'Do 16 ao 20 chegam Cores Mentirosas e Coração. No Coração, quem lê o manual só pode bater palmas.',
  'No Apagão a tela fica escura: arraste o dedo para iluminar a bomba como uma lanterna.'
]);

/* ---------- Escolher a bomba ---------- */
function spiceRow() {
  const max = S.settings.spiceMax;
  if (max === 0) return h('p', { class: 'small muted' }, 'Castigos leves. Para castigos picantes, ligue o Modo Apimentado em Ajustes.');
  const cur = spiceNow();
  const nomes = ['Leves', 'Picantes', 'Quentes'];
  return h('div', { class: 'field' },
    h('span', { class: 'lab' }, 'Castigos de quem deixar explodir'),
    h('div', { class: 'chips' }, nomes.slice(0, max + 1).map((n, i) =>
      h('button', { class: 'chip', 'aria-pressed': String(i === cur), onclick: () => { spiceChoice = i; repaint(); } }, n))));
}

function holdScreen(tab) {
  let t = tab;
  return () => {
    const body = h('div', { class: 'stack' });
    const tabs = [['campanha', 'Campanha'], ['infinito', 'Infinito'], ['treino', 'Treino']];
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Modo' }, tabs.map(([k, l]) =>
      h('button', { 'aria-pressed': String(k === t), 'data-k': k, onclick: () => { t = k; [...seg.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === t))); draw(); } }, l)));
    const draw = () => body.replaceChildren(t === 'campanha' ? campanhaTab() : t === 'infinito' ? infinitoTab() : treinoTab());
    draw();
    return h('div', { class: 'screen' }, header('Segurar a bomba'), spiceRow(), seg, body);
  };
}

function campanhaTab() {
  const B = S.bomba;
  const grid = h('div', { class: 'levels' });
  for (let L = 1; L <= ULTIMO_NIVEL; L++) {
    const locked = L > B.unlocked;
    const st = B.stars[L] || 0;
    grid.append(h('button', {
      class: 'lvl' + (locked ? ' locked' : '') + (!locked && !st && L === B.unlocked ? ' next' : ''),
      'aria-label': `Nível ${L}${locked ? ', trancado' : ''}`,
      onclick: () => (locked ? unlockAsk(L) : startHold({ type: 0, value: L }))
    }, h('b', null, L), CAMPANHA[L].caos && h('small', null, 'CAOS'), CAMPANHA[L].apagao && !CAMPANHA[L].caos && h('small', null, 'APAGÃO'), locked ? ico('lock') : stars(st)));
  }
  return h('div', { class: 'stack' },
    h('p', { class: 'small muted' }, 'Os níveis 1 a 6 apresentam um módulo de cada vez. Do 7 em diante eles se misturam. Do 13 ao 15 é Modo Caos: os dois seguram uma bomba. Do 16 ao 20 entram Cores Mentirosas e Coração, e o 20 também é Caos.'),
    grid);
}

async function unlockAsk(L) {
  const ok = await confirmDlg('Nível trancado neste celular', `Se vocês já passaram do nível ${L - 1} jogando no outro celular, pode liberar aqui.`, 'Liberar', 'Cancelar');
  if (ok) { S.bomba.unlocked = L; save(); repaint(); }
}

function infinitoTab() {
  return h('div', { class: 'stack' },
    h('div', { class: 'panel' },
      h('h3', null, 'Modo Infinito'),
      h('p', { class: 'muted' }, 'Bombas uma atrás da outra, com minijogos sorteados e cada vez mais difíceis. A partir da 10ª podem vir Apagão e Modo Caos. A corrida acaba na primeira explosão.'),
      h('p', null, `Recorde neste celular: `, h('b', null, plural(S.bomba.infBest, 'bomba', 'bombas')))),
    h('button', { class: 'btn big', onclick: () => startHold({ type: 1, value: 1 }) }, ico('infinity'), 'Começar a corrida'));
}

function treinoTab() {
  const chip = (on, label, fn) => h('button', { class: 'chip', 'aria-pressed': String(on), onclick: () => { fn(); repaint(); } }, label);
  return h('div', { class: 'stack' },
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Minijogo'),
      h('div', { class: 'chips' }, MODS.map(m => chip(treino.mod === m, MODULES[m].meta.name, () => { treino.mod = m; })))),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Dificuldade'),
      h('div', { class: 'chips' }, [1, 2, 3].map(d => chip(treino.diff === d, DIFF[d], () => { treino.diff = d; })))),
    treino.mod === 'senha' && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Seu par vai'),
      h('div', { class: 'chips' }, chip(!treino.desenho, 'Fazer mímica', () => { treino.desenho = false; }), chip(treino.desenho, 'Desenhar', () => { treino.desenho = true; }))),
    h('div', { class: 'chips' }, chip(treino.apagao, 'Com Apagão', () => { treino.apagao = !treino.apagao; })),
    h('p', { class: 'small muted' }, 'Treino não conta estrelas. A bomba tem 4 minutos.'),
    h('button', { class: 'btn big', onclick: () => startHold({ type: 2, value: trainingValue(treino.mod, treino.diff), variant: (treino.apagao ? 1 : 0) | (treino.desenho ? 2 : 0) }) }, 'Treinar'));
}

function startHold(pp, opts = {}) {
  caosParceiro = null;
  const p = { type: pp.type, value: pp.value, spice: pp.spice ?? spiceNow(), variant: pp.variant || 0, seed: randomSeed(14) };
  const cfg = cfgFor(p);
  if (cfg.caos) go(caosSetup(p, null), { ...opts, ...T });
  else go(preArm(p), { ...opts, ...T });
}

/* ---------- Antes de armar ---------- */
function preArm(p) {
  return () => {
    const b = buildBomb(p);
    const emRede = online.ativo();
    if (emRede && avisada !== b.serial) { avisada = b.serial; online.convidar('bomba', b.serial); }
    return h('div', { class: 'screen' },
      header('Segure a bomba'),
      h('span', { class: 'pill' }, ico('bomb'), b.label),
      h('div', { class: 'codebox' }, h('small', null, 'Número de série'), fmtCode(b.serial)),
      h('p', { class: 'center muted' }, `${plural(b.mods.length, 'módulo', 'módulos')} · ${fmtTime(b.cfg.t)}${b.cfg.apagao ? ' · Apagão' : ''} · castigos ${NIVEIS[p.spice] === 'Desligado' ? 'leves' : NIVEIS[p.spice].toLowerCase() + 's'}`),
      emRede && h('div', { class: 'panel center' }, h('b', null, `O manual vai abrir no celular de ${par()}`), h('span', { class: 'small muted' }, 'Pelo modo online. Se não abrir, use a série.'), online.selo()),
      h('ol', { class: 'howto' },
        h('li', null, h('p', null, `${par()} abre o Desarme a Bomba, toca em "Ler o manual" e digita esta série.`)),
        h('li', null, h('p', null, `Quando o manual abrir no celular de ${par()}, toque em ARMAR. O tempo começa depois da contagem.`))),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: async () => { unlockAudio(); await countdown(3); go(activeScreen(b), { replace: true, ...T, guard: leaveGuard }); } }, 'ARMAR'),
      h('button', { class: 'link-btn', onclick: () => startHold(p, { replace: true }) }, 'Gerar outra série'));
  };
}

/* ---------- A bomba rodando ---------- */
function mountBomb(b, onEnd) {
  const st = { strikes: 0, solved: b.mods.map(() => false), running: false, over: false, endAt: 0, stops: [] };
  const timerEl = h('div', { class: 'timer', role: 'timer', 'aria-label': 'Tempo restante' }, fmtTime(b.cfg.t));
  const lights = h('div', { class: 'strikes', 'aria-label': 'Erros' }, [0, 1, 2].map(() => h('i')));
  const head = h('div', { class: 'bomb-head' },
    h('div', { class: 'serial' }, h('small', null, 'Série'), fmtCode(b.serial)), timerEl, lights);
  const flashTimer = () => { timerEl.classList.add('hit'); setTimeout(() => timerEl.classList.remove('hit'), 260); };

  const end = (ok, reason) => {
    if (st.over) return;
    st.over = true;
    const rem = Math.max(0, (st.endAt - performance.now()) / 1000);
    stop();
    onEnd({ ok, reason, strikes: st.strikes, rem, frac: rem / b.cfg.t });
  };
  const strike = (msg, card) => {
    if (!st.running) return;
    st.strikes++;
    if (lights.children[st.strikes - 1]) lights.children[st.strikes - 1].classList.add('on');
    sfx.strike(); vibrate(220);
    st.endAt -= 15000;
    flashTimer();
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    if (st.strikes >= 3) end(false, 'Três erros');
    else toast(`${msg}: menos 15 segundos`, 1700);
  };
  const solve = (i, card) => {
    if (!st.running || st.solved[i]) return;
    st.solved[i] = true;
    card.classList.add('solved');
    sfx.good(); vibrate(40);
    if (st.solved.every(Boolean)) end(true);
  };

  const cards = b.mods.map((m, i) => {
    const card = h('section', { class: 'mod' });
    const api = {
      alive: () => st.running && !st.solved[i],
      tap: () => sfx.click(),
      strike: msg => strike(msg, card),
      solve: () => solve(i, card),
      penalty: s => { if (!st.running) return; st.endAt -= s * 1000; flashTimer(); sfx.wrong(); vibrate(80); },
      explode: msg => { if (st.running) end(false, msg); },
      onStop: f => st.stops.push(f)
    };
    const R = RULES[m.rule];
    card.append(
      h('header', null, h('i', { class: 'led' }), h('h3', null, MODULES[m.type].meta.name)),
      h('span', { class: 'rule ' + R.cls }, ico(R.icon), R.text),
      h('div', { class: 'mod-body' }, MODULES[m.type].bomb({ params: m.params, diff: m.diff, api })));
    return card;
  });

  let iv = null, lastTick = null;
  const loop = () => {
    if (!st.running) return;
    const rem = (st.endAt - performance.now()) / 1000;
    if (rem <= 0) { timerEl.textContent = '0:00'; end(false, 'O tempo acabou'); return; }
    timerEl.textContent = fmtTime(rem);
    timerEl.classList.toggle('low', rem < 30);
    const q = rem < 10 ? Math.ceil(rem * 4) : rem < 30 ? Math.ceil(rem * 2) : Math.ceil(rem);
    if (q !== lastTick) { lastTick = q; sfx.tick(rem < 10); }
  };
  const arm = () => {
    if (st.running || st.over) return;
    st.running = true;
    st.endAt = performance.now() + b.cfg.t * 1000;
    iv = setInterval(loop, 50);
    keepAwake(true);
  };
  function stop() {
    st.running = false;
    clearInterval(iv);
    for (const f of st.stops) { try { f(); } catch (e) { /* ignora */ } }
    st.stops = [];
    keepAwake(false);
  }
  return { head, cards, arm, stop };
}

function setupApagao() {
  const ov = h('div', { class: 'apagao', 'aria-hidden': 'true' });
  document.body.append(ov);
  const mv = e => { ov.style.setProperty('--x', e.clientX + 'px'); ov.style.setProperty('--y', e.clientY + 'px'); };
  window.addEventListener('pointerdown', mv, true);
  window.addEventListener('pointermove', mv, true);
  onCleanup(() => {
    ov.remove();
    window.removeEventListener('pointerdown', mv, true);
    window.removeEventListener('pointermove', mv, true);
  });
  return ov;
}

function boomFx() {
  sfx.boom(); vibrate([120, 60, 420]);
  const f = h('div', { class: 'flash' });
  document.body.append(f);
  setTimeout(() => f.remove(), 750);
  const app = document.getElementById('app');
  app.classList.add('boom-shake');
  setTimeout(() => app.classList.remove('boom-shake'), 1000);
}

function activeScreen(b) {
  return () => {
    const runner = mountBomb(b, r => finish(b, r));
    onCleanup(() => runner.stop());
    if (b.cfg.apagao) setupApagao();
    setTimeout(runner.arm, 0);
    return h('div', { class: 'screen' },
      runner.head,
      b.cfg.apagao && h('span', { class: 'pill' }, 'Apagão: arraste o dedo para iluminar'),
      h('div', { class: 'mods' }, runner.cards));
  };
}


function finish(b, r) {
  limparAvisos();
  if (r.ok) { sfx.win(); vibrate([40, 40, 40]); } else boomFx();
  const st = r.ok ? starsFor(r.strikes, r.frac) : 0;
  const vale = record(b.p, r.ok, st);
  setTimeout(() => go(r.ok ? winScreen(b, r, st, vale) : boomScreen(b, r, vale), { replace: true, ...T }), r.ok ? 350 : 950);
}

/* ---------- Registro e prêmios ---------- */
function record(p, ok, st) {
  const B = S.bomba;
  if (p.type === 2) return null;
  anotarResultado('bomba', { venceu: ok, estrelas: ok ? st || 1 : 0, tipo: p.type });
  let vale = null;
  if (ok) B.defused++; else B.exploded++;
  if (p.type === 0 && ok) {
    B.stars[p.value] = Math.max(B.stars[p.value] || 0, st || 1);
    B.unlocked = Math.max(B.unlocked, Math.min(ULTIMO_NIVEL, p.value + 1));
    if (p.value === ULTIMO_NIVEL) B.done = true;
    if (MARCOS.includes(p.value)) vale = award('couple', 'bomba-' + p.value, p.spice);
  }
  if (p.type === 1) {
    const got = ok ? p.value : p.value - 1;
    if (got > B.infBest) B.infBest = got;
    const marco = Math.floor(got / 5) * 5;
    if (marco >= 5) vale = award('couple', 'infinito-' + marco, p.spice);
  }
  save();
  return vale;
}

/* ---------- Resultado de quem segurou a bomba ---------- */
function winScreen(b, r, st, vale) {
  return () => {
    const p = b.p;
    const actions = [];
    if (p.type === 0 && p.value < ULTIMO_NIVEL) {
      actions.push(h('button', { class: 'btn big', onclick: () => go(readSerial(`Nível ${p.value + 1}`), { replace: true, ...T }) }, ico('swap'), 'Trocar: agora eu leio o manual'));
    } else if (p.type === 1) {
      actions.push(h('button', { class: 'btn big', onclick: () => go(readSerial(`Bomba ${p.value + 1}`), { replace: true, ...T }) }, ico('swap'), `Trocar: eu leio o manual da bomba ${p.value + 1}`));
    } else if (p.type === 2) {
      actions.push(h('button', { class: 'btn big', onclick: () => startHold({ ...p }, { replace: true }) }, 'Treinar de novo'));
    }
    actions.push(h('button', { class: 'btn ghost', onclick: () => go(bombaHome, { root: true, ...T }) }, 'Menu da bomba'));
    return h('div', { class: 'screen' },
      header(b.label, { back: false }),
      h('div', { class: 'result win' },
        h('h2', null, 'Desarmada!'),
        p.type !== 2 && stars(st, 3, 'big'),
        h('p', { class: 'muted' }, `Sobraram ${fmtTime(r.rem)} · ${plural(r.strikes, 'erro', 'erros')}`),
        p.type === 0 && p.value === ULTIMO_NIVEL && h('p', null, 'Campanha completa! Agora é tentar o recorde no Modo Infinito.'),
        p.type === 1 && h('p', null, `${plural(p.value, 'bomba desarmada', 'bombas desarmadas')} nesta corrida.`)),
      vale && valeCard(vale),
      p.type !== 2 && h('p', { class: 'small muted center' }, `No celular de ${par()}, marquem ${plural(st, 'estrela', 'estrelas')} no fim do manual.`),
      h('div', { class: 'grow' }),
      actions);
  };
}

function boomScreen(b, r, vale) {
  return () => {
    const p = b.p;
    const actions = [];
    if (p.type === 1) {
      actions.push(h('button', { class: 'btn big', onclick: () => startHold({ type: 1, value: 1 }, { replace: true }) }, ico('infinity'), 'Nova corrida'));
    } else {
      actions.push(h('button', { class: 'btn big', onclick: () => startHold({ type: p.type, value: p.value, variant: p.variant }, { replace: true }) }, 'Tentar de novo (bomba nova)'));
      actions.push(h('button', { class: 'btn soft', onclick: () => go(readSerial(), { replace: true, ...T }) }, ico('swap'), 'Trocar: eu leio o manual'));
    }
    actions.push(h('button', { class: 'btn ghost', onclick: () => go(bombaHome, { root: true, ...T }) }, 'Menu da bomba'));
    return h('div', { class: 'screen' },
      header(b.label, { back: false }),
      h('div', { class: 'result lose' },
        h('h2', null, 'Boom!'),
        h('p', { class: 'muted' }, r.reason + '.'),
        p.type === 1 && h('p', null, `Fim da corrida: ${plural(p.value - 1, 'bomba desarmada', 'bombas desarmadas')}. Recorde: ${S.bomba.infBest}.`)),
      castigoBox(me(), b.serial, p.spice, `O mesmo castigo aparece no celular de ${par()}.`),
      vale && valeCard(vale),
      h('div', { class: 'grow' }),
      actions);
  };
}

function castigoBox(quem, serial, spice, nota) {
  const box = h('div', { class: 'castigo' },
    h('b', null, `Castigo para ${quem}`),
    h('p', null, castigoFor(serial, spice)),
    nota && h('span', { class: 'small muted' }, nota),
    h('button', { class: 'link-btn', style: 'align-self:flex-start', onclick: () => {
      box.replaceChildren(h('b', null, 'Castigo pulado'), h('p', { class: 'muted' }, 'Sem problema. Fica para a próxima.'));
    } }, 'Pular este castigo'));
  return box;
}

/* ---------- Ler o manual ---------- */
function readSerial(hint) {
  return () => {
    let code = '';
    const err = h('p', { class: 'err', 'aria-live': 'polite' });
    const btn = h('button', { class: 'btn big', disabled: true }, ico('book'), 'Abrir o manual');
    const field = codeField('serial', '', c => { code = c; btn.disabled = c.length !== 7; err.textContent = ''; });
    const open = () => openFromCode(code, err);
    btn.addEventListener('click', open);
    field.addEventListener('keydown', e => { if (e.key === 'Enter' && code.length === 7) open(); });
    setTimeout(() => field.focus(), 60);
    return h('div', { class: 'screen' },
      header('Ler o manual'),
      hint && h('span', { class: 'pill' }, 'Próxima: ' + hint),
      h('p', null, `Peça para ${par()} ler o número de série da bomba.`),
      h('div', { class: 'field' }, h('label', { for: 'serial' }, 'Número de série'), field),
      err,
      h('div', { class: 'grow' }),
      btn);
  };
}

async function openFromCode(code, err) {
  const p = readCode(code);
  if (!p) { err.textContent = 'Série inválida. Confiram letra por letra.'; return; }
  if (p.kind !== 'bomba') { err.textContent = 'Esse código não é de bomba. Use "Tenho um código" no menu principal.'; return; }
  await openManual(p, { replace: true });
}

export async function openManual(p, opts = {}) {
  const cfg = cfgFor(p);
  if (!cfg) { toast('Série inválida'); return; }
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  if (cfg.caos) {
    const mine = { type: p.type, value: p.value, spice: p.spice, variant: 0, seed: randomSeed(14) };
    go(caosSetup(mine, p.code), { ...opts, ...T });
    return;
  }
  go(manualScreen(buildBomb(p)), { ...opts, ...T });
}

function manualPages(b) {
  return b.mods.map((m, i) => {
    const R = RULES[m.rule];
    return h('section', { class: 'page' },
      h('header', null, h('h3', null, `${i + 1}. ${MODULES[m.type].meta.name}`), h('span', { class: 'rule ' + R.cls }, ico(R.icon), R.text)),
      MODULES[m.type].manual({ params: m.params, diff: m.diff, serial: b.serial }));
  });
}

function manualScreen(b) {
  return () => {
    const training = b.p.type === 2;
    const bar = h('div', { class: 'result-bar' },
      h('p', { class: 'small muted center' }, training ? 'Quando a bomba acabar:' : 'Quando a bomba acabar, marquem quantas estrelas ela deu:'),
      training
        ? h('div', { class: 'row' }, h('button', { class: 'btn good', onclick: () => manualDone(b, true, 0) }, 'Desarmada'), h('button', { class: 'btn bad', onclick: () => manualDone(b, false, 0) }, 'Explodiu'))
        : h('div', { class: 'row' }, [1, 2, 3].map(s => h('button', { class: 'btn good', 'aria-label': `Desarmada com ${s} estrelas`, onclick: () => manualDone(b, true, s) }, '★'.repeat(s)))),
      !training && h('button', { class: 'btn bad', onclick: () => manualDone(b, false, 0) }, 'Explodiu'));
    return h('div', { class: 'screen' },
      header('Manual da bomba'),
      h('div', { class: 'man-head' },
        h('small', null, 'Número de série'),
        h('span', { class: 'serial' }, fmtCode(b.serial)),
        h('small', null, `${b.label} · ${plural(b.mods.length, 'módulo', 'módulos')} · ${fmtTime(b.cfg.t)}${b.cfg.apagao ? ' · Apagão' : ''}`)),
      h('p', { class: 'small muted' }, 'Confira se a série é igual à da bomba. Os módulos estão na mesma ordem da bomba.'),
      manualPages(b),
      bar);
  };
}

function manualDone(b, ok, st) {
  const vale = record(b.p, ok, st);
  if (ok) { sfx.win(); } else { sfx.strike(); }
  go(afterManual(b, ok, vale), { replace: true, ...T });
}

function afterManual(b, ok, vale) {
  return () => {
    const p = b.p;
    const actions = [];
    let title, text;
    if (ok) {
      title = 'Desarmada!';
      if (p.type === 0 && p.value < ULTIMO_NIVEL) {
        text = 'Agora é sua vez de segurar a bomba.';
        actions.push(h('button', { class: 'btn big', onclick: () => startHold({ type: 0, value: p.value + 1 }, { replace: true }) }, ico('bomb'), `Segurar a bomba do nível ${p.value + 1}`));
      } else if (p.type === 0) {
        text = 'Campanha completa! Agora é tentar o recorde no Modo Infinito.';
      } else if (p.type === 1) {
        text = `${plural(p.value, 'bomba desarmada', 'bombas desarmadas')}. Sua vez de segurar a próxima.`;
        actions.push(h('button', { class: 'btn big', onclick: () => startHold({ type: 1, value: p.value + 1 }, { replace: true }) }, ico('bomb'), `Segurar a bomba ${p.value + 1}`));
      } else {
        text = 'Treino concluído.';
        actions.push(h('button', { class: 'btn big', onclick: () => go(holdScreen('treino'), { replace: true, ...T }) }, 'Agora eu seguro uma bomba de treino'));
      }
    } else {
      title = 'Boom!';
      if (p.type === 1) {
        text = `Fim da corrida: ${plural(p.value - 1, 'bomba desarmada', 'bombas desarmadas')}. Recorde: ${S.bomba.infBest}.`;
      } else {
        actions.push(h('button', { class: 'btn big', onclick: () => go(readSerial(), { replace: true, ...T }) }, ico('book'), 'Ler o manual da bomba nova'));
        actions.push(h('button', { class: 'btn soft', onclick: () => startHold({ type: p.type, value: p.value, variant: p.variant }, { replace: true }) }, ico('swap'), 'Trocar: eu seguro a bomba'));
      }
    }
    actions.push(h('button', { class: 'btn ghost', onclick: () => go(bombaHome, { root: true, ...T }) }, 'Menu da bomba'));
    return h('div', { class: 'screen' },
      header(b.label, { back: false }),
      h('div', { class: 'result ' + (ok ? 'win' : 'lose') }, h('h2', null, title), text && h('p', null, text)),
      !ok && castigoBox(par(), b.serial, p.spice, `Leia em voz alta para ${par()}.`),
      vale && valeCard(vale),
      h('div', { class: 'grow' }),
      actions);
  };
}

/* ---------- Modo Caos: as duas bombas ao mesmo tempo ---------- */
function caosSetup(myP, partnerCode) {
  return () => {
    const mine = buildBomb(myP);
    caosAberto = mine.serial;
    onCleanup(() => { caosAberto = null; });
    if (online.ativo() && avisada !== mine.serial) { avisada = mine.serial; online.convidar('caos', mine.serial); }
    let pc = partnerCode || caosParceiro || '';
    const err = h('p', { class: 'err', 'aria-live': 'polite' });
    const btn = h('button', { class: 'btn big' }, 'ARMAR juntos');
    const check = () => {
      let q = null;
      if (pc.length === 7) {
        const r = readCode(pc);
        if (!r || r.kind !== 'bomba') err.textContent = 'Série inválida.';
        else if (r.type !== myP.type || r.value !== myP.value) err.textContent = 'Essa série é de outro nível. Confiram se os dois escolheram o mesmo.';
        else if (r.code === mine.serial) err.textContent = `Essa é a sua série. Digite a de ${par()}.`;
        else { err.textContent = ''; q = r; }
      } else err.textContent = '';
      btn.disabled = !q;
      return q;
    };
    const field = codeField('pserial', pc, c => { pc = c; check(); });
    btn.addEventListener('click', async () => {
      const q = check();
      if (!q) return;
      if (!(await ensureConsent(q.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(q.spice) }); return; }
      unlockAudio();
      await countdown(3);
      go(caosActive(mine, buildBomb(q)), { replace: true, ...T, guard: leaveGuard });
    });
    check();
    return h('div', { class: 'screen' },
      header('Modo Caos'),
      h('span', { class: 'pill' }, ico('bomb'), mine.label),
      h('p', null, 'Os dois seguram uma bomba ao mesmo tempo, e cada um lê o manual da bomba do outro.'),
      h('div', { class: 'codebox' }, h('small', null, `Sua série: leia para ${par()}`), fmtCode(mine.serial)),
      h('div', { class: 'field' }, h('label', { for: 'pserial' }, `Série da bomba de ${par()}`), field),
      err,
      h('p', { class: 'small muted' }, 'Quando cada um tiver digitado a série do outro, contem até três e toquem em ARMAR juntos.'),
      h('div', { class: 'grow' }),
      btn);
  };
}

function caosActive(mine, theirs) {
  return () => {
    const runner = mountBomb(mine, r => {
      limparAvisos();
      if (r.ok) { sfx.win(); vibrate([40, 40, 40]); } else boomFx();
      setTimeout(() => go(caosEnd(mine, theirs, r), { replace: true, ...T }), r.ok ? 350 : 950);
    });
    onCleanup(() => runner.stop());
    const ov = mine.cfg.apagao ? setupApagao() : null;
    const bombView = h('div', { class: 'mods' }, runner.cards);
    const manView = h('div', { class: 'stack', hidden: true },
      h('div', { class: 'man-head' }, h('small', null, `Manual da bomba de ${par()}`), h('span', { class: 'serial' }, fmtCode(theirs.serial))),
      manualPages(theirs));
    const tA = h('button', { 'aria-pressed': 'true' }, 'Minha bomba');
    const tB = h('button', { 'aria-pressed': 'false' }, `Manual de ${par()}`);
    const sel = k => {
      tA.setAttribute('aria-pressed', String(k === 0));
      tB.setAttribute('aria-pressed', String(k === 1));
      bombView.hidden = k !== 0;
      manView.hidden = k !== 1;
      if (ov) ov.hidden = k !== 0;
    };
    tA.addEventListener('click', () => sel(0));
    tB.addEventListener('click', () => sel(1));
    setTimeout(runner.arm, 0);
    return h('div', { class: 'screen' }, runner.head, h('div', { class: 'tabs2' }, tA, tB), bombView, manView);
  };
}

function caosEnd(mine, theirs, r) {
  let state = r.ok ? 'ask' : 'mine-boom';
  let vale = r.ok ? null : record(mine.p, false, 0);
  const st = r.ok ? starsFor(r.strikes, r.frac) : 0;
  return () => {
    const p = mine.p;
    const decide = ok => {
      vale = record(p, ok, st);
      state = ok ? 'pass' : 'their-boom';
      if (ok) sfx.win(); else sfx.strike();
      repaint();
    };
    const next = [];
    if (state === 'pass') {
      if (p.type === 0 && p.value < ULTIMO_NIVEL) {
        next.push(h('button', { class: 'btn big', onclick: () => startHold({ type: 0, value: p.value + 1 }, { replace: true }) }, ico('bomb'), `Nível ${p.value + 1}: eu seguro a bomba`));
        next.push(h('button', { class: 'btn soft', onclick: () => go(readSerial(`Nível ${p.value + 1}`), { replace: true, ...T }) }, ico('book'), `Nível ${p.value + 1}: eu leio o manual`));
      } else if (p.type === 1) {
        next.push(h('button', { class: 'btn big', onclick: () => startHold({ type: 1, value: p.value + 1 }, { replace: true }) }, ico('bomb'), `Bomba ${p.value + 1}: eu seguro`));
        next.push(h('button', { class: 'btn soft', onclick: () => go(readSerial(`Bomba ${p.value + 1}`), { replace: true, ...T }) }, ico('book'), `Bomba ${p.value + 1}: eu leio o manual`));
      }
    } else if (state !== 'ask') {
      if (p.type === 1) next.push(h('button', { class: 'btn big', onclick: () => startHold({ type: 1, value: 1 }, { replace: true }) }, ico('infinity'), 'Nova corrida'));
      else next.push(h('button', { class: 'btn big', onclick: () => startHold({ type: p.type, value: p.value }, { replace: true }) }, 'Tentar de novo no Modo Caos'));
    }
    if (state !== 'ask') next.push(h('button', { class: 'btn ghost', onclick: () => go(bombaHome, { root: true, ...T }) }, 'Menu da bomba'));
    return h('div', { class: 'screen' },
      header(mine.label, { back: false }),
      state === 'ask' && h('div', { class: 'result win' },
        h('h2', null, 'Sua bomba: ok!'), stars(st, 3, 'big'),
        h('p', null, `E a bomba de ${par()}?`)),
      state === 'ask' && h('div', { class: 'row' },
        h('button', { class: 'btn good', onclick: () => decide(true) }, 'Também desarmou'),
        h('button', { class: 'btn bad', onclick: () => decide(false) }, 'Explodiu')),
      state === 'pass' && h('div', { class: 'result win' }, h('h2', null, 'As duas desarmadas!'), stars(st, 3, 'big'),
        p.type === 0 && p.value === ULTIMO_NIVEL && h('p', null, 'Campanha completa! Agora é tentar o recorde no Modo Infinito.')),
      state === 'mine-boom' && h('div', { class: 'result lose' }, h('h2', null, 'Boom!'), h('p', { class: 'muted' }, r.reason + '.')),
      state === 'mine-boom' && castigoBox(me(), mine.serial, p.spice, `O mesmo castigo aparece no celular de ${par()} quando marcar que a sua explodiu.`),
      state === 'their-boom' && h('div', { class: 'result lose' }, h('h2', null, 'Boom!'), h('p', { class: 'muted' }, `A bomba de ${par()} explodiu.`)),
      state === 'their-boom' && castigoBox(par(), theirs.serial, theirs.p.spice, `Leia em voz alta para ${par()}.`),
      p.type === 1 && state !== 'ask' && state !== 'pass' && h('p', { class: 'center' }, `Fim da corrida. Recorde: ${S.bomba.infBest}.`),
      vale && valeCard(vale),
      h('div', { class: 'grow' }),
      next);
  };
}
