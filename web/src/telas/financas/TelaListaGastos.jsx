import {
  agrupar, daCategoria, formatarValor, hojeLocal, noPeriodo, nomeMes,
  porDia, rotuloDia, subcategoriasDe, total,
} from '../../dominio/financas.js';
import { LinhaGasto } from '../../componentes/financas/LinhaGasto.jsx';
import './TelaListaGastos.css';

// categoriaAberta = id de raiz | SEM_CATEGORIA | 'todos'. "Editar" só aparece para categoria real.
export function TelaListaGastos({ categoriaAberta, categorias, gastos, mes, agora, aoAbrirGasto, aoVoltar, aoEditarCategoria }) {
  const todos = categoriaAberta === 'todos';
  const real = categorias.find((c) => c.id === categoriaAberta);
  const nome = todos ? 'Todos' : real ? real.nome : 'Sem categoria';
  const doMes = noPeriodo(gastos, mes);
  const itens = todos ? doMes : daCategoria(doMes, categoriaAberta, categorias);
  const temSub = real && subcategoriasDe(real.id, categorias).length > 0;
  const subtotais = temSub ? agrupar(itens, 'subcategoria', categorias, mes).filter((s) => s.total > 0) : [];
  const hoje = hojeLocal(agora);

  return (
    <div className="lista-gastos">
      <header className="lista-gastos__barra">
        <button type="button" className="lista-gastos__voltar" onClick={aoVoltar} aria-label="Voltar para Finanças">
          <span aria-hidden="true">‹ </span>Finanças
        </button>
        {real && <button type="button" className="lista-gastos__voltar" onClick={aoEditarCategoria}>Editar</button>}
      </header>
      <div className="lista-gastos__corpo">
        <h1 className="lista-gastos__titulo">{nome}</h1>
        <p className="lista-gastos__subtitulo">{nomeMes(mes)} · {formatarValor(total(itens))}</p>

        {subtotais.length > 0 && (
          <section>
            <h2 className="lista-gastos__rotulo">Por subcategoria</h2>
            <ul className="lista-gastos__cartao">
              {subtotais.map((s) => (
                <li key={s.chave} className="lista-gastos__subtotal">
                  <span>{s.chave === categoriaAberta ? `${nome} (geral)` : categorias.find((c) => c.id === s.chave)?.nome ?? s.nome}</span>
                  <span className="lista-gastos__valor">{formatarValor(s.total)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {itens.length === 0 ? (
          <p className="lista-gastos__vazio">Nenhum gasto neste mês.</p>
        ) : (
          porDia(itens).map((dia) => (
            <section key={dia.data}>
              <h2 className="lista-gastos__rotulo lista-gastos__dia">
                <span>{rotuloDia(dia.data, hoje)}</span>
                <span className="lista-gastos__valor">{formatarValor(dia.total)}</span>
              </h2>
              <ul className="lista-gastos__cartao">
                {dia.gastos.map((g) => (
                  <LinhaGasto key={g.id} gasto={g} categorias={categorias}
                    raizAberta={real ? real.id : null} aoAbrir={aoAbrirGasto} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
