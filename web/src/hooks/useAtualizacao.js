import { useRegisterSW } from 'virtual:pwa-register/react';

// Versão nova do app publicada: o service worker baixa em segundo plano e fica esperando.
// disponivel = já baixou; atualizar() troca de versão e recarrega a tela (os dados no IndexedDB não mudam).
export function useAtualizacao() {
  const { needRefresh: [disponivel], updateServiceWorker } = useRegisterSW({
    // O iPhone retoma o app suspenso sem recarregar: confere se há versão nova sempre que ele volta à tela.
    onRegisteredSW(_url, registro) {
      if (!registro) return;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) registro.update().catch(() => {});
      });
    },
  });
  return { disponivel, atualizar: () => updateServiceWorker(true) };
}
