import { S } from './core/store.js';
import { go, routes, toast } from './core/ui.js';
import { unlockAudio } from './core/sfx.js';
import { onboarding } from './screens/onboarding.js';
import { home } from './screens/home.js';
import { placar } from './screens/placar.js';
import { valesScreen } from './screens/vales.js';
import { ajustes } from './screens/ajustes.js';
import { codigoScreen } from './screens/codigo.js';
import { iniciarOnline } from './online/convites.js';

routes.home = home;
routes.placar = placar;
routes.vales = valesScreen;
routes.ajustes = ajustes;
routes.onboarding = onboarding;
routes.codigo = codigoScreen;

document.body.dataset.color = S.profile.color === 'turquesa' ? 'turquesa' : 'ambar';
window.addEventListener('pointerdown', unlockAudio, { passive: true });
window.addEventListener('keydown', unlockAudio);
window.addEventListener('error', e => toast('Algo deu errado: ' + (e.message || 'erro desconhecido'), 4000));
window.addEventListener('unhandledrejection', e => toast('Algo deu errado: ' + ((e.reason && e.reason.message) || e.reason), 4000));

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__installPrompt = e; });

go(S.profile.me && S.profile.partner ? home : onboarding, { root: true });
iniciarOnline();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (!w) return;
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) {
          toast('Nova versão baixada. Feche e abra o app para atualizar.', 5000);
        }
      });
    });
  }).catch(() => { /* sem modo offline */ });
}
