import { useState } from 'react';
import { Segmentos } from '../../componentes/financas/Segmentos.jsx';
import { GraficoBarras } from '../../componentes/financas/GraficoBarras.jsx';
import { GraficoColunas } from '../../componentes/financas/GraficoColunas.jsx';
import { GraficoPizza } from '../../componentes/financas/GraficoPizza.jsx';
import { formatarValor, hojeLocal } from '../../dominio/financas.js';
import { PERIODOS, deslocarPeriodo, fatias, periodoDe, periodoDeComparacao, resumoReceita } from '../../dominio/receita.js';
import { variacao } from '../../dominio/resumoFinancas.js';
import { VISOES_FINANCAS } from './TelaInicioFinancas.jsx';
import './TelaReceita.css';

const percentual = (parte, total) => Math.round((parte / total) * 100);

function Cartao({ titulo, children }) {
  return (
    <section className="receita__cartao">
      <h2 className="rotulo-grupo">{titulo}</h2>
      {children}
    </section>
  );
}

// Painel da receita dos atendimentos concluídos, por período.
export function TelaReceita({ agendamentos, vendas, clientePorId, agora, aoVerGastos }) {
  const hoje = hojeLocal(agora);
  const [periodo, setPeriodo] = useState(() => periodoDe('mes', hoje));

  function mudarTipo(tipo) {
    const contemHoje = periodo.inicio <= hoje && hoje < periodo.fim;
    setPeriodo(periodoDe(tipo, contemHoje ? hoje : periodo.inicio));
  }

  const resumo = resumoReceita(agendamentos, vendas, periodo);
  const comparacao = periodoDeComparacao(periodo, hoje);
  const anterior = resumoReceita(agendamentos, vendas, comparacao.periodo);
  const contra = comparacao.parcial ? 'mesmo ponto do período anterior' : 'período anterior';
  const variacaoPeriodo = variacao(resumo.total, anterior.total);
  const textoVariacao = variacaoPeriodo === null ? null
    : variacaoPeriodo > 0 ? `▲ ${variacaoPeriodo}% vs. ${contra}`
      : variacaoPeriodo < 0 ? `▼ ${Math.abs(variacaoPeriodo)}% vs. ${contra}`
        : `= vs. ${contra}`;
  const vazio = resumo.total === 0 && resumo.atendimentos === 0;
  const nomeCliente = (item) => ({ ...item, nome: clientePorId.get(item.chave)?.nome ?? 'Cliente apagada' });
  const servicos = fatias(resumo.porServico.filter((s) => s.total > 0));
  const diasDaSemana = resumo.porDiaSemana.filter((d) => d.total > 0);

  return (
    <div className="tela receita">
      <h1 className="tela__titulo">Finanças</h1>
      <Segmentos rotulo="Mostrar" opcoes={VISOES_FINANCAS} valor="receita" aoMudar={(v) => v === 'gastos' && aoVerGastos()} />
      <div className="receita__periodo">
        <Segmentos rotulo="Período" opcoes={PERIODOS} valor={periodo.tipo} aoMudar={mudarTipo} />
        <div className="receita__navegacao">
          <button type="button" aria-label="Período anterior" onClick={() => setPeriodo(deslocarPeriodo(periodo, -1))}>‹</button>
          <span>{periodo.nome}</span>
          <button type="button" aria-label="Próximo período" onClick={() => setPeriodo(deslocarPeriodo(periodo, 1))}>›</button>
        </div>
      </div>

      <Cartao titulo="Receita do período">
        <p className="receita__total">{formatarValor(resumo.total)}</p>
        {textoVariacao && <p className="receita__variacao">{textoVariacao}</p>}
      </Cartao>

      <section className="receita__cartao receita__numeros" aria-label="Resumo do período">
        <div>
          <h2 className="rotulo-grupo">Atendimentos</h2>
          <p className="receita__numero">{resumo.atendimentos}</p>
        </div>
        <div>
          <h2 className="rotulo-grupo">Ticket médio</h2>
          <p className="receita__numero">{formatarValor(resumo.ticketMedio)}</p>
        </div>
        <div>
          <h2 className="rotulo-grupo">Faltas</h2>
          <p className="receita__numero">{resumo.taxaFaltas}%</p>
          <p className="receita__detalhe">{resumo.faltas} {resumo.faltas === 1 ? 'falta' : 'faltas'}</p>
        </div>
      </section>

      {vazio ? (
        <p className="vazio">Nenhum atendimento concluído neste período — os valores entram quando você conclui um horário.</p>
      ) : (
        <>
          <Cartao titulo="Evolução">
            <GraficoColunas key={periodo.tipo + periodo.inicio} itens={resumo.porTempo} />
          </Cartao>

          {servicos.length > 0 && (
            <Cartao titulo="Por serviço">
              <GraficoPizza key={periodo.tipo + periodo.inicio} itens={servicos} total={resumo.total} rotulo="Total" />
            </Cartao>
          )}

          {resumo.dePacote > 0 && (
            <Cartao titulo="Avulso × pacote">
              <div className="receita__divisao" aria-hidden="true">
                <span className="receita__divisao-parte receita__divisao-parte--avulso" style={{ flexGrow: resumo.avulso }} />
                <span className="receita__divisao-parte receita__divisao-parte--pacote" style={{ flexGrow: resumo.dePacote }} />
              </div>
              <ul className="receita__legenda">
                {[['avulso', 'Avulso', resumo.avulso], ['pacote', 'Pacote', resumo.dePacote]].map(([id, nome, valor]) => (
                  <li key={id}>
                    <span className={`receita__cor receita__cor--${id}`} aria-hidden="true" />
                    <span className="receita__legenda-nome">{nome}</span>
                    <span className="receita__legenda-valor">{formatarValor(valor)} · {percentual(valor, resumo.total)}%</span>
                  </li>
                ))}
              </ul>
            </Cartao>
          )}

          {resumo.porCliente.some((c) => c.total > 0) && (
            <Cartao titulo="Clientes que mais renderam">
              <GraficoBarras itens={resumo.porCliente.filter((c) => c.total > 0).slice(0, 5).map(nomeCliente)} total={resumo.total} />
            </Cartao>
          )}

          {diasDaSemana.length > 0 && (
            <Cartao titulo="Dias da semana">
              <GraficoBarras itens={diasDaSemana} total={resumo.total} />
            </Cartao>
          )}
        </>
      )}
    </div>
  );
}
