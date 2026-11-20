import { useEffect, useRef } from 'react';
import './AvisoDesfazer.css';

// Faixa temporária acima das abas, com a ação de desfazer. Fecha sozinha em 5 s.
export function AvisoDesfazer({ mensagem, aoDesfazer, aoFechar }) {
  // Ref: o temporizador não recomeça a cada render de quem chama (aoFechar pode mudar de identidade).
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  useEffect(() => {
    const temporizador = setTimeout(() => fechar.current(), 5000);
    return () => clearTimeout(temporizador);
  }, [mensagem, aoDesfazer]);

  async function desfazer() {
    await aoDesfazer();
    aoFechar();
  }

  return (
    <div className="aviso-desfazer" role="status">
      <span>{mensagem}</span>
      <button type="button" onClick={desfazer}>Desfazer</button>
    </div>
  );
}
