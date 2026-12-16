// A Ilha: modo aventura. 15 fases num mapa; cada fase pede um ou mais jogos do app com uma meta.
// Cooperativas dão estrelas à dupla; os duelos dão uma concha a quem ganhar.
import { h, ico } from '../../core/util.js';
import { go, header, howTo, repaint, dialog, confirmDlg, back } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { desembaralhar } from '../escape/motor.js';
import { CHAVE, DADOS } from './ilha-dados.js';
import { menteHome } from '../mente/mente.js';
import { ondaHome } from '../onda/onda.js';
import { bombaHome } from '../bomba/bomba.js';
import { dueloHome } from '../duelo/duelo.js';
import { arqHome } from '../arq/arq.js';
import { qvmcHome } from '../qvmc/qvmc.js';
import { tabMenu } from '../tab/tab.js';
import { rabiscoHome } from '../festa/rabisco.js';
import { verdadesHome } from '../festa/verdades.js';
import { emojisHome } from '../festa/emojis.js';

const T = { theme: 'ilha' };
let HIST = null;
const hist = () => (HIST ||= desembaralhar(DADOS, CHAVE));
const txt = s => s.replaceAll('{eu}', me()).replaceAll('{par}', par());

/* ---------- Metas ---------- */
const coop = (jogo, nome, tela, tema, meta, avalia) => ({ jogo, nome, tela, tema, meta, avalia, tipo: 'coop' });
const mente = max => coop('mente', 'Mente Gêmea', menteHome, 'mente', `Pensem na mesma palavra em até ${max} tentativas.`,
  r => (r.venceu && r.tentativas <= max
    ? { ok: true, est: r.tentativas <= Math.ceil(max * 0.4) ? 3 : r.tentativas <= Math.ceil(max * 0.7) ? 2 : 1 }
    : { ok: false, motivo: r.venceu ? `Acertaram em ${r.tentativas} tentativas; a meta é até ${max}.` : 'As mentes não se encontraram desta vez.' }));
const onda = min => coop('onda', 'Mesma Onda', ondaHome, 'onda', `Façam pelo menos ${min} pontos numa partida de Mesma Onda.`,
  r => (r.pontos >= min ? { ok: true, est: r.pontos >= min + 8 ? 3 : r.pontos >= min + 4 ? 2 : 1 } : { ok: false, motivo: `Fizeram ${r.pontos} pontos; a meta é ${min}.` }));
const bomba = minEst => coop('bomba', 'Desarme a Bomba', bombaHome, 'bomba',
  `Desarmem uma bomba da campanha ou do Modo Infinito${minEst > 1 ? `, com pelo menos ${minEst} estrelas` : ''}. O treino não vale.`,
  r => (r.venceu && r.estrelas >= minEst ? { ok: true, est: r.estrelas } : { ok: false, motivo: r.venceu ? `Desarmaram com ${r.estrelas} estrela(s); a meta é ${minEst}.` : 'A bomba explodiu.' }));
const rabisco = min => coop('rabisco', 'Rabisco às Cegas', rabiscoHome, 'festa', `Numa rodada de Rabisco às Cegas, tirem pelo menos ${min} estrelas. Marquem a nota no celular do mapa.`,
  r => (r.nota >= min ? { ok: true, est: r.nota } : { ok: false, motivo: `O desenho tirou ${r.nota}; a meta é ${min}.` }));
const qvmc = min => coop('qvmc', 'Quanto Você Me Conhece', qvmcHome, 'qvmc', `Joguem uma partida e cheguem a pelo menos ${min}% de sintonia.`,
  r => (r.sintonia >= min ? { ok: true, est: r.sintonia >= min + 30 ? 3 : r.sintonia >= min + 15 ? 2 : 1 } : { ok: false, motivo: `A sintonia foi de ${r.sintonia}%; a meta é ${min}%.` }));
