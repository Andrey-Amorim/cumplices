import { h, ico, fmtTime, norm } from '../../core/util.js';
import { go, header, dialog, confirmDlg, toast, countdown, onCleanup, repaint, howTo, stars, limparAvisos } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx, vibrate, keepAwake, unlockAudio } from '../../core/sfx.js';
import { award, valeCard } from '../../core/vales.js';
import { DADOS } from './voo404.js';
import * as V from './views.js';

const T = { theme: 'voo' };
const CUSTO = [0, 0.5, 1.5, 3.5];          // custo acumulado de 0, 1, 2 e 3 dicas
const NOMES_DICA = ['Empurrãozinho', 'Dica forte', 'Resposta'];
const PEDIR = ['Pedir um empurrãozinho', 'Pedir uma dica forte', 'Ver a resposta'];
const PRECO = ['meia estrela', '1 estrela', '2 estrelas'];
const ESPERA = 5 * 60 * 1000;
const RELAY = ['senha-par', 'pouso'];

let CASO = null;
export function caso() {
  if (CASO) return CASO;
  const bin = atob(DADOS);
  const kb = new TextEncoder().encode('voo404:cumplices');
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i) ^ kb[i % kb.length];
  CASO = JSON.parse(new TextDecoder().decode(u));
  return CASO;
}

function novo() {
  return { role: null, kit: false, idx: 0, ganhos: [], dicas: {}, ultima: {}, falhas: {}, inicio: 0, tempo: 0, escolha: null, fim: null, ok: false, falhou: false, acabou: false, ate: 0, no: {}, roda: 0, ouviu: false, leitura: 0 };
}
function E() {
  if (!S.escape) S.escape = {};
  if (!S.escape.voo404) S.escape.voo404 = novo();
  return S.escape.voo404;
}
const trilha = () => caso().trilhas[E().role];
const noAtual = () => trilha()[E().idx];
const t = s => String(s ?? '').replaceAll('{par}', par()).replaceAll('{eu}', me()).replaceAll('{acusado}', (S.escape && S.escape.voo404 && S.escape.voo404.escolha) || '');
const ctx = () => ({ C: caso(), t, estado: E(), salvar: save, ganhar: ids => { if (ganhar(ids)) repaint(); } });
const comparar = v => norm(v).replace(/ /g, '');

function ganhar(ids, avisar = true) {
  const e = E();
  const novos = (ids || []).filter(id => !e.ganhos.includes(id));
  if (!novos.length) return false;
  e.ganhos.push(...novos);
  save();
  if (avisar) toast('Novo em Anotações: ' + novos.map(id => caso().itens[id].titulo).join(', '));
  return true;
}

/* ---------- Tela do caso ---------- */
export function vooHome() {
  const e = S.escape && S.escape.voo404;
  const andando = e && e.role && !e.fim;
  return h('div', { class: 'screen' },
    header('Voo 404'),
    h('div', { class: 'voo-capa' },
      h('span', { class: 'kicker' }, 'Escape room · 2 celulares · 45 a 60 min · difícil'),
      h('h2', null, 'Voo 404'),
      h('p', null, 'Vocês acordam num avião em pleno voo, sem tripulação. Um está na cabine, o outro trancado no porão de carga. O combustível está acabando.')),
    andando && h('button', { class: 'btn big', onclick: () => go(jogo, T) }, ico('play'), `Continuar · Ato ${noAtual().ato}`),
    !andando && h('button', { class: 'btn big', onclick: () => go(inicio, T) }, e && e.fim ? 'Jogar de novo' : 'Começar o caso'),
    e && e.fim && h('div', { class: 'panel' },
      h('span', { class: 'kicker' }, 'Último final de vocês'),
      h('h3', null, caso().finais[e.fim.id].titulo), nota(e.fim.nota)),
    h('button', { class: 'btn ghost', onclick: () => go(kitScreen, T) }, ico('download'), 'Kit para imprimir (opcional)'),
    h('button', { class: 'link-btn', onclick: () => go(comoFunciona, T) }, 'Como funciona'),
    andando && h('button', { class: 'link-btn', onclick: async () => {
      if (await confirmDlg('Recomeçar do zero?', 'O progresso deste celular no Voo 404 some. Combinem: os dois precisam recomeçar juntos.', 'Recomeçar', 'Cancelar')) {
        S.escape.voo404 = novo(); save(); repaint();
      }
    } }, 'Recomeçar do zero'));
}

