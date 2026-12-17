import { h, ico } from '../core/util.js';
import { header, codeField, dialog, goHome } from '../core/ui.js';
import { conectarComCodigo } from './online.js';
import { readCode, GAME } from '../core/code.js';
import { par } from '../core/store.js';
import { openManual } from '../games/bomba/bomba.js';
import { joinMente } from '../games/mente/mente.js';
import { joinQvmc } from '../games/qvmc/qvmc.js';
import { joinArq } from '../games/arq/arq.js';
import { joinOnda } from '../games/onda/onda.js';
import { joinDuelo } from '../games/duelo/duelo.js';
import { joinLeilao } from '../games/leilao/leilao.js';
import { abrirTesouro } from '../games/caca/caca.js';
import { joinNoite } from '../games/noite/noite.js';
import { joinTab, ehTabuleiro } from '../games/tab/tab.js';
import { joinDupla, ehDupla } from '../games/dupla/dupla.js';

const NOMES = {
  mente: 'Mente Gêmea', qvmc: 'Quanto Você Me Conhece', arq: 'Arquipélago', onda: 'Mesma Onda', duelo: 'Duelo de Palavras',
  leilao: 'Leilão do Blefe', caca: 'Código do tesouro', noite: 'Noite de Jogos', tab: 'Tabuleiro a Dois', dupla: 'Dupla em Ação'
};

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
      if (p.kind === 'tesouro') return abrirTesouro(p, opts);
      if (p.kind === 'parear') {
        try { const d = await conectarComCodigo(p.code); await dialog({ title: 'Conectados!', text: `Este celular está conectado com ${d.nome || par()}. Os convites agora chegam sozinhos.` }); goHome(); }
        catch (e) { err.textContent = e.message; }
        return;
      }
      if (p.game === GAME.MENTE) return joinMente(p, opts);
      if (p.game === GAME.QVMC2) return joinQvmc(p, opts);
      if (p.game === GAME.ARQ) return joinArq(p, opts);
      if (p.game === GAME.ONDA) return joinOnda(p, opts);
      if (p.game === GAME.DUELO) return joinDuelo(p, opts);
      if (p.game === GAME.LEILAO) return joinLeilao(p, opts);
      if (ehDupla(p)) return joinDupla(p, opts);
      if (ehTabuleiro(p)) return joinTab(p, opts);
      if (p.game === GAME.NOITE) return joinNoite(p, opts);
      if (p.game === GAME.QVMC) { err.textContent = 'Esse código é da versão antiga do Quanto Você Me Conhece. Atualizem o app nos dois celulares e criem uma partida nova.'; return; }
      err.textContent = 'Esse código é de um jogo que esta versão do app não conhece. Atualizem o app nos dois celulares.';
    };
    btn.addEventListener('click', abrir);
    field.addEventListener('keydown', e => { if (e.key === 'Enter' && code.length === 7) abrir(); });
    setTimeout(() => field.focus(), 60);
    return h('div', { class: 'screen' },
      header(esperado ? NOMES[esperado] : 'Tenho um código'),
      h('p', null, `Digite o código que aparece no celular de ${par()}. Serve para entrar numa partida, abrir o manual de uma bomba, resgatar o tesouro da caça ou conectar os celulares no modo online.`),
      h('div', { class: 'field' }, h('label', { for: 'codigo' }, 'Código'), field),
      err,
      h('p', { class: 'hint' }, 'Letras parecidas com números (O e 0, I e 1) são aceitas dos dois jeitos.'),
      h('div', { class: 'grow' }),
      btn);
  };
}
