// Módulos e níveis do Desarme a Bomba.
export const MODS = ['fios', 'simbolos', 'senha', 'labirinto', 'gemeas', 'pulso', 'cores', 'coracao'];
export const DIFF = ['', 'Fácil', 'Médio', 'Difícil'];

// [módulo, dificuldade, variante]. '?' = sorteado pela série.
export const CAMPANHA = [
  null,
  { mods: [['fios', 1]], t: 180 },
  { mods: [['simbolos', 1]], t: 180 },
  { mods: [['senha', 1, 'mimica']], t: 180 },
  { mods: [['labirinto', 1]], t: 180 },
  { mods: [['gemeas', 1]], t: 180 },
  { mods: [['pulso', 1]], t: 180 },
  { mods: [['fios', 2], ['senha', 2, 'desenho']], t: 300 },
  { mods: [['simbolos', 2], ['labirinto', 2]], t: 300 },
  { mods: [['gemeas', 2], ['pulso', 2]], t: 330, apagao: true },
  { mods: [['fios', 2], ['simbolos', 2], ['senha', 2, 'mimica']], t: 390 },
  { mods: [['labirinto', 3], ['gemeas', 3], ['pulso', 2]], t: 420, apagao: true },
  { mods: [['fios', 3], ['simbolos', 3], ['senha', 3, 'desenho'], ['labirinto', 3]], t: 480 },
  { caos: true, mods: [['?', 2], ['?', 2]], t: 300 },
  { caos: true, mods: [['?', 2], ['?', 2]], t: 330, apagao: true },
  { caos: true, mods: [['?', 3], ['?', 3], ['?', 3]], t: 420 },
  { mods: [['cores', 1]], t: 180 },
  { mods: [['coracao', 1]], t: 180 },
  { mods: [['cores', 2], ['coracao', 2], ['fios', 2]], t: 420 },
  { mods: [['coracao', 3], ['simbolos', 3], ['cores', 3]], t: 480, apagao: true },
  { caos: true, mods: [['cores', 3], ['coracao', 2], ['?', 3]], t: 450 }
];
export const ULTIMO_NIVEL = CAMPANHA.length - 1;
// Marcos da campanha que dão Vale do casal.
export const MARCOS = [5, 10, 15, 20];

// Modo Infinito: cada bomba um pouco mais difícil.
export function infiniteCfg(n) {
  const caos = n >= 10 && n % 5 === 0;
  const apagao = !caos && n >= 6 && n % 3 === 0;
  const count = caos ? 2 : n <= 3 ? 1 : n <= 7 ? 2 : n <= 12 ? 3 : 4;
  const diff = n <= 4 ? 1 : n <= 9 ? 2 : 3;
  const per = [0, 150, 140, 130][diff];
  const t = Math.round(per * count * Math.max(0.7, 1 - 0.012 * n) / 15) * 15 + (apagao ? 30 : 0);
  return { mods: Array.from({ length: count }, () => ['?', diff]), t, apagao, caos };
}

// Treino: valor = módulo*4 + dificuldade; variante: bit 1 = Apagão, bit 2 = desenho.
export function trainingValue(mod, diff) { return MODS.indexOf(mod) * 4 + diff; }
export function trainingCfg(value, variant) {
  const type = MODS[Math.floor(value / 4)] || 'fios';
  const diff = (value % 4) || 1;
  return { mods: [[type, diff, (variant & 2) ? 'desenho' : 'mimica']], t: 240, apagao: !!(variant & 1), training: true };
}

export function cfgFor(p) {
  if (p.type === 0) return CAMPANHA[p.value] || null;
  if (p.type === 1) return infiniteCfg(p.value);
  return trainingCfg(p.value, p.variant);
}