const comoFunciona = howTo('Como funciona', [
  'Um de vocês fica na cabine de comando; o outro, no porão de carga. Cada celular mostra só o que aquela pessoa vê.',
  'Conversem o tempo todo, mas não mostrem a tela um para o outro, a não ser quando o jogo pedir.',
  'Quase toda trava precisa de uma informação que está no celular do outro. Tudo o que vocês encontram fica em Anotações.',
  'As dicas liberam depois de 5 minutos no mesmo enigma: um empurrãozinho, uma dica forte e a resposta. Elas custam estrelas.',
  'Nas contagens regressivas, se o tempo acabar, vocês voltam ao começo daquele trecho. O progresso fica salvo: dá para parar e continuar outro dia.'
]);

function inicio() {
  const c = caso();
  let role = null, kit = null;
  const btn = h('button', { class: 'btn big', disabled: true }, 'Começar');
  const check = () => { btn.disabled = !(role && kit !== null); };
  const papel = k => h('button', { class: 'opt', 'aria-pressed': 'false', 'data-k': k, onclick: ev => {
    role = k;
    ev.currentTarget.parentElement.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    check();
  } }, h('span', { class: 'l' }, k === 'cabine' ? ico('plane') : ico('lock')), h('span', null, h('b', null, c.papeis[k].nome), h('br'), h('small', { class: 'muted' }, c.papeis[k].desc)));
  const kitBtn = (v, label) => h('button', { class: 'chip', 'aria-pressed': 'false', 'data-v': String(v), onclick: ev => {
    kit = v;
    ev.currentTarget.parentElement.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
    check();
  } }, label);
  btn.addEventListener('click', () => {
    unlockAudio();
    S.escape.voo404 = { ...novo(), role, kit };
    entrar();
    save();
    go(jogo, { ...T, replace: true });
  });
  E();
  return h('div', { class: 'screen' },
    header('Voo 404'),
    h('div', { class: 'narr' }, c.prologo.map(p => h('p', null, t(p)))),
    h('div', { class: 'panel' }, h('h3', null, 'Antes de começar'), h('ul', { class: 'regras' }, c.regras.map(r => h('li', null, r)))),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Onde você acorda? Combinem: cada um escolhe um lugar.'),
      h('div', { class: 'stack' }, papel('cabine'), papel('porao'))),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Vocês imprimiram o kit?'),
      h('div', { class: 'chips' }, kitBtn(true, 'Sim, temos os envelopes'), kitBtn(false, 'Não, tudo no celular'))),
    h('div', { class: 'grow' }), btn);
}

function entrar() {
  const e = E();
  const n = noAtual();
  limparAvisos();
  e.inicio = Date.now();
  e.ok = false; e.falhou = false; e.acabou = false; e.no = {};
  if (n.ganha) ganhar(n.ganha, false);
  e.ate = n.contagem ? Date.now() + n.contagem * 1000 : 0;
  if (n.tipo === 'portao') sfx.alarm();
}

function avancar() {
  const e = E();
  e.idx++;
  if (e.idx >= trilha().length) {
    e.fim = calcularFim();
    limparAvisos();
    const v = award('couple', 'voo404', 0);
    if (v) e.fim.vale = v;
    S.escape.historico = [{ data: new Date().toISOString().slice(0, 10), id: e.fim.id, nota: e.fim.nota, tempo: e.tempo }, ...(S.escape.historico || [])].slice(0, 10);
    save();
    sfx.win();
    go(final, { ...T, replace: true });
    return;
  }
  entrar();
  save();
  repaint();
}

function resolver() {
  const e = E();
  const n = noAtual();
  if (e.ok) return;
  limparAvisos();
  e.ok = true; e.acabou = false;
  if (n.okGanha) ganhar(n.okGanha, false);
  keepAwake(false);
  sfx.win(); vibrate([40, 40, 40]);
  save();
  repaint();
}

