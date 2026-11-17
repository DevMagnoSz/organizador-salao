import { CAMINHO_PASTA } from './IconeGrupo.jsx';
import './BotaoNovoGrupo.css';

// Canto inferior esquerdo, como no app Senhas do iPhone.
export function BotaoNovoGrupo({ rotulo = 'Novo grupo', aoCriar }) {
  return (
    <button type="button" className="botao-novo-grupo" aria-label={rotulo} onClick={aoCriar}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={CAMINHO_PASTA} />
        <path d="M12 11.5v5M9.5 14h5" />
      </svg>
    </button>
  );
}
