import { h, ico } from '../../core/util.js';
import { sfx, vibrate } from '../../core/sfx.js';

// Peças do segundo caso. Todo o conteúdo vem dos dados embaralhados;
// aqui só fica o jeito de desenhar e de interagir.

const COLS = 'ABCDEF';
const rotar = ([r, c], n) => [c, n - 1 - r];   // 90 graus no sentido do relógio

/* ---------- Câmeras e histórico ---------- */
function cftv(it, ctx) {
  const D = ctx.C.cenas.cftv;
  let filtro = null;
  const lista = h('div', { class: 'cftv-log' });
  const chips = h('div', { class: 'chips compact' });
  const desenhar = () => {
    chips.replaceChildren(
      h('button', { class: 'chip', 'aria-pressed': String(!filtro), onclick: () => { filtro = null; desenhar(); } }, 'Todas'),
      ...D.cameras.map(([cam, lugar]) => h('button', { class: 'chip', 'aria-pressed': String(filtro === cam), onclick: () => { filtro = cam; desenhar(); } }, `${cam} · ${lugar}`)));
    const ev = D.eventos.filter(e => !filtro || e[1] === filtro);
    lista.replaceChildren(...(ev.length ? ev.map(([hora, cam, txt]) => h('div', { class: 'cftv-ev' },
      h('span', { class: 'cftv-hora' }, hora), h('span', { class: 'cftv-cam' }, cam), h('p', null, txt)))
      : [h('p', { class: 'muted small' }, 'Nada gravado por esta câmera hoje.')]));
  };
  desenhar();
  return h('div', { class: 'cftv' }, h('div', { class: 'cftv-tela' }, h('span', { class: 'rec' }, '● REC'), h('b', null, 'VigiaPro 3 · histórico de hoje')), chips, lista);
}

/* ---------- Planta da casa ---------- */
function andar(titulo, salas, classe) {
  return h('div', { class: 'planta-andar' },
    h('span', { class: 'kicker' }, titulo),
    h('div', { class: 'planta-caixa ' + classe }, salas.map(([x, y, w, ht, nome, sub]) => h('div', {
      class: 'sala', style: `left:${x}%;top:${y}%;width:${w}%;height:${ht}%`
    }, h('b', null, nome), sub && h('small', null, sub)))));
}
const ANDAR = { terreo: 'Térreo', subsolo: 'Subsolo' };
function planta(it, ctx) {
  const P = ctx.C.cenas.planta;
  return h('div', { class: 'planta' }, andar(ANDAR[it.andar], P[it.andar], it.andar), h('p', { class: 'hint' }, P.nota[it.andar]));
}
export function plantaImpressa(C, it) {
  const P = C.cenas.planta;
  return h('div', { class: 'planta impressa ' + it.andar },
    h('h2', null, it.titulo),
    andar(ANDAR[it.andar], P[it.andar], it.andar),
    h('p', null, P.nota[it.andar]));
}

/* ---------- Mapa dos sensores ---------- */
function mapaLasers(it, ctx) {
  const L = ctx.C.cenas.lasers;
  const grade = h('div', { class: 'lz-grade mapa', style: `--cols:${L.cols}` },
    h('span', { class: 'lz-lbl' }),
    [...Array(L.cols)].map((_, c) => h('span', { class: 'lz-lbl' }, COLS[c])),
    L.cel.flatMap((linha, r) => [h('span', { class: 'lz-lbl' }, String(r + 1)),
      ...[...linha].map((v, c) => {
        const ini = r === L.ini[0] && c === L.ini[1], fim = r === L.fim[0] && c === L.fim[1];
        return h('span', { class: 'lz-cel ' + ({ R: 'r', B: 'b', X: 'x' }[v] || '') + (ini ? ' ini' : '') + (fim ? ' fim' : ''), title: COLS[c] + (r + 1) },
          ini ? 'porta' : fim ? 'galeria' : v === 'X' ? '✕' : '');
      })]));
  return h('div', { class: 'stack' }, grade,
    h('div', { class: 'lz-legenda' },
      h('span', null, h('i', { class: 'lz-cel r' }), 'feixe vermelho'),
      h('span', null, h('i', { class: 'lz-cel b' }), 'feixe azul'),
      h('span', null, h('i', { class: 'lz-cel x' }), 'os dois: sempre ligado')),
    h('p', { class: 'hint' }, 'A lâmpada do teto começa VERMELHA e troca de cor a cada passo. Só os feixes da cor da lâmpada estão ligados.'));
}

