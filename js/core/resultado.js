// Último resultado de um jogo. A Ilha (modo aventura) lê daqui para saber se a meta da fase foi cumprida.
import { S, save } from './store.js';
export function anotarResultado(jogo, dados = {}) {
  S.ultimoResultado = { jogo, t: Date.now(), ...dados };
  save();
}
