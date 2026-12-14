import { h, ico } from '../../core/util.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { dialog, onCleanup } from '../../core/ui.js';

// Cenas e documentos do escape room. Todo o conteúdo vem do caso (embaralhado);
// aqui só fica o jeito de desenhar e de interagir.

const ALF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/* ---------- Documentos ---------- */
export function item(it, ctx) {
  const t = ctx.t;
  if (ctx.itens && ctx.itens[it.tipo]) return ctx.itens[it.tipo](it, ctx);
  switch (it.tipo) {
    case 'tela': return h('div', { class: 'doc-tela' }, it.linhas.map(l => h('div', null, t(l) || ' ')));
    case 'bilhete': return h('div', { class: 'doc-bilhete' }, h('b', null, t(it.texto)), it.sub && h('span', null, t(it.sub)), it.assina && h('i', null, it.assina));
    case 'lista': return h('div', { class: 'doc-papel' }, it.linhas.map(l => h('p', null, t(l))));
    case 'tabela': return tabela(it, t);
    case 'radio': return h('div', { class: 'doc-radio' }, it.msgs.map(([quem, msg]) => h('div', { class: 'bolha' }, h('small', null, quem), h('p', null, t(msg)))));
    case 'doc': return h('div', { class: 'doc-papel doc-qrh' }, it.secoes.map(s => h('section', null, h('h4', null, s.t), s.itens.map(i => h('p', null, i)))));
    case 'roda': return roda(ctx);
    case 'metade': return metade(ctx.C.cenas.plano, it.lado);
    case 'desenho': return desenho(ctx.C.cenas.desenho);
    case 'pulsos': return pulsos(it.seq, ctx.C.padroes);
    case 'tabela-pulsos': return tabelaPulsos(ctx.C.padroes, it.nota);
    case 'manometros': return manometros(ctx.C.cenas.o2);
    default: return h('p', null, '');
  }
}

function tabela(it, t) {
  return h('div', { class: 'doc-papel' },
    h('div', { class: 'tabela-wrap' }, h('table', { class: 'doc-tabela' },
      h('thead', null, h('tr', null, it.colunas.map(c => h('th', null, c)))),
      h('tbody', null, it.linhas.map(l => h('tr', null, l.map(c => h('td', null, t(c)))))))),
    it.nota && h('p', { class: 'mao' }, it.nota));
}

/* ---------- Cena com objetos para examinar ---------- */
export function objetos(cena, ctx) {
  const t = ctx.t;
  return h('div', { class: 'stack' },
    cena.titulo && h('span', { class: 'kicker' }, cena.titulo),
    h('div', { class: 'objetos' }, cena.objetos.map(o => h('button', {
      class: 'objeto' + (o.ganha && o.ganha.every(id => ctx.estado.ganhos.includes(id)) ? ' visto' : ''),
      onclick: async () => {
        sfx.click();
        await dialog({ title: t(o.nome), text: t(o.texto) });
        if (o.ganha) ctx.ganhar(o.ganha);
      }
    }, ico(o.icone || 'eye'), h('span', null, h('b', null, t(o.nome)), o.sub && h('small', null, t(o.sub)))))),
    h('p', { class: 'hint' }, cena.dica || 'Toque em cada coisa para examinar de perto.'));
}

