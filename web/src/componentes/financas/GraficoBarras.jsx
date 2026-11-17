import { formatarValor } from '../../dominio/financas.js';
import './GraficoBarras.css';

// itens = [{ chave, nome, total }]; a barra é proporcional ao maior item, o % ao total.
export function GraficoBarras({ itens, total }) {
  const maior = Math.max(...itens.map((i) => i.total), 1);
  return (
    <ul className="grafico-barras">
      {itens.map((item) => (
        <li key={item.chave} className="grafico-barras__item">
          <span className="grafico-barras__nome">{item.nome}</span>
          <span className="grafico-barras__valor">
            {formatarValor(item.total)} · {Math.round((item.total / total) * 100)}%
          </span>
          <span className="grafico-barras__trilho" aria-hidden="true">
            <span className="grafico-barras__barra" style={{ width: `${(item.total / maior) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
