// Modo online: Firebase Realtime Database por REST e EventSource, sem biblioteca.
// Sem endereço configurado, sem conexão com o par ou sem internet, o app segue por voz e códigos.
import { S, save, me } from '../core/store.js';
import { pairCode } from '../core/code.js';
import { h } from '../core/util.js';
import { FIREBASE_URL } from './config.js';

const O = () => {
  const o = S.online || (S.online = {});
  if (o.ligado == null) o.ligado = true;
  o.vistos ||= {};
  o.saida ||= [];
  return o;
};
const ALF = 'abcdefghijkmnpqrstuvwxyz23456789';
function aleatorio(n) {
  const a = new Uint32Array(n);
  crypto.getRandomValues(a);
  return [...a].map(x => ALF[x % ALF.length]).join('');
}
const AGORA = { '.sv': 'timestamp' };

export const servidor = () => String(O().url || FIREBASE_URL || '').trim().replace(/\/+$/, '');
export const configurado = () => /^https?:\/\/[^/]+/.test(servidor());
export const pareado = () => configurado() && !!O().casal;
export const ativo = () => pareado() && O().ligado !== false;
export const nomePar = () => O().parNome || null;
export function definirServidor(url) { O().url = String(url || '').trim(); save(); }
export function ligar(on) { O().ligado = !!on; save(); if (!on) pararTudo(); }
export const ligado = () => O().ligado !== false;
function eu() {
  const o = O();
  if (!o.eu) { o.eu = aleatorio(10); save(); }
  return o.eu;
}

/* ---------- Estado da conexão ---------- */
let estado = 'parado';
function mudar(e) {
  if (e === estado) return;
  estado = e;
  if (typeof document === 'undefined') return;
  for (const el of document.querySelectorAll('.online-selo')) { el.className = 'online-selo ' + e; el.textContent = TXT[e]; }
}
const TXT = { parado: 'Online', conectando: 'Conectando…', ok: 'Online', caiu: 'Sem conexão' };
export const estadoAtual = () => estado;
export const selo = () => h('span', { class: 'online-selo ' + estado, role: 'status' }, TXT[estado]);

/* ---------- REST ---------- */
// A prévia do claude.ai roda o app dentro de outra página, que bloqueia conexões com outros sites.
export function naPrevia() {
  if (typeof window === 'undefined') return false;
  try { return window.self !== window.top; } catch (e) { return true; }
}
function semConexao() {
  if (naPrevia()) return 'A prévia do claude.ai bloqueia conexões com outros sites. O modo online funciona com o app aberto pelo endereço dele (GitHub Pages).';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'Sem internet neste aparelho.';
  return 'Sem conexão com o servidor.';
}
const url = p => `${servidor()}/${p}.json`;
async function pedir(metodo, p, corpo) {
  let r;
  try {
    r = await fetch(url(p), { method: metodo, body: corpo === undefined ? undefined : JSON.stringify(corpo), cache: 'no-store' });
  } catch (e) { throw new Error(semConexao()); }
  if (!r.ok) {
    const e = new Error(r.status === 401 || r.status === 403 ? 'O servidor recusou. Confiram as regras do Firebase (docs/ONLINE.md).' : r.status === 404 ? 'Endereço não encontrado. Confiram o endereço do Firebase.' : `O servidor respondeu ${r.status}.`);
    e.status = r.status;
    throw e;
  }
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// Árvore local que espelha o que o servidor manda pelo EventSource.
function aplicar(raiz, rel, valor) {
  const ss = rel.split('/').filter(Boolean);
  if (!ss.length) return valor ?? null;
  const novo = raiz && typeof raiz === 'object' ? { ...raiz } : {};
  let n = novo;
  for (let i = 0; i < ss.length - 1; i++) {
    n[ss[i]] = n[ss[i]] && typeof n[ss[i]] === 'object' ? { ...n[ss[i]] } : {};
    n = n[ss[i]];
  }
  if (valor === null || valor === undefined) delete n[ss[ss.length - 1]];
  else n[ss[ss.length - 1]] = valor;
  return novo;
}

export function ouvir(p, aoMudar) {
  let es = null, dados = null, fechado = false, tempo = null;
  const abrir = () => {
    if (fechado) return;
    mudar('conectando');
    es = new EventSource(url(p));
    es.addEventListener('open', () => mudar('ok'));
    es.addEventListener('put', e => {
      const d = JSON.parse(e.data);
      dados = aplicar(dados, d.path, d.data);
      mudar('ok');
      aoMudar(dados);
    });
    es.addEventListener('patch', e => {
      const d = JSON.parse(e.data);
      for (const [k, v] of Object.entries(d.data || {})) dados = aplicar(dados, `${d.path.replace(/\/$/, '')}/${k}`, v);
      aoMudar(dados);
    });
    es.addEventListener('cancel', () => mudar('caiu'));
    es.onerror = () => {
      mudar('caiu');
      if (es.readyState === 2) { es.close(); clearTimeout(tempo); tempo = setTimeout(abrir, 4000); }
    };
  };
  abrir();
  return () => { fechado = true; clearTimeout(tempo); if (es) es.close(); };
}

export async function testar() {
  if (!configurado()) throw new Error('Falta o endereço do Firebase.');
  await pedir('GET', pareado() ? `casais/${O().casal}/ping` : 'parear/teste00');
  mudar('ok');
  return true;
}

/* ---------- Conectar os dois celulares (uma vez só) ---------- */
export async function criarPareamento() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  const cod = pairCode(a[0] >>> 4);
  const casal = aleatorio(24);
  await pedir('PUT', `parear/${cod}`, { casal, nome: me(), em: AGORA });
  return { cod, casal };
}

