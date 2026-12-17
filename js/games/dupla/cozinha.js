// Cozinha Maluca: quem é chef vê os pedidos e as receitas; quem cozinha vê a cozinha e monta os pratos.
import { h } from '../../core/util.js';
import { toast } from '../../core/ui.js';
import { par } from '../../core/store.js';
import { sfx, vibrate } from '../../core/sfx.js';
import { Rand } from '../../core/rng.js';

export const ING = {
  pao: ['🍞', 'pão'], carne: ['🥩', 'carne'], queijo: ['🧀', 'queijo'], alface: ['🥬', 'alface'], tomate: ['🍅', 'tomate'],
  pepino: ['🥒', 'pepino'], salsicha: ['🌭', 'salsicha'], molho: ['🥫', 'molho'], milho: ['🌽', 'milho'], acai: ['🫐', 'açaí'],
  banana: ['🍌', 'banana'], granola: ['🌾', 'granola'], leite: ['🥛', 'leite condensado'], batata: ['🥔', 'batata'],
  bacon: ['🥓', 'bacon'], arroz: ['🍚', 'arroz'], feijao: ['🫘', 'feijão'], ovo: ['🥚', 'ovo'], macarrao: ['🍝', 'macarrão'],
  cebola: ['🧅', 'cebola'], alho: ['🧄', 'alho'], cenoura: ['🥕', 'cenoura'], chocolate: ['🍫', 'chocolate']
};
// Estações: tábua (toques), chapa, panela e fritadeira (tempo).
export const EST = {
  cortar: { emoji: '🔪', nome: 'Tábua', verbo: 'cortar' },
  chapa: { emoji: '🔥', nome: 'Chapa', verbo: 'chapa' },
  panela: { emoji: '🍲', nome: 'Panela', verbo: 'cozinhar' },
  fritar: { emoji: '🍟', nome: 'Fritadeira', verbo: 'fritar' }
};
export const RECEITAS = [
  { id: 'salada', nome: 'Salada', emoji: '🥗', itens: [['alface', ['cortar']], ['tomate', ['cortar']], ['pepino', ['cortar']]], opc: 'pepino' },
  { id: 'cachorro', nome: 'Cachorro-quente', emoji: '🌭', itens: [['pao', []], ['salsicha', ['panela']], ['molho', ['panela']], ['milho', []]], opc: 'milho' },
  { id: 'hamburguer', nome: 'Hambúrguer', emoji: '🍔', itens: [['pao', []], ['carne', ['chapa']], ['queijo', []], ['alface', ['cortar']]], opc: 'alface' },
  { id: 'acai', nome: 'Açaí na tigela', emoji: '🫐', itens: [['acai', []], ['banana', ['cortar']], ['granola', []], ['leite', []]], opc: 'granola' },
  { id: 'fritas', nome: 'Fritas com bacon', emoji: '🍟', itens: [['batata', ['cortar', 'fritar']], ['bacon', ['chapa']], ['queijo', []]], opc: 'bacon' },
  { id: 'pf', nome: 'Prato feito', emoji: '🍛', itens: [['arroz', ['panela']], ['feijao', ['panela']], ['carne', ['chapa']], ['ovo', ['chapa']]], opc: 'ovo' },
  { id: 'macarrao', nome: 'Macarrão ao sugo', emoji: '🍝', itens: [['macarrao', ['panela']], ['molho', ['panela']], ['cebola', ['cortar', 'chapa']], ['queijo', []]], opc: 'queijo' }
];
const NREC = [3, 5, 7], NPED = [5, 7, 9], INTERVALO = [42, 34, 28], PRAZO = [95, 85, 75];
const DURA = [ // segundos para ficar pronto, por dificuldade
  { chapa: 4, panela: 5, fritar: 4 }, { chapa: 5, panela: 6, fritar: 5 }, { chapa: 6, panela: 7, fritar: 5 }];
const QUEIMA = [0, 10, 7]; // segundos depois de pronto até queimar (0 = não queima)
const TOQUES = 3;

export function gerarCozinha(seed, dif) {
  const R = new Rand(seed);
  const receitas = RECEITAS.slice(0, NREC[dif]);
  const mesas = R.sample([...Array(15).keys()].map(k => k + 1), NPED[dif]);
  const pedidos = mesas.map((mesa, k) => {
    const rec = R.pick(receitas);
    return { k, mesa, rec: rec.id, sem: dif === 2 && R.int(3) === 0 ? rec.opc : null, chega: k * INTERVALO[dif], prazo: k * INTERVALO[dif] + PRAZO[dif] };
  });
  const usados = [...new Set(receitas.flatMap(r => r.itens.map(x => x[0])))];
  const despensa = R.shuffle([...usados, 'alho', 'cenoura', 'chocolate']);
  return { receitas, pedidos, despensa, total: Math.max(...pedidos.map(p => p.prazo)) };
}

