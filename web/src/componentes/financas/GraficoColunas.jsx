import { useState } from 'react';
import { formatarValor, nomeMesCurto } from '../../dominio/financas.js';
import './GraficoColunas.css';

const DIAS_COM_RODAPE = [1, 5, 10, 15, 20, 25];

// itens = [{ chave, nome, total }]: dias de um mês (chave 'AAAA-MM-DD') ou os 12 meses de um ano.
// Rótulo "5/10" = coluna de uma semana (trimestre da receita).
function descrever(item) {
  if (item.chave.length === 10 && item.nome.includes('/')) return `Semana de ${Number(item.chave.slice(8))} de ${nomeMesCurto(item.chave.slice(0, 7))}.`;
  if (item.chave.length === 10 && Number.isNaN(Number(item.nome))) return `${item.nome}, ${Number(item.chave.slice(8))} de ${nomeMesCurto(item.chave.slice(0, 7))}.`;
  if (item.chave.length === 10) return `${Number(item.chave.slice(8))} de ${nomeMesCurto(item.chave.slice(0, 7))}.`;
  return item.nome;
}

export function GraficoColunas({ itens }) {
  const [selecionado, setSelecionado] = useState(null);
  const maior = Math.max(...itens.map((i) => i.total), 1);
  const escolhido = itens.find((i) => i.chave === selecionado);
  const mostrarRotulo = (item, indice) => {
    if (item.nome.includes('/')) return indice % 2 === 0; // semanas do trimestre: rótulos largos, um sim, um não
    return itens.length <= 13 || DIAS_COM_RODAPE.includes(Number(item.nome)) || indice === itens.length - 1;
  };

  return (
    <div className="grafico-colunas">
      <p role="status" className="grafico-colunas__leitura">
        {escolhido ? `${descrever(escolhido)}: ${formatarValor(escolhido.total)}` : 'Toque numa coluna para ver o valor.'}
      </p>
      <div className="grafico-colunas__area">
        {itens.map((item) => (
          <button
            key={item.chave}
            type="button"
            className="grafico-colunas__coluna"
            aria-pressed={item.chave === selecionado}
            aria-label={`${descrever(item)}: ${formatarValor(item.total)}`}
            onClick={() => setSelecionado(item.chave === selecionado ? null : item.chave)}
          >
            <span className="grafico-colunas__barra" style={{ height: `${(item.total / maior) * 100}%` }} />
          </button>
        ))}
      </div>
      <div className="grafico-colunas__rotulos" aria-hidden="true">
        {itens.map((item, i) => (
          <span key={item.chave} className="grafico-colunas__rotulo">{mostrarRotulo(item, i) ? item.nome : ''}</span>
        ))}
      </div>
    </div>
  );
}
