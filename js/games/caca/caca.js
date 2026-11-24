import { h, ico, fmtTime } from '../../core/util.js';
import { go, header, dialog, howTo, repaint, routes, onCleanup, confirmDlg } from '../../core/ui.js';
import { S, save, par } from '../../core/store.js';
import { sfx, vibrate, keepAwake } from '../../core/sfx.js';
import { treasureCode, fmtCode } from '../../core/code.js';
import { Rand, randomSeed, hash } from '../../core/rng.js';
import { ensureConsent, valesQuentes } from '../../core/spice.js';
import { awardText, valeCard } from '../../core/vales.js';
import * as C from '../../content/content.js';
import { COMODOS, LUGARES, FINAIS } from './caca-data.js';

const T = { theme: 'caca' };
export const MIN = 3, MAX = 10;
const POR_ID = Object.fromEntries(LUGARES.map(([id, comodo, nome, charadas, dica]) => [id, { id, comodo, nome, charadas, dica }]));
const NIVEL_VALE = ['Leve', 'Picante', 'Quente'];
let nivel = null;
const nivelNow = () => { const m = S.settings.spiceMax; if (nivel == null || nivel > m) nivel = m; return nivel; };
const cur = () => (S.current && S.current.game === 'caca' ? S.current : null);
const stat = (v, l) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, l));

// O prêmio do código do tesouro sai sempre das listas originais do app, na mesma ordem,
// para o outro celular achar o mesmo Vale mesmo que alguém tenha editado as listas.
export const valesTesouro = level => [...C.valesPessoais, ...(level >= 1 ? C.valesPessoaisPicantes : []), ...(level >= 2 ? valesQuentes('personal') : [])];

const charada = (c, id) => (c.proprias[id] || POR_ID[id].charadas[c.charadas[id] || 0]);
const finalTxt = c => FINAIS[hash('caca-final', c.seed) % FINAIS.length];

// Papel k leva a charada do lugar k e fica escondido no lugar k-1. O tesouro fica no último lugar.
export function papeis(c) {
  const l = c.lugares;
  const out = l.map((id, k) => ({
    n: k + 1, onde: k === 0 ? null : POR_ID[l[k - 1]].nome, texto: charada(c, id), id
  }));
  out.push({ n: l.length + 1, tesouro: true, onde: POR_ID[l[l.length - 1]].nome, texto: finalTxt(c) });
  return out;
}

/* ---------- Menu do jogo ---------- */
export function cacaHome() {
  const c = cur();
  const K = S.caca;
  return h('div', { class: 'screen' },
    header('Caça ao Tesouro'),
    h('div', { class: 'caca-capa' },
      h('span', { class: 'kicker' }, 'Pela casa · 20 a 40 minutos'),
      h('h2', null, 'Charadas escondidas pela casa, um tesouro no fim.'),
      h('p', null, `Você escolhe os esconderijos, o app escreve as charadas. Cada papel leva ao próximo, e o último guarda o tesouro de ${par()}.`)),
    c && c.fase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => abrirCaca() }, ico('play'), c.fase === 'cacando' ? 'Voltar para a caça' : 'Continuar preparando'),
    h('button', { class: 'btn big', onclick: () => novaCaca() }, 'Preparar uma caça'),
    h('button', { class: 'btn ghost big', onclick: () => go(routes.codigo('caca'), T) }, 'Achei o código do tesouro'),
    h('div', { class: 'stat-grid tres' },
      stat(K.feitas, K.feitas === 1 ? 'caça preparada' : 'caças preparadas'),
      stat(K.melhor ? fmtTime(K.melhor / 1000) : '—', 'caça mais rápida'),
      stat(K.achados || 0, 'tesouros achados')),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  `Quem esconde escolhe de 3 a 10 esconderijos pela casa, na ordem da caça. ${par()} não pode ver!`,
  'O app escreve uma charada para cada esconderijo. Copie cada uma num pedaço de folha de caderno, ou imprima as tiras.',
  'O papel 1 vai na mão de quem procura. Cada outro papel fica escondido no lugar da charada anterior, e o tesouro fica no último lugar.',
  'O tesouro pode ser um Vale do app (vai um código no último papel) ou algo seu: um chocolate, um bilhete, um presente.',
  'Durante a caça, seu celular marca o tempo e guarda uma dica fácil para cada esconderijo, se precisar.',
  `Quem acha o código do tesouro digita em "Tenho um código" e ganha o Vale no próprio celular.`
]);

