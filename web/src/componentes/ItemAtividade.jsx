import './ItemAtividade.css';

export function ItemAtividade({ atividade, meta, passada, aoEditar, aoAbrirOpcoes }) {
  const { titulo, cor } = atividade;
  return (
    <li className={`item-atividade${passada ? ' item-atividade--passada' : ''}`}>
      <span
        className="item-atividade__cor"
        style={{ background: `var(--cor-atividade-${cor ?? 'padrao'})` }}
        aria-hidden="true"
      />
      <button type="button" className="item-atividade__corpo" onClick={() => aoEditar(atividade)}>
        <span className="item-atividade__titulo">{titulo}</span>
        {meta && <span className="item-atividade__meta">{meta}</span>}
      </button>
      <button
        type="button"
        className="item-atividade__opcoes"
        aria-label={`Mais opções: ${titulo}`}
        onClick={() => aoAbrirOpcoes(atividade)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
    </li>
  );
}