const duelo = (jogo, nome, tela, tema) => ({ jogo, nome, tela, tema, tipo: 'duelo', meta: `Joguem uma partida de ${nome}. Quem ganhar leva uma concha. Empate não vale: joguem de novo.`,
  avalia: r => (r.vencedor === 'eu' || r.vencedor === 'par' ? { ok: true, vencedor: r.vencedor } : { ok: false, motivo: 'Deu empate. Joguem mais uma para desempatar.' }) });

const ETAPAS = [
  [mente(8)],
  [duelo('emojis', 'Filme em Emojis', emojisHome, 'festa')],
  [onda(16)],
  [duelo('duelo', 'Duelo de Palavras', dueloHome, 'duelo')],
  [bomba(1), mente(6)],
  [rabisco(2)],
  [duelo('tab-lig4', 'Lig 4', tabMenu('lig4'), 'tab')],
  [qvmc(50)],
  [duelo('arq', 'Arquipélago', arqHome, 'mar')],
  [bomba(2), onda(20)],
  [duelo('verdades', 'Duas Verdades e uma Mentira', verdadesHome, 'festa')],
  [duelo('tab-velha', 'Velha Turbinada', tabMenu('velha'), 'tab')],
  [mente(5)],
  [duelo('tab-damas', 'Damas', tabMenu('damas'), 'tab')],
  [rabisco(2), bomba(2), onda(22)]
];
export const NFASES = ETAPAS.length;

const st = () => (S.ilha ||= { comecou: false, fases: {}, espera: null, falha: null });
const feita = i => !!st().fases[i]?.feita;
const atual = () => { let i = 0; while (i < NFASES && feita(i)) i++; return i; };
const estrelas = () => Object.values(st().fases).reduce((a, f) => a + (f.est || 0), 0);
const conchas = () => {
  const c = { eu: 0, par: 0 };
  for (const f of Object.values(st().fases)) for (const e of f.etapas || []) if (e && e.vencedor) c[e.vencedor]++;
  return c;
};
export const ilhaProgresso = () => (st().comecou ? { fase: Math.min(atual() + 1, NFASES), feitas: atual() } : null);

/* ---------- Mapa ---------- */
// Posições das 15 fases no desenho (viewBox 360×640), subindo da praia até o farol.
const POS = [[70, 585], [170, 600], [275, 560], [300, 470], [205, 440], [95, 470], [55, 380], [150, 345], [265, 360], [300, 270], [200, 235], [90, 255], [70, 160], [175, 140], [255, 70]];