export function esperarPareamento({ cod, casal }, aoOk) {
  return ouvir(`parear/${cod}/ok`, v => {
    if (!v || !v.nome) return;
    const o = O();
    o.casal = casal; o.parNome = v.nome; o.ligado = true;
    save();
    pedir('DELETE', `parear/${cod}`).catch(() => {});
    aoOk(v);
  });
}

export async function entrarPareamento(cod) {
  const d = await pedir('GET', `parear/${cod}`);
  if (!d || !d.casal) throw new Error('Esse código de conexão não existe mais. Peçam um novo.');
  await pedir('PUT', `parear/${cod}/ok`, { nome: me(), em: AGORA });
  const o = O();
  o.casal = d.casal; o.parNome = d.nome; o.ligado = true;
  save();
  return d;
}

export function desparear() {
  const o = O();
  o.casal = null; o.parNome = null; o.saida = []; o.vistos = {};
  save();
  pararTudo();
}

/* ---------- Convites: a partida aparece sozinha no celular do par ---------- */
export async function convidar(jogo, code) {
  if (!ativo()) return false;
  const o = O();
  try {
    await pedir('PUT', `casais/${o.casal}/convite`, { id: aleatorio(8), jogo, code, de: eu(), nome: me(), em: AGORA });
    // A Noite de Jogos tem a própria vaga: uma partida dentro da noite não apaga o placar dela.
    const vaga = jogo === 'noite' ? 'ultimaNoite' : 'ultimoJogo';
    if (o[vaga] && o[vaga] !== code) pedir('DELETE', `casais/${o.casal}/jogos/${o[vaga]}`).catch(() => {});
    o[vaga] = code;
    save();
    return true;
  } catch (e) { return false; }
}

let pararConvites = null;
export function ouvirConvites(aoConvite) {
  if (pararConvites) { pararConvites(); pararConvites = null; }
  if (!ativo()) return;
  pararConvites = ouvir(`casais/${O().casal}/convite`, v => {
    const o = O();
    if (!v || !v.id || v.de === eu() || v.id === o.ultimoConvite) return;
    if (typeof v.em === 'number' && Math.abs(Date.now() - v.em) > 30 * 60 * 1000) return;
    o.ultimoConvite = v.id;
    save();
    aoConvite(v);
  });
}

/* ---------- Canal da partida: cada celular manda as próprias jogadas ---------- */
const tratadores = {};
let canal = null;
export const registrar = (jogo, fn) => { tratadores[jogo] = fn; };

export function sintonizar(code, jogo) {
  if (!ativo()) return;
  if (canal && canal.code === code) return;
  desligarCanal();
  const o = O();
  const vistos = new Set(o.vistos[code] || []);
  const c = { code };
  c.parar = ouvir(`casais/${o.casal}/jogos/${code}/ev`, dados => {
    if (!dados) return;
    let novo = false;
    for (const k of Object.keys(dados).sort()) {
      const ev = dados[k];
      if (!ev || ev.de === eu() || !ev.id || vistos.has(ev.id)) continue;
      vistos.add(ev.id);
      novo = true;
      let d = {};
      try { d = JSON.parse(ev.d || '{}'); } catch (e) { /* ignora */ }
      const fn = tratadores[jogo];
      if (!fn) continue;
      try { fn({ ...d, t: ev.t }); } catch (e) { console.error(e); }
    }
    if (novo) {
      o.vistos[code] = [...vistos].slice(-500);
      const ks = Object.keys(o.vistos);
      if (ks.length > 6) for (const k of ks) if (k !== code) delete o.vistos[k];
      save();
    }
  });
  canal = c;
}

export function desligarCanal() { if (canal) { canal.parar(); canal = null; } }
function pararTudo() { desligarCanal(); if (pararConvites) { pararConvites(); pararConvites = null; } mudar('parado'); }

// Volta a ouvir a partida em andamento depois de reabrir o app.
export function retomar() {
  const c = S.current;
  if (c && c.online && c.code && tratadores[c.game]) sintonizar(c.code, c.game);
  esvaziar();
}

export function enviar(code, t, dados = {}) {
  if (!ativo()) return;
  const o = O();
  o.saida.push({ code, ev: { id: aleatorio(10), de: eu(), t, d: JSON.stringify(dados) } });
  save();
  esvaziar();
}

let enviando = false;
async function esvaziar() {
  if (enviando || !ativo()) return;
  enviando = true;
  const o = O();
  try {
    while (o.saida.length) {
      const { code, ev } = o.saida[0];
      await pedir('POST', `casais/${o.casal}/jogos/${code}/ev`, { ...ev, em: AGORA });
      o.saida.shift();
      save();
    }
  } catch (e) {
    mudar('caiu');
    setTimeout(esvaziar, 3000);
  } finally { enviando = false; }
}
if (typeof window !== 'undefined') window.addEventListener('online', () => esvaziar());
