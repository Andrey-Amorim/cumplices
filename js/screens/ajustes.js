import { h, ico } from '../core/util.js';
import { tabbar, repaint, confirmDlg, dialog, go, routes, toast } from '../core/ui.js';
import { S, save, resetAll } from '../core/store.js';
import { NIVEIS, NIVEL_INFO } from '../core/spice.js';
import { VERSAO } from '../versao.js';
import { secaoOnline } from './online.js';

const toggle = (on, label, icon, fn) => h('button', { class: 'chip', 'aria-pressed': String(on), onclick: () => { fn(); save(); repaint(); } }, ico(icon), label);

export function ajustes() {
  const p = S.profile, s = S.settings;
  const nome = (id, label, key) => h('div', { class: 'field' }, h('label', { for: id }, label),
    h('input', { id, maxlength: '20', value: p[key], onchange: e => { p[key] = e.target.value.trim() || p[key]; save(); toast('Salvo'); } }));
  const inst = window.__installPrompt;
  return h('div', { class: 'screen tabs-pad' },
    h('header', { class: 'bar' }, h('h1', null, 'Ajustes')),
    h('section', { class: 'panel' },
      h('h3', null, 'Perfil deste celular'),
      nome('aj-eu', 'Seu nome', 'me'),
      nome('aj-par', 'Nome do seu par', 'partner'),
      h('div', { class: 'chips' },
        ['ambar', 'turquesa'].map(k => h('button', { class: 'chip', 'aria-pressed': String(p.color === k), onclick: () => { p.color = k; document.body.dataset.color = k; save(); repaint(); } },
          h('span', { class: 'dot', style: `background:var(--${k === 'ambar' ? 'amber' : 'teal'})` }), k === 'ambar' ? 'Âmbar' : 'Turquesa')))),
    secaoOnline(),
    h('section', { class: 'panel' },
      h('h3', null, 'Modo Apimentado: até onde você topa'),
      h('div', { class: 'stack' }, NIVEIS.map((n, i) => h('button', { class: 'opt', 'aria-pressed': String(s.spiceMax === i), onclick: () => { s.spiceMax = i; save(); repaint(); } },
        h('span', { class: 'l' }, i + 1), h('span', null, h('b', null, n), h('br'), h('small', { class: 'muted' }, NIVEL_INFO[i]))))),
      h('p', { class: 'hint' }, 'Se seu par escolher um nível acima deste numa partida, o app pergunta se você topa. Qualquer carta pode ser pulada.')),
    h('section', { class: 'panel' },
      h('h3', null, 'Som e vibração'),
      h('div', { class: 'chips' },
        toggle(s.sound, 'Sons', 'sound', () => { s.sound = !s.sound; }),
        toggle(s.vibrate, 'Vibração', 'vibrate', () => { s.vibrate = !s.vibrate; })),
      h('p', { class: 'hint' }, 'A vibração funciona no Android. No iPhone, os jogos usam luz e som no lugar.')),
    h('section', { class: 'panel' },
      h('h3', null, 'Outros jogos de vocês'),
      h('p', { class: 'hint' }, 'Cole o link de cada app para abrir daqui.'),
      S.links.map((l, i) => h('div', { class: 'field' },
        h('label', { for: 'link' + i }, l.name),
        h('div', { class: 'senha-row' },
          h('input', { id: 'link' + i, type: 'url', inputmode: 'url', placeholder: 'https://', value: l.url, onchange: e => { l.url = e.target.value.trim(); save(); repaint(); } }),
          l.url && h('a', { class: 'btn small soft', href: l.url, target: '_blank', rel: 'noopener' }, ico('ext'), 'Abrir'))))),
    h('section', { class: 'panel' },
      h('h3', null, 'Instalar o app'),
      inst
        ? h('button', { class: 'btn soft', onclick: async () => { inst.prompt(); try { await inst.userChoice; } catch (e) { /* ignora */ } window.__installPrompt = null; repaint(); } }, ico('download'), 'Instalar o Cúmplices')
        : h('p', { class: 'muted small' }, 'Android (Chrome): menu ⋮ e "Instalar app" ou "Adicionar à tela inicial". iPhone (Safari): botão Compartilhar e "Adicionar à Tela de Início". Depois de instalado, funciona sem internet.')),
    h('section', { class: 'panel' },
      h('h3', null, 'Dados'),
      h('button', { class: 'btn small ghost', onclick: async () => {
        if (await confirmDlg('Apagar tudo deste celular?', 'Perfil, placar, Vales e partidas em andamento somem. Não dá para desfazer.', 'Apagar tudo', 'Cancelar')) {
          resetAll(); document.body.dataset.color = 'ambar'; go(routes.onboarding, { root: true });
        }
      } }, ico('trash'), 'Apagar dados deste celular'),
      h('p', { class: 'hint' }, `Cúmplices ${VERSAO}`)),
    tabbar('ajustes'));
}
