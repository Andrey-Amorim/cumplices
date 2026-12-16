import { h, ico, norm, fmtTime } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes, toast, onCleanup, codeField } from '../../core/ui.js';
import { S, save, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { sessionCode, fmtCode, GAME, readCode } from '../../core/code.js';
import { Rand, randomSeed } from '../../core/rng.js';
import { ensureConsent, refuseText } from '../../core/spice.js';
import { award, valeCard } from '../../core/vales.js';
import * as online from '../../online/rede.js';
import { PALAVRAS } from './palavras.js';
import { anotarResultado } from '../../core/resultado.js';

const T = { theme: 'duelo' };
export const MAXT = 6;
const N = s => norm(s).replace(/ /g, '').toUpperCase();
const NORMAIS = PALAVRAS.map(N);
export const indice = w => NORMAIS.indexOf(N(w));
const mostrar = i => PALAVRAS[i].toUpperCase();
const NIVEL_VALE = ['Leve', 'Picante', 'Quente'];
const COR_TXT = { v: 'no lugar certo', a: 'em outro lugar', c: 'não tem' };
let redeSel = true;
let nivel = null;
const nivelNow = () => { const m = S.settings.spiceMax; if (nivel == null || nivel > m) nivel = m; return nivel; };
const cur = () => (S.current && S.current.game === 'duelo' ? S.current : null);
const stat = (v, l) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, l));

// Cores de cada letra: v = lugar certo, a = existe em outro lugar, c = não tem.
// Letras repetidas só ficam amarelas enquanto a palavra secreta ainda tiver aquela letra sobrando.
export function cores(chute, alvo) {
  const res = Array(5).fill('c');
  const resto = {};
  for (let i = 0; i < 5; i++) {
    if (chute[i] === alvo[i]) res[i] = 'v';
    else resto[alvo[i]] = (resto[alvo[i]] || 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] !== 'v' && resto[chute[i]]) { res[i] = 'a'; resto[chute[i]]--; }
  }
  return res.join('');
}

// Código: "opts" guarda a posição da palavra na lista, "spice" o nível do Vale
// e o último bit da semente diz se a partida é online.
const codigoDe = (idx, spice, emRede) => sessionCode({ game: GAME.DUELO, spice, opts: idx, seed: (randomSeed(13) << 1) | (emRede ? 1 : 0) });
export const codigoOnline = p => (p.seed & 1) === 1;
const sugestoes = () => new Rand(randomSeed(30)).sample(PALAVRAS.map((_, i) => i), 6);

/* ---------- Menu do jogo ---------- */
export function dueloHome() {
  const c = cur();
  const D = S.duelo;
  return h('div', { class: 'screen' },
    header('Duelo de Palavras'),
    h('div', { class: 'duelo-capa' },
      h('span', { class: 'kicker' }, 'Competitivo · 5 minutos'),
      h('h2', null, 'Cada um esconde uma palavra de 5 letras.'),
      h('p', null, 'Você adivinha a palavra do seu par em até 6 tentativas: verde é a letra no lugar certo, amarelo é a letra em outro lugar. Quem acertar com menos tentativas vence.')),
    c && c.fase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => go(dueloJogo, T) }, ico('play'), 'Continuar o duelo'),
    h('button', { class: 'btn big', onclick: () => novoDuelo() }, 'Começar um duelo'),
    h('button', { class: 'btn ghost big', onclick: () => go(routes.codigo('duelo'), T) }, `Tenho o código de ${par()}`),
    h('div', { class: 'stat-grid' }, stat(D.played, 'duelos'), stat(`${D.won} / ${D.tied}`, 'vitórias / empates')),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Cada um escolhe uma palavra secreta de 5 letras para o outro adivinhar.',
  'Por voz: o app mostra um código para a sua palavra. Cada um digita o código do outro, e a palavra fica escondida no celular. No modo online, isso acontece sozinho.',
  'Você tem 6 tentativas. Verde: letra no lugar certo. Amarelo: a letra existe, mas em outro lugar. Cinza: a letra não está na palavra.',
  'Acentos não contam: AVIAO vale para AVIÃO.',
  'Quem acertar com menos tentativas vence e ganha um Vale. No modo online, se empatar, vence quem foi mais rápido.'
]);

