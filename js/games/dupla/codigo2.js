// Código a Dois: 25 palavras iguais nos dois celulares, mas cada um vê um mapa diferente
// de quais são os agentes (verde) e as armadilhas (preto). Estilo Codenames Duet.
import { h } from '../../core/util.js';
import { confirmDlg, toast } from '../../core/ui.js';
import { par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { Rand } from '../../core/rng.js';
import { PALAVRAS } from './palavras-codigo.js';

// Pares (meu lado, lado do outro): V agente, N neutro, X armadilha. 9 agentes e 3 armadilhas de cada lado, 15 agentes no total.
const DIST = [['VV', 3], ['VN', 5], ['NV', 5], ['VX', 1], ['XV', 1], ['XX', 1], ['XN', 1], ['NX', 1], ['NN', 7]];
const TURNOS = [11, 9, 7];

export function gerarCodigo(seed) {
  const R = new Rand(seed);
  const palavras = R.sample(PALAVRAS, 25);
  const pares = R.shuffle(DIST.flatMap(([p, n]) => Array(n).fill(p)));
  return { palavras, pares };
}

const meu = (g, c, i) => g.pares[i][c.papel];
const dele = (g, c, i) => g.pares[i][1 - c.papel];
const verdes = g => g.pares.map((p, i) => (p.includes('V') ? i : -1)).filter(i => i >= 0);

function euDouDica(c, g) {
  const meusFalta = g.pares.some((p, i) => p[c.papel] === 'V' && !c.achados.includes(i));
  const deleFalta = g.pares.some((p, i) => p[1 - c.papel] === 'V' && !c.achados.includes(i));
  if (!meusFalta) return false;
  if (!deleFalta) return true;
  return (c.turno % 2 === 1) === (c.papel === 0);
}

export const CODIGO = {
  id: 'codigo', nome: 'Código a Dois', icon: 'key', cronometrado: false,
  desc: 'As mesmas 25 palavras nos dois celulares, cada um com um mapa diferente. Dicas de uma palavra só.',
  papeis: [
    { nome: 'Dou a primeira dica', desc: 'Você começa falando' },
    { nome: 'Adivinho primeiro', desc: 'Você começa ouvindo' }
  ],
  difs: ['Fácil', 'Médio', 'Difícil'],
  difDesc: TURNOS.map(t => `${t} turnos para achar os 15 agentes.`),
  regras: [
    'Os dois celulares mostram as mesmas 25 palavras. No seu, as verdes são os seus agentes: palavras que o seu par precisa achar. As pretas são armadilhas.',
    'O mapa do seu par é diferente do seu. Uma palavra pode ser verde num lado e neutra (ou até armadilha) no outro.',
    'Na sua vez de dar dica, fale uma palavra e um número, como "Praia, 2": dois dos seus agentes têm a ver com praia. Só isso: nada de gestos ou de apontar.',
    'Quem adivinha toca na palavra e confirma. Agente: continua adivinhando. Neutra: a vez acaba. Armadilha: fim de jogo.',
    'Vocês se revezam a cada turno. Para vencer, achem os 15 agentes dos dois lados antes de acabarem os turnos.',
    'Sem o modo online, quem deu a dica toca nos próprios agentes que o par acertar, para marcar no celular. E os dois tocam em "Próxima vez" quando a vez acabar.'
  ],
  novo: () => ({ turno: 1, achados: [], neutros: [], sel: null }),

  tela(c, api) {
    const g = gerarCodigo(c.seed);
    const max = TURNOS[c.dif];
    const total = verdes(g).length;
    const feitos = verdes(g).filter(i => c.achados.includes(i)).length;
    const darDica = euDouDica(c, g);
    const info = h('div', { class: 'cd-info' },
      h('span', null, `Turno ${Math.min(c.turno, max)} de ${max}`),
      h('span', null, `Agentes ${feitos} de ${total}`));
    const grade = h('div', { class: 'cd-grade' + (darDica ? ' dica' : ' palpite') }, g.palavras.map((w, i) => {
      const achado = c.achados.includes(i);
      let cls = 'cd-p';
      if (darDica) cls += { V: ' verde', N: ' neutra', X: ' armadilha' }[meu(g, c, i)];
      if (achado) cls += ' achado';
      if (!darDica && c.neutros.includes(i)) cls += ' fora';
      if (!darDica && c.sel === i) cls += ' sel';
      return h('button', { class: cls, onclick: () => (darDica ? tocarDica(c, g, i, api) : tocarPalpite(c, i, api)) }, w);
    }));
    const acoes = [];
    if (darDica) {
      if (!c.online) acoes.push(h('button', { class: 'btn soft', onclick: () => proximaVez(c, g, api) }, `${par()} terminou: próxima vez`));
    } else {
      if (c.sel != null && !c.achados.includes(c.sel)) acoes.push(h('button', { class: 'btn big', onclick: () => confirmar(c, g, api) }, `Confirmar: ${g.palavras[c.sel]}`));
      acoes.push(h('button', { class: 'btn ghost', onclick: () => proximaVez(c, g, api) }, 'Parar e passar a vez'));
    }
    return [
      info,
      h('div', { class: 'cd-papel ' + (darDica ? 'dica' : 'palpite') },
        h('b', null, darDica ? 'Sua vez de dar a dica' : `${par()} dá a dica, você adivinha`),
        h('span', null, darDica
          ? (c.online ? 'Fale uma palavra e um número. Verde: seus agentes. Preto: armadilhas.' : 'Fale uma palavra e um número. Quando acertarem um agente seu, toque nele para marcar.')
          : 'Toque numa palavra e confirme. Neutra encerra a vez.')),
      grade,
      ...acoes
    ];
  },

  aoEvento(c, ev, api) {
    const g = gerarCodigo(c.seed);
    if (ev.t === 'achou' && !c.achados.includes(ev.i)) { c.achados.push(ev.i); sfx.good(); vibrate(30); verificar(c, g, api); }
    else if (ev.t === 'vez') { if (ev.turno > c.turno) { c.turno = ev.turno; c.sel = null; } verificar(c, g, api); }
    else if (ev.t === 'perdeu') api.terminar({ venceu: false, estrelas: 0, titulo: 'Armadilha!', texto: `${par()} tocou em ${g.palavras[ev.i].toUpperCase()}, uma armadilha do seu lado.` });
  },

  // Resumo do fim: o mapa dos dois lados.
  fim(c) {
    const g = gerarCodigo(c.seed);
    return h('div', { class: 'cd-grade fim' }, g.palavras.map((w, i) => {
      const [a, b] = [meu(g, c, i), dele(g, c, i)];
      const cls = a === 'V' || b === 'V' ? ' verde' : a === 'X' || b === 'X' ? ' armadilha' : ' neutra';
      return h('span', { class: 'cd-p' + cls + (c.achados.includes(i) ? ' achado' : '') }, w);
    }));
  }
};

function tocarDica(c, g, i, api) {
  const tipo = meu(g, c, i);
  if (tipo === 'V') {
    if (c.achados.includes(i)) c.achados = c.achados.filter(x => x !== i);
    else { c.achados.push(i); sfx.good(); }
    api.salvar(); verificar(c, g, api); api.repaint();
  } else if (tipo === 'X') {
    confirmDlg('Armadilha', `${par()} tocou em ${g.palavras[i].toUpperCase()}? Se sim, vocês perderam.`, 'Tocou, perdemos', 'Não').then(sim => {
      if (sim) api.terminar({ venceu: false, estrelas: 0, titulo: 'Armadilha!', texto: `${g.palavras[i].toUpperCase()} era uma armadilha do seu lado.` });
    });
  } else toast('Essa é neutra no seu mapa.');
}

function tocarPalpite(c, i, api) {
  if (c.achados.includes(i)) { toast('Esse agente já foi achado.'); return; }
  c.sel = c.sel === i ? null : i;
  sfx.click(); api.salvar(); api.repaint();
}

function confirmar(c, g, api) {
  const i = c.sel;
  c.sel = null;
  const tipo = dele(g, c, i);
  if (tipo === 'V') {
    c.achados.push(i);
    sfx.good(); vibrate(40);
    api.enviar('achou', { i });
    toast(`${g.palavras[i].toUpperCase()}: agente! Podem continuar.`);
    verificar(c, g, api);
  } else if (tipo === 'N') {
    if (!c.neutros.includes(i)) c.neutros.push(i);
    sfx.wrong(); vibrate(120);
    toast(`${g.palavras[i].toUpperCase()} é neutra para ${par()}. A vez acabou.`);
    proximaVez(c, g, api);
    return;
  } else {
    api.enviar('perdeu', { i });
    api.terminar({ venceu: false, estrelas: 0, titulo: 'Armadilha!', texto: `${g.palavras[i].toUpperCase()} era uma armadilha do lado de ${par()}.` });
    return;
  }
  api.salvar(); api.repaint();
}

function proximaVez(c, g, api) {
  c.turno++;
  c.sel = null;
  api.enviar('vez', { turno: c.turno });
  sfx.click();
  verificar(c, g, api);
  api.salvar(); api.repaint();
}

function verificar(c, g, api) {
  if (c.fase !== 'jogando') return;
  const max = TURNOS[c.dif];
  const faltam = verdes(g).filter(i => !c.achados.includes(i)).length;
  if (!faltam) {
    const sobra = max - Math.min(c.turno, max);
    api.terminar({ venceu: true, estrelas: sobra >= 3 ? 3 : sobra >= 1 ? 2 : 1, titulo: 'Os 15 agentes foram achados!', texto: `Terminaram no turno ${Math.min(c.turno, max)} de ${max}.` });
  } else if (c.turno > max) {
    api.terminar({ venceu: false, estrelas: 0, titulo: 'Os turnos acabaram', texto: `Faltaram ${faltam} ${faltam === 1 ? 'agente' : 'agentes'}.` });
  }
}
