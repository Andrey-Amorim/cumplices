import { S, save, par } from './store.js';
import * as C from '../content/content.js';
import { valesQuentes } from './spice.js';
import { hash } from './rng.js';
import { h, ico, todayISO } from './util.js';

// kind: 'personal' (seu par te deve) ou 'couple' (para os dois)
export function base(kind) {
  return kind === 'couple' ? (S.vales.couple || C.valesCasal) : (S.vales.personal || C.valesPessoais);
}

export function lista(kind, level = 0) {
  const l = [...base(kind)];
  if (level >= 1) l.push(...(kind === 'couple' ? C.valesCasalPicantes : C.valesPessoaisPicantes));
  if (level >= 2) l.push(...valesQuentes(kind));
  return l;
}

// Prêmio com id fixo: o mesmo marco não paga duas vezes.
export function award(kind, id, level = 0, key = id) {
  if (S.vales.wallet.some(v => v.id === id)) return null;
  const l = lista(kind, level);
  if (!l.length) return null;
  const v = { id, kind, text: l[hash('vale', key) % l.length], date: todayISO(), used: null };
  S.vales.wallet.unshift(v);
  save();
  return v;
}

// Prêmio com texto definido pelo jogo (ex.: o lote arrematado no Leilão).
export function awardText(kind, id, text) {
  if (!text || S.vales.wallet.some(v => v.id === id)) return null;
  const v = { id, kind, text, date: todayISO(), used: null };
  S.vales.wallet.unshift(v);
  save();
  return v;
}

export function valeCard(v) {
  return h('div', { class: 'vale-won' }, ico('ticket'),
    h('div', null,
      h('b', null, v.kind === 'couple' ? 'Vale do casal ganho' : `Vale ganho: ${par()} te deve`),
      h('span', null, v.text)));
}
