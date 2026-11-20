import { useState } from 'react';
import { agrupar, daCategoria, deslocarMes, formatarValor, noPeriodo, nomeMes, raizes, total } from '../../dominio/financas.js';
import { gerarCsv } from '../../dominio/csv.js';
import { compartilharArquivo } from '../../servicos/compartilharArquivo.js';
import { GraficoBarras } from '../../componentes/financas/GraficoBarras.jsx';
import { GraficoColunas } from '../../componentes/financas/GraficoColunas.jsx';
import { Segmentos } from '../../componentes/financas/Segmentos.jsx';
import './TelaRelatorio.css';

const PERIODOS = [{ id: 'mes', nome: 'Mês' }, { id: 'ano', nome: 'Ano' }];

// mesInicial = 'AAAA-MM' aberto no início; o período Ano parte do ano dele.
export function TelaRelatorio({ gastos, categorias, mesInicial, aoVoltar }) {
  const [tipo, setTipo] = useState('mes');
  const [mes, setMes] = useState(mesInicial);
  const [por, setPor] = useState('categoria');
  const [filtro, setFiltro] = useState('');
  const [erro, setErro] = useState('');

  const periodo = tipo === 'mes' ? mes : mes.slice(0, 4);
  const doPeriodo = noPeriodo(gastos, periodo);
  const itensDoFiltro = filtro ? daCategoria(doPeriodo, filtro, categorias) : doPeriodo;
  const itens = agrupar(itensDoFiltro, por, categorias, periodo);
  const totalPeriodo = total(itensDoFiltro);
  const passo = tipo === 'mes' ? 1 : 12;
  async function exportar() {
    setErro('');
    const arquivo = new File([gerarCsv(itensDoFiltro, categorias)], `gastos-${periodo}.csv`, { type: 'text/csv' });
    try {
      await compartilharArquivo(arquivo);
    } catch (e) {
      setErro(e.message || 'Não foi possível exportar.');
    }
  }
  const opcoesAgrupar = [
    ['categoria', 'Categoria'], ['subcategoria', 'Subcategoria'], ['forma', 'Pagamento'],
    ['tempo', tipo === 'mes' ? 'Por dia' : 'Por mês'],
  ];

  return (
    <div className="relatorio">
      <header className="relatorio__barra">
        <button type="button" className="relatorio__voltar" onClick={aoVoltar} aria-label="Voltar para Finanças">
          <span aria-hidden="true">‹ </span>Finanças
        </button>
      </header>
      <div className="relatorio__corpo">
        <h1 className="relatorio__titulo">Relatório</h1>

        <Segmentos rotulo="Período" opcoes={PERIODOS} valor={tipo} aoMudar={setTipo} />

        <div className="relatorio__periodo">
          <button type="button" aria-label="Período anterior" onClick={() => setMes(deslocarMes(mes, -passo))}>‹</button>
          <span>{tipo === 'mes' ? nomeMes(mes) : mes.slice(0, 4)}</span>
          <button type="button" aria-label="Próximo período" onClick={() => setMes(deslocarMes(mes, passo))}>›</button>
        </div>

        <div className="relatorio__campos">
          <div className="relatorio__campo">
            <label htmlFor="relatorio-agrupar">Agrupar por</label>
            <select id="relatorio-agrupar" value={por} onChange={(e) => setPor(e.target.value)}>
              {opcoesAgrupar.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
            </select>
          </div>
          <div className="relatorio__campo">
            <label htmlFor="relatorio-categoria">Categoria</label>
            <select id="relatorio-categoria" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="">Todas</option>
              {raizes(categorias).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
        </div>

        {itensDoFiltro.length === 0 ? (
          <p className="relatorio__vazio">Nenhum gasto neste período.</p>
        ) : (
          <>
            <p className="relatorio__total">{formatarValor(totalPeriodo)}</p>
            <p className="relatorio__quantidade">
              {itensDoFiltro.length} {itensDoFiltro.length === 1 ? 'gasto' : 'gastos'}
            </p>
            {por === 'tempo'
              ? <GraficoColunas key={periodo} itens={itens} />
              : <GraficoBarras itens={itens} total={totalPeriodo} />}
          </>
        )}

        <button type="button" className="relatorio__exportar" onClick={exportar} disabled={itensDoFiltro.length === 0}>
          Exportar CSV
        </button>
        {erro && <p role="alert" className="relatorio__erro">{erro}</p>}
      </div>
    </div>
  );
}