function falhar() {
  const e = E();
  const n = noAtual();
  e.falhas[n.id] = (e.falhas[n.id] || 0) + 1;
  limparAvisos();
  e.falhou = true; e.acabou = false;
  keepAwake(false);
  sfx.boom(); vibrate([120, 60, 300]);
  save();
  repaint();
}

function voltar() {
  const e = E();
  const n = noAtual();
  e.idx = trilha().findIndex(x => x.id === n.volta);
  entrar();
  save();
  repaint();
}

function calcularFim() {
  const e = E();
  const certo = e.escolha === caso().culpado;
  const fp = e.falhas.cd3 || 0;
  const id = !certo ? 'f3' : fp <= 1 ? 'f1' : 'f2';
  const dicas = Object.values(e.dicas).reduce((a, b) => a + b, 0);
  const falhas = Object.values(e.falhas).reduce((a, b) => a + b, 0);
  const custo = Object.values(e.dicas).reduce((a, n) => a + CUSTO[n], 0) + 0.5 * falhas;
  return { id, nota: Math.max(1, Math.min(5, Math.round((5 - custo) * 2) / 2)), tempo: e.tempo, dicas, falhas };
}

function nota(n) {
  return h('div', { class: 'nota' }, stars(n, 5, 'big'), h('span', null, `${String(n).replace('.', ',')} de 5`));
}

/* ---------- Uma etapa do caso ---------- */
function topo() {
  return h('header', { class: 'bar' },
    h('button', { class: 'icon-btn', 'aria-label': 'Voltar', onclick: () => history.back() }, ico('back')),
    h('h1', null, 'Voo 404'),
    h('button', { class: 'btn small soft', onclick: () => go(anotacoes, T) }, ico('book'), `Anotações (${E().ganhos.length})`));
}

function cartaoItem(id) {
  const it = caso().itens[id];
  const e = E();
  const kit = e.kit && it.kit;
  return h('button', { class: 'item-card', onclick: () => go(verItem(id), T) },
    ico(kit ? 'ticket' : 'book'),
    h('span', null, h('b', null, it.titulo), h('small', null, kit ? (it.kit === 'disco' ? 'Use o disco de papel que vocês recortaram' : `Abra o ENVELOPE ${it.kit} agora`) : 'Toque para abrir')));
}

function cena(n) {
  if (!n.cena) return null;
  const c = caso();
  const x = ctx();
  if (n.cena.tipo === 'escuro') return V.escuro(c.cenas[n.cena.id], x);
  if (n.cena.tipo === 'manometros') return V.item(c.itens['painel-o2'], x);
  if (n.cena.tipo === 'batidas') return V.batidas(c.cenas.batidas, x);
  if (n.cena.tipo === 'ils') return V.ils(c.cenas.ils, x);
  if (n.cena.tipo === 'item') return h('div', { class: 'cena-item' }, h('span', { class: 'kicker' }, c.itens[n.cena.item].titulo), V.item(c.itens[n.cena.item], x));
  return null;
}

