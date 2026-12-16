// Rabisco às Cegas: um descreve uma figura, o outro desenha sem ver. Cada um no seu celular.
import { h, ico, fmtTime } from '../../core/util.js';
import { go, header, howTo, repaint, onCleanup, stars, back } from '../../core/ui.js';
import { S, save, par } from '../../core/store.js';
import { sfx, vibrate, keepAwake } from '../../core/sfx.js';
import { Rand, randomSeed } from '../../core/rng.js';
import { anotarResultado } from '../../core/resultado.js';

const T = { theme: 'festa' };
const TEMPO = [90, 90, 120];
const NIVEIS = ['Fácil', 'Médio', 'Difícil'];
const CORES = { preto: '#1d1d24', vermelho: '#e2403a', azul: '#2f6fe0', verde: '#2c9e55', laranja: '#f08a24' };
const FORMAS = ['circulo', 'quadrado', 'triangulo', 'estrela', 'coracao', 'seta', 'onda', 'losango', 'lua', 'cruz', 'casinha', 'raio'];
const st = () => (S.rabisco ||= { rodadas: 0, estrelas: 0, nivel: 0 });
let rodada = null; // { papel, seed, nivel, ate }

/* ---------- Figura ---------- */
// Formas desenhadas numa caixa de 100×100 centrada em (0,0), escaladas depois.
const PATH = {
  circulo: '<circle cx="0" cy="0" r="40"/>',
  quadrado: '<rect x="-38" y="-38" width="76" height="76"/>',
  triangulo: '<path d="M0-42L42 36H-42z"/>',
  estrela: '<path d="M0-44L11-14 43-14 17 5 27 37 0 18-27 37-17 5-43-14-11-14z"/>',
  coracao: '<path d="M0 38C-30 16-44 2-44-16-44-32-30-40-18-40-8-40-2-34 0-28 2-34 8-40 18-40 30-40 44-32 44-16 44 2 30 16 0 38z"/>',
  seta: '<path d="M-42-12H8V-32L42 0 8 32V12H-42z"/>',
  onda: '<path d="M-44 0C-33-26-22-26-11 0S11 26 22 0 33-26 44 0" fill="none" stroke-width="9"/>',
  losango: '<path d="M0-44L34 0 0 44-34 0z"/>',
  lua: '<path d="M10-40A40 40 0 1 0 10 40 30 30 0 1 1 10-40z"/>',
  cruz: '<path d="M-12-42H12V-12H42V12H12V42H-12V12H-42V-12H-12z"/>',
  casinha: '<path d="M-36-4L0-40 36-4V40H-36z"/>',
  raio: '<path d="M8-44L-28 6H-2L-10 44 28-8H2z"/>'
};
const NOME = { circulo: 'círculo', quadrado: 'quadrado', triangulo: 'triângulo', estrela: 'estrela', coracao: 'coração', seta: 'seta', onda: 'linha em onda', losango: 'losango', lua: 'lua', cruz: 'cruz', casinha: 'casinha', raio: 'raio' };

export function gerarFigura(seed, nivel) {
  const R = new Rand(seed);
  const n = [3, 4 + R.int(2), 6][nivel];
  const casas = R.shuffle([...Array(9).keys()]).slice(0, n);
  const formas = R.shuffle(FORMAS).slice(0, n);
  const cores = Object.keys(CORES);
  return casas.map((casa, i) => ({
    forma: formas[i],
    cor: nivel === 0 ? 'preto' : R.pick(cores),
    x: 50 + (casa % 3) * 100 + (nivel === 2 ? R.int(31) - 15 : 0),
    y: 50 + Math.floor(casa / 3) * 100 + (nivel === 2 ? R.int(31) - 15 : 0),
    tam: nivel === 0 ? 0.8 : [0.55, 0.8, 1][R.int(3)],
    giro: nivel === 2 ? R.pick([0, 45, 90, 180, 270]) : 0,
    cheia: nivel === 0 ? false : R.int(2) === 1
  }));
}

function svgFigura(fig) {
  const corpo = fig.map(f => {
    const c = CORES[f.cor];
    const estilo = f.forma === 'onda' ? `stroke="${c}" fill="none"` : f.cheia ? `fill="${c}" stroke="${c}"` : `fill="none" stroke="${c}"`;
    return `<g transform="translate(${f.x} ${f.y}) rotate(${f.giro}) scale(${f.tam})" ${estilo} stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${PATH[f.forma]}</g>`;
  }).join('');
  return h('div', { class: 'rb-figura', html: `<svg viewBox="0 0 300 300" role="img" aria-label="${fig.map(f => NOME[f.forma]).join(', ')}">${corpo}</svg>` });
}