function novaCaca(nav = {}) {
  S.current = {
    game: 'caca', fase: 'lugares', lugares: [], charadas: {}, proprias: {}, seed: randomSeed(17),
    tesouro: { tipo: 'vale', spice: nivelNow(), idx: null, texto: '' }, code: null, inicio: null, ms: null, dicas: [], achados: []
  };
  sortearVale(S.current);
  save();
  go(tela('lugares'), { ...T, ...nav });
}

function sortearVale(c) {
  const l = valesTesouro(c.tesouro.spice);
  let i;
  do { i = randomSeed(9) % l.length; } while (l.length > 1 && i === c.tesouro.idx);
  c.tesouro.idx = i;
}

/* ---------- Telas ---------- */
// Cada passo é uma tela própria na pilha, para o Voltar voltar um passo de verdade.
const TELAS = {};
const tela = fase => function passo() {
  const c = cur();
  if (!c) return cacaHome();
  if (c.fase !== fase && c.fase !== 'fim') { c.fase = fase; save(); }
  return TELAS[c.fase](c);
};
// Retoma a caça no passo em que parou (do menu do jogo ou do início do app).
export function abrirCaca(nav = {}) {
  const c = cur();
  go(c ? tela(c.fase) : cacaHome, { ...T, ...nav });
}

function lugares(c) {
  const sel = c.lugares;
  const alternar = id => {
    const k = sel.indexOf(id);
    if (k > -1) sel.splice(k, 1);
    else if (sel.length < MAX) sel.push(id);
    sfx.click(); save(); repaint();
  };
  const sortear = () => {
    const R = new Rand(randomSeed(30));
    const porComodo = COMODOS.map(cm => R.shuffle(LUGARES.filter(l => l[1] === cm).map(l => l[0])));
    const out = [];
    for (let r = 0; out.length < 6; r++) for (const lista of porComodo) if (lista[r] && out.length < 6) out.push(lista[r]);
    c.lugares = R.shuffle(out);
    save(); repaint();
  };
  return h('div', { class: 'screen' },
    header('1. Os esconderijos'),
    h('p', null, `Toque nos lugares na ordem da caça. Escolha só lugares que existem aí, e não deixe ${par()} ver esta tela.`),
    h('div', { class: 'row' },
      h('button', { class: 'btn soft small', onclick: sortear }, 'Sortear 6 para mim'),
      sel.length > 0 && h('button', { class: 'btn soft small', onclick: () => { c.lugares = []; save(); repaint(); } }, 'Limpar')),
    COMODOS.map(cm => h('section', { class: 'stack caca-comodo' },
      h('span', { class: 'lab' }, cm),
      h('div', { class: 'chips' }, LUGARES.filter(l => l[1] === cm).map(([id, , nome]) => {
        const k = sel.indexOf(id);
        return h('button', { class: 'chip caca-lugar', 'aria-pressed': String(k > -1), onclick: () => alternar(id) },
          k > -1 && h('b', { class: 'ordem' }, String(k + 1)), nome);
      })))),
    h('div', { class: 'grow' }),
    h('div', { class: 'barra-fixa' },
      h('p', { class: 'small muted center' }, sel.length < MIN ? `Escolha pelo menos ${MIN} lugares (${sel.length} até agora).` : `${sel.length} esconderijos${sel.length >= MAX ? ' (o máximo)' : ''}.`),
      h('button', { class: 'btn big', disabled: sel.length < MIN, onclick: () => go(tela('tesouro'), T) }, 'Escolher o tesouro')));
}

