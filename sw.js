// Cúmplices: guarda o app no celular para funcionar sem internet.
const VERSAO = 'cumplices-202612171837';
const ARQUIVOS = ['./', 'css/app.css', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg', 'icons/maskable-512.png', 'index.html', 'js/app.js', 'js/content/content.js', 'js/content/quente.js', 'js/core/code.js', 'js/core/icons.js', 'js/core/resultado.js', 'js/core/rng.js', 'js/core/sfx.js', 'js/core/spice.js', 'js/core/store.js', 'js/core/ui.js', 'js/core/util.js', 'js/core/vales.js', 'js/games/arq/arq.js', 'js/games/arq/regras.js', 'js/games/bomba/bomba.js', 'js/games/bomba/gen.js', 'js/games/bomba/glyphs.js', 'js/games/bomba/levels.js', 'js/games/bomba/mods/coracao.js', 'js/games/bomba/mods/cores.js', 'js/games/bomba/mods/fios.js', 'js/games/bomba/mods/gemeas.js', 'js/games/bomba/mods/index.js', 'js/games/bomba/mods/labirinto.js', 'js/games/bomba/mods/pulso.js', 'js/games/bomba/mods/senha.js', 'js/games/bomba/mods/simbolos.js', 'js/games/bomba/words.js', 'js/games/caca/caca-data.js', 'js/games/caca/caca.js', 'js/games/duelo/duelo.js', 'js/games/duelo/palavras.js', 'js/games/dupla/codigo2.js', 'js/games/dupla/cozinha.js', 'js/games/dupla/dupla.js', 'js/games/dupla/labirinto.js', 'js/games/dupla/palavras-codigo.js', 'js/games/escape/escape.js', 'js/games/escape/golpe-views.js', 'js/games/escape/golpe.js', 'js/games/escape/motor.js', 'js/games/escape/views.js', 'js/games/escape/voo404.js', 'js/games/festa/emojis-data.js', 'js/games/festa/emojis.js', 'js/games/festa/festa.js', 'js/games/festa/rabisco.js', 'js/games/festa/verdade-data.js', 'js/games/festa/verdade.js', 'js/games/festa/verdades.js', 'js/games/ilha/ilha-dados.js', 'js/games/ilha/ilha.js', 'js/games/leilao/leilao-data.js', 'js/games/leilao/leilao.js', 'js/games/mente/mente.js', 'js/games/noite/noite.js', 'js/games/onda/onda-data.js', 'js/games/onda/onda.js', 'js/games/qvmc/qvmc-data.js', 'js/games/qvmc/qvmc.js', 'js/games/tab/regras.js', 'js/games/tab/tab.js', 'js/online/config.js', 'js/online/convites.js', 'js/online/rede.js', 'js/screens/ajustes.js', 'js/screens/codigo.js', 'js/screens/home.js', 'js/screens/onboarding.js', 'js/screens/online.js', 'js/screens/placar.js', 'js/screens/vales.js', 'js/versao.js', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('cumplices-') && k !== VERSAO && k !== 'cumplices-fontes').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r ||
      fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('cumplices-fontes').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
