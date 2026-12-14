// Regras dos jogos de tabuleiro, sem tela. Cada jogo tem:
//   novo() → estado; lances(e) → lances possíveis de quem joga; jogar(e, lance) → estado novo;
//   fim(e) → null ou { vencedor: 0 | 1 | null, motivo }; chave(lance) → texto único do lance.
// O jogador 0 começa. O estado é JSON puro: dá para salvar e mandar pela rede.

const copia = e => JSON.parse(JSON.stringify(e));

/* ---------------- Lig 4 ---------------- */
const L4_L = 6, L4_C = 7;
const l4 = (r, c) => r * L4_C + c;
function l4Linha(b, i) {
  const r = Math.floor(i / L4_C), c = i % L4_C, p = b[i];
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cel = [i];
    for (const s of [1, -1]) {
      let rr = r + dr * s, cc = c + dc * s;
      while (rr >= 0 && rr < L4_L && cc >= 0 && cc < L4_C && b[l4(rr, cc)] === p) { cel.push(l4(rr, cc)); rr += dr * s; cc += dc * s; }
    }
    if (cel.length >= 4) return cel;
  }
  return null;
}
export const LIG4 = {
  id: 'lig4', nome: 'Lig 4', L: L4_L, C: L4_C,
  novo: () => ({ b: Array(L4_L * L4_C).fill(0), vez: 0, n: 0, ult: null, linha: null, res: null }),
  lances: e => (e.res ? [] : [...Array(L4_C).keys()].filter(c => e.b[l4(0, c)] === 0)),
  chave: c => String(c),
  jogar(e0, c) {
    const e = copia(e0);
    let r = L4_L - 1;
    while (r >= 0 && e.b[l4(r, c)] !== 0) r--;
    if (r < 0) throw new Error('Coluna cheia');
    const i = l4(r, c);
    e.b[i] = e.vez + 1;
    e.ult = i; e.n++;
    const linha = l4Linha(e.b, i);
    if (linha) { e.linha = linha; e.res = { vencedor: e.vez, motivo: 'Quatro em linha' }; }
    else if (e.b.every(v => v)) e.res = { vencedor: null, motivo: 'Tabuleiro cheio' };
    e.vez = 1 - e.vez;
    return e;
  },
  fim: e => e.res
};

/* ---------------- Velha turbinada (9 velhas numa só) ---------------- */
const TRIOS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function trio(v) {
  for (const t of TRIOS) if (v[t[0]] && v[t[0]] < 3 && v[t[0]] === v[t[1]] && v[t[0]] === v[t[2]]) return t;
  return null;
}
export const VELHA = {
  id: 'velha', nome: 'Velha Turbinada',
  // b[q*9+k]: casa k do quadro q. g[q]: 0 aberto, 1 ou 2 ganho por um jogador, 3 empatado.
  novo: () => ({ b: Array(81).fill(0), g: Array(9).fill(0), prox: -1, vez: 0, n: 0, ult: null, linha: null, res: null }),
  lances(e) {
    if (e.res) return [];
    const quadros = e.prox >= 0 && !e.g[e.prox] ? [e.prox] : [...Array(9).keys()].filter(q => !e.g[q]);
    const out = [];
    for (const q of quadros) for (let k = 0; k < 9; k++) if (!e.b[q * 9 + k]) out.push(q * 9 + k);
    return out;
  },
  chave: i => String(i),
  jogar(e0, i) {
    const e = copia(e0);
    if (e.b[i]) throw new Error('Casa ocupada');
    const q = Math.floor(i / 9), k = i % 9;
    e.b[i] = e.vez + 1; e.ult = i; e.n++;
    const peq = e.b.slice(q * 9, q * 9 + 9);
    if (trio(peq)) e.g[q] = e.vez + 1;
    else if (peq.every(v => v)) e.g[q] = 3;
    e.prox = e.g[k] ? -1 : k;
    const t = trio(e.g);
    if (t) { e.linha = t; e.res = { vencedor: e.vez, motivo: 'Três quadros em linha' }; }
    else if (e.g.every(v => v)) {
      const a = e.g.filter(v => v === 1).length, b = e.g.filter(v => v === 2).length;
      e.res = a === b ? { vencedor: null, motivo: 'Mesmo número de quadros' } : { vencedor: a > b ? 0 : 1, motivo: 'Mais quadros ganhos' };
    }
    e.vez = 1 - e.vez;
    return e;
  },
  fim: e => e.res
};

