import './Segmentos.css';

// Botões segmentados acessíveis (período da receita, Semana · Mês da agenda). opcoes = [{ id, nome }].
export function Segmentos({ rotulo, opcoes, valor, aoMudar }) {
  return (
    <div className="segmentos" role="radiogroup" aria-label={rotulo}
      style={{ gridTemplateColumns: `repeat(${opcoes.length}, 1fr)` }}>
      {opcoes.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === valor} onClick={() => aoMudar(o.id)}>
          {o.nome}
        </button>
      ))}
    </div>
  );
}
