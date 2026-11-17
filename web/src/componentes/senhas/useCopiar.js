import { useEffect, useRef, useState } from 'react';

const TEMPO_MENSAGEM_MS = 2000;

// copiar(texto, mensagemDeSucesso): ex.: copiar(senha, 'Senha copiada'). Nunca registra o texto em log.
export function useCopiar() {
  const [mensagem, setMensagem] = useState('');
  const temporizador = useRef(null);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  async function copiar(texto, mensagemDeSucesso = 'Copiado') {
    let resultado = mensagemDeSucesso;
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      resultado = 'Falha ao copiar';
    }
    setMensagem(resultado);
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setMensagem(''), TEMPO_MENSAGEM_MS);
  }

  return { copiar, mensagem };
}