function jogo() {
  const e = E();
  if (!e.role) return vooHome();
  if (e.fim) return final();
  const n = noAtual();
  const iv = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    e.tempo++;
    if (e.tempo % 5 === 0) save();
  }, 1000);
  onCleanup(() => { clearInterval(iv); save(); });
  sfx.zumbido(true);
  onCleanup(() => sfx.zumbido(false));

  const kick = h('span', { class: 'kicker' }, `Ato ${n.ato} · ${n.atoNome} · ${n.local}`);
  const titulo = h('h2', { class: 'voo-titulo' }, n.titulo);
  const narr = h('div', { class: 'narr' }, n.texto.map(p => h('p', null, t(p))));

  if (n.tipo === 'portao') {
    return h('div', { class: 'screen alarme' }, topo(), kick, titulo, narr, h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: async () => { unlockAudio(); await countdown(3); avancar(); } }, 'COMEÇAR'));
  }

  const partes = [topo(), kick, titulo];
  if (n.contagem && !e.ok && !e.falhou) partes.push(relogio(n));
  partes.push(narr);
  if (n.ganha && n.ganha.length) partes.push(h('div', { class: 'stack' }, h('span', { class: 'kicker' }, 'Encontrado aqui'), n.ganha.map(cartaoItem)));

  if (e.falhou) {
    partes.push(h('div', { class: 'falha' }, (n.falha || []).map(p => h('p', null, t(p)))),
      h('p', { class: 'small muted' }, `Os dois celulares voltam juntos. Dicas desta parte já estão liberadas.`),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: voltar }, 'Tentar de novo'));
    return h('div', { class: 'screen' }, partes);
  }

  if (e.ok) {
    partes.push(h('div', { class: 'sucesso' }, (n.ok || []).map(p => h('p', null, t(p)))));
    if (n.okGanha) partes.push(h('div', { class: 'stack' }, h('span', { class: 'kicker' }, 'Encontrado agora'), n.okGanha.map(cartaoItem)));
    partes.push(h('div', { class: 'grow' }), h('button', { class: 'btn big', onclick: avancar }, 'Continuar'));
    return h('div', { class: 'screen' }, partes);
  }

  const c = cena(n);
  if (c) partes.push(c);
  if (e.acabou) {
    partes.push(h('div', { class: 'falha' },
      h('p', null, h('b', null, 'O tempo acabou.')),
      h('p', null, `Se ${par()} conseguiu bem no limite, use a trava abaixo. Se não, voltem ao começo do trecho.`),
      h('button', { class: 'btn soft', onclick: falhar }, 'Não conseguimos')));
  }
  partes.push(trava(n), dicas(n));
  return h('div', { class: 'screen' }, partes);
}

function relogio(n) {
  const e = E();
  const el = h('div', { class: 'voo-timer', role: 'timer' });
  if (e.acabou) { el.textContent = '0:00'; return el; }
  let ultimo = null;
  const loop = () => {
    const rem = (e.ate - Date.now()) / 1000;
    if (rem <= 0) {
      el.textContent = '0:00';
      clearInterval(iv);
      if (RELAY.includes(n.trava.tipo)) { limparAvisos(); e.acabou = true; save(); sfx.strike(); repaint(); }
      else falhar();
      return;
    }
    el.textContent = fmtTime(rem);
    el.classList.toggle('low', rem < 20);
    const s = Math.ceil(rem);
    if (s !== ultimo) { ultimo = s; sfx.tick(rem < 10); }
  };
  const iv = setInterval(loop, 100);
  onCleanup(() => clearInterval(iv));
  keepAwake(true);
  onCleanup(() => keepAwake(false));
  loop();
  return el;
}

function penalizar(seg, msg) {
  const e = E();
  if (e.ate) e.ate -= seg * 1000;
  sfx.strike(); vibrate(220);
  if (msg) toast(`${msg} Menos ${seg} segundos.`, 1800);
  save();
}

/* ---------- Travas ---------- */
function trava(n) {
  const tv = n.trava;
  switch (tv.tipo) {
    case 'rodas': return rodas(n);
    case 'sequencia': return sequencia(n);
    case 'escolha': return escolha(n);
    case 'voo': return h('div', { class: 'trava' }, V.manche(caso().cenas.voo, {
      estado: () => (E().no.voo ||= {}), salvar: save, par: par(),
      penal: () => penalizar(tv.penal, 'Desvio!'),
      resolver, aoSair: f => onCleanup(f)
    }));
    case 'pouso': return h('div', { class: 'trava' },
      h('p', { class: 'small muted' }, t(tv.rotulo)),
      h('button', { class: 'btn big good', onclick: async () => {
        if (await confirmDlg('O avião parou na pista?', `Toque só quando ${par()} disser que acionou o último comando.`, 'Pousamos!', 'Ainda não')) resolver();
      } }, 'Pousamos!'));
    default: return campo(n);
  }
}