/* ---------- Disco decodificador ---------- */
export function rodaSVG(rot, { imprimir = false } = {}) {
  const C = 170, step = 360 / 26;
  let outer = '', inner = '';
  for (let k = 0; k < 26; k++) {
    const a = (k * step - 90) * Math.PI / 180;
    const p = r => [C + r * Math.cos(a), C + r * Math.sin(a)];
    const [lx, ly] = p(140), [nx, ny] = p(158);
    const rotTxt = k * step;
    outer += `<text x="${lx}" y="${ly}" transform="rotate(${rotTxt} ${lx} ${ly})" class="ro-l">${ALF[k]}</text>`;
    outer += `<text x="${nx}" y="${ny}" transform="rotate(${rotTxt} ${nx} ${ny})" class="ro-n">${k + 1}</text>`;
    const [ix, iy] = p(104);
    inner += `<text x="${ix}" y="${iy}" transform="rotate(${rotTxt} ${ix} ${iy})" class="ri-l">${ALF[k]}</text>`;
    const [t1x, t1y] = p(124), [t2x, t2y] = p(118);
    outer += `<line x1="${t1x}" y1="${t1y}" x2="${t2x}" y2="${t2y}" class="ro-t"/>`;
  }
  const seta = `<path d="M${C} ${C - 120} l-8 14 h16 z" class="ri-seta"/>`;
  const innerDisc = `<g class="ri" transform="rotate(${rot * step} ${C} ${C})"><circle cx="${C}" cy="${C}" r="120" class="ri-c"/>${inner}${seta}<circle cx="${C}" cy="${C}" r="5" class="ri-p"/></g>`;
  const outerDisc = `<circle cx="${C}" cy="${C}" r="168" class="ro-c"/>${outer}`;
  if (imprimir) return { outer: `<svg viewBox="0 0 340 340" class="roda-svg">${outerDisc}<circle cx="${C}" cy="${C}" r="5" class="ri-p"/></svg>`, inner: `<svg viewBox="47 47 246 246" class="roda-svg">${innerDisc.replace(/rotate\([^)]*\)/, 'rotate(0 170 170)')}</svg>` };
  return `<svg viewBox="0 0 340 340" class="roda-svg" role="img" aria-label="Disco decodificador">${outerDisc}${innerDisc}</svg>`;
}

