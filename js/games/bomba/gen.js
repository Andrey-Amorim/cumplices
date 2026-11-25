import { Rand, hash } from '../../core/rng.js';
import { bombSerial } from '../../core/code.js';
import { MODS, DIFF, cfgFor } from './levels.js';
import { MODULES } from './mods/index.js';

// A bomba inteira sai da série: os dois celulares geram a mesma bomba.
export function buildBomb(p) {
  const serial = bombSerial(p);
  const cfg = cfgFor(p);
  if (!cfg) throw new Error('Nível inexistente');
  const R = new Rand(hash('bomba', serial));
  // os sorteados ('?') não repetem um módulo que o nível já escolheu
  const fixos = cfg.mods.map(m => m[0]).filter(t => t !== '?');
  const pool = R.shuffle(MODS).filter(t => !fixos.includes(t));
  let k = 0;
  const mods = cfg.mods.map(([type, diff, variant]) => {
    const t = type === '?' ? pool[k++ % pool.length] : type;
    const v = variant || (R.chance(0.5) ? 'mimica' : 'desenho');
    const params = MODULES[t].gen(R, diff, { serial, variant: v });
    return { type: t, diff, params, rule: MODULES[t].meta.rule(params) };
  });
  return { p, serial, cfg, mods, label: labelFor(p, cfg) };
}

export function labelFor(p, cfg = cfgFor(p)) {
  if (p.type === 0) return `Nível ${p.value}${cfg && cfg.caos ? ' · Modo Caos' : ''}`;
  if (p.type === 1) return `Infinito · bomba ${p.value}${cfg && cfg.caos ? ' · Caos' : ''}`;
  const m = cfg.mods[0];
  return `Treino · ${MODULES[m[0]].meta.name} · ${DIFF[m[1]]}`;
}

export function starsFor(strikes, frac) {
  if (strikes === 0 && frac >= 0.4) return 3;
  if (strikes <= 1 && frac >= 0.2) return 2;
  return 1;
}