function campo(n) {
  const tv = n.trava;
  const id = 'trava-' + n.id;
  const msg = h('p', { class: 'err', 'aria-live': 'polite' });
  const attrs = { id, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'go' };
  if (tv.tipo === 'digitos') Object.assign(attrs, { inputmode: 'numeric', maxlength: String(tv.tam || 8), class: 'code-input' });
  else if (tv.tipo === 'frequencia') Object.assign(attrs, { inputmode: 'numeric', maxlength: '6', placeholder: '000,00', class: 'code-input' });
  else Object.assign(attrs, { autocapitalize: 'characters', maxlength: tv.tam ? String(tv.tam + 2) : '30', class: 'trava-in' });
  const inp = h('input', attrs);
  if (tv.tipo === 'frequencia') {
    inp.addEventListener('input', () => {
      const d = inp.value.replace(/\D/g, '').slice(0, 5);
      inp.value = d.length > 3 ? d.slice(0, 3) + ',' + d.slice(3) : d;
    });
  }
  const tentar = () => {
    const v = comparar(inp.value);
    if (!v) return;
    if (tv.resp.some(r => comparar(r) === v)) { resolver(); return; }
    const esp = tv.erros && Object.entries(tv.erros).find(([k]) => comparar(k) === v);
    msg.textContent = esp ? esp[1] : (tv.erro || 'Não foi dessa vez.');
    sfx.wrong();
    inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
  };
  inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') tentar(); });
  return h('div', { class: 'trava' },
    h('label', { for: id, class: 'lab' }, t(tv.rotulo)),
    h('div', { class: 'senha-row' }, inp, h('button', { class: 'btn small', onclick: tentar }, tv.tipo === 'senha-par' ? 'Confirmar' : 'Tentar')),
    msg);
}

function rodas(n) {
  const tv = n.trava;
  const e = E();
  const val = e.no.rodas || Array(tv.tam).fill(0);
  const msg = h('p', { class: 'err', 'aria-live': 'polite' });
  const wrap = h('div', { class: 'rodas' });
  const draw = () => wrap.replaceChildren(...val.map((d, i) => h('div', { class: 'roda-cad' },
    h('button', { class: 'icon-btn', 'aria-label': `Roda ${i + 1} para cima`, onclick: () => { val[i] = (d + 1) % 10; e.no.rodas = val; sfx.click(); draw(); } }, ico('arrowU')),
    h('b', { 'aria-live': 'polite' }, d),
    h('button', { class: 'icon-btn', 'aria-label': `Roda ${i + 1} para baixo`, onclick: () => { val[i] = (d + 9) % 10; e.no.rodas = val; sfx.click(); draw(); } }, ico('arrowD')))));
  draw();
  return h('div', { class: 'trava' }, h('span', { class: 'lab' }, t(tv.rotulo)), wrap,
    h('button', { class: 'btn', onclick: () => {
      if (tv.resp.includes(val.join(''))) resolver();
      else { msg.textContent = tv.erro || 'Não abriu.'; sfx.wrong(); }
    } }, 'Abrir'), msg);
}

function sequencia(n) {
  const tv = n.trava;
  const e = E();
  const api = {
    progresso: () => e.no.seq || [],
    tocar: id => {
      if (e.ok || e.falhou || e.acabou) return;
      const seq = e.no.seq || [];
      if (tv.resp[seq.length] === id) {
        e.no.seq = [...seq, id];
        sfx.click(); vibrate(30);
        if (e.no.seq.length === tv.resp.length) resolver();
        else { save(); repaint(); }
      } else {
        e.no.seq = [];
        penalizar(tv.penal, tv.erro);
        repaint();
      }
    }
  };
  const cenaC = caso().cenas[tv.vista === 'valvulas' ? 'valvulas' : 'fogo'];
  return h('div', { class: 'trava' }, tv.vista === 'valvulas' ? V.valvulas(cenaC, api) : V.painelFogo(cenaC, api));
}

function escolha(n) {
  const tv = n.trava;
  const e = E();
  const lista = h('div', { class: 'stack' }, tv.opcoes.map(o => h('button', {
    class: 'opt', 'aria-pressed': String(e.no.escolha === o), onclick: () => { e.no.escolha = o; save(); repaint(); }
  }, h('span', { class: 'l' }, '?'), h('span', null, o))));
  return h('div', { class: 'trava' }, h('span', { class: 'lab' }, t(tv.rotulo)), lista,
    h('button', { class: 'btn', disabled: !e.no.escolha, onclick: async () => {
      if (!(await confirmDlg('Confirmar a acusação?', `${e.no.escolha}. Vocês só vão saber se acertaram no final.`, 'Confirmar', 'Pensar mais'))) return;
      e.escolha = e.no.escolha;
      resolver();
    } }, 'Confirmar acusação'));
}