/* ---------- Molde de Íris ---------- */
function moldeGrade(M, rot) {
  const furos = new Set(M.furos.map(f => f.join(',')));
  return h('div', { class: 'molde-cartao', style: `transform:rotate(${rot * 90}deg)` },
    h('span', { class: 'molde-topo' }, '▲ TOPO'),
    [...Array(36)].map((_, k) => h('i', { class: furos.has(`${Math.floor(k / 6)},${k % 6}`) ? 'furo' : '' })));
}
function molde(it, ctx) {
  const M = ctx.C.cenas.molde;
  const est = ctx.estado;
  let rot = est.moldeRot || 0;
  const palco = h('div', { class: 'molde-palco' });
  const info = h('p', { class: 'small muted center' });
  const desenhar = () => {
    palco.replaceChildren(
      h('div', { class: 'molde-cols' }, [...COLS].map(c => h('span', null, c))),
      h('div', { class: 'molde-meio' }, h('div', { class: 'molde-rows' }, [1, 2, 3, 4, 5, 6].map(n => h('span', null, n))), moldeGrade(M, rot)));
    info.textContent = rot === 0 ? 'Posição inicial: TOPO para cima.' : `Girado ${rot * 90} graus no sentido do relógio.`;
    est.moldeRot = rot; ctx.salvar();
  };
  desenhar();
  return h('div', { class: 'molde' }, palco, info,
    h('button', { class: 'btn small soft', onclick: () => { rot = (rot + 1) % 4; sfx.click(); desenhar(); } }, 'Girar 90° ↻'),
    h('p', { class: 'hint' }, 'As letras e os números da régua não giram: servem para ditar a posição de cada furo.'));
}
export function moldeImpresso(C) {
  const M = C.cenas.molde;
  return h('div', { class: 'molde-impresso sem-zoom' },
    h('div', { class: 'mi-corte' }, moldeGrade(M, 0)),
    h('div', null, h('b', null, 'Molde de Íris'), h('p', null, 'Recorte na linha pontilhada e depois os 9 quadradinhos brancos. Use com o TOPO para cima e gire no sentido do relógio.')));
}

