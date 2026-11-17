import { SEM_CATEGORIA, daCategoria, deslocarMes, formatarValor, noPeriodo, nomeMes, raizes, total } from '../../dominio/financas.js';
import './TelaInicioFinancas.css';

function CartaoCategoria({ nome, valor, aoAbrir }) {
  return (
    <button type="button" className="inicio-financas__secao" aria-label={`${nome}, ${valor}`} onClick={aoAbrir}>
      <span className="inicio-financas__nome">{nome}</span>
      <span className="inicio-financas__valor">{valor}</span>
    </button>
  );
}

// Grade: Todos, um cartão por categoria e "Sem categoria" (só se houver gasto assim no mês).
export function TelaInicioFinancas({
  gastos, categorias, carregado, erro, mes,
  aoMudarMes, aoAbrirCategoria, aoAbrirRelatorio, aoTentarDeNovo,
}) {
  if (!carregado && !erro) return null;

  const doMes = noPeriodo(gastos, mes);
  const semCategoria = daCategoria(doMes, SEM_CATEGORIA, categorias);
  const semNada = categorias.length === 0 && gastos.every((g) => g.deleted_at);

  return (
    <div className="inicio-financas">
      <div className="inicio-financas__corpo">
        <h1 className="inicio-financas__titulo">Finanças</h1>

        {erro ? (
          <div className="inicio-financas__erro">
            <p role="alert">{erro}</p>
            <button type="button" onClick={aoTentarDeNovo}>Tentar de novo</button>
          </div>
        ) : (
          <>
            <div className="inicio-financas__mes">
              <button type="button" aria-label="Mês anterior" onClick={() => aoMudarMes(deslocarMes(mes, -1))}>‹</button>
              <span>{nomeMes(mes)}</span>
              <button type="button" aria-label="Próximo mês" onClick={() => aoMudarMes(deslocarMes(mes, 1))}>›</button>
            </div>

            <div className="inicio-financas__resumo">
              <div>
                <p className="inicio-financas__rotulo">Gasto no mês</p>
                <p className="inicio-financas__total">{formatarValor(total(doMes))}</p>
              </div>
              <button type="button" className="inicio-financas__relatorio" onClick={aoAbrirRelatorio}>Relatório</button>
            </div>

            <div className="inicio-financas__grade">
              <CartaoCategoria nome="Todos" valor={formatarValor(total(doMes))} aoAbrir={() => aoAbrirCategoria('todos')} />
              {raizes(categorias).map((c) => (
                <CartaoCategoria key={c.id} nome={c.nome} valor={formatarValor(total(daCategoria(doMes, c.id, categorias)))}
                  aoAbrir={() => aoAbrirCategoria(c.id)} />
              ))}
              {semCategoria.length > 0 && (
                <CartaoCategoria nome="Sem categoria" valor={formatarValor(total(semCategoria))}
                  aoAbrir={() => aoAbrirCategoria(SEM_CATEGORIA)} />
              )}
            </div>

            {semNada && (
              <p className="inicio-financas__vazio">
                Nenhum gasto ainda. Toque em + para registrar ou crie categorias no botão à esquerda.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