function tesouro(c) {
  const t = c.tesouro;
  const max = S.settings.spiceMax;
  const lista = valesTesouro(t.spice);
  if (t.idx == null || t.idx >= lista.length) sortearVale(c);
  const campo = h('textarea', { id: 'tesouro-meu', rows: '3', maxlength: '160', placeholder: 'Ex.: Um chocolate e um abraço demorado' }, t.texto || '');
  campo.addEventListener('input', () => { t.texto = campo.value; save(); btn.disabled = !campo.value.trim(); });
  const btn = h('button', { class: 'btn big', disabled: t.tipo === 'meu' && !t.texto.trim(), onclick: () => {
    if (t.tipo === 'vale') c.code = treasureCode({ spice: t.spice, idx: t.idx, seed: c.seed });
    else c.code = null;
    save(); go(tela('folha'), T);
  } }, 'Ver as charadas');
  return h('div', { class: 'screen' },
    header('2. O tesouro'),
    h('p', null, `O tesouro fica no último esconderijo: ${POR_ID[c.lugares[c.lugares.length - 1]].nome}. O que ${par()} vai encontrar lá?`),
    h('div', { class: 'seg', role: 'group' },
      h('button', { 'aria-pressed': String(t.tipo === 'vale'), onclick: () => { t.tipo = 'vale'; save(); repaint(); } }, 'Um Vale do app'),
      h('button', { 'aria-pressed': String(t.tipo === 'meu'), onclick: () => { t.tipo = 'meu'; save(); repaint(); } }, 'Um tesouro meu')),
    t.tipo === 'vale'
      ? h('div', { class: 'stack' },
        max > 0 && h('div', { class: 'chips' }, NIVEL_VALE.slice(0, max + 1).map((n, i) =>
          h('button', { class: 'chip', 'aria-pressed': String(i === t.spice), onclick: () => { nivel = i; t.spice = i; sortearVale(c); save(); repaint(); } }, n))),
        h('div', { class: 'vale-won' }, ico('ticket'), h('div', null, h('b', null, `${par()} vai ganhar`), h('span', null, lista[t.idx]))),
        h('button', { class: 'link-btn', onclick: () => { sortearVale(c); save(); repaint(); } }, 'Sortear outro Vale'),
        h('p', { class: 'small muted' }, `O último papel leva um código. Quando ${par()} digitar o código no Cúmplices, o Vale entra na carteira de Vales.`))
      : h('div', { class: 'stack' },
        h('div', { class: 'field' }, h('label', { for: 'tesouro-meu' }, 'O que vai estar lá'), campo),
        h('p', { class: 'small muted' }, 'Pode ser qualquer coisa: um doce, um bilhete, um presente, um convite para sair.')),
    h('div', { class: 'grow' }),
    btn);
}

async function editarCharada(c, id) {
  const ta = h('textarea', { rows: '4', maxlength: '200', 'aria-label': 'Sua charada' }, c.proprias[id] || '');
  const ok = await dialog({
    title: `Charada para: ${POR_ID[id].nome}`,
    text: h('div', { class: 'stack' }, h('p', { class: 'small muted' }, 'Escreva do seu jeito. Deixe em branco para voltar à charada do app.'), ta),
    buttons: [{ label: 'Cancelar', value: false, cls: 'ghost' }, { label: 'Usar esta', value: true }]
  });
  if (!ok) return;
  const v = ta.value.trim();
  if (v) c.proprias[id] = v; else delete c.proprias[id];
  save(); repaint();
}

function textoTesouro(c) {
  return c.tesouro.tipo === 'vale'
    ? h('p', null, 'Seu prêmio é um Vale. Abra o Cúmplices, toque em "Tenho um código" e digite: ', h('b', { class: 'code-ink' }, fmtCode(c.code)))
    : h('p', null, 'Seu tesouro: ', h('b', null, c.tesouro.texto.trim()));
}