/* ---------------- Damas (regra brasileira) ---------------- */
// Casa i = linha*8 + coluna; só as casas escuras ((linha+coluna) ímpar) são usadas.
// Peças: 1 pedra e 2 dama do jogador 0 (embaixo, sobe); 3 pedra e 4 dama do jogador 1 (em cima, desce).
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const dono = v => (v === 1 || v === 2 ? 0 : v === 3 || v === 4 ? 1 : -1);
const dama = v => v === 2 || v === 4;
const dentro = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function capturas(b, de, v) {
  const eu = dono(v), seqs = [];
  const busca = (pos, caminho, capt) => {
    const r = Math.floor(pos / 8), c = pos % 8;
    let continuou = false;
    for (const [dr, dc] of DIAG) {
      if (dama(v)) {
        let rr = r + dr, cc = c + dc;
        while (dentro(rr, cc) && b[rr * 8 + cc] === 0) { rr += dr; cc += dc; }
        if (!dentro(rr, cc)) continue;
        const alvo = rr * 8 + cc;
        if (dono(b[alvo]) !== 1 - eu || capt.includes(alvo)) continue;
        let lr = rr + dr, lc = cc + dc;
        while (dentro(lr, lc) && b[lr * 8 + lc] === 0) {
          continuou = true;
          busca(lr * 8 + lc, [...caminho, lr * 8 + lc], [...capt, alvo]);
          lr += dr; lc += dc;
        }
      } else {
        const ar = r + dr, ac = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
        if (!dentro(lr, lc)) continue;
        const alvo = ar * 8 + ac, pouso = lr * 8 + lc;
        if (dono(b[alvo]) !== 1 - eu || capt.includes(alvo) || b[pouso] !== 0) continue;
        continuou = true;
        busca(pouso, [...caminho, pouso], [...capt, alvo]);
      }
    }
    if (!continuou && capt.length) seqs.push({ de, para: pos, caminho, capt });
  };
  const salvo = b[de];
  b[de] = 0; // a peça saiu da casa de origem: dá para passar por ela de novo
  busca(de, [], []);
  b[de] = salvo;
  return seqs;
}

function simples(b, de, v) {
  const r = Math.floor(de / 8), c = de % 8, out = [];
  const frente = v === 1 ? -1 : 1;
  for (const [dr, dc] of DIAG) {
    if (dama(v)) {
      let rr = r + dr, cc = c + dc;
      while (dentro(rr, cc) && b[rr * 8 + cc] === 0) { out.push({ de, para: rr * 8 + cc, caminho: [rr * 8 + cc], capt: [] }); rr += dr; cc += dc; }
    } else if (dr === frente && dentro(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === 0) {
      out.push({ de, para: (r + dr) * 8 + c + dc, caminho: [(r + dr) * 8 + c + dc], capt: [] });
    }
  }
  return out;
}

export const DAMAS = {
  id: 'damas', nome: 'Damas',
  novo() {
    const b = Array(64).fill(0);
    for (let i = 0; i < 64; i++) {
      const r = Math.floor(i / 8), c = i % 8;
      if ((r + c) % 2 === 1) { if (r < 3) b[i] = 3; else if (r > 4) b[i] = 1; }
    }
    return { b, vez: 0, n: 0, ult: null, semProgresso: 0, res: null };
  },
  lances(e) {
    if (e.res) return [];
    const b = [...e.b];
    let caps = [];
    for (let i = 0; i < 64; i++) if (dono(b[i]) === e.vez) caps.push(...capturas(b, i, b[i]));
    if (caps.length) {
      const max = Math.max(...caps.map(s => s.capt.length));
      return caps.filter(s => s.capt.length === max);
    }
    const out = [];
    for (let i = 0; i < 64; i++) if (dono(b[i]) === e.vez) out.push(...simples(b, i, b[i]));
    return out;
  },
  chave: m => `${m.de}>${m.caminho.join('>')}`,
  jogar(e0, m) {
    const e = copia(e0);
    const v = e.b[m.de];
    e.b[m.de] = 0;
    for (const x of m.capt) e.b[x] = 0;
    const r = Math.floor(m.para / 8);
    e.b[m.para] = v === 1 && r === 0 ? 2 : v === 3 && r === 7 ? 4 : v;
    e.semProgresso = m.capt.length || !dama(v) ? 0 : e.semProgresso + 1;
    e.ult = { de: m.de, para: m.para, capt: m.capt };
    e.n++;
    e.vez = 1 - e.vez;
    const meus = e.b.some(x => dono(x) === e.vez);
    if (!meus) e.res = { vencedor: 1 - e.vez, motivo: 'Capturou todas as peças' };
    else if (!DAMAS.lances(e).length) e.res = { vencedor: 1 - e.vez, motivo: 'O outro ficou sem lances' };
    else if (e.semProgresso >= 40) e.res = { vencedor: null, motivo: '20 lances de dama sem captura' };
    return e;
  },
  fim: e => e.res
};

export const JOGOS_TAB = { lig4: LIG4, velha: VELHA, damas: DAMAS };
export const TIPOS_TAB = ['lig4', 'damas', 'velha']; // posição + 1 vai no código da partida