/* ---------- Dicas ---------- */
function dicas(n) {
  const e = E();
  const usadas = e.dicas[n.id] || 0;
  const lista = (n.dicas || []).slice(0, usadas).map((d, i) => h('div', { class: 'dica' }, h('b', null, NOMES_DICA[i]), h('p', null, t(d))));
  if (!n.dicas || usadas >= n.dicas.length) return h('div', { class: 'stack dicas' }, lista);
  const desde = () => Math.max(e.inicio, e.ultima[n.id] || 0);
  const pronta = () => (n.contagem ? (e.falhas[n.id] || 0) > 0 : Date.now() - desde() >= ESPERA);
  const btn = h('button', { class: 'btn small ghost' });
  const rotulo = () => {
    if (pronta()) { btn.disabled = false; btn.textContent = `${PEDIR[usadas]} (custa ${PRECO[usadas]})`; return true; }
    btn.disabled = true;
    btn.textContent = n.contagem ? 'As dicas desta parte liberam se o tempo acabar' : `Próxima dica em ${fmtTime((desde() + ESPERA - Date.now()) / 1000)}`;
    return false;
  };
  if (!rotulo() && !n.contagem) {
    const iv = setInterval(() => { if (rotulo()) clearInterval(iv); }, 1000);
    onCleanup(() => clearInterval(iv));
  }
  btn.addEventListener('click', async () => {
    if (!pronta()) return;
    if (!(await confirmDlg(PEDIR[usadas] + '?', `Custa ${PRECO[usadas]} na nota final.`, 'Pedir', 'Agora não'))) return;
    e.dicas[n.id] = usadas + 1;
    e.ultima[n.id] = Date.now();
    save();
    repaint();
  });
  return h('div', { class: 'stack dicas' }, lista, btn);
}

export { jogo as vooJogo };

/* ---------- Anotações ---------- */
function anotacoes() {
  const e = E();
  const c = caso();
  return h('div', { class: 'screen' },
    header('Anotações'),
    h('p', { class: 'small muted' }, `Tudo o que você encontrou até agora. ${par()} tem as anotações dele, diferentes das suas.`),
    e.ganhos.length === 0 && h('p', { class: 'muted' }, 'Nada ainda.'),
    h('div', { class: 'stack' }, [...e.ganhos].reverse().map(id => cartaoItem(id))),
    h('p', { class: 'hint' }, `Tempo de jogo: ${fmtTime(e.tempo)} · dicas usadas: ${Object.values(e.dicas).reduce((a, b) => a + b, 0)}`),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn', onclick: () => history.back() }, 'Voltar para o caso'));
}

function verItem(id) {
  let forcar = false;
  return () => {
    const it = caso().itens[id];
    const e = E();
    const kit = e.kit && it.kit && !forcar;
    return h('div', { class: 'screen' },
      header(it.titulo),
      kit
        ? h('div', { class: 'panel center' },
          h('h3', null, it.kit === 'disco' ? 'Use o disco de papel' : `Abra o ENVELOPE ${it.kit}`),
          h('p', { class: 'muted' }, 'Vocês estão jogando com o kit impresso.'),
          h('button', { class: 'btn small ghost', onclick: () => { forcar = true; repaint(); } }, 'Mostrar no celular mesmo assim'))
        : V.item(it, ctx()),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn', onclick: () => history.back() }, 'Voltar'));
  };
}

/* ---------- Final ---------- */
function final() {
  const e = E();
  const f = e.fim;
  const c = caso();
  const fin = c.finais[f.id];
  return h('div', { class: 'screen' },
    header('Voo 404', { back: false }),
    h('span', { class: 'kicker' }, 'Final'),
    h('h2', { class: 'voo-titulo' }, fin.titulo),
    h('div', { class: 'narr' }, fin.texto.map(p => h('p', null, t(p)))),
    nota(f.nota),
    h('div', { class: 'stat-grid' },
      h('div', { class: 'stat' }, h('b', null, fmtTime(f.tempo)), h('span', null, 'tempo de jogo')),
      h('div', { class: 'stat' }, h('b', null, f.dicas), h('span', null, 'dicas usadas')),
      h('div', { class: 'stat' }, h('b', null, f.falhas), h('span', null, 'vezes que o tempo acabou')),
      h('div', { class: 'stat' }, h('b', null, e.escolha ? e.escolha.split(' ').slice(-2).join(' ') : '—'), h('span', null, 'quem vocês acusaram'))),
    f.vale && valeCard(f.vale),
    h('p', { class: 'muted center' }, c.epilogo),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn ghost', onclick: () => go(anotacoes, T) }, 'Ver as Anotações'),
    h('button', { class: 'btn', onclick: () => go(vooHome, { ...T, root: true }) }, 'Voltar ao Voo 404'));
}

/* ---------- Kit para imprimir ---------- */
function kitScreen() {
  onCleanup(() => { const k = document.getElementById('kit-print'); if (k) k.remove(); });
  return h('div', { class: 'screen' },
    header('Kit para imprimir'),
    h('p', null, 'Opcional: com o kit, o Voo 404 ganha cara de escape room de verdade. O caso funciona inteiro sem ele.'),
    h('ol', { class: 'howto' },
      h('li', null, h('p', null, 'Imprima as 4 folhas em A4, de preferência colorido, sem olhar a prévia: o conteúdo dos envelopes sai de cabeça para baixo de propósito.')),
      h('li', null, h('p', null, 'Folha 1: recorte os dois discos e prenda os centros com um colchete, percevejo ou alfinete. O disco de dentro precisa girar.')),
      h('li', null, h('p', null, 'Folhas 2 a 4: dobre a parte de baixo para cima e depois a parte de cima para trás. O nome do envelope fica por fora.')),
      h('li', null, h('p', null, 'No começo do caso, escolham "Sim, temos os envelopes". O celular avisa a hora de abrir cada um.'))),
    h('div', { class: 'chips' }, ['Disco decodificador', 'Envelope A', 'Envelope B', 'Envelope C'].map(x => h('span', { class: 'pill' }, x))),
    h('p', { class: 'hint' }, 'A impressão funciona no app instalado ou aberto no navegador. Na prévia dentro do Claude ela não abre.'),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: imprimirKit }, ico('download'), 'Imprimir o kit'));
}