function novoDuelo({ dele = null, deleCode = null, emRede = false, canal = null, spice = null } = {}, nav = {}) {
  S.current = {
    game: 'duelo', fase: 'escolher', online: emRede, code: canal, spice: spice ?? nivelNow(), spiceFixo: spice != null,
    escolha: null, minha: null, minhaCode: null, dele, deleCode, sug: sugestoes(),
    tent: [], atual: '', inicio: null, ms: null, n: null, parN: null, parTent: [], parFim: null, resultado: null, vale: null
  };
  save();
  if (emRede) online.sintonizar(canal, 'duelo');
  go(dueloJogo, { ...T, ...nav });
}

// Guarda o código do par num duelo por voz que já está esperando por ele.
function guardarCodigo(c, p) {
  if (p.code === c.minhaCode) return `Esse é o código da sua palavra. Digite o de ${par()}.`;
  if (p.opts >= PALAVRAS.length) return `Esse código veio de uma versão mais nova do jogo. Atualizem o app nos dois celulares.`;
  if (codigoOnline(p)) return 'Esse código é de um duelo online. Para jogar por voz, cada um começa um duelo e passa o código.';
  c.dele = p.opts; c.deleCode = p.code; c.spice = Math.min(c.spice, p.spice);
  save();
  return null;
}

export async function joinDuelo(p, opts = {}) {
  if (p.opts >= PALAVRAS.length) {
    await dialog({ title: 'Atualizem o app', text: `A palavra de ${par()} veio de uma versão mais nova do Duelo de Palavras. Atualizem o app nos dois celulares.` });
    return;
  }
  const emRede = codigoOnline(p);
  if (emRede && !online.ativo()) {
    await dialog({ title: 'Duelo online', text: `Este duelo foi criado no modo online. Conectem os celulares em Ajustes > Modo online, ou cada um começa um duelo por voz.` });
    return;
  }
  const c = cur();
  if (!emRede && c && c.fase === 'codigos' && c.dele == null) {
    const erro = guardarCodigo(c, p);
    if (erro) { toast(erro, 2600); return; }
    go(dueloJogo, { ...T, ...opts });
    return;
  }
  if (!(await ensureConsent(p.spice))) { await dialog({ title: 'Tudo bem', text: refuseText(p.spice) }); return; }
  novoDuelo({ dele: p.opts, deleCode: p.code, emRede, canal: emRede ? p.code : null, spice: p.spice }, opts);
}

function aoEvento(ev) {
  const c = cur();
  if (!c || !c.online) return;
  if (ev.t === 'palavra') {
    if (c.dele == null && ev.idx < PALAVRAS.length) {
      c.dele = ev.idx;
      if (c.fase === 'esperando') { c.fase = 'jogando'; c.inicio = Date.now(); sfx.go(); vibrate(60); }
    }
  } else if (ev.t === 'tentativa') {
    c.parTent[ev.n - 1] = ev.c;
  } else if (ev.t === 'fim') {
    c.parFim = { n: ev.n, ms: ev.ms };
    if (c.fase === 'fim' && !c.resultado) { decidir(c, ev.n, ev.ms); return; }
  }
  save(); repaint();
}
online.registrar('duelo', aoEvento);

/* ---------- Telas ---------- */
export function dueloJogo() {
  const c = cur();
  if (!c) return dueloHome();
  if (c.online && c.code) online.sintonizar(c.code, 'duelo');
  if (c.fase === 'escolher') return escolher(c);
  if (c.fase === 'codigos') return codigos(c);
  if (c.fase === 'esperando') return esperando(c);
  if (c.fase === 'fim') return fim(c);
  return jogando(c);
}

