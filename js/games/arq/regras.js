// Regras do Arquipélago, sem tela: mapa, ilhas, frota, radar, pistas e cartas.
import { Rand, hash } from '../../core/rng.js';

export const N = 8;
export const COLS = 'ABCDEFGH';
export const rc = i => [Math.floor(i / N), i % N];
export const idx = (r, c) => r * N + c;
export const dentro = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
export const nome = i => COLS[i % N] + (Math.floor(i / N) + 1);

export const NAVIOS = [
  { id: 'g', nome: 'Galeão', tam: 3, art: 'o', meu: 'meu' },
  { id: 'e', nome: 'Escuna', tam: 2, art: 'a', meu: 'minha' },
  { id: 's', nome: 'Saveiro', tam: 2, art: 'o', meu: 'meu' }
];
export const EXTRAS = ['tesouro', 'arm1', 'arm2', 'espiao'];
export const EXTRA_NOME = { tesouro: 'Tesouro', arm1: 'Armadilha', arm2: 'Armadilha', espiao: 'Espião' };

const viz4 = i => { const [a, b] = rc(i); return [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]].filter(([x, y]) => dentro(x, y)).map(([x, y]) => idx(x, y)); };
const viz8 = i => {
  const [a, b] = rc(i), out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if ((dr || dc) && dentro(a + dr, b + dc)) out.push(idx(a + dr, b + dc));
  return out;
};

// Três ilhas (3, 2 e 1 casas), iguais nos dois mares porque saem da semente do código.
export function ilhas(seed) {
  const r = new Rand(hash('arq-ilhas', seed));
  const terra = new Set();
  const livre = j => !terra.has(j) && !viz8(j).some(k => terra.has(k));
  for (const tam of [3, 2, 1]) {
    for (let t = 0; t < 200; t++) {
      const ini = idx(1 + r.int(6), 1 + r.int(6));
      if (!livre(ini)) continue;
      const ilha = [ini];
      for (let g = 0; g < 30 && ilha.length < tam; g++) {
        const cand = viz4(r.pick(ilha)).filter(j => !ilha.includes(j) && livre(j));
        if (cand.length) ilha.push(r.pick(cand));
      }
      if (ilha.length < tam) continue;
      ilha.forEach(j => terra.add(j));
      break;
    }
  }
  return [...terra].sort((a, b) => a - b);
}

export const frotaVazia = () => ({ navios: {}, tesouro: null, arm1: null, arm2: null, espiao: null });

export function celulasNavio(ini, tam, vertical) {
  const [r, c] = rc(ini);
  const out = [];
  for (let k = 0; k < tam; k++) {
    const rr = r + (vertical ? k : 0), cc = c + (vertical ? 0 : k);
    if (!dentro(rr, cc)) return null;
    out.push(idx(rr, cc));
  }
  return out;
}

export function ocupadas(f, exceto) {
  const s = new Set();
  for (const n of NAVIOS) if (n.id !== exceto && f.navios[n.id]) f.navios[n.id].cells.forEach(i => s.add(i));
  for (const k of EXTRAS) if (k !== exceto && f[k] != null) s.add(f[k]);
  return s;
}

export function podeNavio(f, terra, id, cells) {
  if (!cells) return false;
  const oc = ocupadas(f, id);
  return cells.every(i => !terra.includes(i) && !oc.has(i));
}
export const podeExtra = (f, terra, k, i) => !terra.includes(i) && !ocupadas(f, k).has(i);

export const completa = (f, classico) => NAVIOS.every(n => f.navios[n.id]) && (classico || EXTRAS.every(k => f[k] != null));

