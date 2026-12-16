// Duas Verdades e uma Mentira: num celular só, passando de mão em mão.
import { h, ico } from '../../core/util.js';
import { go, header, howTo, repaint, dialog } from '../../core/ui.js';
import { S, save, me, par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { Rand, randomSeed } from '../../core/rng.js';
import { anotarResultado } from '../../core/resultado.js';

const T = { theme: 'festa' };
const IDEIAS = [
  'Uma comida que você já comeu e nunca mais comeria',
  'Um lugar onde você já dormiu',
  'Uma coisa que você aprontou na escola',
  'Um apelido que você já teve',
  'Um medo que você tinha quando era criança',
  'Uma pessoa famosa que você já viu de perto',
  'Um trabalho ou bico que você já fez',
  'Uma mania que você tem e ninguém sabe',
  'Um presente que você já ganhou e não gostou',
  'Um esporte que você já tentou praticar',
  'Uma viagem que deu errado',
  'Algo que você já quebrou e escondeu',
  'Um filme que você já viu mais de 5 vezes',
  'Um talento escondido',
  'Uma música que você sabe inteirinha',
  'Uma vez em que você passou vergonha em público',
  'Um animal que você já teve ou quis ter',
  'Um sonho estranho que você lembra até hoje',
  'Uma coisa que você colecionava',
  'Uma comida que você sabe fazer muito bem',
  'Um lugar onde você se perdeu',
  'Uma regra que você quebrou',
  'Um jogo em que você é muito bom ou muito ruim',
  'Uma coisa que você já fez por uma aposta',
  'Algo que você comprou e se arrependeu',
  'Um machucado e como aconteceu',
  'Uma coisa que você pensou de mim no começo',
  'Um detalhe do nosso primeiro encontro',
  'Algo que eu faço e você acha engraçado',
  'Um plano que você tem para nós dois',
  'Uma coisa que você nunca me contou',
  'Uma vez em que você ficou com ciúme',
  'Uma lembrança da sua infância com a família',
  'Um recorde pessoal (de qualquer coisa)',
  'Uma superstição que você tem',
  'Uma coisa que você faria se ganhasse na loteria'
];
const PICANTES = [
  'Um lugar inusitado onde você já beijou alguém',
  'A primeira coisa que reparou em mim',
  'Uma fantasia leve que você nunca me contou',
  'Uma roupa que você acha que fica irresistível em mim',
  'Um momento em que você quis me beijar e não beijou',
  'Uma cantada que você já usou ou recebeu'
];
const RODADAS = 3; // por pessoa
const cur = () => (S.current && S.current.game === 'verdades' ? S.current : null);
const st = () => (S.verdades ||= { partidas: 0 });

export function verdadesHome() {
  const c = cur();
  return h('div', { class: 'screen' },
    header('Duas Verdades e uma Mentira'),
    h('div', { class: 'festa-capa verdades' },
      h('span', { class: 'kicker' }, 'Competitivo · um celular só'),
      h('h2', null, 'Três frases sobre você. Uma é mentira.'),
      h('p', null, `Quem escreve tenta enganar; quem lê tenta achar a mentira. ${RODADAS} rodadas para cada um.`)),
    c && c.fase !== 'fim' && h('button', { class: 'btn soft resume', onclick: () => go(jogo, T) }, ico('play'), 'Continuar a partida'),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => nova() }, 'Começar'),
    h('p', { class: 'small muted center' }, `${st().partidas} partidas jogadas`),
    h('button', { class: 'link-btn', onclick: () => go(comoJogar, T) }, 'Como jogar'));
}

const comoJogar = howTo('Como jogar', [
  'Um celular só. Quem escreve pega o celular; o outro não olha.',
  'Escreva três frases sobre você: duas verdadeiras e uma mentira. Marque qual é a mentira. Se faltar ideia, toque em "Me dá uma ideia".',
  'Passe o celular. Quem lê vê as três frases embaralhadas e escolhe a mentira. Vale perguntar e fazer cara de desconfiança antes.',
  'Acertou a mentira: 1 ponto para quem leu. Errou: 1 ponto para quem escreveu.',
  `Vocês se revezam até cada um escrever ${RODADAS} vezes. Depois, contem as histórias por trás das verdades.`
]);

function nova() {
  const s = new Rand(randomSeed(20));
  S.current = { game: 'verdades', fase: 'escrever', r: 0, autor: s.int(2), pts: [0, 0], frases: ['', '', ''], mentira: null, ordem: null, palpite: null, nomes: [me(), par()] };
  save();
  go(jogo, { ...T, replace: true });
}

