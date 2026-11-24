import { h, ico } from '../core/util.js';
import { header, codeField, dialog, goHome } from '../core/ui.js';
import { conectarComCodigo } from './online.js';
import { readCode, GAME } from '../core/code.js';
import { par } from '../core/store.js';
import { openManual } from '../games/bomba/bomba.js';
import { joinMente } from '../games/mente/mente.js';
import { joinQvmc } from '../games/qvmc/qvmc.js';
import { joinArq } from '../games/arq/arq.js';

const NOMES = { mente: 'Mente Gêmea', qvmc: 'Quanto Você Me Conhece', arq: 'Arquipélago' };

// Uma porta só para qualquer código: o app descobre de qual jogo ele é.
export function codigoScreen(esperado) {
  return () => {
    let code = '';
    const err = h('p', { class: 'err', 'aria-live': 'polite' });
    const btn = h('button', { class: 'btn big', disabled: true }, 'Entrar');
    const field = codeField('codigo', '', c => { code = c; btn.disabled = c.length !== 7; err.textContent = ''; });
    const abrir = async () => {
      const p = readCode(code);
      if (!p) { err.textContent = 'Código inválido. Confiram letra por letra.'; return; }
      const opts = { replace: true };
      if (p.kind === 'bomba') return openManual(p, opts);
      if (p.kind === 'parear') {
        try { const d = await conectarComCodigo(p.code); await dialog({ title: 'Conectados!', text: `Este celular está conectado com ${d.nome || par()}. Os convites agora chegam sozinhos.` }); goHome(); }
        catch (e) { err.textContent = e.message; }
        return;
      }
      if (p.game === GAME.MENTE) return joinMente(p, opts);
      if (p.game === GAME.QVMC2) return joinQvmc(p, opts);
      if (p.game === GAME.ARQ) return joinArq(p, opts);
      if (p.game === GAME.QVMC) { err.textContent = 'Esse código é da versão antiga do Quanto Você Me Conhece. Atualizem o app nos dois celulares e criem uma partida nova.'; return; }
      err.textContent = 'Esse código é de um jogo que ainda não chegou nesta versão do app. Atualizem o app nos dois celulares.';
    };
    btn.addEventListener('click', abrir);
    field.addEventListener('keydown', e => { if (e.key === 'Enter' && code.length === 7) abrir(); });
    setTimeout(() => field.focus(), 60);
    return h('div', { class: 'screen' },
      header(esperado ? NOMES[esperado] : 'Tenho um código'),
      h('p', null, `Digite o código que aparece no celular de ${par()}. Serve para entrar numa partida, abrir o manual de uma bomba ou conectar os celulares no modo online.`),
      h('div', { class: 'field' }, h('label', { for: 'codigo' }, 'Código'), field),
      err,
      h('p', { class: 'hint' }, 'Letras parecidas com números (O e 0, I e 1) são aceitas dos dois jeitos.'),
      h('div', { class: 'grow' }),
      btn);
  };
}
