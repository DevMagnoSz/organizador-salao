import { Segmentos } from '../../componentes/financas/Segmentos.jsx';
import { useState } from 'react';
import { SEM_CATEGORIA, daCategoria, deslocarMes, formatarValor, hojeLocal, noPeriodo, nomeMes, nomeMesCurto, raizes, total } from '../../dominio/financas.js';
import { periodoFatura, progressoOrcamento, totalFatura, variacao } from '../../dominio/resumoFinancas.js';
import './TelaInicioFinancas.css';

const formatoDiaMes = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
const paraData = (texto) => {
  const [ano, mes, dia] = texto.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
};
const diaMes = (texto) => formatoDiaMes.format(paraData(texto)).replace(' de ', ' ').replace('.', '');
const DIAS_FECHAMENTO = Array.from({ length: 28 }, (_, i) => i + 1);

function CartaoCategoria({ nome, valor, orcamento = null, gasto = 0, aoAbrir }) {
  const progresso = orcamento ? progressoOrcamento(gasto, orcamento) : null;
  const textoOrcamento = orcamento ? `, orçamento de ${formatarValor(orcamento)}` : '';
  return (
    <button type="button" className="inicio-financas__secao" aria-label={`${nome}, ${valor}${textoOrcamento}`} onClick={aoAbrir}>
      <span className="inicio-financas__nome">{nome}</span>
      <span className="inicio-financas__valor">{valor}</span>
      {progresso && (
        <>
          <span className="inicio-financas__orcamento">de {formatarValor(orcamento)}</span>
          <span className="inicio-financas__barra" aria-hidden="true">
            <span className={`inicio-financas__barra-preench${progresso.passou ? ' inicio-financas__barra-preench--passou' : ''}`}
              style={{ width: `${progresso.fracao * 100}%` }} />
          </span>
        </>
      )}
    </button>
  );
}

function Fatura({ gastos, agora, diaFechamento, aoMudarFechamento }) {
  const periodo = diaFechamento ? periodoFatura(hojeLocal(agora), diaFechamento) : null;
  return (
    <section className="inicio-financas__fatura" aria-labelledby="titulo-fatura">
      <h2 id="titulo-fatura" className="inicio-financas__rotulo inicio-financas__fatura-titulo">Fatura do cartão</h2>
      <div className="inicio-financas__fatura-cartao">
        {periodo ? (
          <>
            <p className="inicio-financas__total">{formatarValor(totalFatura(gastos, periodo))}</p>
            <p className="inicio-financas__meta">{diaMes(periodo.de)} – {diaMes(periodo.ate)}</p>
          </>
        ) : (
          <p className="inicio-financas__meta">Escolha o dia de fechamento para ver a fatura atual.</p>
        )}
        <label className="inicio-financas__fechamento">
          <span>Fecha no dia</span>
          <select value={diaFechamento ?? ''} onChange={(e) => aoMudarFechamento(Number(e.target.value) || null)}>
            <option value="">—</option>
            {DIAS_FECHAMENTO.map((dia) => <option key={dia} value={dia}>{dia}</option>)}
          </select>
        </label>
      </div>
    </section>
  );
}

// Grade: Todos, um cartão por categoria e "Sem categoria" (só se houver gasto assim no mês).
export const VISOES_FINANCAS = [{ id: 'receita', nome: 'Receita' }, { id: 'gastos', nome: 'Gastos' }];

export function TelaInicioFinancas({
  gastos, categorias, carregado, erro, mes, agora, diaFechamento = null, aoMudarFechamento,
  fixosPendentes = [], aoLancarFixos, totalFixos = 0, quantidadeFixosAtivos = 0, aoAbrirFixos,
  aoMudarMes, aoAbrirCategoria, aoAbrirRelatorio, aoTentarDeNovo, aoVerReceita,
}) {
  const [enviandoFixos, setEnviandoFixos] = useState(false);
  const [erroFixos, setErroFixos] = useState('');

  if (!carregado && !erro) return null;

  const doMes = noPeriodo(gastos, mes);
  const semCategoria = daCategoria(doMes, SEM_CATEGORIA, categorias);
  const semNada = categorias.length === 0 && gastos.every((g) => g.deleted_at);
  const mesAnterior = deslocarMes(mes, -1);
  const nomeAnterior = nomeMes(mesAnterior).replace(/ de \d{4}$/, '').toLowerCase();
  const variacaoMes = variacao(total(doMes), total(noPeriodo(gastos, mesAnterior)));
  const textoVariacao = variacaoMes === null ? null
    : variacaoMes > 0 ? `▲ ${variacaoMes}% vs. ${nomeAnterior}`
      : variacaoMes < 0 ? `▼ ${Math.abs(variacaoMes)}% vs. ${nomeAnterior}`
        : `= vs. ${nomeAnterior}`;

  async function lancarFixos() {
    setEnviandoFixos(true);
    setErroFixos('');
    try {
      await aoLancarFixos();
    } catch (falha) {
      setErroFixos(falha.message);
    } finally {
      setEnviandoFixos(false);
    }
  }

  const quantidadeFixos = fixosPendentes.length;

  return (
    <div className="inicio-financas">
      <div className="inicio-financas__corpo">
        <h1 className="inicio-financas__titulo">Finanças</h1>
        <Segmentos rotulo="Mostrar" opcoes={VISOES_FINANCAS} valor="gastos" aoMudar={(v) => v === 'receita' && aoVerReceita()} />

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
                {textoVariacao && <p className="inicio-financas__variacao">{textoVariacao}</p>}
              </div>
              <button type="button" className="inicio-financas__relatorio" onClick={aoAbrirRelatorio}>Relatório</button>
            </div>

            {quantidadeFixos > 0 && (
              <>
                <button type="button" className="inicio-financas__fixos" disabled={enviandoFixos} onClick={lancarFixos}>
                  {`Lançar ${quantidadeFixos} ${quantidadeFixos === 1 ? 'gasto fixo' : 'gastos fixos'}`}
                </button>
                {erroFixos && <p role="alert" className="inicio-financas__alerta">{erroFixos}</p>}
              </>
            )}

            <div className="inicio-financas__grade">
              <CartaoCategoria nome="Todos" valor={formatarValor(total(doMes))} aoAbrir={() => aoAbrirCategoria('todos')} />
              {raizes(categorias).map((c) => {
                const doCartao = daCategoria(doMes, c.id, categorias);
                return (
                  <CartaoCategoria key={c.id} nome={c.nome} valor={formatarValor(total(doCartao))}
                    orcamento={c.orcamento_centavos} gasto={total(doCartao)} aoAbrir={() => aoAbrirCategoria(c.id)} />
                );
              })}
              {semCategoria.length > 0 && (
                <CartaoCategoria nome="Sem categoria" valor={formatarValor(total(semCategoria))}
                  aoAbrir={() => aoAbrirCategoria(SEM_CATEGORIA)} />
              )}
            </div>

            <button type="button" className="inicio-financas__cartao-fixos" onClick={aoAbrirFixos}>
              <span>
                <span className="inicio-financas__nome">Gastos fixos</span>
                <span className="inicio-financas__meta">
                  {quantidadeFixosAtivos > 0 ? `${quantidadeFixosAtivos} por mês · ${formatarValor(totalFixos)}` : 'Aluguel, assinaturas… lançados com um toque'}
                </span>
              </span>
              <span aria-hidden="true" className="inicio-financas__seta">›</span>
            </button>

            <Fatura gastos={gastos} agora={agora} diaFechamento={diaFechamento} aoMudarFechamento={aoMudarFechamento} />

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
