// Símbolos Malucos: 24 desenhos sem nome (48×48) e os 6 grupos do manual.
const dot = (x, y, r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;

export const GLYPHS = [
  '<path d="M12 8v14a12 12 0 0 0 24 0V8M24 8v34"/>',
  '<path d="M24 24a3 3 0 0 1 6 0a6 6 0 0 1-12 0a9 9 0 0 1 18 0a12 12 0 0 1-24 0"/>',
  '<path d="M12 8h24L12 40h24z"/>',
  '<path d="M4 24q20-18 40 0q-20 18-40 0z"/>' + dot(24, 24, 5),
  '<path d="M27 4L13 26h10l-4 18 16-24H25l6-16z"/>',
  '<path d="M30 8a16 16 0 0 0 0 32a20 20 0 0 1 0-32z"/>' + dot(39, 24),
  '<path d="M6 24q12-14 28 0q-16 14-28 0zM34 24l8-8v16z"/>' + dot(14, 22, 1.8),
  '<circle cx="13" cy="24" r="7"/><path d="M20 24h22M34 24v7M40 24v5"/>',
  '<path d="M4 32l8-14 8 14 8-14 8 14 8-14"/>',
  '<path d="M8 40h10C9 34 8 19 17 12c4-3 10-3 14 0 9 7 8 22-1 28h10"/>',
  '<path d="M16 6v14a8 8 0 0 0 16 0V6M24 28v16"/>',
  '<circle cx="24" cy="24" r="16"/><path d="M24 8v32M8 24h32"/>',
  '<path d="M24 5l5 18 15 12-20-5-20 5 15-12z"/>',
  '<path d="M4 18q5-6 10 0t10 0t10 0t10 0M4 32q5-6 10 0t10 0t10 0t10 0"/>',
  '<circle cx="24" cy="8" r="3.5"/><path d="M24 11.5V42M16 18h16M8 30q2 12 16 12t16-12"/>',
  '<path d="M10 40q0-28 26-28M30 6l8 6-8 6"/>',
  '<path d="M24 6C14 14 6 22 12 32c4 6 10 4 12-2 2 6 8 8 12 2 6-10-2-18-12-26z"/>',
  '<path d="M14 6v36M34 6v36M14 14h20M14 24h20M14 34h20"/>',
  '<path d="M30 6v24a10 10 0 0 1-20 0"/>',
  '<path d="M24 7l19 33H5z"/>' + dot(24, 30),
  '<path d="M6 36h36M12 36a12 12 0 0 1 24 0M24 18v-9M13.5 22l-5.5-5M34.5 22l5.5-5"/>',
  '<path d="M8 24c0-8 10-8 16 0s16 8 16 0-10-8-16 0-16 8-16 0"/>',
  '<path d="M6 14h36M10 14v22M16 14v22M22 14v22M28 14v22M34 14v22M40 14v22"/>',
  '<circle cx="24" cy="24" r="6"/><path d="M19 20L8 12M18 24H6M19 28L8 36M29 20l11-8M30 24h12M29 28l11 8"/>'
];

export const COLS = [
  [0, 5, 9, 13, 17, 21, 3],
  [1, 6, 10, 14, 18, 22, 9],
  [2, 7, 11, 15, 19, 23, 0],
  [4, 8, 12, 16, 20, 3, 10],
  [5, 1, 13, 20, 7, 16, 23],
  [12, 18, 2, 21, 14, 6, 19]
];

export function glyph(i, rot = 0) {
  const st = rot ? ` style="transform:rotate(${rot}deg)"` : '';
  return `<svg viewBox="0 0 48 48" class="glyph"${st} aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[i]}</g></svg>`;
}
