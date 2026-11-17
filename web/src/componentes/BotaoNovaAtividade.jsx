import './BotaoNovaAtividade.css';

export function BotaoNovaAtividade({ rotulo = 'Nova atividade', aoCriar }) {
  return (
    <button type="button" className="botao-nova-atividade" aria-label={rotulo} onClick={aoCriar}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );
}
