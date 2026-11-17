import { useEffect, useState } from 'react';
import { saudacaoPara } from '../dominio/saudacao.js';
import './Recepcao.css';

const DURACAO_MS = 2600;
const SAIDA_MS = 300;

// Cumprimento em tela cheia ao abrir o app. Some sozinho ou com um toque.
export function Recepcao({ agora, aoTerminar }) {
  const [saindo, setSaindo] = useState(false);
  const { titulo, subtitulo, emoji, periodo } = saudacaoPara(agora);

  useEffect(() => {
    const temporizador = setTimeout(() => setSaindo(true), DURACAO_MS);
    return () => clearTimeout(temporizador);
  }, []);

  useEffect(() => {
    if (!saindo) return;
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const temporizador = setTimeout(aoTerminar, semMovimento ? 0 : SAIDA_MS);
    return () => clearTimeout(temporizador);
  }, [saindo, aoTerminar]);

  return (
    <button
      type="button"
      className={`recepcao recepcao--${periodo}${saindo ? ' recepcao--saindo' : ''}`}
      onClick={() => setSaindo(true)}
    >
      <span className="recepcao__emoji" aria-hidden="true">{emoji}</span>
      <span className="recepcao__titulo">{titulo}</span>
      <span className="recepcao__subtitulo">{subtitulo}</span>
      <span className="recepcao__dica">Toque para continuar</span>
    </button>
  );
}