function mapa() {
  const at = atual();
  const caminho = POS.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  const nos = POS.map(([x, y], i) => {
    const chefe = ETAPAS[i].length > 1;
    const estado = feita(i) ? 'feita' : i === at ? 'atual' : 'trancada';
    const r = chefe ? 21 : 16;
    return `<g class="no ${estado}${chefe ? ' chefe' : ''}" data-i="${i}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="Fase ${i + 1}">
      <circle r="${r + 7}" class="halo"/><circle r="${r}" class="bola"/>
      <text y="5" text-anchor="middle">${feita(i) ? '✓' : i + 1}</text></g>`;
  }).join('');
  const svg = `<svg viewBox="0 0 360 640" class="ilha-svg" aria-label="Mapa da ilha">
    <defs><radialGradient id="ilMar" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#1f8aa8"/><stop offset="1" stop-color="#0b3b55"/></radialGradient>
    <linearGradient id="ilTerra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8f4f"/><stop offset=".75" stop-color="#2f7a43"/><stop offset="1" stop-color="#e3c98a"/></linearGradient></defs>
    <rect width="360" height="640" fill="url(#ilMar)"/>
    <g class="ondas" stroke="#7fd3e8" stroke-opacity=".35" fill="none" stroke-width="2"><path d="M20 30q10-8 20 0t20 0"/><path d="M300 600q10-8 20 0t20 0"/><path d="M10 420q10-8 20 0t20 0"/><path d="M320 200q10-8 20 0t20 0"/></g>
    <path d="M40 610C10 560 20 470 30 400 40 330 20 260 50 180 75 110 150 70 220 40 280 15 335 60 330 150 325 230 345 300 340 380 335 470 345 560 300 615 240 650 100 650 40 610z" fill="#e3c98a"/>
    <path d="M60 585C35 540 45 470 52 405 60 335 42 270 70 195 95 130 160 95 222 68 275 46 312 85 308 160 304 235 322 300 318 378 314 455 322 540 285 585 235 620 110 622 60 585z" fill="url(#ilTerra)"/>
    <g fill="#24653a" opacity=".85"><circle cx="120" cy="300" r="22"/><circle cx="140" cy="285" r="16"/><circle cx="230" cy="400" r="20"/><circle cx="110" cy="200" r="18"/><circle cx="240" cy="180" r="15"/><circle cx="60" cy="300" r="12"/></g>
    <path d="M140 110l-14 24h28z" fill="#6b5a4a" opacity=".6"/>
    <g transform="translate(255 70)"><rect x="-8" y="-58" width="16" height="44" fill="#f4efe6"/><rect x="-8" y="-46" width="16" height="7" fill="#d9483b"/><rect x="-8" y="-28" width="16" height="7" fill="#d9483b"/><rect x="-11" y="-66" width="22" height="9" rx="2" fill="#2b2b33"/><circle cy="-61" r="4" fill="#ffd66b" class="luz-farol"/></g>
    <g transform="translate(70 585)"><path d="M-30 8q30 14 60 0l-6 10h-48z" fill="#8a5a33"/></g>
    <path d="${caminho}" class="trilha" fill="none"/>
    ${nos}</svg>`;
  const el = h('div', { class: 'ilha-mapa', html: svg });
  el.addEventListener('click', ev => {
    const g = ev.target.closest('.no');
    if (!g) return;
    const i = +g.dataset.i;
    if (i > atual()) { sfx.wrong(); return; }
    sfx.click();
    go(fase(i), T);
  });
  return el;
}

/* ---------- Telas ---------- */
export function ilhaHome() {
  const s = st();
  if (!s.comecou) return abertura();
  const at = atual(), c = conchas();
  return h('div', { class: 'screen' },
    header('A Ilha'),
    h('div', { class: 'ilha-placa' },
      h('span', null, h('b', null, at >= NFASES ? 'Fim' : `Fase ${at + 1}`), h('small', null, `de ${NFASES}`)),
      h('span', null, h('b', null, `${estrelas()}★`), h('small', null, 'estrelas da dupla')),
      h('span', null, h('b', null, `${c.eu} × ${c.par}`), h('small', null, `conchas ${me()} × ${par()}`))),
    mapa(),
    at < NFASES
      ? h('button', { class: 'btn big', onclick: () => go(fase(at), T) }, `Ir para a fase ${at + 1}`)
      : h('button', { class: 'btn big', onclick: () => go(final, T) }, 'Ver o final de novo'),
    h('div', { class: 'row' },
      h('button', { class: 'btn soft', onclick: () => go(diario, T) }, ico('book'), 'Diário'),
      h('button', { class: 'btn soft', onclick: () => go(comoFunciona, T) }, 'Como funciona')),
    h('button', { class: 'link-btn', onclick: async () => {
      if (!(await confirmDlg('Recomeçar a ilha?', 'O mapa, as estrelas, as conchas e o diário voltam do zero.', 'Recomeçar'))) return;
      S.ilha = null; save(); repaint();
    } }, 'Recomeçar do zero'));
}

const comoFunciona = howTo('Como funciona', [
  'A Ilha é uma aventura em 15 fases. Cada fase conta um pedaço da história e pede um ou mais jogos do app, com uma meta.',
  'Usem sempre o mesmo celular para o mapa: é nele que a ilha guarda o progresso. Nos jogos de dois celulares, joguem com esse celular e mais o do par.',
  'Toquem em Jogar agora, joguem normalmente e, quando o jogo acabar, voltem para a ilha. Ela confere sozinha se a meta foi cumprida.',
  'Fases cooperativas dão de 1 a 3 estrelas à dupla. Duelos dão uma concha para quem ganhar. Não cumpriram a meta? Tentem de novo quantas vezes quiserem.',
  'As fases 5, 10 e 15 são chefes: pedem dois ou três jogos seguidos.',
  'Se o jogo não registrar o resultado (por exemplo, se jogaram no outro celular), use "Marcar o resultado na mão".'
]);