const chave = it => it.i + ':' + it.p.join('>');
const pedidoChaves = (p) => {
  const rec = RECEITAS.find(r => r.id === p.rec);
  return rec.itens.filter(([i]) => i !== p.sem).map(([i, ps]) => i + ':' + ps.join('>')).sort();
};
const nomeItem = it => `${ING[it.i][0]} ${ING[it.i][1]}${it.q ? ' (queimado)' : it.p.length ? ' · ' + it.p.map(x => EST[x].verbo).join(' + ') : ''}`;

export const COZINHA = {
  id: 'cozinha', nome: 'Cozinha Maluca', icon: 'chef', cronometrado: true,
  desc: 'Quem é chef vê os pedidos e as receitas. Quem cozinha vê a cozinha e monta os pratos, contra o relógio.',
  papeis: [
    { nome: 'Sou chef', desc: 'Vejo pedidos e receitas' },
    { nome: 'Cozinho', desc: 'Vejo a cozinha e monto' }
  ],
  difs: ['Fácil', 'Médio', 'Difícil'],
  difDesc: [
    '3 receitas, 5 pedidos e nada queima.',
    '5 receitas, 7 pedidos, e o que fica tempo demais no fogo queima.',
    '7 receitas, 9 pedidos, queima rápido e tem pedido "sem" alguma coisa.'
  ],
  regras: [
    'Quem é chef vê os pedidos chegando, com o tempo de cada um, e o livro de receitas. Quem cozinha não vê nada disso: só a despensa, as estações e o prato.',
    'Para cozinhar: toque num ingrediente (ele vai para a mão) e depois numa estação. A tábua corta com 3 toques; a chapa, a panela e a fritadeira levam alguns segundos. Toque na estação de novo para pegar o que ficou pronto.',
    'Com o ingrediente na mão, toque no prato para colocar. Quando o prato estiver certo, toque em Entregar: o app procura sozinho o pedido que ele atende.',
    'Algumas receitas pedem dois passos, como cortar e depois fritar. Ingrediente que ninguém pediu atrapalha o prato.',
    'Para vencer, entreguem pelo menos 60% dos pedidos dentro do prazo. Toquem juntos em Valendo.',
    'Sem o modo online, quem é chef toca no pedido quando o par avisar que entregou, para tirar da lista.'
  ],
  novo: (seed, dif) => ({ mao: null, est: { cortar: null, chapa: null, panela: null, fritar: null }, prato: [], entregues: [], tempo: gerarCozinha(seed, dif).total }),

  tela(c, api) {
    const G = gerarCozinha(c.seed, c.dif);
    return c.papel === 0 ? chef(c, G, api) : cozinha(c, G, api);
  },

  tick(c, api) {
    // Atualiza estações (pronto/queimado) e a chegada de pedidos; só repinta quando algo muda.
    const G = gerarCozinha(c.seed, c.dif);
    const t = (Date.now() - c.inicio) / 1000;
    let mudou = false;
    for (const [k, s] of Object.entries(c.est)) {
      if (!s || k === 'cortar') continue;
      const pronto = Date.now() >= s.ate;
      const queimou = QUEIMA[c.dif] && Date.now() >= s.ate + QUEIMA[c.dif] * 1000;
      const novo = queimou ? 'queimado' : pronto ? 'pronto' : 'fogo';
      if (s.estado !== novo) { s.estado = novo; mudou = true; if (novo === 'pronto') sfx.beep(); if (novo === 'queimado') { sfx.wrong(); vibrate(200); } }
    }
    const chegaram = G.pedidos.filter(p => p.chega <= t).length;
    const vencidos = G.pedidos.filter(p => p.prazo <= t).length;
    if (chegaram !== c.chegaram || vencidos !== c.vencidos) {
      if (chegaram > (c.chegaram || 0) && c.papel === 0) { sfx.click(); vibrate(60); }
      c.chegaram = chegaram; c.vencidos = vencidos; mudou = true;
    }
    if (mudou) { api.salvar(); api.repaint(); }
    // atualiza as barras sem repintar
    document.querySelectorAll('[data-ate]').forEach(el => {
      const ini = +el.dataset.ini, ate = +el.dataset.ate;
      el.style.setProperty('--p', Math.max(0, Math.min(1, (Date.now() - ini) / (ate - ini))));
    });
  },

  aoEvento(c, ev, api) {
    if (ev.t === 'entrega' && !c.entregues.includes(ev.k)) { c.entregues.push(ev.k); sfx.good(); }
  },

  aoTempo(c, api) {
    const G = gerarCozinha(c.seed, c.dif);
    const n = c.entregues.length, total = G.pedidos.length, meta = Math.ceil(total * 0.6);
    const est = n === total ? 3 : n >= Math.ceil(total * 0.8) ? 2 : n >= meta ? 1 : 0;
    api.terminar({ venceu: n >= meta, estrelas: est, titulo: n >= meta ? 'Cozinha aprovada!' : 'A cozinha fechou no vermelho', texto: `Entregaram ${n} de ${total} pedidos. A meta era ${meta}.` });
  }
};