function folha(c) {
  return h('div', { class: 'screen' },
    header('3. As charadas'),
    h('p', null, 'Copie cada papel num pedaço de folha de caderno, dobre e esconda. Ou imprima as tiras prontas.'),
    h('div', { class: 'caderno' }, papeis(c).map(p => h('div', { class: 'papel' + (p.tesouro ? ' tesouro' : '') },
      h('div', { class: 'papel-topo' },
        h('b', null, p.tesouro ? 'Último papel' : `Papel ${p.n}`),
        h('span', null, p.onde ? `esconder em: ${p.onde}` : `entregar na mão de ${par()}`)),
      h('p', { class: 'papel-txt' }, p.texto),
      p.tesouro && textoTesouro(c),
      !p.tesouro && h('div', { class: 'papel-acoes' },
        !c.proprias[p.id] && h('button', { class: 'link-btn', onclick: () => { c.charadas[p.id] = ((c.charadas[p.id] || 0) + 1) % POR_ID[p.id].charadas.length; save(); repaint(); } }, 'Outra charada'),
        h('button', { class: 'link-btn', onclick: () => editarCharada(c, p.id) }, c.proprias[p.id] ? 'Editar a minha' : 'Escrever a minha'))))),
    h('button', { class: 'btn ghost', onclick: () => imprimir(c) }, ico('download'), 'Imprimir as tiras'),
    !c.inicio && h('button', { class: 'btn soft', onclick: () => go(tela('lugares'), T) }, 'Mudar os esconderijos'),
    h('div', { class: 'grow' }),
    c.inicio
      ? h('button', { class: 'btn big', onclick: () => go(tela('cacando'), T) }, 'Voltar para a caça')
      : h('button', { class: 'btn big', onclick: async () => {
        if (!(await confirmDlg('Tudo escondido?', `Entregue o papel 1 para ${par()}. O tempo começa quando você tocar em Começar.`, 'Começar', 'Ainda não'))) return;
        c.inicio = Date.now(); save(); sfx.go(); go(tela('cacando'), T);
      } }, 'Tudo escondido: começar a caça'));
}

function cacando(c) {
  keepAwake(true);
  onCleanup(() => keepAwake(false));
  const relogio = h('div', { class: 'caca-relogio', role: 'timer' }, fmtTime((Date.now() - c.inicio) / 1000));
  const iv = setInterval(() => { relogio.textContent = fmtTime((Date.now() - c.inicio) / 1000); }, 1000);
  onCleanup(() => clearInterval(iv));
  const ps = papeis(c).filter(p => !p.tesouro);
  const atual = ps.findIndex(p => !c.achados.includes(p.n));
  return h('div', { class: 'screen' },
    header('A caça começou'),
    relogio,
    h('p', { class: 'small muted center' }, `Acompanhe ${par()} e marque cada esconderijo achado. Se travar, leia a dica em voz alta.`),
    h('ol', { class: 'caca-trilha' }, ps.map((p, k) => {
      const achou = c.achados.includes(p.n);
      const dica = c.dicas.includes(p.n);
      return h('li', { class: (achou ? 'achou' : '') + (k === atual ? ' agora' : '') },
        h('div', { class: 'trilha-linha' },
          h('button', { class: 'trilha-check', 'aria-pressed': String(achou), 'aria-label': `Achou ${POR_ID[p.id].nome}`, onclick: () => {
            if (achou) c.achados = c.achados.filter(x => x !== p.n); else { c.achados.push(p.n); sfx.good(); vibrate(30); }
            save(); repaint();
          } }, achou ? ico('check') : String(p.n)),
          h('span', null, h('b', null, POR_ID[p.id].nome), h('small', null, `charada do papel ${p.n}`)),
          !dica && !achou && h('button', { class: 'btn soft small', onclick: () => { c.dicas.push(p.n); save(); repaint(); } }, 'Dica')),
        dica && h('p', { class: 'trilha-dica' }, `Dica: ${POR_ID[p.id].dica}`));
    })),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => terminar(c) }, `${par()} achou o tesouro!`));
}

function terminar(c) {
  c.ms = Date.now() - c.inicio;
  c.fase = 'fim';
  const K = S.caca;
  K.feitas++;
  if (!K.melhor || c.ms < K.melhor) { K.melhor = c.ms; c.recorde = K.feitas > 1; }
  save(); sfx.win(); vibrate([40, 40, 40]);
  go(tela('fim'), { ...T, replace: true });
}