function abertura() {
  const H = hist();
  return h('div', { class: 'screen' },
    header('A Ilha'),
    h('div', { class: 'ilha-capa' }, h('span', { class: 'kicker' }, 'Modo aventura · 15 fases'), h('h2', null, 'A Ilha'), h('p', null, 'Uma aventura que junta os jogos do app numa história só.')),
    h('div', { class: 'narr' }, H.abertura.map(p => h('p', null, txt(p)))),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { st().comecou = true; save(); sfx.go(); go(ilhaHome, { ...T, replace: true }); } }, 'Começar a aventura'),
    h('button', { class: 'link-btn', onclick: () => go(comoFunciona, T) }, 'Como funciona'));
}

// Confere se o último jogo terminado cumpre a etapa que está esperando.
function conferir() {
  const s = st(), e = s.espera, r = S.ultimoResultado;
  if (!e || !r || r.t < e.t) return;
  const et = ETAPAS[e.fase][e.etapa];
  if (r.jogo !== et.jogo) return;
  aplicar(e.fase, e.etapa, et.avalia(r));
}

function aplicar(i, k, res) {
  const s = st();
  s.espera = null;
  if (!res.ok) { s.falha = { fase: i, etapa: k, motivo: res.motivo }; sfx.wrong(); save(); return; }
  s.falha = null;
  const f = (s.fases[i] ||= { etapas: [] });
  f.etapas[k] = res;
  if (ETAPAS[i].every((_, j) => f.etapas[j])) {
    f.feita = true;
    const coops = f.etapas.filter(x => x.est);
    f.est = coops.length ? Math.round(coops.reduce((a, x) => a + x.est, 0) / coops.length) : 0;
    f.novo = true;
    sfx.win(); vibrate([40, 40, 40]);
  } else sfx.good();
  save();
}

function fase(i) {
  return () => {
    conferir();
    const s = st(), H = hist(), F = H.fases[i], et = ETAPAS[i], f = s.fases[i] || { etapas: [] };
    if (f.feita) return concluida(i);
    const k = et.findIndex((_, j) => !f.etapas[j]);
    const E = et[k];
    const esperando = s.espera && s.espera.fase === i && s.espera.etapa === k;
    const falha = s.falha && s.falha.fase === i && s.falha.etapa === k ? s.falha.motivo : null;
    return h('div', { class: 'screen' },
      header(`Fase ${i + 1}`),
      h('div', { class: 'ilha-capa fase' + (et.length > 1 ? ' chefe' : '') },
        h('span', { class: 'kicker' }, (et.length > 1 ? 'Chefe · ' : '') + F.lugar), h('h2', null, F.titulo)),
      h('div', { class: 'narr' }, F.antes.map(p => h('p', null, txt(p)))),
      et.length > 1 && h('ol', { class: 'ilha-etapas' }, et.map((x, j) => h('li', { class: f.etapas[j] ? 'ok' : j === k ? 'agora' : '' }, x.nome, f.etapas[j] ? ' ✓' : ''))),
      h('div', { class: 'panel ilha-meta' },
        h('span', { class: 'kicker' }, E.tipo === 'duelo' ? 'Duelo' : 'Desafio' + (et.length > 1 ? ` ${k + 1} de ${et.length}` : '')),
        h('h3', null, E.nome),
        h('p', null, E.meta),
        falha && h('p', { class: 'err' }, falha + ' Tentem de novo.'),
        esperando && h('p', { class: 'hint' }, 'Esperando o resultado. Quando o jogo acabar, voltem para esta tela.')),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => {
        s.espera = { fase: i, etapa: k, t: Date.now() }; s.falha = null; save();
        go(E.tela, { theme: E.tema });
      } }, esperando ? 'Voltar ao jogo' : 'Jogar agora'),
      h('button', { class: 'link-btn', onclick: () => marcarNaMao(i, k, E) }, 'Marcar o resultado na mão'));
  };
}