function escolher(c) {
  const max = S.settings.spiceMax;
  const podeRede = c.dele == null && !c.online && online.pareado();
  const emRede = c.online || (podeRede && redeSel && online.ativo());
  const err = h('p', { class: 'err', 'aria-live': 'polite' });
  const btn = h('button', { class: 'btn big', onclick: () => confirmar(c, emRede) });
  const campo = h('input', {
    id: 'secreta', maxlength: '5', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'done',
    placeholder: 'Ex.: VENTO', value: c.escolha != null && !c.sug.includes(c.escolha) ? mostrar(c.escolha) : ''
  });
  const chips = c.sug.map(i => h('button', {
    class: 'chip', onclick: () => { c.escolha = i; campo.value = ''; err.textContent = ''; save(); marcar(); }
  }, mostrar(i)));
  const marcar = () => {
    chips.forEach((b, k) => b.setAttribute('aria-pressed', String(c.escolha === c.sug[k])));
    btn.disabled = c.escolha == null;
    btn.textContent = c.escolha == null ? 'Escolha uma palavra' : `Esconder ${mostrar(c.escolha)}`;
  };
  campo.addEventListener('input', () => {
    const v = N(campo.value);
    if (!v) { err.textContent = ''; return; }
    const i = indice(v);
    c.escolha = i > -1 ? i : null;
    err.textContent = v.length >= 5 && i < 0 ? 'Essa palavra não está na lista do jogo. Escolha outra.' : '';
    save(); marcar();
  });
  campo.addEventListener('keydown', e => { if (e.key === 'Enter' && c.escolha != null) confirmar(c, emRede); });
  marcar();
  return h('div', { class: 'screen' },
    header('Sua palavra secreta'),
    h('p', null, `Escolha a palavra que ${par()} vai tentar adivinhar. Só você vê.`),
    c.dele != null && !c.online && h('span', { class: 'pill' }, ico('check'), `Palavra de ${par()} guardada`),
    h('div', { class: 'chips duelo-sug' }, chips),
    h('button', { class: 'link-btn', onclick: () => { c.sug = sugestoes(); if (!c.sug.includes(c.escolha)) c.escolha = null; save(); repaint(); } }, 'Outras sugestões'),
    h('div', { class: 'field' }, h('label', { for: 'secreta' }, 'Ou digite uma palavra da lista'), campo), err,
    !c.spiceFixo && max > 0 && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Vale de quem vencer'),
      h('div', { class: 'chips' }, NIVEL_VALE.slice(0, max + 1).map((t, i) =>
        h('button', { class: 'chip', 'aria-pressed': String(i === c.spice), onclick: () => { nivel = i; c.spice = i; save(); repaint(); } }, t)))),
    podeRede && h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Como jogar'),
      h('div', { class: 'chips' },
        h('button', { class: 'chip', 'aria-pressed': String(emRede), disabled: !online.ligado(), onclick: () => { redeSel = true; repaint(); } }, 'Online'),
        h('button', { class: 'chip', 'aria-pressed': String(!emRede), onclick: () => { redeSel = false; repaint(); } }, 'Por voz')),
      h('span', { class: 'hint' }, emRede ? `O convite vai direto para ${par()} e as tentativas aparecem sozinhas.` : 'Cada um passa o código da própria palavra para o outro.')),
    h('div', { class: 'grow' }),
    btn);
}

function confirmar(c, emRede) {
  if (c.escolha == null || c.fase !== 'escolher') return;
  c.minha = c.escolha;
  if (c.online && c.dele != null) {
    // entrou por um duelo online: manda a própria palavra e já começa
    online.enviar(c.code, 'palavra', { idx: c.minha });
    c.fase = 'jogando'; c.inicio = Date.now();
    sfx.go();
  } else if (emRede) {
    c.online = true;
    c.code = codigoDe(c.minha, c.spice, true);
    online.sintonizar(c.code, 'duelo');
    online.convidar('duelo', c.code);
    c.fase = 'esperando';
    sfx.click();
  } else {
    c.minhaCode = codigoDe(c.minha, c.spice, false);
    c.fase = 'codigos';
    sfx.click();
  }
  save(); repaint();
}

function codigos(c) {
  const err = h('p', { class: 'err', 'aria-live': 'polite' });
  let code = '';
  const btn = h('button', { class: 'btn', disabled: true }, 'Guardar a palavra');
  const usar = () => {
    const p = readCode(code);
    if (!p || p.kind !== 'sessao' || p.game !== GAME.DUELO) { err.textContent = 'Esse não é um código do Duelo de Palavras.'; return; }
    const erro = guardarCodigo(c, p);
    if (erro) { err.textContent = erro; return; }
    sfx.good(); repaint();
  };
  const field = codeField('cod-par', '', v => { code = v; btn.disabled = v.length !== 7; err.textContent = ''; });
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && code.length === 7) usar(); });
  btn.addEventListener('click', usar);
  return h('div', { class: 'screen' },
    header('Duelo de Palavras'),
    h('div', { class: 'codebox' }, h('small', null, `Código da sua palavra: passe para ${par()}`), fmtCode(c.minhaCode)),
    c.dele == null
      ? h('div', { class: 'panel' },
        h('h3', null, `Código da palavra de ${par()}`),
        h('p', { class: 'small muted' }, `${par()} toca em "Começar um duelo", escolhe a palavra e te passa o código.`),
        h('div', { class: 'field' }, field), err, btn)
      : h('div', { class: 'panel center' }, ico('check'), h('b', null, `Palavra de ${par()} guardada e escondida.`)),
    h('div', { class: 'grow' }),
    h('p', { class: 'hint center' }, 'Quando os dois tiverem o código do outro, contem 3, 2, 1 e comecem juntos.'),
    h('button', { class: 'btn big', disabled: c.dele == null, onclick: () => { c.fase = 'jogando'; c.inicio = Date.now(); save(); sfx.go(); repaint(); } }, 'Começar o duelo'));
}

