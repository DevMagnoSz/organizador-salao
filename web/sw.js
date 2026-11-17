// Service worker: só guarda os arquivos do app (o build lista em __WB_MANIFEST), para abrir sem internet.
// Os dados ficam no IndexedDB; não há API nem push.
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Versão nova fica esperando: assume quando a usuária toca em "Atualizar" (hooks/useAtualizacao.js)
// ou quando o app é fechado de vez e aberto de novo.
self.addEventListener('message', (evento) => {
  if (evento.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
