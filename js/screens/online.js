// Ajustes do modo online: endereço do Firebase, conexão entre os dois celulares e o passo a passo.
import { h, ico } from '../core/util.js';
import { go, header, repaint, toast, confirmDlg, codeField, onCleanup, back } from '../core/ui.js';
import { par } from '../core/store.js';
import { readCode, fmtCode } from '../core/code.js';
import * as online from '../online/rede.js';
import { iniciarOnline } from '../online/convites.js';

export const REGRAS = `{
  "rules": {
    "parear": {
      "$codigo": {
        ".read": true,
        ".write": "$codigo.length === 7"
      }
    },
    "casais": {
      "$casal": {
        ".read": "$casal.length >= 20",
        ".write": "$casal.length >= 20"
      }
    }
  }
}`;

export function secaoOnline() {
  const err = h('p', { class: 'err', 'aria-live': 'polite' });
  const campo = h('input', { id: 'fb-url', type: 'url', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://seu-projeto-default-rtdb.firebaseio.com', value: online.servidor() });
  const salvar = async () => {
    online.definirServidor(campo.value);
    err.textContent = '';
    if (!online.configurado()) { err.textContent = 'Cole o endereço completo, começando com https://'; return; }
    try { await online.testar(); toast('Servidor funcionando.', 1800); iniciarOnline(); repaint(); }
    catch (e) { err.textContent = e.message; }
  };
  const partes = [h('h3', null, 'Modo online')];
  if (online.naPrevia()) partes.push(h('p', { class: 'hint aviso-previa' }, 'Nesta prévia o modo online não funciona: ela bloqueia conexões com outros sites. Para jogar online, abram o app pelo endereço dele (GitHub Pages).'));
  if (!online.configurado()) {
    partes.push(
      h('p', { class: 'small' }, `Com o modo online, os convites chegam sozinhos no celular de ${par()} e as respostas passam de um celular para o outro. Dá até para jogar cada um num lugar.`),
      h('p', { class: 'hint' }, 'Precisa de um Firebase gratuito, criado uma vez só. Sem ele, tudo continua funcionando por voz.'),
      h('div', { class: 'field' }, h('label', { for: 'fb-url' }, 'Endereço do Firebase'), campo), err,
      h('div', { class: 'row' },
        h('button', { class: 'btn soft small', onclick: () => go(comoConfigurar) }, 'Como configurar'),
        h('button', { class: 'btn small', onclick: salvar }, 'Salvar e testar')));
  } else if (!online.pareado()) {
    partes.push(
      h('p', { class: 'small' }, `Servidor configurado. Agora conecte este celular ao de ${par()}, uma vez só.`),
      h('button', { class: 'btn', onclick: () => go(parearTela) }, ico('swap'), `Conectar com ${par()}`),
      h('details', null, h('summary', { class: 'small muted' }, 'Trocar o endereço do Firebase'),
        h('div', { class: 'field' }, campo), err,
        h('button', { class: 'btn soft small', onclick: salvar }, 'Salvar e testar')));
  } else {
    const on = online.ligado();
    partes.push(
      h('p', { class: 'small' }, `Conectado com ${online.nomePar() || par()}. `, online.selo()),
      h('div', { class: 'chips' },
        h('button', { class: 'chip', 'aria-pressed': String(on), onclick: () => { online.ligar(true); iniciarOnline(); repaint(); } }, 'Usar o modo online'),
        h('button', { class: 'chip', 'aria-pressed': String(!on), onclick: () => { online.ligar(false); repaint(); } }, 'Só por voz')),
      h('p', { class: 'hint' }, on ? 'As partidas novas saem online, com convite. Na hora de criar, dá para escolher "Por voz".' : 'Desligado: tudo por voz e códigos, sem internet.'),
      err,
      h('div', { class: 'row' },
        h('button', { class: 'btn soft small', onclick: async () => {
          err.textContent = '';
          try { await online.testar(); toast('Conexão funcionando.', 1800); } catch (e) { err.textContent = e.message; }
        } }, 'Testar conexão'),
        h('button', { class: 'btn ghost small', onclick: async () => {
          if (!(await confirmDlg('Desconectar?', `Este celular para de receber convites de ${par()}. Para voltar, é só conectar de novo.`, 'Desconectar'))) return;
          online.desparear(); repaint();
        } }, 'Desconectar')));
  }
  return h('section', { class: 'panel' }, partes);
}

/* ---------- Conectar os dois celulares ---------- */
let pareando = null;
function parearTela() {
  const err = h('p', { class: 'err', 'aria-live': 'polite' });
  if (pareando && pareando.cod) {
    if (!pareando.parar) {
      pareando.parar = online.esperarPareamento(pareando, v => {
        if (pareando && pareando.parar) pareando.parar();
        pareando = { ok: v.nome };
        iniciarOnline();
        repaint();
      });
    }
    // Saiu da tela sem conectar: para de esperar.
    onCleanup(() => setTimeout(() => {
      if (!document.querySelector('.pareando') && pareando && pareando.parar) { pareando.parar(); pareando = null; }
    }, 60));
    return h('div', { class: 'screen pareando' },
      header(`Conectar com ${par()}`),
      h('p', null, `No celular de ${par()}: Ajustes > Modo online > Conectar > "Tenho o código". Ou em "Tenho um código", no menu.`),
      h('div', { class: 'codebox' }, h('small', null, `Código para ${par()}`), fmtCode(pareando.cod)),
      h('p', { class: 'center muted' }, `Esperando ${par()} digitar o código…`), online.selo(),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn ghost', onclick: () => { if (pareando.parar) pareando.parar(); pareando = null; repaint(); } }, 'Cancelar'));
  }
  if (pareando && pareando.ok) {
    return h('div', { class: 'screen' },
      header('Conectados!'),
      h('div', { class: 'panel center' }, h('h2', null, `Conectado com ${pareando.ok}`),
        h('p', { class: 'muted' }, 'Agora os convites chegam sozinhos. Para jogar por voz numa partida, escolha "Por voz" na hora de criar.')),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn big', onclick: () => { pareando = null; back(); } }, 'Pronto'));
  }
  let code = '';
  const btn = h('button', { class: 'btn', disabled: true }, 'Conectar');
  const field = codeField('par-cod', '', c => { code = c; btn.disabled = c.length !== 7; err.textContent = ''; });
  btn.addEventListener('click', async () => {
    const p = readCode(code);
    if (!p || p.kind !== 'parear') { err.textContent = 'Esse não é um código de conexão. Confiram letra por letra.'; return; }
    btn.disabled = true;
    try { const d = await online.entrarPareamento(p.code); pareando = { ok: d.nome }; iniciarOnline(); repaint(); }
    catch (e) { err.textContent = e.message; btn.disabled = false; }
  });
  return h('div', { class: 'screen' },
    header(`Conectar com ${par()}`),
    h('p', null, 'Um celular gera o código e o outro digita. Só precisa fazer isso uma vez.'),
    h('button', { class: 'btn big', onclick: async () => {
      err.textContent = '';
      try { pareando = await online.criarPareamento(); repaint(); } catch (e) { err.textContent = e.message; }
    } }, 'Gerar um código'),
    h('div', { class: 'panel' },
      h('h3', null, `Tenho o código de ${par()}`),
      h('div', { class: 'field' }, h('label', { for: 'par-cod' }, 'Código de conexão'), field),
      btn),
    err);
}

export async function conectarComCodigo(code) {
  const d = await online.entrarPareamento(code);
  iniciarOnline();
  return d;
}

/* ---------- Passo a passo do Firebase ---------- */
function comoConfigurar() {
  const copiar = async () => { try { await navigator.clipboard.writeText(REGRAS); toast('Regras copiadas.', 1500); } catch (e) { toast('Selecione o texto e copie.', 1800); } };
  return h('div', { class: 'screen' },
    header('Como configurar'),
    h('p', null, 'Uma vez só, em uns 5 minutos, num computador ou no celular. O plano gratuito (Spark) basta e não cobra nada.'),
    h('ol', { class: 'howto' }, [
      'Entre em console.firebase.google.com com uma conta Google e crie um projeto. O Google Analytics pode ficar desligado.',
      'No menu, abra Realtime Database e crie o banco de dados. Escolha um local (qualquer um serve) e o modo bloqueado.',
      'Abra a aba Regras, apague o que estiver lá, cole as regras abaixo e publique.',
      'Na aba Dados, copie o endereço que aparece no topo. Ele termina em firebaseio.com ou firebasedatabase.app.',
      'Com o app aberto pelo endereço dele (não na prévia do claude.ai), cole o endereço em Ajustes > Modo online, nos dois celulares, e toque em Salvar e testar.',
      `Num celular, toque em Conectar com ${par()} e gere o código. No outro, digite o código.`
    ].map(t => h('li', null, h('p', null, t)))),
    h('div', { class: 'panel' },
      h('h3', null, 'Regras do banco'),
      h('pre', { class: 'regras-fb' }, REGRAS),
      h('button', { class: 'btn soft small', onclick: copiar }, 'Copiar as regras')),
    h('p', { class: 'hint' }, 'As regras deixam o banco fechado e só abrem o que o app usa: os códigos de conexão e o espaço do casal, que tem um nome longo e secreto.'));
}