/* ---------- Programa da festa (com o passatempo) ---------- */
function programa(it, ctx) {
  const P = ctx.C.cenas.programa;
  const M = ctx.C.cenas.molde;
  const est = ctx.estado;
  const marcas = new Set(est.marcas || []);
  const grade = h('div', { class: 'pg-grade' });
  const lidas = h('p', { class: 'pg-lidas' });
  const salvar = () => { est.marcas = [...marcas]; ctx.salvar(); };
  const desenhar = () => {
    grade.replaceChildren(h('span', { class: 'pg-lbl' }), ...[...COLS].map(c => h('span', { class: 'pg-lbl' }, c)),
      ...M.grade.flatMap((linha, r) => [h('span', { class: 'pg-lbl' }, String(r + 1)),
        ...[...linha].map((ch, c) => {
          const k = `${r},${c}`;
          return h('button', { class: 'pg-cel' + (marcas.has(k) ? ' marcada' : ''), 'aria-label': `${COLS[c]}${r + 1}: ${ch}`, 'aria-pressed': String(marcas.has(k)),
            onclick: () => { if (marcas.has(k)) marcas.delete(k); else marcas.add(k); sfx.click(); salvar(); desenhar(); } }, ch);
        })]));
    const ordem = [...marcas].map(k => k.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    lidas.textContent = ordem.length ? `Marcadas, de cima para baixo: ${ordem.map(([r, c]) => M.grade[r][c]).join('')}` : 'Toque nas casas para marcar.';
  };
  desenhar();
  return h('div', { class: 'doc-papel programa' },
    h('h4', null, 'Casa Vasconcelos · 50 anos'),
    h('div', { class: 'pg-agenda' }, P.agenda.map(([hora, txt]) => h('p', null, h('b', null, hora), ' ', txt))),
    h('p', { class: 'small' }, P.credito),
    h('h4', null, P.passatempo),
    grade, lidas,
    h('div', { class: 'row' },
      h('button', { class: 'btn small soft', onclick: () => {
        const novas = [...marcas].map(k => rotar(k.split(',').map(Number), 6).join(','));
        marcas.clear(); novas.forEach(k => marcas.add(k)); sfx.click(); salvar(); desenhar();
      } }, 'Girar as marcas ↻'),
      h('button', { class: 'btn small soft', onclick: () => { marcas.clear(); salvar(); desenhar(); } }, 'Limpar')));
}
export function programaImpresso(C) {
  const P = C.cenas.programa;
  const M = C.cenas.molde;
  return h('div', { class: 'programa-impresso' },
    h('div', { class: 'pi-texto' },
      h('b', null, 'Casa Vasconcelos · 50 anos'),
      P.agenda.map(([hora, txt]) => h('p', null, h('b', null, hora), ' ', txt)),
      h('p', { class: 'pi-credito' }, P.credito)),
    h('div', { class: 'pi-grade sem-zoom' },
      h('span', null), ...[...COLS].map(c => h('span', { class: 'lbl' }, c)),
      ...M.grade.flatMap((linha, r) => [h('span', { class: 'lbl' }, String(r + 1)), ...[...linha].map(ch => h('span', { class: 'let' }, ch))])));
}

export const ITENS = { cftv, planta, 'mapa-lasers': mapaLasers, molde, programa };

/* ---------- Estante (sequência) ---------- */
export function livros(cena, api) {
  const feitos = api.progresso();
  return h('div', { class: 'estante' }, cena.livros.map((l, i) => h('button', {
    class: 'livro' + (feitos.includes(l.id) ? ' puxado' : ''), style: `--tom:${i % 4}`, 'aria-label': `Livro ${i + 1}: ${l.titulo}`,
    onclick: () => api.tocar(l.id)
  }, h('span', { class: 'livro-n' }, String(i + 1)), h('span', { class: 'livro-t' }, l.titulo))));
}

/* ---------- Painel remoto (sequência) ---------- */
export function disjuntores(cena, api) {
  const feitos = api.progresso();
  return h('div', { class: 'disj' },
    h('div', { class: 'disj-tit' }, h('b', null, 'VigiaPro · Subsolo'), h('span', null, 'circuitos')),
    cena.circuitos.map(c => {
      const off = feitos.includes(c.id);
      return h('button', { class: 'disj-linha' + (off ? ' off' : ''), onclick: () => api.tocar(c.id), 'aria-label': `${c.cod} ${c.nome}: ${off ? 'desligado' : 'ligado'}` },
        h('span', { class: 'disj-cod' }, c.cod), h('span', { class: 'disj-nome' }, c.nome), h('span', { class: 'disj-chave' }, off ? 'DESL.' : 'LIGADO'));
    }));
}

/* ---------- Corredor dos sensores (quem está lá dentro) ---------- */
export function lasers(tv, api) {
  const L = api.C.cenas.lasers;
  const est = api.estado();
  if (!est.pos) { est.pos = [...L.ini]; est.cor = 0; }
  const luz = h('div', { class: 'lz-luz' });
  const grade = h('div', { class: 'lz-grade', style: `--cols:${L.cols}` });
  const desenhar = () => {
    luz.className = 'lz-luz ' + (est.cor ? 'azul' : 'verm');
    luz.replaceChildren(h('i'), h('span', null, 'Lâmpada do teto: ', h('b', null, est.cor ? 'AZUL' : 'VERMELHA')));
    grade.replaceChildren(h('span', { class: 'lz-lbl' }), ...[...Array(L.cols)].map((_, c) => h('span', { class: 'lz-lbl' }, COLS[c])),
      ...L.cel.flatMap((linha, r) => [h('span', { class: 'lz-lbl' }, String(r + 1)),
        ...[...linha].map((_, c) => {
          const aqui = est.pos[0] === r && est.pos[1] === c;
          const ini = r === L.ini[0] && c === L.ini[1], fim = r === L.fim[0] && c === L.fim[1];
          return h('span', { class: 'lz-cel piso' + (aqui ? ' aqui' : '') + (ini ? ' ini' : '') + (fim ? ' fim' : '') }, fim ? 'galeria' : ini && !aqui ? 'porta' : '');
        })]));
  };
  const mover = (dr, dc) => {
    if (!api.ativo()) return;
    const r = est.pos[0] + dr, c = est.pos[1] + dc;
    if (r < 0 || c < 0 || r >= L.linhas || c >= L.cols) { sfx.click(); return; }
    const v = L.cel[r][c];
    if (v === 'X' || (v === 'R' && est.cor === 0) || (v === 'B' && est.cor === 1)) {
      est.pos = [...L.ini]; est.cor = 0;
      api.salvar(); vibrate([80, 40, 80]);
      api.penalizar(tv.penal, 'O sensor apitou! De volta à porta.');
      desenhar();
      return;
    }
    est.pos = [r, c]; est.cor = 1 - est.cor;
    sfx.click(); vibrate(20);
    api.salvar();
    if (r === L.fim[0] && c === L.fim[1]) { api.resolver(); return; }
    desenhar();
  };
  desenhar();
  const seta = (cls, dr, dc, nome, icone) => h('button', { class: 'ar ' + cls, 'aria-label': nome, onclick: () => mover(dr, dc) }, ico(icone));
  return h('div', { class: 'lz' }, luz, grade,
    h('div', { class: 'pad4' }, seta('up', -1, 0, 'Para cima', 'arrowU'), seta('left', 0, -1, 'Para a esquerda', 'arrowL'), seta('down', 1, 0, 'Para baixo', 'arrowD'), seta('right', 0, 1, 'Para a direita', 'arrowR')),
    h('p', { class: 'hint' }, `Você está em ${COLS[est.pos[1]]}${est.pos[0] + 1}. Antes de cada passo, diga a cor da lâmpada para ${api.par}.`));
}

/* ---------- Disco do cofre ---------- */
export function disco(tv, api) {
  const est = api.estado();
  est.n = est.n || 0; est.marcas = est.marcas || []; est.dir = est.dir || null;
  const num = h('div', { class: 'dc-num', 'aria-live': 'polite' });
  const svg = h('div', { class: 'dc-svg' });
  const marcas = h('div', { class: 'dc-marcas' });
  const msg = h('p', { class: 'err', 'aria-live': 'polite' });
  let ticks = '';
  for (let k = 0; k < 100; k++) {
    const a = (k * 3.6 - 90) * Math.PI / 180, r1 = k % 10 ? 88 : 80;
    ticks += `<line x1="${100 + r1 * Math.cos(a)}" y1="${100 + r1 * Math.sin(a)}" x2="${100 + 95 * Math.cos(a)}" y2="${100 + 95 * Math.sin(a)}" stroke="#d9c38a" stroke-width="${k % 10 ? 1 : 2.4}"/>`;
    if (k % 10 === 0) ticks += `<text x="${100 + 68 * Math.cos(a)}" y="${100 + 68 * Math.sin(a) + 4}" text-anchor="middle" font-size="11" fill="#d9c38a" font-family="Share Tech Mono, monospace" transform="rotate(${k * 3.6} ${100 + 68 * Math.cos(a)} ${100 + 68 * Math.sin(a)})">${k}</text>`;
  }
  const desenhar = () => {
    num.textContent = String(est.n).padStart(2, '0');
    svg.innerHTML = `<svg viewBox="0 0 200 200" role="img" aria-label="Disco do cofre no ${est.n}"><circle cx="100" cy="100" r="98" fill="#1c1a16" stroke="#6b5a2c" stroke-width="3"/><g transform="rotate(${-est.n * 3.6} 100 100)">${ticks}</g><circle cx="100" cy="100" r="34" fill="#2b2720" stroke="#6b5a2c" stroke-width="2"/><path d="M100 2 l-7 12 h14z" fill="#e5b85c"/></svg>`;
    marcas.replaceChildren(...[0, 1, 2].map(i => h('span', { class: 'dc-marca' + (est.marcas[i] ? ' feita' : '') }, `${i + 1}º `, h('b', null, est.marcas[i] ? `${est.marcas[i][0] === 'D' ? 'direita' : 'esquerda'} ${est.marcas[i][1]}` : '—'))));
  };
  const girar = (passo, dir) => {
    if (!api.ativo()) return;
    est.n = (est.n + passo + 100) % 100; est.dir = dir; msg.textContent = '';
    sfx.click(); api.salvar(); desenhar();
  };
  const marcar = () => {
    if (!api.ativo()) return;
    if (!est.dir) { msg.textContent = 'Gire o disco antes de marcar.'; return; }
    est.marcas.push([est.dir, est.n]); est.dir = null; vibrate(30); sfx.click();
    if (est.marcas.length === 3) {
      const ok = tv.resp.every(([d, n], i) => est.marcas[i][0] === d && est.marcas[i][1] === n);
      if (ok) { api.salvar(); api.resolver(); return; }
      est.marcas = []; est.n = 0; est.dir = null;
      msg.textContent = api.t(tv.erro || 'O disco volta ao zero.'); sfx.wrong(); vibrate([60, 40, 60]);
    }
    api.salvar(); desenhar();
  };
  // Arrastar o disco com o dedo: sentido do relógio é direita.
  let drag = null;
  const ang = e => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  svg.addEventListener('pointerdown', e => { drag = ang(e); try { svg.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
  svg.addEventListener('pointermove', e => {
    if (drag == null) return;
    let d = ang(e) - drag;
    if (d > 180) d -= 360; if (d < -180) d += 360;
    const passos = Math.trunc(d / 3.6);
    if (passos) { drag += passos * 3.6; girar(passos > 0 ? -Math.abs(passos) : Math.abs(passos), passos > 0 ? 'D' : 'E'); }
  });
  const solta = () => { drag = null; };
  svg.addEventListener('pointerup', solta); svg.addEventListener('pointercancel', solta);
  desenhar();
  const b = (txt, passo, dir, nome) => h('button', { class: 'btn small soft', 'aria-label': nome, onclick: () => girar(passo, dir) }, txt);
  return h('div', { class: 'dc' },
    h('span', { class: 'lab' }, api.t(tv.rotulo)),
    h('div', { class: 'dc-roda' }, svg, num),
    h('div', { class: 'dc-botoes' }, b('↺ 10', 10, 'E', 'Esquerda, 10 números'), b('↺ 1', 1, 'E', 'Esquerda, 1 número'), b('1 ↻', -1, 'D', 'Direita, 1 número'), b('10 ↻', -10, 'D', 'Direita, 10 números')),
    h('p', { class: 'hint center' }, '↺ gira para a esquerda, ↻ para a direita. O sentido conta: chegue ao número sempre girando para o mesmo lado.'),
    marcas,
    h('button', { class: 'btn', onclick: marcar }, 'Marcar este número'),
    msg);
}

/* ---------- Fuga (quem está lá dentro) ---------- */
export function rota(tv, api) {
  const est = api.estado();
  est.passo = est.passo || 0;
  const p = tv.passos[Math.min(est.passo, tv.passos.length - 1)];
  return h('div', { class: 'rota' },
    h('span', { class: 'lab' }, `Passagem ${est.passo + 1} de ${tv.passos.length}`),
    h('p', { class: 'rota-txt' }, api.t(p.texto)),
    h('div', { class: 'stack' }, p.opcoes.map((o, i) => h('button', {
      class: 'opt', onclick: () => {
        if (!api.ativo()) return;
        if (i === p.certa) {
          est.passo++; sfx.good(); vibrate(40); api.salvar();
          if (est.passo >= tv.passos.length) api.resolver();
          else api.repintar();
        } else {
          api.penalizar(tv.penal, (p.erros && p.erros[i]) || 'Caminho errado.');
        }
      }
    }, h('span', { class: 'l' }, String.fromCharCode(65 + i)), h('span', null, o)))));
}
