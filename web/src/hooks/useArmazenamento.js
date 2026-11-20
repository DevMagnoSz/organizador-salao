import { useEffect, useState } from 'react';
import { contarRegistros } from '../servicos/api.js';

// Ajustes: quantos registros há e quanto espaço o app usa. Lê só quando a tela abre.
export function useArmazenamento(ativo) {
  const [armazenamento, setArmazenamento] = useState(null);

  useEffect(() => {
    if (!ativo) return undefined;
    let vivo = true;
    const bytes = navigator.storage?.estimate ? navigator.storage.estimate().then((e) => e.usage ?? null, () => null) : null;
    Promise.all([contarRegistros(), bytes]).then(([contagem, usados]) => {
      if (vivo) setArmazenamento({ contagem, bytes: usados });
    }, () => {});
    return () => { vivo = false; };
  }, [ativo]);

  return armazenamento;
}
