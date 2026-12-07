const CAMINHO_PASTA = 'M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2.5h8.5A1.5 1.5 0 0 1 21 10v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z';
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