/* ---------- Chef ---------- */
function chef(c, G, api) {
  const t = (Date.now() - c.inicio) / 1000;
  const chegaram = G.pedidos.filter(p => p.chega <= t);
  const lista = chegaram.length
    ? h('div', { class: 'cz-pedidos' }, chegaram.slice().reverse().map(p => {
      const rec = RECEITAS.find(r => r.id === p.rec);
      const ok = c.entregues.includes(p.k), perdido = !ok && p.prazo <= t;
      return h('button', {
        class: 'cz-pedido' + (ok ? ' ok' : perdido ? ' perdido' : ''),
        onclick: () => { if (ok || perdido) return; c.entregues.push(p.k); sfx.good(); api.salvar(); api.repaint(); }
      },
      h('span', { class: 'cz-mesa' }, `Mesa ${p.mesa}`),
      h('b', null, `${rec.emoji} ${rec.nome}`),
      p.sem ? h('span', { class: 'cz-sem' }, `sem ${ING[p.sem][1]}`) : null,
      h('span', { class: 'cz-estado' }, ok ? 'Entregue ✓' : perdido ? 'Perdido' : ''),
      !ok && !perdido ? h('i', { class: 'cz-barra', 'data-ini': c.inicio + p.chega * 1000, 'data-ate': c.inicio + p.prazo * 1000 }) : null);
    }))
    : h('p', { class: 'muted center' }, 'O primeiro pedido chega já já.');
  const livro = h('div', { class: 'cz-livro' }, G.receitas.map(r => h('div', { class: 'cz-receita' },
    h('b', null, `${r.emoji} ${r.nome}`),
    h('ul', null, r.itens.map(([i, ps]) => h('li', null, `${ING[i][0]} ${ING[i][1]}`, ps.length ? h('span', { class: 'cz-passos' }, ps.map(x => `${EST[x].emoji} ${EST[x].verbo}`).join(' → ')) : h('span', { class: 'cz-passos' }, 'direto no prato')))))));
  return [
    h('div', { class: 'lb-status' }, h('span', null, `Entregues: ${c.entregues.length} de ${G.pedidos.length}`), h('span', null, `Chegaram: ${chegaram.length}`)),
    h('span', { class: 'lab' }, c.online ? 'Pedidos' : 'Pedidos (toque quando entregarem)'),
    lista,
    h('span', { class: 'lab' }, 'Livro de receitas (só você vê)'),
    livro
  ];
}

