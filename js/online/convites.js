// Convites do modo online: a partida criada num celular aparece no outro.
import { dialog } from '../core/ui.js';
import { readCode } from '../core/code.js';
import { S } from '../core/store.js';
import * as online from './rede.js';
import { joinQvmc } from '../games/qvmc/qvmc.js';
import { joinArq } from '../games/arq/arq.js';
import { joinMente } from '../games/mente/mente.js';
import { openManual, conviteBomba } from '../games/bomba/bomba.js';

const NOMES = { qvmc: 'Quanto Você Me Conhece', arq: 'Arquipélago', mente: 'Mente Gêmea' };
const ENTRAR = { qvmc: joinQvmc, arq: joinArq, mente: joinMente };
let aberto = false;

export function iniciarOnline() {
  online.retomar();
  online.ouvirConvites(async cv => {
    if (conviteBomba(cv)) return;
    const p = readCode(cv.code);
    if (!p || aberto) return;
    const nome = cv.nome || 'Seu par';
    const bomba = cv.jogo === 'bomba' || cv.jogo === 'caos';
    const c = S.current;
    const emCurso = c && c.code !== cv.code && !c.done && c.phase !== 'end' && c.phase !== 'fim' && NOMES[cv.jogo];
    const texto = cv.jogo === 'bomba' ? `${nome} vai segurar uma bomba. Abrir o manual agora?`
      : cv.jogo === 'caos' ? `${nome} começou o Modo Caos: cada um segura uma bomba. Entrar agora?`
      : `${nome} te chamou para ${NOMES[cv.jogo] || 'um jogo'}. Entrar agora?${emCurso ? ' A partida que está em andamento neste celular vai ser trocada por esta.' : ''}`;
    aberto = true;
    const ok = await dialog({ title: bomba ? 'Desarme a Bomba' : 'Convite', text: texto, buttons: [{ label: 'Agora não', value: false, cls: 'ghost' }, { label: cv.jogo === 'bomba' ? 'Abrir o manual' : 'Entrar', value: true }] });
    aberto = false;
    if (!ok) return;
    if (p.kind === 'bomba') return openManual(p);
    const entrar = ENTRAR[cv.jogo];
    if (entrar && p.kind === 'sessao') entrar(p);
  });
}