function roda(ctx) {
  const box = h('div', { class: 'roda' });
  let rot = ctx.estado.roda || 0;
  const stage = h('div', { class: 'roda-stage' });
  const info = h('p', { class: 'small muted center' });
  const draw = () => {
    stage.innerHTML = rodaSVG(rot);
    info.textContent = `A seta do disco de dentro aponta para o número ${rot + 1} do disco de fora.`;
    ctx.estado.roda = rot; ctx.salvar();
  };
  const girar = d => { rot = (rot + d + 26) % 26; sfx.click(); draw(); };
  let drag = null;
  const ang = e => { const r = stage.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  stage.addEventListener('pointerdown', e => { drag = { a: ang(e), r: rot }; try { stage.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    let d = ang(e) - drag.a;
    if (d > 180) d -= 360; if (d < -180) d += 360;
    const n = (drag.r + Math.round(d / (360 / 26)) + 260) % 26;
    if (n !== rot) { rot = n; draw(); }
  });
  const fim = () => { drag = null; };
  stage.addEventListener('pointerup', fim);
  stage.addEventListener('pointercancel', fim);
  draw();
  box.append(stage, info, h('div', { class: 'row' },
    h('button', { class: 'btn small soft', 'aria-label': 'Girar para a esquerda', onclick: () => girar(-1) }, '↺ Girar'),
    h('button', { class: 'btn small soft', 'aria-label': 'Girar para a direita', onclick: () => girar(1) }, 'Girar ↻')),
    h('p', { class: 'hint center' }, 'Arraste o disco de dentro para girar.'));
  return box;
}

/* ---------- Plano de voo rasgado ---------- */
const PX = [255, 285, 315, 385, 415];
export function planoSVG(p) {
  let s = `<rect x="0" y="0" width="700" height="470" fill="#f4efe1"/>`;
  s += `<text x="350" y="46" class="pl-tit" text-anchor="middle">${p.titulo}</text>`;
  const linha = (y, cols, cls) => {
    let r = `<text x="70" y="${y}" class="${cls}" text-anchor="middle">${cols[0]}</text>`;
    [...cols[1]].forEach((ch, i) => { r += `<text x="${PX[i]}" y="${y}" class="${cls}" text-anchor="middle">${ch}</text>`; });
    r += `<text x="520" y="${y}" class="${cls}" text-anchor="middle">${cols[2]}</text><text x="628" y="${y}" class="${cls}" text-anchor="middle">${cols[3]}</text>`;
    return r;
  };
  s += linha(96, ['HORA', 'PONTO', 'RUMO', 'FREQ.'], 'pl-cab');
  s += `<line x1="20" y1="110" x2="680" y2="110" stroke="#6b6152" stroke-width="2"/>`;
  p.linhas.forEach((l, i) => {
    const y = 146 + i * 40;
    s += linha(y, l, 'pl-l');
    s += `<line x1="20" y1="${y + 14}" x2="680" y2="${y + 14}" stroke="#d9cfba" stroke-width="1"/>`;
  });
  let z = 'M350 0';
  for (let y = 0; y <= 470; y += 18) z += ` L${350 + (y / 18 % 2 ? 5 : -5)} ${y}`;
  s += `<path d="${z}" stroke="#bfb39a" stroke-width="2" fill="none"/>`;
  return s;
}

function metade(p, lado) {
  const vb = lado === 'esq' ? '0 0 350 470' : '350 0 350 470';
  const svg = `<svg viewBox="${vb}" class="metade-svg" role="img" aria-label="Metade do plano de voo">${planoSVG(p)}</svg>`;
  const cheia = () => {
    const ov = h('div', { class: 'tela-cheia', role: 'dialog', 'aria-label': 'Metade do plano em tela cheia' },
      h('div', { class: 'tc-img', html: svg }),
      h('p', null, lado === 'esq' ? 'Esta é a metade da ESQUERDA: este celular fica à esquerda.' : 'Esta é a metade da DIREITA: este celular fica à direita.'),
      h('button', { class: 'btn small soft', onclick: () => ov.remove() }, 'Fechar'));
    document.body.append(ov);
  };
  return h('div', { class: 'metade' }, h('div', { class: 'metade-img', html: svg }),
    h('button', { class: 'btn small soft', onclick: cheia }, 'Tela cheia para juntar'),
    h('p', { class: 'hint' }, 'Encostem os dois celulares, lado a lado, com as metades em tela cheia.'));
}

/* ---------- Desenho da Bia ---------- */
const aviao = (x, y, s, d) => `<g transform="translate(${x} ${y}) scale(${s * d} ${s})" class="dz-aviao">
  <path d="M-8 2 L8 2 L-2 20 L-13 20 Z" fill="#9fb8d8"/>
  <path d="M-30 -7 L-25 -23 L-17 -7 Z" fill="#e85d5d"/>
  <rect x="-31" y="-8" width="60" height="16" rx="8" fill="#fff"/>
  <circle cx="-10" cy="-1" r="2.6" fill="#4a90d9"/><circle cx="0" cy="-1" r="2.6" fill="#4a90d9"/><circle cx="10" cy="-1" r="2.6" fill="#4a90d9"/>
  <path d="M-6 -2 L6 -2 L0 -13 L-9 -13 Z" fill="#c7d6ea"/></g>`;
const nuvem = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" class="dz-nuvem">
  <circle cx="-20" cy="4" r="13"/><circle cx="-5" cy="-6" r="16"/><circle cx="12" cy="-2" r="14"/><circle cx="25" cy="6" r="10"/>
  <rect x="-30" y="4" width="60" height="12" rx="6"/></g>`;
const estrela = (x, y, R) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? R * 0.45 : R, a = (i * 36 - 90) * Math.PI / 180;
    d += (i ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1);
  }
  return `<path d="${d}Z" class="dz-estrela"/>`;
};
const passaro = (x, y, s) => `<path d="M${x - 9 * s} ${y} q${4 * s} ${-6 * s} ${9 * s} 0 q${5 * s} ${-6 * s} ${9 * s} 0" class="dz-passaro"/>`;

export function desenhoSVG(d) {
  const [sx, sy, sr] = d.sol;
  let raios = '';
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * Math.PI / 180;
    raios += `<line x1="${sx + (sr + 4) * Math.cos(a)}" y1="${sy + (sr + 4) * Math.sin(a)}" x2="${sx + (sr + 14) * Math.cos(a)}" y2="${sy + (sr + 14) * Math.sin(a)}"/>`;
  }
  const [px, py] = d.pipa, [hx, hy] = d.casa;
  return `<svg viewBox="0 0 400 300" class="desenho-svg" role="img" aria-label="Desenho de criança">
  <rect width="400" height="300" fill="#e4f3ff"/>
  <g class="dz-sol"><circle cx="${sx}" cy="${sy}" r="${sr}"/><g class="dz-raios">${raios}</g>
    <circle cx="${sx - 9}" cy="${sy - 6}" r="3" fill="#7a4a00"/><circle cx="${sx + 9}" cy="${sy - 6}" r="3" fill="#7a4a00"/>
    <path d="M${sx - 10} ${sy + 7} q10 9 20 0" stroke="#7a4a00" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
  ${d.estrelas.map(([x, y, r]) => estrela(x, y, r)).join('')}
  ${d.passaros.map(([x, y, s]) => passaro(x, y, s)).join('')}
  ${aviao(...d.avioes[1])}
  ${d.nuvens.map(([x, y, s]) => nuvem(x, y, s)).join('')}
  ${aviao(...d.avioes[0])}${aviao(...d.avioes[2])}
  <g class="dz-pipa"><path d="M${px} ${py - 18} L${px + 12} ${py} L${px} ${py + 18} L${px - 12} ${py} Z" fill="#ff6f61" stroke="#a33" stroke-width="2"/>
    <path d="M${px} ${py - 18} V${py + 18} M${px - 12} ${py} H${px + 12}" stroke="#a33" stroke-width="1.5"/>
    <path d="M${px} ${py + 18} q8 14 -2 26 q-10 12 4 22" stroke="#555" stroke-width="1.5" fill="none"/></g>
  <rect x="0" y="262" width="400" height="38" fill="#9ad27a"/>
  <g class="dz-casa"><rect x="${hx - 22}" y="${hy}" width="44" height="30" fill="#ffe0a6" stroke="#8a5a2b" stroke-width="2"/>
    <path d="M${hx - 28} ${hy} L${hx} ${hy - 22} L${hx + 28} ${hy} Z" fill="#e0533d" stroke="#8a3a2b" stroke-width="2"/>
    <rect x="${hx - 6}" y="${hy + 12}" width="12" height="18" fill="#8a5a2b"/></g>
  <text x="200" y="291" text-anchor="middle" class="dz-legenda">${d.legenda}</text></svg>`;
}

function desenho(d) {
  return h('div', { class: 'desenho', html: desenhoSVG(d) });
}

/* ---------- Pulsos (rádio de emergência) ---------- */
function pulsos(seq, padroes) {
  const lamp = h('button', { class: 'lamp', 'aria-label': 'Luz do rádio portátil. Toque para sentir a vibração.' });
  const plano = [];
  for (const dig of seq) {
    for (const c of padroes[dig]) plano.push(c === '.' ? 260 : 780, 260);
    plano[plano.length - 1] = 1300;
  }
  plano[plano.length - 1] = 3000;
  let k = 0, vivo = true, timer = null;
  const passo = () => {
    if (!vivo) return;
    if (!lamp.isConnected) { vivo = false; return; }
    lamp.classList.toggle('on', k % 2 === 0);
    timer = setTimeout(() => { k = (k + 1) % plano.length; passo(); }, plano[k]);
  };
  setTimeout(passo, 400);
  lamp.addEventListener('click', () => vibrate(plano.slice(0, -1)));
  return h('div', { class: 'pulso' }, lamp,
    h('p', { class: 'small muted center' }, 'A luz repete sempre o mesmo ritmo. Toque nela para sentir a vibração.'));
}

function tabelaPulsos(padroes, nota) {
  return h('div', { class: 'doc-papel' },
    h('p', null, nota),
    h('table', { class: 'pulse-table' }, h('tbody', null, Object.keys(padroes).map(d =>
      h('tr', null, h('td', { class: 'dig' }, d), h('td', null, h('span', { class: 'pat' }, [...padroes[d]].map(c => h('i', { class: c === '.' ? 's' : 'l' })))))))));
}

/* ---------- Manômetros (cabine, sem ar) ---------- */
function manometros(o2) {
  const gauge = l => {
    const ang = Math.PI * (1 - l.psi / 2000);
    const nx = 60 + 44 * Math.cos(ang), ny = 60 - 44 * Math.sin(ang);
    const arco = (a, b, cor) => {
      const p = v => { const t = Math.PI * (1 - v / 2000); return `${60 + 50 * Math.cos(t)} ${60 - 50 * Math.sin(t)}`; };
      return `<path d="M${p(a)} A50 50 0 0 1 ${p(b)}" stroke="${cor}" stroke-width="10" fill="none"/>`;
    };
    return h('div', { class: 'gauge' },
      h('div', { html: `<svg viewBox="0 0 120 72" role="img" aria-label="${l.nome}: ${l.psi} psi">${arco(0, 600, '#e53935')}${arco(600, 900, '#f9a825')}${arco(900, 2000, '#43a047')}<line x1="60" y1="60" x2="${nx}" y2="${ny}" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="60" r="5" fill="#fff"/></svg>` }),
      h('b', null, l.nome), h('span', null, `${l.psi} psi`));
  };
  return h('div', { class: 'o2' }, h('div', { class: 'gauges' }, o2.linhas.map(gauge)), h('div', { class: 'cartao' }, h('b', null, 'PROCEDIMENTO'), h('p', null, o2.cartao)));
}

/* ---------- Porão no escuro ---------- */
export function escuro(cena, ctx) {
  const box = h('div', { class: 'escuro', 'aria-label': 'Porão no escuro. Arraste o dedo para iluminar.' });
  for (const o of cena.objetos) {
    const st = `left:${o.x}%;top:${o.y}%;width:${o.w}%;height:${o.h}%`;
    if (o.tipo === 'palete') {
      box.append(h('div', { class: 'obj palete', style: st },
        h('span', { class: 'plaq' }, o.rotulo), h('span', { class: 'carga' }, o.carga),
        h('span', { class: 'tag', style: `background:${o.tag}` }), o.rede && h('span', { class: 'rede' })));
    } else if (o.tipo === 'bolsa') {
      box.append(h('button', { class: 'obj bolsa', style: st, onclick: async () => {
        sfx.click();
        await dialog({ title: 'A bolsa', text: o.clique.msg });
        ctx.ganhar(o.clique.ganha);
      } }, h('span', null, o.rotulo)));
    } else if (o.tipo === 'extintor') {
      box.append(h('div', { class: 'obj extintor', style: st }, h('span', null, o.rotulo)));
    } else {
      box.append(h('div', { class: 'obj escotilha', style: st }, h('span', null, o.rotulo)));
    }
  }
  const luz = h('div', { class: 'luz' });
  box.append(luz);
  // No toque, a luz fica acima do dedo, para o dedo não tapar o que ela ilumina.
  const mover = e => {
    const r = box.getBoundingClientRect();
    const acima = e.pointerType === 'mouse' ? 0 : 95;
    luz.style.setProperty('--x', (e.clientX - r.left) + 'px');
    luz.style.setProperty('--y', (e.clientY - r.top - acima) + 'px');
  };
  // O dedo pode sair da cena (para iluminar a parte de baixo) e a luz continua acompanhando.
  let seguindo = false;
  const soltar = () => { seguindo = false; window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); window.removeEventListener('pointercancel', soltar); };
  box.addEventListener('pointerdown', e => {
    mover(e);
    if (seguindo) return;
    seguindo = true;
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  });
  box.addEventListener('pointermove', e => { if (!seguindo) mover(e); });
  onCleanup(soltar);
  return h('div', null, box, h('p', { class: 'hint' }, 'Arraste o dedo pela cena: a luz fica um pouco acima do dedo. Toque nos objetos para mexer neles.'));
}

/* ---------- Batidas na porta ---------- */
export function batidas(cena, ctx) {
  const voz = h('p', { class: 'voz', hidden: !ctx.estado.ouviu }, cena.voz);
  const btn = h('button', { class: 'btn big' }, 'Encostar o ouvido na porta');
  btn.addEventListener('click', () => {
    btn.disabled = true;
    let t = 0;
    const vib = [];
    cena.grupos.forEach((n, g) => {
      for (let i = 0; i < n; i++) { sfx.batida(t / 1000); vib.push(90, i < n - 1 ? 240 : 0); t += 330; }
      t += 900;
      if (g < cena.grupos.length - 1) vib[vib.length - 1] = 1200;
    });
    vibrate(vib.filter((v, i) => i % 2 === 0 || v > 0));
    setTimeout(() => { voz.hidden = false; ctx.estado.ouviu = true; ctx.salvar(); btn.disabled = false; btn.textContent = 'Ouvir de novo'; }, t + 300);
  });
  return h('div', { class: 'stack' }, btn, voz);
}

/* ---------- ILS (quem lê os instrumentos) ---------- */
export function ils(cena, ctx) {
  const L = cena.leituras;
  let i = ctx.estado.leitura || 0;
  const box = h('div', { class: 'ils' });
  const draw = () => {
    const r = L[i];
    const loc = 130 + r.loc * 34, gs = 130 - r.gs * 34;
    let dots = '';
    for (let k = -2; k <= 2; k++) { dots += `<circle cx="${130 + k * 34}" cy="232" r="4" fill="#9aa"/><circle cx="238" cy="${130 + k * 34}" r="4" fill="#9aa"/>`; }
    box.replaceChildren(
      h('div', { class: 'ils-svg', html: `<svg viewBox="0 0 260 260" role="img" aria-label="ILS: leitura ${i + 1}">
        <rect width="260" height="260" rx="18" fill="#0a0f14"/><circle cx="130" cy="130" r="96" fill="none" stroke="#244" stroke-width="2"/>
        <line x1="70" y1="130" x2="190" y2="130" stroke="#3a5" stroke-width="2"/><line x1="130" y1="70" x2="130" y2="190" stroke="#3a5" stroke-width="2"/>
        ${dots}
        <line x1="${loc}" y1="40" x2="${loc}" y2="220" stroke="#ff4fd8" stroke-width="5" stroke-linecap="round"/>
        <path d="M238 ${gs - 11} l11 11 -11 11 -11 -11 z" fill="#ff4fd8"/>
        <text x="20" y="34" fill="#7fd" font-family="Share Tech Mono, monospace" font-size="16">RA ${r.ra} ft</text></svg>` }),
      h('p', { class: 'center' }, h('b', null, `Leitura ${i + 1} de ${L.length}`)),
      h('div', { class: 'row' },
        h('button', { class: 'btn small soft', disabled: i === 0, onclick: () => { i--; salvar(); draw(); } }, '◀ Anterior'),
        h('button', { class: 'btn small', disabled: i === L.length - 1, onclick: () => { i++; sfx.click(); salvar(); draw(); } }, 'Próxima ▶')),
      i === L.length - 1 && cena.final ? h('p', { class: 'small muted center' }, cena.final) : '');
  };
  const salvar = () => { ctx.estado.leitura = i; ctx.salvar(); };
  draw();
  return h('div', { class: 'stack' }, box,
    h('p', { class: 'hint' }, 'Ponteiro vertical: esquerda ou direita. Losango: acima ou abaixo do centro. O manual de emergência explica como corrigir.'));
}

/* ---------- Travas de sequência ---------- */
export function valvulas(cena, api) {
  const feitos = new Set(api.progresso());
  const lista = h('div', { class: 'valvulas' }, cena.valvulas.map(v =>
    h('button', { class: 'valvula' + (feitos.has(v.id) ? ' aberta' : ''), 'aria-label': 'Válvula ' + v.simb, onclick: () => api.tocar(v.id) },
      h('span', { class: 'roda-v' }), h('b', null, v.simb))));
  return h('div', { class: 'stack' }, lista, h('div', { class: 'plaqueta' }, cena.plaqueta.split('·').map(p => h('span', null, p.trim()))));
}

export function painelFogo(cena, api) {
  const feitos = new Set(api.progresso());
  return h('div', { class: 'fogo' },
    h('div', { class: 'avisos' }, cena.avisos.map((a, i) => h('span', { class: 'aviso' + (i === 0 ? ' verm' : ' ambar') }, a))),
    h('div', { class: 'controles' }, cena.controles.map(c => h('button', {
      class: 'controle' + (feitos.has(c.id) ? ' feito' : ''), onclick: () => api.tocar(c.id)
    }, h('b', null, c.nome), h('small', null, feitos.has(c.id) ? '✓ ' + c.acao : c.acao)))));
}

/* ---------- Manche (quem pilota) ---------- */
export function manche(cena, api) {
  const passos = cena.passos;
  const est = api.estado();
  est.passo = est.passo || 0;
  const status = h('p', { class: 'voo-status', 'aria-live': 'polite' });
  const janela = h('div', { class: 'janela' });
  const knob = h('span', { class: 'knob' });
  const pad = h('div', { class: 'joy', 'aria-label': 'Manche: arraste para corrigir' }, h('span', { class: 'joy-cruz' }), knob);
  const modoBox = h('div', { class: 'chips compact' });
  const corpo = h('div', { class: 'stack' });
  let modo = 'toque', invert = false, base = null, atual = '', desde = 0, travado = false;

  const desenharJanela = () => {
    const p = est.passo, n = passos.length;
    const perto = Math.min(1, p / n);
    let luzes = '';
    for (let k = 0; k < 7; k++) {
      const y = 150 - k * (12 - perto * 6);
      const w = (8 + k * 10) * (0.4 + perto);
      luzes += `<line x1="${200 - w}" y1="${y}" x2="${200 + w}" y2="${y}" stroke="#ffd36b" stroke-width="2" stroke-dasharray="3 7" opacity="${0.3 + perto * 0.7}"/>`;
    }
    janela.innerHTML = `<svg viewBox="0 0 400 170" role="img" aria-label="Para-brisa"><defs><linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050913"/><stop offset="1" stop-color="#1b2a48"/></linearGradient></defs>
      <rect width="400" height="170" fill="url(#ceu)"/><rect y="118" width="400" height="52" fill="#0b1320"/>${luzes}
      <circle cx="80" cy="40" r="1.5" fill="#fff"/><circle cx="300" cy="25" r="1.2" fill="#fff"/><circle cx="350" cy="60" r="1" fill="#fff"/></svg>`;
  };

  const dirDe = (dx, dy) => (dx > 0.38 ? 'D' : dx < -0.38 ? 'E' : '') + (dy < -0.38 ? 'S' : dy > 0.38 ? 'B' : '');
  const mostrar = (dx, dy) => { knob.style.transform = `translate(${dx * 70}px, ${dy * 70}px)`; };

  const avaliar = dir => {
    if (travado || est.passo >= passos.length) return;
    const now = performance.now();
    if (dir !== atual) { atual = dir; desde = now; return; }
    if (!dir || now - desde < 800) return;
    const alvo = passos[est.passo];
    if (dir === alvo) {
      est.passo++; travado = true; api.salvar(); sfx.good(); vibrate(60);
      status.textContent = est.passo < passos.length ? 'Correção certa! Solte o manche e peça a próxima leitura.' : 'Pista à frente! Agora o toque.';
      desenharJanela();
      if (est.passo >= passos.length) montarChecklist();
    } else if ([...dir].every(c => alvo.includes(c))) {
      return;
    } else {
      travado = true; api.penal(); status.textContent = 'Desvio! Solte o manche e corrija de novo.';
    }
  };
  const pedir = () => { status.textContent = `Correção ${Math.min(est.passo + 1, passos.length)} de ${passos.length}: segure o manche na direção que ${api.par} disser.`; };
  const solto = () => {
    const era = travado;
    travado = false; atual = ''; mostrar(0, 0);
    if (era && est.passo < passos.length) setTimeout(pedir, 900);
  };

  let arrastando = false;
  const ponto = e => {
    const r = pad.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    return [dx, dy];
  };
  pad.addEventListener('pointerdown', e => { if (modo !== 'toque') return; e.preventDefault(); arrastando = true; try { pad.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } const [dx, dy] = ponto(e); mostrar(dx, dy); avaliar(dirDe(dx, dy)); });
  pad.addEventListener('pointermove', e => { if (!arrastando) return; const [dx, dy] = ponto(e); mostrar(dx, dy); avaliar(dirDe(dx, dy)); });
  const soltar = () => { if (!arrastando) return; arrastando = false; solto(); };
  pad.addEventListener('pointerup', soltar);
  pad.addEventListener('pointercancel', soltar);
  const tick = setInterval(() => { if (modo === 'toque' && arrastando) avaliar(atual); }, 120);

  const orient = e => {
    if (modo !== 'incl' || e.gamma == null) return;
    if (!base) base = { g: e.gamma, b: e.beta };
    let dx = (e.gamma - base.g) / 30, dy = (e.beta - base.b) / 30 * (invert ? -1 : 1);
    dx = Math.max(-1, Math.min(1, dx)); dy = Math.max(-1, Math.min(1, dy));
    mostrar(dx, dy);
    const d = dirDe(dx, dy);
    if (!d) { if (travado) solto(); else atual = ''; return; }
    avaliar(d);
  };
  window.addEventListener('deviceorientation', orient);
  api.aoSair(() => { clearInterval(tick); window.removeEventListener('deviceorientation', orient); });

  const desenharModo = () => modoBox.replaceChildren(...[
    h('button', { class: 'chip', 'aria-pressed': String(modo === 'toque'), onclick: () => { modo = 'toque'; desenharModo(); } }, 'Dedo na tela'),
    h('button', { class: 'chip', 'aria-pressed': String(modo === 'incl'), onclick: async () => {
      try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return; } } catch (er) { return; }
      modo = 'incl'; base = null; desenharModo();
    } }, 'Inclinar celular'),
    modo === 'incl' && h('button', { class: 'chip', 'aria-pressed': String(invert), onclick: () => { invert = !invert; base = null; desenharModo(); } }, 'Inverter sobe e desce')].filter(Boolean));

  const montarChecklist = () => {
    const ordem = cena.checklist;
    const embaralhado = [ordem[2], ordem[0], ordem[1]];
    const render = () => {
      const k = est.check || 0;
      corpo.replaceChildren(
        h('p', { class: 'voo-status' }, 'Rodas no chão! Acione na ordem que o manual manda.'),
        h('div', { class: 'controles' }, embaralhado.map(n => {
          const feito = ordem.indexOf(n) < k;
          return h('button', { class: 'controle' + (feito ? ' feito' : ''), onclick: () => {
            if (feito) return;
            if (ordem[k] === n) {
              est.check = k + 1; api.salvar(); sfx.click();
              if (est.check >= ordem.length) { api.resolver(); return; }
              render();
            } else { api.penal(); est.check = 0; api.salvar(); render(); }
          } }, h('b', null, n), h('small', null, feito ? '✓ acionado' : 'acionar'));
        })));
    };
    render();
  };

  desenharJanela(); desenharModo();
  pedir();
  if (est.passo >= passos.length) { montarChecklist(); return h('div', { class: 'stack' }, janela, corpo); }
  corpo.append(status, pad, modoBox, h('p', { class: 'hint' }, 'Segure cada correção por um instante. Depois solte e espere a próxima leitura.'));
  return h('div', { class: 'stack' }, janela, corpo);
}
