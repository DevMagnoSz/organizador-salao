import { FORMAS_PAGAMENTO, SEM_CATEGORIA, formatarValor, raizDe, raizes, total } from '../../dominio/financas.js';
import { listarFixos } from '../../dominio/fixos.js';
import './TelaListaGastos.css';
import './TelaFixos.css';

// Gastos fixos agrupados por categoria. Tocar edita o último lançamento (modelo dos próximos meses); × para de repetir.
export function TelaFixos({ gastos, categorias, aoAbrirGasto, aoRemover, aoVoltar }) {
  const fixos = listarFixos(gastos);
  const grupos = [...raizes(categorias), { id: SEM_CATEGORIA, nome: 'Sem categoria' }]
    .map((raiz) => ({ raiz, itens: fixos.filter((g) => (raizDe(g.categoria_id, categorias) ?? SEM_CATEGORIA) === raiz.id) }))
    .filter((grupo) => grupo.itens.length > 0);

  return (
    <div className="lista-gastos">
      <header className="lista-gastos__barra">
        <button type="button" className="lista-gastos__voltar" onClick={aoVoltar} aria-label="Voltar para Finanças">
          <span aria-hidden="true">‹ </span>Finanças
        </button>
      </header>
      <div className="lista-gastos__corpo">
        <h1 className="lista-gastos__titulo">Gastos fixos</h1>
        <p className="lista-gastos__subtitulo">
          {formatarValor(total(fixos))} por mês · {fixos.length} {fixos.length === 1 ? 'fixo' : 'fixos'}
        </p>

        {fixos.length === 0 ? (
          <p className="lista-gastos__vazio">Nenhum gasto fixo. Toque em + para adicionar aluguel, assinaturas, academia…</p>
        ) : (
          grupos.map(({ raiz, itens }) => (
            <section key={raiz.id}>
              <h2 className="lista-gastos__rotulo">
                <span>{raiz.nome}</span>
                <span className="lista-gastos__valor">{formatarValor(total(itens))}</span>
              </h2>
              <ul className="lista-gastos__cartao">
                {itens.map((g) => {
                  const categoria = categorias.find((c) => c.id === g.categoria_id);
                  const sub = categoria?.pai_id ? categoria.nome : '';
                  const forma = FORMAS_PAGAMENTO.find((f) => f.id === g.forma_pagamento)?.nome ?? '';
                  const titulo = g.descricao || categoria?.nome || 'Sem categoria';
                  return (
                    <li key={g.fixo_id} className="fixos__linha">
                      <button type="button" className="fixos__abrir" onClick={() => aoAbrirGasto(g)}>
                        <span className="fixos__dia" aria-label={`Dia ${Number(g.data.slice(8))}`}>{Number(g.data.slice(8))}</span>
                        <span className="fixos__textos">
                          <span className="fixos__titulo">{titulo}</span>
                          <span className="fixos__secundario">{[sub, forma].filter(Boolean).join(' · ')}</span>
                        </span>
                        <span className="lista-gastos__valor fixos__valor">{formatarValor(g.valor_centavos)}</span>
                      </button>
                      <button type="button" className="fixos__remover" aria-label={`Remover ${titulo} dos fixos`} onClick={() => aoRemover(g)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                          <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
