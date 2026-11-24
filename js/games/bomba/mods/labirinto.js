import { h, ico } from '../../../core/util.js';

export const meta = { name: 'Labirinto às Cegas', rule: () => 'fala' };
const LETRAS = 'ABCDEFG';
// Paredes por casa: 1 = cima, 2 = direita, 4 = baixo, 8 = esquerda.

export function gen(R, diff) {
  const n = diff === 1 ? 5 : diff === 2 ? 6 : 7;
  const walls = new Array(n * n).fill(15);
  const start = R.int(n * n);
  const seen = new Array(n * n).fill(false);
  const st = [start];
  seen[start] = true;
  while (st.length) {
    const c = st[st.length - 1];
    const x = c % n, y = Math.floor(c / n);
    const nb = [];
    if (y > 0 && !seen[c - n]) nb.push([c - n, 1, 4]);
    if (x < n - 1 && !seen[c + 1]) nb.push([c + 1, 2, 8]);
    if (y < n - 1 && !seen[c + n]) nb.push([c + n, 4, 1]);
    if (x > 0 && !seen[c - 1]) nb.push([c - 1, 8, 2]);
    if (!nb.length) { st.pop(); continue; }
    const [m, b1, b2] = R.pick(nb);
    walls[c] &= ~b1;
    walls[m] &= ~b2;
    seen[m] = true;
    st.push(m);
  }
  const dist = bfs(walls, n, start);
  const max = Math.max(...dist);
  const far = dist.map((d, i) => [d, i]).filter(([d]) => d >= Math.ceil(max * 0.6) && d >= 4).map(([, i]) => i);
  const goal = far.length ? R.pick(far) : dist.indexOf(max);
  return { n, walls, start, goal, steps: dist[goal] };
}

export function bfs(walls, n, start) {
  const dist = new Array(n * n).fill(-1);
  dist[start] = 0;
  const q = [start];
  while (q.length) {
    const c = q.shift();
    for (const [b, d] of [[1, -n], [2, 1], [4, n], [8, -1]]) {
      if (!(walls[c] & b)) {
        const m = c + d;
        if (dist[m] < 0) { dist[m] = dist[c] + 1; q.push(m); }
      }
    }
  }
  return dist;
}

export function bomb({ params, api }) {
  const { n, walls, start, goal } = params;
  let pos = start;
  const grid = h('div', { class: 'maze-grid', style: `--n:${n}` });
  const cells = [];
  grid.append(h('span', { class: 'lbl' }));
  for (let x = 0; x < n; x++) grid.append(h('span', { class: 'lbl' }, LETRAS[x]));
  for (let y = 0; y < n; y++) {
    grid.append(h('span', { class: 'lbl' }, y + 1));
    for (let x = 0; x < n; x++) { const c = h('span', { class: 'cell' }); cells.push(c); grid.append(c); }
  }
  const draw = () => cells.forEach((c, i) => { c.className = 'cell' + (i === pos ? ' me' : '') + (i === goal ? ' goal' : ''); });
  const move = (bit, d) => {
    if (!api.alive()) return;
    if (walls[pos] & bit) {
      api.strike('Bateu na parede');
      grid.classList.remove('hit'); void grid.offsetWidth; grid.classList.add('hit');
      return;
    }
    pos += d;
    draw();
    if (pos === goal) api.solve(); else api.tap();
  };
  const pad = h('div', { class: 'pad4' },
    h('button', { class: 'ar up', 'aria-label': 'Para cima', onclick: () => move(1, -n) }, ico('arrowU')),
    h('button', { class: 'ar left', 'aria-label': 'Para a esquerda', onclick: () => move(8, -1) }, ico('arrowL')),
    h('button', { class: 'ar down', 'aria-label': 'Para baixo', onclick: () => move(4, n) }, ico('arrowD')),
    h('button', { class: 'ar right', 'aria-label': 'Para a direita', onclick: () => move(2, 1) }, ico('arrowR')));
  draw();
  return h('div', { class: 'maze' },
    h('p', { class: 'mod-hint' }, 'Você é o círculo. Leve até a bandeira. As paredes são invisíveis para você: bater numa conta como erro.'),
    grid, pad);
}

export function manual({ params }) {
  const { n, walls, start, goal } = params;
  const s = 38, pad = 24, W = pad + n * s + 6;
  let d = '';
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = Math.floor(i / n), X = pad + x * s, Y = pad + y * s;
    if (walls[i] & 1) d += `M${X} ${Y}h${s}`;
    if (walls[i] & 8) d += `M${X} ${Y}v${s}`;
    if (x === n - 1 && walls[i] & 2) d += `M${X + s} ${Y}v${s}`;
    if (y === n - 1 && walls[i] & 4) d += `M${X} ${Y + s}h${s}`;
  }
  const cx = i => pad + (i % n) * s + s / 2;
  const cy = i => pad + Math.floor(i / n) * s + s / 2;
  let labels = '';
  for (let x = 0; x < n; x++) labels += `<text x="${pad + x * s + s / 2}" y="16" text-anchor="middle">${LETRAS[x]}</text>`;
  for (let y = 0; y < n; y++) labels += `<text x="10" y="${pad + y * s + s / 2 + 5}" text-anchor="middle">${y + 1}</text>`;
  const gx = cx(goal), gy = cy(goal);
  const svg = `<svg viewBox="0 0 ${W} ${W}" role="img" aria-label="Mapa do labirinto">
    <g font-family="Share Tech Mono, monospace" font-size="14" fill="#6b6152">${labels}</g>
    <rect x="${pad}" y="${pad}" width="${n * s}" height="${n * s}" fill="#fff" rx="4"/>
    <path d="${d}" stroke="#211c15" stroke-width="4" stroke-linecap="round" fill="none"/>
    <circle cx="${cx(start)}" cy="${cy(start)}" r="11" fill="#e8553f"/>
    <path d="M${gx - 8} ${gy + 11}V${gy - 12}l15 6-15 6" fill="#e0a100" stroke="#7a5600" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
  return h('div', { class: 'man-maze' },
    h('p', null, 'Guie seu par do círculo vermelho até a bandeira, falando direções ("duas para baixo"). Seu par não vê as paredes e você não vê o círculo andar: peça para contar cada passo em voz alta.'),
    h('div', { class: 'maze-svg', html: svg }));
}
