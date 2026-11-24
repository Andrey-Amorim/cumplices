import { h, ico } from '../core/util.js';
import { go, routes, repaint } from '../core/ui.js';
import { S, save } from '../core/store.js';
import { NIVEIS, NIVEL_INFO } from '../core/spice.js';

let passo = 1;

export function onboarding() {
  const p = S.profile;
  if (passo === 1) {
    const btn = h('button', { class: 'btn big', disabled: !(p.me && p.partner) }, 'Continuar');
    const check = () => { btn.disabled = !(p.me.trim() && p.partner.trim()); };
    const eu = h('input', { id: 'eu', autocomplete: 'given-name', maxlength: '20', value: p.me, oninput: e => { p.me = e.target.value; check(); } });
    const ele = h('input', { id: 'par', autocomplete: 'off', maxlength: '20', value: p.partner, oninput: e => { p.partner = e.target.value; check(); } });
    btn.addEventListener('click', () => { p.me = p.me.trim(); p.partner = p.partner.trim(); save(); passo = 2; repaint(); });
    const cor = (k, label) => h('button', { class: 'chip', 'aria-pressed': String(p.color === k), onclick: () => { p.color = k; document.body.dataset.color = k; repaint(); } },
      h('span', { class: 'dot', style: `background:var(--${k === 'ambar' ? 'amber' : 'teal'})` }), label);
    return h('div', { class: 'screen' },
      h('div', { class: 'brand' }, h('div', { class: 'wordmark' }, h('span', null, 'Cúm'), 'pli', h('em', null, 'ces'))),
      h('p', { class: 'muted' }, 'Jogos para dois, cada um no seu celular. Os celulares não se conectam: vocês conversam, e os códigos fazem o resto.'),
      h('div', { class: 'stack' },
        h('div', { class: 'field' }, h('label', { for: 'eu' }, 'Seu nome'), eu),
        h('div', { class: 'field' }, h('label', { for: 'par' }, 'Nome do seu par'), ele),
        h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Sua cor no app'),
          h('div', { class: 'chips' }, cor('ambar', 'Âmbar'), cor('turquesa', 'Turquesa')),
          h('span', { class: 'hint' }, 'Combinem: cada um escolhe uma cor diferente.'))),
      h('div', { class: 'grow' }), btn);
  }
  const s = S.settings;
  return h('div', { class: 'screen' },
    h('span', { class: 'pill' }, ico('flame'), 'Modo Apimentado'),
    h('h2', null, 'Até onde você topa?'),
    h('p', { class: 'muted' }, 'Isso vale só para você. Quando seu par escolher um nível acima deste numa partida, o app pergunta antes. Qualquer carta pode ser pulada.'),
    h('div', { class: 'stack' }, NIVEIS.map((n, i) => h('button', {
      class: 'opt', 'aria-pressed': String(s.spiceMax === i), onclick: () => { s.spiceMax = i; save(); repaint(); }
    }, h('span', { class: 'l' }, i + 1), h('span', null, h('b', null, n), h('br'), h('small', { class: 'muted' }, NIVEL_INFO[i]))))),
    h('p', { class: 'hint' }, 'Dá para mudar depois em Ajustes.'),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => { save(); passo = 1; go(routes.home, { root: true }); } }, 'Começar a jogar'));
}