function esperando(c) {
  return h('div', { class: 'screen' },
    header('Duelo de Palavras'),
    h('span', { class: 'pill' }, 'Duelo online'),
    h('div', { class: 'panel center' },
      h('h3', null, `Convite enviado para ${par()}`),
      h('p', { class: 'muted' }, `Sua palavra é ${mostrar(c.minha)}. O duelo começa sozinho quando ${par()} esconder uma palavra também.`), online.selo()),
    h('div', { class: 'codebox' }, h('small', null, 'Se o convite não chegar, passe o código'), fmtCode(c.code)));
}

const LINHAS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

function jogando(c) {
  const alvo = NORMAIS[c.dele];
  const estado = {};
  for (const t of c.tent) for (let i = 0; i < 5; i++) {
    const l = t.w[i], v = t.c[i];
    if (v === 'v' || (v === 'a' && estado[l] !== 'v') || (v === 'c' && !estado[l])) estado[l] = v;
  }
  const relogio = h('span', { class: 'duelo-relogio', 'aria-label': 'Tempo' }, fmtTime((Date.now() - c.inicio) / 1000));
  const iv = setInterval(() => { relogio.textContent = fmtTime((Date.now() - c.inicio) / 1000); }, 1000);
  onCleanup(() => clearInterval(iv));
  let ocupado = false;
  const enviar = async () => {
    const w = c.atual;
    if (w.length < 5) { toast('Faltam letras.', 1200); return; }
    if (!NORMAIS.includes(w)) {
      ocupado = true;
      const ok = await dialog({ title: 'Palavra fora da lista', text: `${w} não está na lista do jogo. Essa palavra existe mesmo?`, buttons: [{ label: 'Corrigir', value: false, cls: 'ghost' }, { label: 'Existe, vale', value: true }] });
      ocupado = false;
      if (!ok || c.fase !== 'jogando' || c.atual !== w) return;
    }
    const cc = cores(w, alvo);
    c.tent.push({ w, c: cc });
    c.atual = '';
    if (c.online) online.enviar(c.code, 'tentativa', { n: c.tent.length, c: cc });
    if (cc === 'vvvvv' || c.tent.length >= MAXT) terminar(c, cc === 'vvvvv');
    else { sfx.click(); save(); repaint(); }
  };
  const tecla = k => {
    if (c.fase !== 'jogando' || ocupado) return;
    if (k === 'ENTER') { enviar(); return; }
    if (k === 'APAGAR') c.atual = c.atual.slice(0, -1);
    else if (/^[A-Z]$/.test(k) && c.atual.length < 5) c.atual += k;
    else return;
    save(); repaint();
  };
  const fisico = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.dlg')) return;
    if (e.key === 'Enter') { e.preventDefault(); tecla('ENTER'); }
    else if (e.key === 'Backspace') { e.preventDefault(); tecla('APAGAR'); }
    else if (e.key.length === 1) { const k = N(e.key); if (/^[A-Z]$/.test(k)) tecla(k); }
  };
  document.addEventListener('keydown', fisico);
  onCleanup(() => document.removeEventListener('keydown', fisico));
  const linhas = [];
  for (let r = 0; r < MAXT; r++) {
    const t = c.tent[r];
    const w = t ? t.w : r === c.tent.length ? c.atual : '';
    linhas.push(h('div', { class: 'duelo-linha' + (r === c.tent.length ? ' atual' : ''), role: 'row' },
      Array.from({ length: 5 }, (_, i) => h('span', {
        class: 'letra ' + (t ? t.c[i] : w[i] ? 'cheia' : ''), role: 'gridcell',
        'aria-label': t ? `${w[i]}, ${COR_TXT[t.c[i]]}` : w[i] || 'vazio'
      }, w[i] || ''))));
  }
  return h('div', { class: 'screen duelo-tela' },
    header('Duelo de Palavras'),
    h('div', { class: 'duelo-topo' }, h('span', null, `Palavra de ${par()}`), c.online && online.selo(), relogio),
    h('div', { class: 'duelo-grade', role: 'grid', 'aria-label': 'Suas tentativas' }, linhas),
    c.online && h('div', { class: 'duelo-par' }, h('small', null, `${par()}:`),
      c.parTent.filter(Boolean).length
        ? c.parTent.filter(Boolean).map(cc => h('span', { class: 'mini', 'aria-hidden': 'true' }, [...cc].map(x => h('i', { class: x }))))
        : h('small', { class: 'muted' }, 'ainda sem tentativas'),
      c.parFim && h('small', { class: 'pronto' }, c.parFim.n <= MAXT ? 'acertou!' : 'não acertou')),
    h('div', { class: 'grow' }),
    h('div', { class: 'teclado' },
      LINHAS.map((l, i) => h('div', { class: 'tec-linha' },
        i === 2 && h('button', { class: 'tec larga', onclick: () => tecla('ENTER') }, 'Enviar'),
        [...l].map(k => h('button', { class: 'tec ' + (estado[k] || ''), onclick: () => tecla(k) }, k)),
        i === 2 && h('button', { class: 'tec larga', 'aria-label': 'Apagar', onclick: () => tecla('APAGAR') }, '⌫')))));
}