function jogo() {
  const c = cur();
  if (!c) return verdadesHome();
  const autor = c.nomes[c.autor], leitor = c.nomes[1 - c.autor];
  const placar = h('div', { class: 'vd-placar' }, c.nomes.map((n, i) => h('span', null, n, h('b', null, c.pts[i]))),
    h('small', null, c.fase === 'fim' ? 'Fim' : `Rodada ${c.r + 1} de ${RODADAS * 2}`));

  if (c.fase === 'escrever') {
    const campos = [0, 1, 2].map(i => {
      const t = h('textarea', { rows: 2, maxlength: 140, placeholder: `Frase ${i + 1}`, value: c.frases[i] });
      t.value = c.frases[i];
      t.addEventListener('input', () => { c.frases[i] = t.value; save(); ok.disabled = !pronto(); });
      const marca = h('button', { class: 'chip' + (c.mentira === i ? ' on' : ''), 'aria-pressed': String(c.mentira === i), onclick: () => { c.mentira = i; save(); repaint(); } }, c.mentira === i ? 'É a mentira' : 'Marcar como mentira');
      return h('div', { class: 'vd-frase' + (c.mentira === i ? ' mentira' : '') }, t, marca);
    });
    const pronto = () => c.mentira != null && c.frases.every(f => f.trim().length >= 3);
    const ok = h('button', { class: 'btn big', disabled: !pronto(), onclick: () => {
      c.ordem = new Rand(randomSeed(20)).shuffle([0, 1, 2]);
      c.fase = 'passar'; save(); repaint();
    } }, `Pronto, passar para ${leitor}`);
    const ideias = [...IDEIAS, ...(S.settings.spiceMax >= 1 ? PICANTES : [])];
    return h('div', { class: 'screen' }, header('Duas Verdades e uma Mentira'), placar,
      h('h2', null, `${autor}, escreva escondido`),
      h('p', { class: 'muted' }, `${leitor} não pode olhar. Duas verdades, uma mentira, e marque qual é a mentira.`),
      campos,
      h('button', { class: 'btn ghost small', onclick: () => dialog({ title: 'Ideias', text: h('ul', { class: 'regras' }, new Rand(randomSeed(20)).sample(ideias, 3).map(x => h('li', null, x))) }) }, 'Me dá uma ideia'),
      h('div', { class: 'grow' }), ok);
  }
  if (c.fase === 'passar') {
    return h('div', { class: 'screen' }, header('Duas Verdades e uma Mentira'), placar,
      h('div', { class: 'panel center vd-passe' }, ico('swap'), h('h2', null, `Passe o celular para ${leitor}`), h('p', { class: 'muted' }, `${autor}, nada de dar dica com a cara.`)),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => { c.fase = 'adivinhar'; save(); repaint(); } }, `Sou ${leitor}, mostrar as frases`));
  }
  if (c.fase === 'adivinhar') {
    return h('div', { class: 'screen' }, header('Duas Verdades e uma Mentira'), placar,
      h('h2', null, `${leitor}, qual é a mentira de ${autor}?`),
      h('div', { class: 'stack' }, c.ordem.map(i => h('button', { class: 'opt vd-opcao', onclick: () => {
        c.palpite = i;
        const acertou = i === c.mentira;
        c.pts[acertou ? 1 - c.autor : c.autor]++;
        c.fase = 'revelar'; save();
        if (acertou) { sfx.good(); vibrate(40); } else sfx.wrong();
        repaint();
      } }, h('span', null, c.frases[i])))),
      h('p', { class: 'hint' }, 'Antes de escolher, vale interrogar.'));
  }
  if (c.fase === 'revelar') {
    const acertou = c.palpite === c.mentira;
    return h('div', { class: 'screen' }, header('Duas Verdades e uma Mentira'), placar,
      h('div', { class: 'panel center resultado ' + (acertou ? 'bom' : 'ruim') },
        h('h2', null, acertou ? `${leitor} pegou a mentira!` : `${autor} enganou direitinho!`),
        h('p', { class: 'muted' }, `+1 para ${acertou ? leitor : autor}`)),
      h('div', { class: 'stack' }, c.ordem.map(i => h('div', { class: 'vd-rev ' + (i === c.mentira ? 'mentira' : 'verdade') },
        h('b', null, i === c.mentira ? 'Mentira' : 'Verdade'), h('span', null, c.frases[i])))),
      h('p', { class: 'hint' }, `${autor}, conte a história de uma das verdades.`),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => {
        c.r++;
        if (c.r >= RODADAS * 2) { c.fase = 'fim'; st().partidas++; sfx.win(); anotarResultado('verdades', { vencedor: c.pts[0] === c.pts[1] ? 'empate' : (c.pts[0] > c.pts[1] ? c.nomes[0] : c.nomes[1]) === me() ? 'eu' : 'par' }); }
        else { c.autor = 1 - c.autor; c.frases = ['', '', '']; c.mentira = null; c.palpite = null; c.fase = 'escrever'; }
        save(); repaint();
      } }, c.r + 1 >= RODADAS * 2 ? 'Ver o resultado' : `Agora ${leitor} escreve`));
  }
  const [a, b] = c.pts;
  return h('div', { class: 'screen' }, header('Duas Verdades e uma Mentira', { back: false }), placar,
    h('div', { class: 'panel center' }, h('h2', null, a === b ? 'Empate! Dois bons mentirosos.' : `${c.nomes[a > b ? 0 : 1]} venceu!`),
      h('p', { class: 'muted' }, a === b ? 'Desempate: cada um conta a mentira mais difícil que já ouviu do outro.' : 'Quem perdeu escolhe o que vão comer hoje? Ou o contrário. Combinem.')),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn big', onclick: () => nova() }, 'Jogar de novo'),
    h('button', { class: 'btn ghost', onclick: () => { S.current = null; save(); go(verdadesHome, { replace: true, ...T }); } }, 'Sair'));
}

export { jogo as verdadesJogo };
