import { FORMAS_PAGAMENTO, formatarValor, nomeCategoria } from '../../dominio/financas.js';
import './LinhaGasto.css';

// raizAberta = categoria raiz aberta na lista (null em "Todos"): nela só a subcategoria aparece.
export function LinhaGasto({ gasto, categorias, raizAberta = null, aoAbrir }) {
  const categoria = nomeCategoria(gasto.categoria_id, categorias);
  const sub = categorias.find((c) => c.id === gasto.categoria_id);
  const origem = raizAberta ? (sub && sub.id !== raizAberta ? sub.nome : '') : categoria;
  const forma = FORMAS_PAGAMENTO.find((f) => f.id === gasto.forma_pagamento)?.nome ?? gasto.forma_pagamento;
  return (
    <li>
      <button type="button" className="linha-gasto" onClick={() => aoAbrir(gasto)}>
        <span className="linha-gasto__textos">
          <span className="linha-gasto__titulo">{gasto.descricao || categoria}</span>
          <span className="linha-gasto__secundario">{[origem, forma, gasto.parcelas ? `${gasto.parcela}/${gasto.parcelas}` : '', gasto.fixo_id ? 'Fixo' : ''].filter(Boolean).join(' · ')}</span>
        </span>
        <span className="linha-gasto__valor">{formatarValor(gasto.valor_centavos)}</span>
      </button>
    </li>
  );
}