function terminar(c, acertou) {
  c.fase = 'fim';
  c.n = acertou ? c.tent.length : MAXT + 1;
  c.ms = Date.now() - c.inicio;
  if (acertou) { sfx.win(); vibrate([40, 40, 40]); } else sfx.wrong();
  if (c.online) {
    online.enviar(c.code, 'fim', { n: c.n, ms: c.ms });
    if (c.parFim) { decidir(c, c.parFim.n, c.parFim.ms); return; }
  }
  save(); repaint();
}

function decidir(c, parN, parMs) {
  if (c.resultado) return;
  c.parN = parN;
  const meu = c.n;
  const pelaHora = c.online && meu === parN && meu <= MAXT && parMs != null;
  c.desempate = pelaHora;
  c.resultado = meu < parN ? 'eu' : meu > parN ? 'par'
    : pelaHora ? (c.ms < parMs ? 'eu' : c.ms > parMs ? 'par' : 'empate') : 'empate';
  anotarResultado('duelo', { vencedor: c.resultado });
  const D = S.duelo;
  D.played++;
  const id = 'duelo-' + (c.code || [c.minhaCode, c.deleCode].sort().join(''));
  if (c.resultado === 'eu') { D.won++; c.vale = award('personal', id, c.spice, id + S.profile.me); }
  if (c.resultado === 'empate') D.tied++;
  save(); repaint();
}

function fim(c) {
  const acertou = c.n <= MAXT;
  const txtN = n => (n <= MAXT ? `${n} ${n === 1 ? 'tentativa' : 'tentativas'}` : 'não acertou');
  return h('div', { class: 'screen' },
    header('Duelo de Palavras', { back: false }),
    h('div', { class: 'stack center' },
      h('p', { class: 'muted' }, `A palavra de ${par()} era`),
      h('div', { class: 'duelo-revela' }, mostrar(c.dele)),
      h('h2', null, acertou ? `Você acertou em ${txtN(c.n)}` : 'Não foi desta vez'),
      h('p', { class: 'small muted' }, `Tempo: ${fmtTime(c.ms / 1000)} · Sua palavra era ${mostrar(c.minha)}.`)),
    !c.resultado && c.online && h('div', { class: 'panel center' }, h('p', { class: 'muted' }, `Esperando ${par()} terminar…`), online.selo(),
      h('button', { class: 'link-btn', onclick: () => { c.online = false; save(); repaint(); } }, 'Está demorando? Contar por voz')),
    !c.resultado && !c.online && h('div', { class: 'panel' },
      h('h3', null, `Quantas tentativas ${par()} usou?`),
      h('div', { class: 'nums' }, [1, 2, 3, 4, 5, 6].map(n => h('button', { class: 'btn soft small', onclick: () => decidir(c, n, null) }, String(n))),
        h('button', { class: 'btn soft small', onclick: () => decidir(c, MAXT + 1, null) }, 'Errou'))),
    c.resultado && h('div', { class: 'panel center' },
      h('h3', null, c.resultado === 'eu' ? 'Você venceu o duelo!' : c.resultado === 'par' ? `${par()} venceu o duelo!` : 'Empate!'),
      h('p', { class: 'muted' }, `Você: ${txtN(c.n)} · ${par()}: ${txtN(c.parN)}${c.desempate ? ' · desempate pelo tempo' : ''}`)),
    c.resultado && c.vale && valeCard(c.vale),
    h('div', { class: 'grow' }),
    c.resultado && h('button', { class: 'btn big', onclick: () => novoDuelo({}, { replace: true }) }, 'Outro duelo'),
    c.resultado && h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(dueloHome, { root: true, ...T }); } }, 'Menu do duelo'));
}
