import * as fios from './fios.js';
import * as simbolos from './simbolos.js';
import * as senha from './senha.js';
import * as labirinto from './labirinto.js';
import * as gemeas from './gemeas.js';
import * as pulso from './pulso.js';
import * as cores from './cores.js';
import * as coracao from './coracao.js';

export const MODULES = { fios, simbolos, senha, labirinto, gemeas, pulso, cores, coracao };

export const RULES = {
  'fala': { icon: 'speak', cls: '', text: 'Os dois podem falar' },
  'bomba-mimica': { icon: 'hand', cls: 'mimica', text: 'Quem segura a bomba só faz mímica' },
  'manual-mimica': { icon: 'hand', cls: 'mimica', text: 'Quem lê o manual só faz mímica' },
  'manual-desenho': { icon: 'pencil', cls: 'desenho', text: 'Quem lê o manual só desenha' },
  'manual-palmas': { icon: 'hand', cls: 'palmas', text: 'Quem lê o manual só bate palmas' }
};
