import { Q } from '../content/quente.js';
import * as C from '../content/content.js';
import { hash } from './rng.js';
import { S, par } from './store.js';
import { dialog } from './ui.js';

export const NIVEIS = ['Desligado', 'Picante', 'Quente'];
export const NIVEL_INFO = [
  'Nada picante. Castigos e temas só de brincadeira.',
  'Paquera, beijo, massagem e clima a dois.',
  'Desafios sensuais e provocantes, perguntas sobre desejos e fantasias. Nada explícito.'
];

// O conteúdo Quente fica embaralhado no código e só é aberto aqui.
const K = 'cumplices:2026';
let cache = null;
function quente() {
  if (cache) return cache;
  try {
    const bin = atob(Q);
    const kb = new TextEncoder().encode(K);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i) ^ kb[i % kb.length];
    cache = JSON.parse(new TextDecoder().decode(u));
  } catch (e) {
    cache = { castigos: [], temas: [], valesPessoais: [], valesCasal: [], qvmc: [], onda: [], leilao: [] };
  }
  return cache;
}

export function castigos(level) {
  if (level >= 2) return [...quente().castigos, ...C.castigosPicantes];
  if (level === 1) return [...C.castigosPicantes, ...C.castigosLeves];
  return C.castigosLeves;
}

export function castigoFor(key, level) {
  const l = castigos(level);
  return l[hash('castigo', key) % l.length];
}

export function temasMente(level) {
  if (level >= 2) return [...quente().temas, ...C.temasPicantes];
  if (level === 1) return [...C.temasPicantes, ...C.temasLeves];
  return C.temasLeves;
}

// Perguntas do tema Quente do Quanto Você Me Conhece e cartas Quentes da Mesma Onda.
export const qvmcQuente = () => quente().qvmc || [];
export const ondaQuente = () => quente().onda || [];
export const leilaoQuente = () => quente().leilao || [];

export function valesQuentes(kind) {
  return kind === 'couple' ? quente().valesCasal : quente().valesPessoais;
}

// Consentimento: um nível acima do que você deixou nos Ajustes precisa do seu "topo".
let accepted = 0;
export async function ensureConsent(level) {
  if (level <= S.settings.spiceMax || level <= accepted) return true;
  const ok = await dialog({
    title: 'Modo Apimentado',
    text: `${par()} escolheu o nível ${NIVEIS[level]} para esta partida. Nos seus Ajustes está ${NIVEIS[S.settings.spiceMax]}. Você topa jogar no ${NIVEIS[level]}?`,
    buttons: [{ label: 'Não topo', value: false, cls: 'ghost' }, { label: 'Topo', value: true }]
  });
  if (ok) accepted = level;
  return ok;
}

export function refuseText(level) {
  return `Sem problema. Peça para ${par()} criar de novo com o nível ${NIVEIS[Math.min(level, S.settings.spiceMax)]}.`;
}

// Cartas Quentes do Verdade ou Desafio.
export const verdadeQuente = () => ({ verdades: quente().verdades || [], desafios: quente().desafios || [] });