function imprimirKit() {
  const c = caso();
  const old = document.getElementById('kit-print');
  if (old) old.remove();
  const x = { ...ctx(), C: c };
  const roda = V.rodaSVG(0, { imprimir: true });
  const env = (letra, quem, conteudo) => h('section', { class: 'kp' },
    h('div', { class: 'terco capa' },
      h('b', null, `VOO 404 · ENVELOPE ${letra}`),
      h('span', null, `Para quem está ${quem}. Abra só quando o celular mandar.`),
      h('small', null, 'Dobre a parte de baixo para cima e depois esta parte para trás.')),
    h('div', { class: 'terco meio' }, h('div', { class: 'vira' }, conteudo)),
    h('div', { class: 'terco' }));
  const box = h('div', { id: 'kit-print' },
    h('section', { class: 'kp disco' },
      h('h1', null, 'Voo 404 · Disco decodificador'),
      h('p', null, 'Recorte os dois discos. Fure o centro dos dois e prenda o pequeno sobre o grande, para ele girar.'),
      h('div', { class: 'kp-roda', html: roda.outer }),
      h('div', { class: 'kp-roda menor', html: roda.inner })),
    env('A', 'na cabine', V.item(c.itens.desenho, x)),
    env('B', 'no porão', V.item(c.itens['cartao-auth'], x)),
    env('C', 'na cabine', V.item(c.itens['tabela-pulsos'], x)));
  document.body.append(box);
  // Mede fora da tela e encolhe o que não cabe no terço do envelope, para nada ser cortado.
  box.classList.add('medir');
  box.querySelectorAll('.terco.meio').forEach(t => {
    const v = t.firstElementChild, cs = getComputedStyle(t);
    const larg = t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const alt = t.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const k = Math.min(1, larg / v.offsetWidth, alt / v.offsetHeight);
    if (k < 1) v.style.zoom = String(Math.floor(k * 100) / 100);
  });
  box.classList.remove('medir');
  try { window.print(); } catch (er) { dialog({ title: 'Não deu para imprimir', text: 'Abra o app no navegador do computador ou do celular e tente de novo.' }); }
}
