import { h, ico, dataBR, todayISO } from '../core/util.js';
import { tabbar, repaint, confirmDlg, go, header } from '../core/ui.js';
import { S, save, par } from '../core/store.js';
import { base } from '../core/vales.js';
import * as C from '../content/content.js';

let aba = 'meus';

export function valesScreen() {
  const W = S.vales.wallet;
  const meus = W.filter(v => v.kind === 'personal');
  const casal = W.filter(v => v.kind === 'couple');
  const lista = aba === 'meus' ? meus : casal;
  const abertos = lista.filter(v => !v.used), usados = lista.filter(v => v.used);
  const card = v => h('div', { class: 'vale' + (v.kind === 'couple' ? ' couple' : '') + (v.used ? ' used' : '') },
    h('div', { class: 'v-top' }, h('span', null, v.kind === 'couple' ? 'Vale do casal' : `${par()} te deve`), h('span', null, dataBR(v.date))),
    h('div', { class: 'v-text' }, v.text),
    v.used
      ? h('span', { class: 'small muted' }, `Usado em ${dataBR(v.used)}`)
      : h('button', { class: 'btn small soft', onclick: async () => {
        if (await confirmDlg('Usar este Vale?', v.text, 'Usar agora', 'Agora não')) { v.used = todayISO(); save(); repaint(); }
      } }, ico('check'), 'Usar'));
  return h('div', { class: 'screen tabs-pad' },
    h('header', { class: 'bar' }, h('h1', null, 'Vales'),
      h('button', { class: 'btn small ghost', onclick: () => go(editar) }, 'Editar listas')),
    h('p', { class: 'small muted' }, 'Vocês ganham Vales jogando: vencendo partidas, passando de marcos da bomba e acertando de primeira na Mente Gêmea.'),
    h('div', { class: 'seg', role: 'group' },
      h('button', { 'aria-pressed': String(aba === 'meus'), onclick: () => { aba = 'meus'; repaint(); } }, `Meus (${meus.filter(v => !v.used).length})`),
      h('button', { 'aria-pressed': String(aba === 'casal'), onclick: () => { aba = 'casal'; repaint(); } }, `Do casal (${casal.filter(v => !v.used).length})`)),
    abertos.length === 0 && h('div', { class: 'panel center' }, h('p', { class: 'muted' }, aba === 'meus' ? 'Nenhum Vale seu por enquanto. Vença uma partida!' : 'Nenhum Vale do casal ainda. Passem do nível 5 da bomba!')),
    abertos.map(card),
    usados.length > 0 && h('h2', { class: 'kicker' }, 'Já usados'),
    usados.map(card),
    tabbar('vales'));
}

function editor(kind, titulo, padrao) {
  const atual = () => S.vales[kind] || padrao.slice();
  const inp = h('input', { placeholder: 'Novo Vale', maxlength: '80', id: 'novo-' + kind });
  const add = () => {
    const t = inp.value.trim();
    if (!t) return;
    S.vales[kind] = [...atual(), t];
    save(); repaint();
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  return h('section', { class: 'panel' },
    h('h3', null, titulo),
    h('ul', { class: 'list-edit' }, atual().map((t, i) => h('li', null, h('span', null, t),
      h('button', { class: 'icon-btn', 'aria-label': 'Remover ' + t, onclick: () => {
        const l = atual(); l.splice(i, 1); S.vales[kind] = l.length ? l : null; save(); repaint();
      } }, ico('trash'))))),
    h('div', { class: 'field' }, h('label', { for: 'novo-' + kind }, 'Adicionar'),
      h('div', { class: 'senha-row' }, inp, h('button', { class: 'btn small', onclick: add }, ico('plus'), 'Adicionar'))));
}

function editar() {
  return h('div', { class: 'screen' },
    header('Listas de Vales'),
    h('p', { class: 'small muted' }, 'O app sorteia os prêmios destas listas. Os Vales picantes e quentes entram sozinhos quando a partida tem esse nível.'),
    editor('personal', `Vales pessoais (${par()} te deve)`, C.valesPessoais),
    editor('couple', 'Vales do casal', C.valesCasal),
    h('button', { class: 'link-btn', onclick: async () => {
      if (await confirmDlg('Voltar às listas originais?', 'Suas edições nas listas somem. Os Vales já ganhos ficam.', 'Voltar', 'Cancelar')) { S.vales.personal = null; S.vales.couple = null; save(); repaint(); }
    } }, 'Voltar às listas originais'));
}

export { base };