export function sortear(terra, classico, rnd = Math.random) {
  for (let t = 0; t < 300; t++) {
    const f = frotaVazia();
    let ok = true;
    for (const n of NAVIOS) {
      let feito = false;
      for (let k = 0; k < 200 && !feito; k++) {
        const v = rnd() < 0.5;
        const cells = celulasNavio(Math.floor(rnd() * N * N), n.tam, v);
        if (podeNavio(f, terra, n.id, cells)) { f.navios[n.id] = { cells, hits: [], v }; feito = true; }
      }
      if (!feito) { ok = false; break; }
    }
    if (ok && !classico) {
      for (const k of EXTRAS) {
        let feito = false;
        for (let j = 0; j < 200 && !feito; j++) {
          const i = Math.floor(rnd() * N * N);
          if (podeExtra(f, terra, k, i)) { f[k] = i; feito = true; }
        }
        if (!feito) { ok = false; break; }
      }
    }
    if (ok) return f;
  }
  return null;
}

export const navioEm = (f, i) => NAVIOS.find(n => f.navios[n.id] && f.navios[n.id].cells.includes(i)) || null;
export const afundado = nv => nv.cells.every(i => nv.hits.includes(i));
export const intactas = f => NAVIOS.flatMap(n => {
  const nv = f.navios[n.id];
  return nv ? nv.cells.filter(i => !nv.hits.includes(i)) : [];
});

// Radar: partes de navio inteiras na área 3×3 em volta do centro.
export function radar(f, centro) {
  const [r, c] = rc(centro);
  return intactas(f).filter(i => { const [a, b] = rc(i); return Math.abs(a - r) <= 1 && Math.abs(b - c) <= 1; }).length;
}
export const areaRadar = centro => [centro, ...viz8(centro)];

// Farol: partes inteiras numa linha (t = 'L', v = 0..7) ou coluna (t = 'C').
export const farol = (f, t, v) => intactas(f).filter(i => (t === 'L' ? rc(i)[0] === v : rc(i)[1] === v)).length;

// Pista do espião: linha ou coluna de uma parte de navio ainda inteira.
export function pista(f, rnd = Math.random) {
  const l = intactas(f);
  if (!l.length) return null;
  const [r, c] = rc(l[Math.floor(rnd() * l.length)]);
  return rnd() < 0.5 ? { t: 'L', v: r } : { t: 'C', v: c };
}
export const eixoTexto = (t, v) => (t === 'L' ? `linha ${v + 1}` : `coluna ${COLS[v]}`);
export const pistaTexto = p => `tem navio na ${eixoTexto(p.t, p.v)}`;

// Mover um navio sem girar. Navio atingido não se move.
export function moverCelulas(f, terra, id, dr, dc) {
  const nv = f.navios[id];
  if (!nv || nv.hits.length) return null;
  const cells = [];
  for (const i of nv.cells) {
    const [r, c] = rc(i);
    if (!dentro(r + dr, c + dc)) return null;
    cells.push(idx(r + dr, c + dc));
  }
  return podeNavio(f, terra, id, cells) ? cells : null;
}

export const CARTAS = {
  duplo: { nome: 'Tiro duplo', txt: 'Nesta vez, o primeiro tiro na água não encerra a sua vez: você ganha mais um. Não gasta a vez.' },
  sonar: { nome: 'Sonar', txt: 'Use o radar agora, mesmo se ele estiver recarregando. O radar gasta a vez.' },
  escudo: { nome: 'Escudo', txt: 'O próximo tiro que acertaria um navio seu bate no escudo. Não gasta a vez.' },
  reparo: { nome: 'Reparo', txt: 'Conserte uma parte atingida de um navio que ainda não afundou. Gasta a vez.' },
  farol: { nome: 'Farol', txt: 'Escolha uma linha ou coluna: seu par diz quantas partes de navio inteiras há nela. Gasta a vez.' },
  mare: { nome: 'Maré alta', txt: 'Mova um navio sem dano até 2 casas e ainda atire nesta vez.' }
};
export const TIPOS_CARTA = Object.keys(CARTAS);
export const carta = (code, role, k) => TIPOS_CARTA[hash('arq-carta', code, role, k) % TIPOS_CARTA.length];
export const quemComeca = seed => (hash('arq-vez', seed) % 2 === 0 ? 'host' : 'guest');