/* ---------- Menu ---------- */
export function rabiscoHome() {
  const s = st();
  return h('div', { class: 'screen' },
    header('Rabisco às Cegas'),
    h('div', { class: 'festa-capa rabisco' },
      h('span', { class: 'kicker' }, 'Cooperativo · cada um no seu celular'),
      h('h2', null, 'Descreva sem mostrar. Desenhe sem ver.'),
      h('p', null, 'Um vê uma figura e descreve só com palavras. O outro desenha no celular. No fim, comparem.')),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Dificuldade'),
      h('div', { class: 'chips' }, NIVEIS.map((t, i) => h('button', { class: 'chip', 'aria-pressed': String(i === s.nivel), onclick: () => { s.nivel = i; save(); repaint(); } }, t)))),
    h('p', { class: 'small muted' }, ['3 formas, tudo em preto.', '4 ou 5 formas, com cores e tamanhos.', '6 formas, cores, tamanhos, giradas e fora do lugar.'][s.nivel] + ` ${fmtTime(TEMPO[s.nivel])} por rodada.`),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Nesta rodada, eu…'),
      h('div', { class: 'stack' },
        h('button', { class: 'opt', onclick: () => comecar('descrevo') }, h('span', { class: 'l' }, ico('eye')), h('span', null, h('b', null, 'Descrevo'), h('br'), h('small', { class: 'muted' }, 'Vejo a figura e falo'))),
        h('button', { class: 'opt', onclick: () => comecar('desenho') }, h('span', { class: 'l' }, ico('pencil')), h('span', null, h('b', null, 'Desenho'), h('br'), h('small', { class: 'muted' }, 'Ouço e desenho sem ver'))))),
    h('div', { class: 'stat-grid' },
      h('div', { class: 'stat' }, h('b', null, s.rodadas), h('span', null, 'rodadas')),
      h('div', { class: 'stat' }, h('b', null, s.rodadas ? (s.estrelas / s.rodadas).toFixed(1) : '—'), h('span', null, 'estrelas por rodada'))),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Combinem quem descreve e quem desenha. Cada um escolhe o seu papel no próprio celular.',
  'Toquem em Valendo juntos. Quem descreve vê a figura; quem desenha vê uma folha em branco.',
  'Quem descreve só fala: nada de mostrar a tela, apontar ou fazer gestos. Vale dizer forma, cor, tamanho e onde fica ("no canto de cima, à esquerda").',
  'Quem desenha pode perguntar à vontade.',
  'No fim do tempo, coloquem os celulares lado a lado. Quem descreveu dá de 0 a 3 estrelas e os dois marcam o mesmo número. Depois, troquem os papéis.'
]);

function comecar(papel, trocar = false) {
  rodada = { papel, seed: randomSeed(20), nivel: st().nivel, ate: 0, fim: false };
  go(tela, { ...T, replace: trocar });
}

