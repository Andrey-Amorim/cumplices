// Códigos de 7 caracteres (6 de dados + 1 de conferência), em base 32
// sem letras que confundem (I, L, O, U). Ex.: K7Q-4MX2
export const ALPH = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const FAM_TESOURO = 0; // prêmio do último papel da Caça ao Tesouro
const FAM_BOMBA = 1;
const FAM_SESSAO = 2;
const FAM_PAREAR = 3;   // conexão do modo online
const LAYOUT_BOMBA = [2, 2, 7, 2, 3, 14];   // família, tipo, valor, apimentado, variante, semente
const LAYOUT_SESSAO = [2, 3, 2, 9, 14];     // família, jogo, apimentado, opções, semente
const LAYOUT_TESOURO = [2, 2, 9, 17];       // família, apimentado, Vale, semente

// QVMC (1) é o código da versão 1, que não é mais gerado.
// 0 era livre e virou a Noite de Jogos. Os 8 números de jogo acabaram: um jogo novo
// que precise de código usa um dos bits de "opções" de um destes como subtipo.
export const GAME = { NOITE: 0, QVMC: 1, MENTE: 2, QVMC2: 3, ARQ: 4, ONDA: 5, DUELO: 6, LEILAO: 7 };

export function cleanCode(s) {
  return String(s || '').toUpperCase()
    .replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V')
    .split('').filter(c => ALPH.includes(c)).join('');
}

export const fmtCode = c => (c.length > 3 ? c.slice(0, 3) + '-' + c.slice(3) : c);

function check(ds) {
  let h = 11;
  for (let i = 0; i < ds.length; i++) h = (h + ds[i] * (2 * i + 1)) % 32;
  return h;
}

export function pack(fields) {
  let n = 0, total = 0;
  for (const [v, bits] of fields) {
    const max = 2 ** bits;
    if (!Number.isInteger(v) || v < 0 || v >= max) throw new Error('Campo fora do limite: ' + v);
    n = n * max + v;
    total += bits;
  }
  if (total !== 30) throw new Error('O código precisa de 30 bits');
  const ds = [];
  for (let i = 0; i < 6; i++) { ds.unshift(n % 32); n = Math.floor(n / 32); }
  ds.push(check(ds));
  return ds.map(d => ALPH[d]).join('');
}

export function unpack(code, sizes) {
  const s = cleanCode(code);
  if (s.length !== 7) return null;
  const ds = [...s].map(c => ALPH.indexOf(c));
  if (check(ds.slice(0, 6)) !== ds[6]) return null;
  let n = 0;
  for (let i = 0; i < 6; i++) n = n * 32 + ds[i];
  const out = [];
  for (let i = sizes.length - 1; i >= 0; i--) {
    const m = 2 ** sizes[i];
    out.unshift(n % m);
    n = Math.floor(n / m);
  }
  return out;
}

export function bombSerial(p) {
  return pack([[FAM_BOMBA, 2], [p.type, 2], [p.value, 7], [p.spice, 2], [p.variant || 0, 3], [p.seed, 14]]);
}

export function pairCode(n28) {
  return pack([[FAM_PAREAR, 2], [n28 % 2 ** 28, 28]]);
}

export function treasureCode(p) {
  return pack([[FAM_TESOURO, 2], [p.spice, 2], [p.idx, 9], [p.seed, 17]]);
}

export function sessionCode(p) {
  return pack([[FAM_SESSAO, 2], [p.game, 3], [p.spice, 2], [p.opts || 0, 9], [p.seed, 14]]);
}

// Lê qualquer código do app e diz o que ele é.
export function readCode(code) {
  const s = cleanCode(code);
  if (s.length !== 7) return null;
  const head = unpack(s, [2, 28]);
  if (!head) return null;
  if (head[0] === FAM_BOMBA) {
    const [, type, value, spice, variant, seed] = unpack(s, LAYOUT_BOMBA);
    if (type > 2 || spice > 2) return null;
    return { kind: 'bomba', type, value, spice, variant, seed, code: s };
  }
  if (head[0] === FAM_PAREAR) return { kind: 'parear', code: s };
  if (head[0] === FAM_TESOURO) {
    const [, spice, idx, seed] = unpack(s, LAYOUT_TESOURO);
    if (spice > 2) return null;
    return { kind: 'tesouro', spice, idx, seed, code: s };
  }
  if (head[0] === FAM_SESSAO) {
    const [, game, spice, opts, seed] = unpack(s, LAYOUT_SESSAO);
    if (spice > 2) return null;
    return { kind: 'sessao', game, spice, opts, seed, code: s };
  }
  return null;
}