async function marcarNaMao(i, k, E) {
  const opcoes = E.tipo === 'duelo'
    ? [[`${me()} ganhou`, { ok: true, vencedor: 'eu' }], [`${par()} ganhou`, { ok: true, vencedor: 'par' }]]
    : [['Com folga (3★)', { ok: true, est: 3 }], ['Cumprimos (2★)', { ok: true, est: 2 }], ['Por pouco (1★)', { ok: true, est: 1 }], ['Não deu', { ok: false, motivo: 'Não foi desta vez.' }]];
  const escolha = await dialog({
    title: E.nome, text: 'Use só se o jogo não registrou sozinho. Vale a palavra dos dois.',
    buttons: [...opcoes.map(([label, value]) => ({ label, value, cls: 'soft' })), { label: 'Cancelar', value: null, cls: 'ghost' }]
  });
  if (!escolha) return;
  aplicar(i, k, escolha);
  repaint();
}

function concluida(i) {
  const s = st(), F = hist().fases[i], f = s.fases[i];
  const duelos = f.etapas.filter(x => x.vencedor);
  const ultima = i === NFASES - 1;
  const novo = f.novo; if (novo) { f.novo = false; save(); }
  return h('div', { class: 'screen' },
    header(`Fase ${i + 1}`),
    h('div', { class: 'ilha-capa fase feita' }, h('span', { class: 'kicker' }, F.lugar), h('h2', null, F.titulo),
      h('p', { class: 'ilha-premio' }, f.est ? '★'.repeat(f.est) + '☆'.repeat(3 - f.est) : '',
        duelos.map(d => ` 🐚 ${d.vencedor === 'eu' ? me() : par()}`).join(''))),
    h('div', { class: 'narr' }, F.depois.map(p => h('p', null, txt(p)))),
    h('div', { class: 'ilha-pagina' + (novo ? ' nova' : '') }, h('span', { class: 'kicker' }, novo ? 'Página nova no diário' : 'Diário'), h('p', null, txt(F.pagina))),
    h('div', { class: 'grow' }),
    ultima
      ? h('button', { class: 'btn big', onclick: () => go(final, { ...T, replace: true }) }, 'Ver o final')
      : h('button', { class: 'btn big', onclick: () => back() }, 'Voltar ao mapa'));
}

function diario() {
  const H = hist();
  const paginas = H.fases.map((F, i) => (feita(i) ? F : null));
  return h('div', { class: 'screen' }, header('Diário de capa azul'),
    paginas.some(Boolean)
      ? h('div', { class: 'stack' }, paginas.map((F, i) => F && h('div', { class: 'ilha-pagina' }, h('span', { class: 'kicker' }, `Fase ${i + 1} · ${F.titulo}`), h('p', null, txt(F.pagina)))))
      : h('p', { class: 'muted' }, 'O diário ainda está em branco. Cada fase concluída acrescenta uma página.'));
}

function final() {
  const c = conchas(), est = estrelas();
  return h('div', { class: 'screen' }, header('A Ilha', { back: false }),
    h('div', { class: 'ilha-capa feita' }, h('span', { class: 'kicker' }, 'Fim da aventura'), h('h2', null, `${me()} e ${par()}`),
      h('p', null, txt(hist().final))),
    h('div', { class: 'stat-grid' },
      h('div', { class: 'stat' }, h('b', null, `${est}★`), h('span', null, `de ${ETAPAS.filter(e => e.some(x => x.tipo === 'coop')).length * 3} estrelas`)),
      h('div', { class: 'stat' }, h('b', null, `${c.eu} × ${c.par}`), h('span', null, 'conchas')),
      h('div', { class: 'stat' }, h('b', null, c.eu === c.par ? 'Empate' : c.eu > c.par ? me() : par()), h('span', null, 'mais conchas'))),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => go(ilhaHome, { ...T, root: true }) }, 'Voltar ao mapa'));
}
