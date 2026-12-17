// Labirinto Cego: quem guia vê o labirinto inteiro; quem explora anda sem ver nada, só pela voz.
import { h, fmtTime } from '../../core/util.js';
import { toast, confirmDlg } from '../../core/ui.js';
import { par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { Rand } from '../../core/rng.js';

const TAM = [5, 7, 9], CHAVES = [1, 2, 3], ARMAD = [1, 3, 5], TEMPO = [180, 240, 300];
const CIMA = 1, DIR = 2, BAIXO = 4, ESQ = 8;
const LETRAS = 'ABCDEFGHI';

export function gerarLabirinto(seed, dif) {
  const R = new Rand(seed);
  const N = TAM[dif];
  const abertos = Array(N * N).fill(0);
  const viz = i => {
    const x = i % N, y = Math.floor(i / N), out = [];
    if (y > 0) out.push([i - N, CIMA, BAIXO]);
    if (x < N - 1) out.push([i + 1, DIR, ESQ]);
    if (y < N - 1) out.push([i + N, BAIXO, CIMA]);
    if (x > 0) out.push([i - 1, ESQ, DIR]);
    return out;
  };
  // Labirinto perfeito (um caminho só entre dois pontos), cavado em profundidade.
  const vis = Array(N * N).fill(false);
  const pilha = [R.int(N * N)];
  vis[pilha[0]] = true;
  while (pilha.length) {
    const i = pilha[pilha.length - 1];
    const op = R.shuffle(viz(i).filter(([j]) => !vis[j]));
    if (!op.length) { pilha.pop(); continue; }
    const [j, a, b] = op[0];
    abertos[i] |= a; abertos[j] |= b; vis[j] = true; pilha.push(j);
  }
  const inicio = (N - 1) * N, saida = N - 1;
  // Caminhos a partir do início.
  const pai = Array(N * N).fill(-1), dist = Array(N * N).fill(-1);
  dist[inicio] = 0;
  const fila = [inicio];
  while (fila.length) {
    const i = fila.shift();
    for (const [j, a] of viz(i)) if ((abertos[i] & a) && dist[j] < 0) { dist[j] = dist[i] + 1; pai[j] = i; fila.push(j); }
  }
  const caminhoAte = j => { const out = []; while (j >= 0) { out.push(j); j = pai[j]; } return out; };
  const essencial = new Set(caminhoAte(saida));
  const principal = new Set(essencial);
  // Chaves nos becos sem saída mais longe do caminho principal.
  const longe = i => { let k = 0, j = i; while (!principal.has(j)) { j = pai[j]; k++; } return k; };
  const becos = [];
  for (let i = 0; i < N * N; i++) {
    const portas = [CIMA, DIR, BAIXO, ESQ].filter(b => abertos[i] & b).length;
    if (portas === 1 && i !== inicio && i !== saida && !principal.has(i)) becos.push(i);
  }
  const ordenados = R.shuffle(becos).sort((a, b) => longe(b) - longe(a));
  const chaves = ordenados.slice(0, CHAVES[dif]);
  for (const k of chaves) caminhoAte(k).forEach(x => essencial.add(x));
  // Armadilhas fora de qualquer caminho necessário, de preferência coladas nele (parecem atalhos).
  const livres = [];
  for (let i = 0; i < N * N; i++) if (!essencial.has(i)) livres.push(i);
  const colada = i => viz(i).some(([j, a]) => (abertos[i] & a) && essencial.has(j));
  const armadilhas = [...R.shuffle(livres.filter(colada)), ...R.shuffle(livres.filter(i => !colada(i)))].slice(0, ARMAD[dif]);
  return { N, abertos, inicio, saida, chaves, armadilhas };
}

export const coord = (L, i) => LETRAS[i % L.N] + (Math.floor(i / L.N) + 1);

export const LABIRINTO = {
  id: 'labirinto', nome: 'Labirinto Cego', icon: 'compass', cronometrado: true,
  desc: 'Um vê o labirinto inteiro. O outro anda por ele sem ver nada, guiado só pela voz.',
  papeis: [
    { nome: 'Eu guio', desc: 'Vejo o labirinto e falo' },
    { nome: 'Eu exploro', desc: 'Ando às cegas, ouvindo' }
  ],
  difs: ['Fácil', 'Médio', 'Difícil'],
  difDesc: [0, 1, 2].map(d => `${TAM[d]}×${TAM[d]}, ${CHAVES[d]} ${CHAVES[d] === 1 ? 'chave' : 'chaves'}, ${ARMAD[d]} ${ARMAD[d] === 1 ? 'armadilha' : 'armadilhas'} e ${fmtTime(TEMPO[d])}.`),
  regras: [
    'Quem guia vê o labirinto: as paredes, as chaves, as armadilhas e a saída. Quem explora vê só setas e a casa onde está, como "C4".',
    'Quem explora anda com as setas. Bateu na parede? O celular vibra e conta uma batida.',
    'Peguem todas as chaves antes de ir para a saída. Sem elas, a porta não abre.',
    'Cair numa armadilha manda de volta para o começo e tira 10 segundos do relógio.',
    'Toquem juntos em Valendo. Sem o modo online, quem guia não vê onde o par está: perguntem a casa ("onde você está?") e usem o toque no mapa para marcar.',
    'Quem explora vê a vitória na hora. Quem guia toca em "Saímos!" quando o par avisar.'
  ],
  novo: (seed, dif, papel) => {
    const L = gerarLabirinto(seed, dif);
    return { pos: L.inicio, pegas: [], batidas: 0, quedas: 0, marca: null, posPar: null, tempo: TEMPO[dif] };
  },

  tela(c, api) {
    const L = gerarLabirinto(c.seed, c.dif);
    return c.papel === 0 ? guia(c, L, api) : explorador(c, L, api);
  },

  aoEvento(c, ev, api) {
    if (ev.t !== 'pos' || c.papel !== 0) return;
    c.posPar = ev.pos; c.pegasPar = ev.chaves; c.batidasPar = ev.batidas;
    if (ev.fim) api.terminar(resultado(c, true));
  },

  aoTempo(c, api) {
    if (c.papel === 1) api.terminar({ venceu: false, estrelas: 0, titulo: 'O tempo acabou', texto: 'O labirinto venceu desta vez.' });
    else confirmDlg('O tempo acabou', `${par()} chegou a sair?`, 'Saímos!', 'Não deu').then(s => api.terminar(s ? resultado(c, true) : { venceu: false, estrelas: 0, titulo: 'O tempo acabou', texto: 'O labirinto venceu desta vez.' }));
  }
};

function resultado(c) {
  const sobra = Math.max(0, (c.ate - Date.now()) / 1000), total = c.tempo;
  const est = sobra >= total * 0.5 ? 3 : sobra >= total * 0.25 ? 2 : 1;
  return { venceu: true, estrelas: est, titulo: 'Saíram do labirinto!', texto: `Sobraram ${fmtTime(sobra)}.` + (c.papel === 1 ? ` Batidas: ${c.batidas}. Armadilhas: ${c.quedas}.` : '') };
}

function explorador(c, L, api) {
  const mover = (bit, nome) => {
    if (c.fase !== 'jogando') return;
    const N = L.N, i = c.pos;
    if (!(L.abertos[i] & bit)) {
      c.batidas++; vibrate(140); sfx.batida();
      toast(`Parede! (${nome})`, 900);
    } else {
      c.pos = i + { [CIMA]: -N, [DIR]: 1, [BAIXO]: N, [ESQ]: -1 }[bit];
      sfx.tick();
      if (L.armadilhas.includes(c.pos)) {
        c.quedas++; c.pos = L.inicio; c.ate -= 10000;
        vibrate([300, 100, 300]); sfx.boom();
        toast('Armadilha! De volta ao começo, e menos 10 segundos.', 2600);
      } else if (L.chaves.includes(c.pos) && !c.pegas.includes(c.pos)) {
        c.pegas.push(c.pos); sfx.good(); vibrate([40, 40, 40]);
        toast(`Achou uma chave! (${c.pegas.length} de ${L.chaves.length})`, 2000);
      } else if (c.pos === L.saida) {
        if (c.pegas.length === L.chaves.length) {
          api.enviar('pos', { pos: c.pos, chaves: c.pegas.length, batidas: c.batidas, fim: true });
          api.terminar(resultado(c, true));
          return;
        }
        sfx.wrong();
        toast(`A saída está trancada: faltam ${L.chaves.length - c.pegas.length} ${L.chaves.length - c.pegas.length === 1 ? 'chave' : 'chaves'}.`, 2400);
      }
    }
    api.enviar('pos', { pos: c.pos, chaves: c.pegas.length, batidas: c.batidas });
    api.salvar(); api.repaint();
  };
  const seta = (bit, txt, nome, cls) => h('button', { class: 'lb-seta ' + cls, 'aria-label': nome, onclick: () => mover(bit, nome) }, txt);
  return [
    h('div', { class: 'lb-onde' }, h('small', null, 'Você está em'), h('b', null, coord(L, c.pos))),
    h('div', { class: 'lb-status' },
      h('span', null, `🔑 ${c.pegas.length} de ${L.chaves.length}`),
      h('span', null, `Batidas: ${c.batidas}`),
      h('span', null, `Armadilhas: ${c.quedas}`)),
    h('div', { class: 'lb-pad' },
      seta(CIMA, '▲', 'para cima', 'c'), seta(ESQ, '◀', 'para a esquerda', 'e'),
      h('span', { class: 'lb-meio' }, '●'),
      seta(DIR, '▶', 'para a direita', 'd'), seta(BAIXO, '▼', 'para baixo', 'b')),
    h('p', { class: 'hint center' }, `Você não vê o labirinto. Ouça ${par()} e avise quando bater ou achar algo.`)
  ];
}

function guia(c, L, api) {
  const N = L.N, S = 300 / N;
  const linhas = [];
  for (let i = 0; i < N * N; i++) {
    const x = (i % N) * S, y = Math.floor(i / N) * S, a = L.abertos[i];
    if (!(a & CIMA)) linhas.push(`M${x} ${y}h${S}`);
    if (!(a & ESQ)) linhas.push(`M${x} ${y}v${S}`);
    if (i % N === N - 1 && !(a & DIR)) linhas.push(`M${x + S} ${y}v${S}`);
    if (Math.floor(i / N) === N - 1 && !(a & BAIXO)) linhas.push(`M${x} ${y + S}h${S}`);
  }
  const centro = i => [(i % N) * S + S / 2, Math.floor(i / N) * S + S / 2];
  const marcador = (i, txt, cls) => { const [x, y] = centro(i); return `<text x="${x}" y="${y + S * 0.18}" font-size="${S * 0.5}" text-anchor="middle" class="${cls}">${txt}</text>`; };
  const rotulos = [...Array(N).keys()].map(k => `<text x="${k * S + S / 2}" y="-6" text-anchor="middle" class="lb-rot">${LETRAS[k]}</text><text x="-8" y="${k * S + S / 2 + 4}" text-anchor="end" class="lb-rot">${k + 1}</text>`).join('');
  let extra = '';
  if (c.marca != null) { const [x, y] = centro(c.marca); extra += `<circle cx="${x}" cy="${y}" r="${S * 0.36}" class="lb-marca"/>`; }
  if (c.posPar != null) { const [x, y] = centro(c.posPar); extra += `<circle cx="${x}" cy="${y}" r="${S * 0.26}" class="lb-par"/>`; }
  const svg = `<svg viewBox="-22 -22 334 334" class="lb-svg" aria-label="Labirinto">
    <rect x="0" y="0" width="300" height="300" class="lb-chao"/>
    ${marcador(L.inicio, '🚩', '')}${marcador(L.saida, '🚪', '')}
    ${L.chaves.map(k => marcador(k, '🔑', '')).join('')}
    ${L.armadilhas.map(k => marcador(k, '🕳️', '')).join('')}
    ${extra}
    <path d="${linhas.join('')}" class="lb-parede"/>${rotulos}</svg>`;
  const mapa = h('div', { class: 'lb-mapa', html: svg });
  mapa.addEventListener('click', ev => {
    const svgEl = mapa.querySelector('svg');
    const pt = svgEl.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svgEl.getScreenCTM().inverse());
    if (p.x < 0 || p.y < 0 || p.x >= 300 || p.y >= 300) return;
    const i = Math.floor(p.y / S) * N + Math.floor(p.x / S);
    c.marca = c.marca === i ? null : i;
    api.salvar(); api.repaint();
  });
  return [
    h('div', { class: 'lb-status' },
      h('span', null, `Começo ${coord(L, L.inicio)}`),
      h('span', null, `Saída ${coord(L, L.saida)}`),
      c.online && c.posPar != null ? h('span', { class: 'on' }, `${par()} em ${coord(L, c.posPar)} · 🔑 ${c.pegasPar || 0}`) : null),
    mapa,
    h('p', { class: 'hint center' }, c.online ? `O ponto azul é ${par()}. Toque no mapa para marcar um lugar.` : `Pergunte a casa onde ${par()} está e toque no mapa para marcar.`),
    h('button', { class: 'btn soft', onclick: () => api.terminar(resultado(c, true)) }, `${par()} saiu!`)
  ];
}