/* ---------- Cozinha ---------- */
function cozinha(c, G, api) {
  const pegar = i => { if (c.mao) { toast('Suas mãos estão ocupadas. Use o prato, uma estação ou o lixo.'); return; } c.mao = { i, p: [] }; sfx.click(); api.salvar(); api.repaint(); };
  const estacao = k => {
    const s = c.est[k];
    if (!s) {
      if (!c.mao) { toast(`Pegue um ingrediente e toque na ${EST[k].nome.toLowerCase()}.`); return; }
      if (c.mao.q) { toast('Queimado não volta para o fogo. Jogue no lixo.'); return; }
      c.est[k] = k === 'cortar' ? { item: c.mao, toques: 0, estado: 'cortando' } : { item: c.mao, ini: Date.now(), ate: Date.now() + DURA[c.dif][k] * 1000, estado: 'fogo' };
      c.mao = null; sfx.click();
    } else if (k === 'cortar' && s.estado === 'cortando') {
      s.toques++; sfx.tick(true); vibrate(20);
      if (s.toques >= TOQUES) { s.estado = 'pronto'; s.item.p.push('cortar'); sfx.good(); }
    } else if (s.estado === 'fogo') {
      toast('Ainda não está pronto.'); return;
    } else {
      if (c.mao) { toast('Esvazie as mãos antes de pegar.'); return; }
      const item = s.item;
      if (k !== 'cortar') { if (s.estado === 'queimado') item.q = true; else item.p.push(k); }
      c.mao = item; c.est[k] = null; sfx.click();
    }
    api.salvar(); api.repaint();
  };
  const noPrato = () => { if (!c.mao) return; c.prato.push(c.mao); c.mao = null; sfx.click(); api.salvar(); api.repaint(); };
  const lixo = () => { if (!c.mao) return; c.mao = null; sfx.wrong(); api.salvar(); api.repaint(); };
  const entregar = () => {
    if (!c.prato.length) { toast('O prato está vazio.'); return; }
    const t = (Date.now() - c.inicio) / 1000;
    const abertos = G.pedidos.filter(p => p.chega <= t && p.prazo > t && !c.entregues.includes(p.k)).sort((a, b) => a.prazo - b.prazo);
    const meu = c.prato.some(x => x.q) ? null : c.prato.map(chave).sort().join('|');
    const certo = meu && abertos.find(p => pedidoChaves(p).join('|') === meu);
    if (certo) {
      c.entregues.push(certo.k); c.prato = [];
      sfx.win(); vibrate([40, 40, 40]);
      api.enviar('entrega', { k: certo.k });
      toast(`Mesa ${certo.mesa} servida!`, 2000);
    } else {
      sfx.wrong(); vibrate(150);
      if (c.prato.some(x => x.q)) toast('Tem coisa queimada no prato. Ninguém vai querer.', 2600);
      else if (!abertos.length) toast('Nenhum pedido aberto agora.', 2200);
      else {
        // dica: quantos itens de diferença para o pedido mais parecido
        const conta = p => { const a = pedidoChaves(p), b = c.prato.map(chave); let d = 0; const r = [...a]; for (const x of b) { const j = r.indexOf(x); if (j >= 0) r.splice(j, 1); else d++; } return d + r.length; };
        const perto = abertos.map(p => [p, conta(p)]).sort((a, b) => a[1] - b[1])[0];
        toast(`Nenhum pedido é exatamente isso. O mais parecido é o da mesa ${perto[0].mesa}, com ${perto[1]} ${perto[1] === 1 ? 'diferença' : 'diferenças'}.`, 3200);
      }
    }
    api.salvar(); api.repaint();
  };
  const ests = h('div', { class: 'cz-est' }, Object.keys(EST).map(k => {
    const s = c.est[k];
    const rot = !s ? 'vazia' : s.estado === 'cortando' ? `toque ${TOQUES - s.toques}x` : s.estado === 'fogo' ? '...' : s.estado === 'pronto' ? 'pronto!' : 'queimou!';
    return h('button', { class: 'cz-estacao ' + (s ? s.estado : 'vazia'), onclick: () => estacao(k) },
      h('span', { class: 'cz-ico' }, EST[k].emoji), h('small', null, EST[k].nome),
      s ? h('span', { class: 'cz-dentro' }, ING[s.item.i][0]) : null,
      h('small', { class: 'cz-rot' }, rot),
      s && s.estado === 'fogo' ? h('i', { class: 'cz-barra', 'data-ini': s.ini, 'data-ate': s.ate }) : null);
  }));
  return [
    h('div', { class: 'lb-status' }, h('span', null, `Entregues: ${c.entregues.length}`), h('span', null, `Só ${par()} sabe as receitas`)),
    ests,
    h('div', { class: 'cz-mao' + (c.mao ? ' cheia' : '') }, h('small', null, 'Na mão'), h('b', null, c.mao ? nomeItem(c.mao) : 'nada'),
      h('span', { class: 'cz-mao-bt' },
        h('button', { class: 'btn soft small', disabled: !c.mao, onclick: noPrato }, 'Pôr no prato'),
        h('button', { class: 'btn ghost small', disabled: !c.mao, onclick: lixo }, 'Lixo'))),
    h('div', { class: 'cz-despensa' }, G.despensa.map(i => h('button', { class: 'cz-ing', onclick: () => pegar(i) }, h('span', null, ING[i][0]), h('small', null, ING[i][1])))),
    h('div', { class: 'cz-prato' }, h('small', null, 'Prato'), c.prato.length ? h('ul', null, c.prato.map(it => h('li', null, nomeItem(it)))) : h('p', { class: 'muted' }, 'vazio')),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: entregar }, 'Entregar'),
      h('button', { class: 'btn ghost', disabled: !c.prato.length, onclick: () => { c.prato = []; sfx.wrong(); api.salvar(); api.repaint(); } }, 'Esvaziar'))
  ];
}
