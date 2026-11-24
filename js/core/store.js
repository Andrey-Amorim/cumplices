// Tudo fica salvo só neste celular (localStorage).
const KEY = 'cumplices.v1';

function fresh() {
  return {
    v: 1,
    profile: { me: '', partner: '', color: 'ambar' },
    settings: { spiceMax: 0, sound: true, vibrate: true },
    bomba: { stars: {}, unlocked: 1, infBest: 0, defused: 0, exploded: 0, done: false },
    mente: { played: 0, matched: 0, best: 0 },
    qvmc: { played: 0, won: 0, tied: 0, last: [], hist: [], temas: {}, minhas: [] },
    arq: { played: 0, won: 0 },
    onda: { played: 0, best: 0 },
    duelo: { played: 0, won: 0, tied: 0 },
    leilao: { played: 0, won: 0 },
    caca: { feitas: 0, melhor: 0, achados: 0 },
    noite: { feitas: 0, vencidas: 0, atual: null },
    vales: { personal: null, couple: null, wallet: [] },
    escape: {},
    links: [
      { name: 'Rodagem', url: '' },
      { name: 'A Cidade que Nunca Esquece', url: '' }
    ],
    current: null
  };
}

function merge(base, s) {
  for (const k of Object.keys(s || {})) {
    const b = base[k], v = s[k];
    if (b && typeof b === 'object' && !Array.isArray(b) && v && typeof v === 'object' && !Array.isArray(v)) merge(b, v);
    else base[k] = v;
  }
  return base;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(fresh(), JSON.parse(raw));
  } catch (e) { /* sem armazenamento: joga sem salvar */ }
  return fresh();
}

export let S = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignora */ }
}

export function resetAll() {
  S = fresh();
  save();
}

export const me = () => S.profile.me || 'Você';
export const par = () => S.profile.partner || 'seu par';