function fim(c) {
  return h('div', { class: 'screen' },
    header('Tesouro encontrado', { back: false }),
    h('div', { class: 'stack center' },
      h('p', { class: 'muted' }, 'Tempo da caça'),
      h('div', { class: 'bignum' }, fmtTime(c.ms / 1000)),
      h('h2', null, c.recorde ? 'Novo recorde da casa!' : c.dicas.length === 0 ? 'Sem nenhuma dica!' : 'Caça concluída'),
      h('p', { class: 'small muted' }, `${c.lugares.length} esconderijos · ${c.dicas.length === 1 ? '1 dica usada' : c.dicas.length + ' dicas usadas'}`)),
    c.tesouro.tipo === 'vale'
      ? h('div', { class: 'panel center' }, h('p', null, `Lembrete: ${par()} digita o código do último papel em "Tenho um código" para ganhar o Vale.`), h('div', { class: 'codebox' }, fmtCode(c.code)))
      : h('div', { class: 'panel center' }, h('p', null, `O tesouro de ${par()}: `, h('b', null, c.tesouro.texto.trim()))),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { S.current = null; save(); novaCaca({ replace: true }); } }, 'Preparar outra caça'),
    h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(cacaHome, { root: true, ...T }); } }, 'Menu da caça'));
}

/* ---------- Quem procura: o código do tesouro ---------- */
export async function abrirTesouro(p, opts = {}) {
  const l = valesTesouro(p.spice);
  if (p.idx >= l.length) {
    await dialog({ title: 'Atualizem o app', text: `Esse tesouro veio de uma versão mais nova do Cúmplices. Atualizem o app nos dois celulares e digitem de novo.` });
    return;
  }
  if (!(await ensureConsent(p.spice))) {
    await dialog({ title: 'Tudo bem', text: 'O tesouro continua guardado. Quando quiser, é só digitar o código de novo.' });
    return;
  }
  const id = 'caca-' + p.code;
  const novo = awardText('personal', id, l[p.idx]);
  if (novo) { S.caca.achados = (S.caca.achados || 0) + 1; save(); sfx.win(); vibrate([60, 40, 60]); }
  const v = novo || S.vales.wallet.find(x => x.id === id) || { kind: 'personal', text: l[p.idx] };
  go(() => h('div', { class: 'screen' },
    header('Tesouro!'),
    h('div', { class: 'caca-bau', 'aria-hidden': 'true' }, ico('ticket')),
    h('h2', { class: 'center' }, novo ? 'Você achou o tesouro!' : 'Esse tesouro já foi resgatado'),
    h('p', { class: 'center muted' }, novo ? `${par()} escondeu este Vale para você. Ele já está na sua carteira de Vales.` : 'O Vale já está na sua carteira.'),
    valeCard(v),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => go(routes.vales, { root: true }) }, 'Ver meus Vales'),
    h('button', { class: 'btn ghost', onclick: () => go(routes.home, { root: true }) }, 'Início')), { ...T, ...opts });
}

/* ---------- Tiras para imprimir ---------- */
function imprimir(c) {
  const old = document.getElementById('kit-print');
  if (old) old.remove();
  const ps = papeis(c);
  const paginas = [];
  for (let i = 0; i < ps.length; i += 6) paginas.push(ps.slice(i, i + 6));
  const box = h('div', { id: 'kit-print' }, paginas.map(pg => h('section', { class: 'kp caderno-kp' }, pg.map(p => h('div', { class: 'tira' + (p.tesouro ? ' tesouro' : '') },
    h('b', { class: 'tira-n' }, p.tesouro ? 'Tesouro' : String(p.n)),
    h('div', { class: 'tira-txt' }, h('p', null, p.texto), p.tesouro && textoTesouro(c)),
    h('small', { class: 'tira-onde' }, p.onde ? `esconder em: ${p.onde}` : `entregar na mão de ${par()}`))))));
  document.body.append(box);
  onCleanup(() => box.remove());
  try { window.print(); } catch (er) { dialog({ title: 'Não deu para imprimir', text: 'Abra o app no navegador do computador ou do celular e tente de novo.' }); }
}

Object.assign(TELAS, { lugares, tesouro, folha, cacando, fim });