/* ---------- Rodada ---------- */
function tela() {
  if (!rodada) return rabiscoHome();
  const r = rodada;
  if (r.fim) return avaliar(r);
  const relogio = h('div', { class: 'rb-relogio' }, r.ate ? '' : fmtTime(TEMPO[r.nivel]));
  if (r.ate) {
    const iv = setInterval(() => {
      const s = (r.ate - Date.now()) / 1000;
      if (s <= 0) { clearInterval(iv); r.fim = true; sfx.alarm(); vibrate([200, 80, 200]); repaint(); return; }
      relogio.textContent = fmtTime(s);
      relogio.classList.toggle('low', s < 15);
    }, 200);
    onCleanup(() => clearInterval(iv));
    keepAwake(true); onCleanup(() => keepAwake(false));
  }
  const iniciar = h('button', { class: 'btn big', onclick: () => { r.ate = Date.now() + TEMPO[r.nivel] * 1000; sfx.go(); repaint(); } }, 'Valendo!');
  if (r.papel === 'descrevo') {
    return h('div', { class: 'screen' }, header('Rabisco às Cegas'),
      h('div', { class: 'rb-topo' }, h('span', { class: 'pill' }, 'Você descreve · não mostre a tela'), relogio),
      r.ate ? svgFigura(gerarFigura(r.seed, r.nivel)) : h('div', { class: 'rb-figura escondida' }, h('p', null, 'A figura aparece quando vocês tocarem em Valendo.')),
      r.ate ? h('p', { class: 'hint' }, 'Só palavras: forma, cor, tamanho e posição. Sem gestos.') : null,
      h('div', { class: 'grow' }),
      r.ate ? h('button', { class: 'btn soft', onclick: () => { r.fim = true; repaint(); } }, 'Terminamos antes do tempo') : iniciar);
  }
  // quem desenha
  r.tinta ||= 'preto'; r.grossura ||= 6; r.tracos ||= [];
  const canvas = h('canvas', { class: 'rb-papel', width: 600, height: 600 });
  const ctx = canvas.getContext('2d');
  const desenhar = () => {
    ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, 600, 600);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const t of r.tracos) {
      ctx.strokeStyle = CORES[t.cor]; ctx.lineWidth = t.g * 2;
      ctx.beginPath(); t.p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (t.p.length === 1) ctx.lineTo(t.p[0][0] + 0.1, t.p[0][1]);
      ctx.stroke();
    }
  };
  let atual = null;
  const ponto = e => { const b = canvas.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * 600), Math.round((e.clientY - b.top) / b.height * 600)]; };
  canvas.addEventListener('pointerdown', e => {
    if (!r.ate) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ }
    atual = { cor: r.tinta, g: r.grossura, p: [ponto(e)] }; r.tracos.push(atual); desenhar();
  });
  canvas.addEventListener('pointermove', e => { if (atual) { atual.p.push(ponto(e)); desenhar(); } });
  const soltar = () => { atual = null; };
  canvas.addEventListener('pointerup', soltar); canvas.addEventListener('pointercancel', soltar);
  setTimeout(desenhar, 0);
  const ferramentas = h('div', { class: 'rb-ferr' },
    Object.keys(CORES).map(k => h('button', { class: 'rb-tinta' + (r.tinta === k ? ' on' : ''), style: `background:${CORES[k]}`, 'aria-label': k, onclick: () => { r.tinta = k; repaint(); } })),
    h('button', { class: 'chip', 'aria-pressed': String(r.grossura === 12), onclick: () => { r.grossura = r.grossura === 12 ? 6 : 12; repaint(); } }, 'Traço grosso'),
    h('button', { class: 'chip', disabled: !r.tracos.length, onclick: () => { r.tracos.pop(); repaint(); } }, 'Desfazer'),
    h('button', { class: 'chip', disabled: !r.tracos.length, onclick: () => { r.tracos = []; repaint(); } }, 'Limpar'));
  return h('div', { class: 'screen' }, header('Rabisco às Cegas'),
    h('div', { class: 'rb-topo' }, h('span', { class: 'pill par' }, `Ouça ${par()} e desenhe`), relogio),
    h('div', { class: 'rb-papel-box' + (r.ate ? '' : ' parado') }, canvas, r.ate ? null : h('p', null, 'Toquem em Valendo juntos.')),
    ferramentas,
    h('div', { class: 'grow' }),
    r.ate ? h('button', { class: 'btn soft', onclick: () => { r.fim = true; repaint(); } }, 'Terminamos antes do tempo') : iniciar);
}

function avaliar(r) {
  const fig = gerarFigura(r.seed, r.nivel);
  const marcar = n => {
    const s = st(); s.rodadas++; s.estrelas += n; save();
    anotarResultado('rabisco', { nota: n });
    if (n === 3) { sfx.win(); vibrate([40, 40, 40]); } else if (n) sfx.good(); else sfx.wrong();
    rodada = { ...r, nota: n };
    repaint();
  };
  if (r.nota != null) {
    return h('div', { class: 'screen' }, header('Rabisco às Cegas', { back: false }),
      h('div', { class: 'panel center' }, h('h2', null, ['Abstrato demais!', 'Deu para reconhecer', 'Muito parecido!', 'Igualzinho!'][r.nota]), stars(r.nota, 3, 'big')),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => comecar(r.papel === 'descrevo' ? 'desenho' : 'descrevo', true) }, `Próxima: agora eu ${r.papel === 'descrevo' ? 'desenho' : 'descrevo'}`),
      h('button', { class: 'btn ghost', onclick: () => { rodada = null; back(); } }, 'Parar por aqui'));
  }
  return h('div', { class: 'screen' }, header('Rabisco às Cegas', { back: false }),
    h('h2', null, 'Tempo! Comparem lado a lado.'),
    r.papel === 'descrevo' ? svgFigura(fig) : h('p', { class: 'muted' }, `Mostre o desenho para ${par()} e veja a figura no celular de ${par()}.`),
    r.papel === 'desenho' && h('div', { class: 'rb-papel-box' }, desenhoFinal(r)),
    h('span', { class: 'lab' }, r.papel === 'descrevo' ? 'Quanto ficou parecido? Fale o número em voz alta.' : `Quantas estrelas ${par()} deu?`),
    h('div', { class: 'nums' }, [0, 1, 2, 3].map(n => h('button', { class: 'btn soft small', onclick: () => marcar(n) }, n === 1 ? '1 estrela' : `${n} estrelas`))));
}

function desenhoFinal(r) {
  const canvas = h('canvas', { class: 'rb-papel', width: 600, height: 600 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, 600, 600);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const t of r.tracos || []) {
    ctx.strokeStyle = CORES[t.cor]; ctx.lineWidth = t.g * 2;
    ctx.beginPath(); t.p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (t.p.length === 1) ctx.lineTo(t.p[0][0] + 0.1, t.p[0][1]);
    ctx.stroke();
  }
  return canvas;
}

export { tela as rabiscoJogo };
