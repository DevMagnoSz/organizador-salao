import { useEffect, useState } from 'react';
import { formatarValor, hojeLocal, rotuloDia } from '../../dominio/financas.js';
import { formatarMinutos, somarDias } from '../../dominio/horarios.js';
import { pacoteValido, saldoDoPacote } from '../../dominio/pacotes.js';
import { formatarTelefone, resumoCliente } from '../../dominio/clientes.js';
import './TelaDetalheCliente.css';

const LIMITE_HISTORICO = 20;
const TEXTO_SITUACAO = { concluido: 'Concluído', cancelado: 'Cancelado', faltou: 'Faltou' };

// 'AAAA-MM-DD' → 'dd/mm/aaaa' (Intl, no fuso do aparelho)
const formatoData = new Intl.DateTimeFormat('pt-BR');
const dataBr = (dia) => { const [a, m, d] = dia.split('-').map(Number); return formatoData.format(new Date(a, m - 1, d)); };

function Agendamento({ agendamento, hoje, aoAbrir }) {
  const situacao = TEXTO_SITUACAO[agendamento.status];
  return (
    <button type="button" className="linha" onClick={() => aoAbrir(agendamento)}>
      <span className="linha__principal">
        {rotuloDia(agendamento.data, hoje)} · {formatarMinutos(agendamento.inicio_min)}
        <span className="linha__meta">{agendamento.itens.map((i) => i.nome).join(' + ')}</span>
      </span>
      {situacao && <span className="linha__valor">{situacao}</span>}
    </button>
  );
}

export function TelaDetalheCliente({ cliente, servicos, pacotes, vendas, agendamentos, agora, aoVoltar, aoEditar, aoVenderPacote, aoCancelarVenda, aoAbrirAgendamento, aoNovoAgendamento }) {
  const hoje = hojeLocal(agora);
  const resumo = resumoCliente(cliente.id, agendamentos, hoje);
  const visitas = resumo.historico.filter((a) => a.status === 'concluido').length;
  const [verTudo, setVerTudo] = useState(false);
  const historico = verTudo ? resumo.historico : resumo.historico.slice(0, LIMITE_HISTORICO);

  const digitos = cliente.telefone.replace(/\D/g, '');
  const [erro, setErro] = useState('');
  const pacotesVenda = pacotes.filter((p) => p.ativo !== false);
  const [pacoteId, setPacoteId] = useState(pacotesVenda[0]?.id ?? '');
  const [inicio, setInicio] = useState(hoje);
  const [vendendo, setVendendo] = useState(false);
  const [cancelandoId, setCancelandoId] = useState(null); // venda com "Cancelar pacote" aguardando segundo toque

  useEffect(() => {
    if (!cancelandoId) return undefined;
    const temporizador = setTimeout(() => setCancelandoId(null), 4000);
    return () => clearTimeout(temporizador);
  }, [cancelandoId]);

  async function vender() {
    const pacote = pacotesVenda.find((p) => p.id === pacoteId);
    if (!pacote) return setErro('Escolha um pacote.');
    if (!inicio) return setErro('Informe o início.');
    setErro('');
    setVendendo(true);
    try {
      await aoVenderPacote(pacote, cliente.id, inicio);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setVendendo(false);
    }
  }

  async function cancelar(venda) {
    if (cancelandoId !== venda.id) return setCancelandoId(venda.id);
    setErro('');
    try {
      await aoCancelarVenda(venda);
      setCancelandoId(null);
    } catch (falha) {
      setErro(falha.message);
      setCancelandoId(null);
    }
  }

  const nomeServico = (id) => servicos.find((s) => s.id === id)?.nome ?? 'serviço removido';
  const pacotesDaCliente = [...vendas].sort((a, b) => b.inicio.localeCompare(a.inicio));

  return (
    <main className="tela">
      <header className="tela__barra">
        <button type="button" className="botao-texto" onClick={aoVoltar}>‹ Clientes</button>
        <button type="button" className="botao-texto" onClick={aoEditar}>Editar</button>
      </header>

      <h1 className="detalhe-cliente__nome">{cliente.nome}</h1>
      {digitos && (
        <p className="detalhe-cliente__contato">
          <span className="numero">{formatarTelefone(cliente.telefone)}</span>
          <a href={`tel:${digitos}`}>Ligar</a>
          <a href={`https://wa.me/55${digitos}`} target="_blank" rel="noopener">WhatsApp</a>
        </p>
      )}
      {cliente.observacoes && <p className="detalhe-cliente__observacoes">{cliente.observacoes}</p>}

      <p className="detalhe-cliente__resumo numero">
        Total gasto {formatarValor(resumo.totalGasto)} · {visitas} {visitas === 1 ? 'visita' : 'visitas'} · {resumo.faltas} {resumo.faltas === 1 ? 'falta' : 'faltas'}
        {resumo.ultimaVisita && ` · última visita ${dataBr(resumo.ultimaVisita)}`}
      </p>

      <button type="button" className="botao-primario detalhe-cliente__agendar" onClick={aoNovoAgendamento}>Agendar horário</button>

      {erro && <p role="alert" className="erro">{erro}</p>}

      <h2 className="rotulo-grupo">Próximos horários</h2>
      {resumo.proximos.length === 0 ? (
        <p className="vazio">Nenhum horário marcado.</p>
      ) : (
        <div className="cartao-lista">
          {resumo.proximos.map((a) => <Agendamento key={a.id} agendamento={a} hoje={hoje} aoAbrir={aoAbrirAgendamento} />)}
        </div>
      )}

      <h2 className="rotulo-grupo">Histórico</h2>
      {resumo.historico.length === 0 ? (
        <p className="vazio">Nenhuma visita ainda.</p>
      ) : (
        <>
          <div className="cartao-lista">
            {historico.map((a) => <Agendamento key={a.id} agendamento={a} hoje={hoje} aoAbrir={aoAbrirAgendamento} />)}
          </div>
          {!verTudo && resumo.historico.length > LIMITE_HISTORICO && (
            <button type="button" className="botao-texto detalhe-cliente__ver-tudo" onClick={() => setVerTudo(true)}>Ver tudo</button>
          )}
        </>
      )}

      <h2 className="rotulo-grupo">Pacotes</h2>
      {pacotesDaCliente.length === 0 ? (
        <p className="vazio">Nenhum pacote vendido.</p>
      ) : (
        pacotesDaCliente.map((venda) => {
          const valido = pacoteValido(venda, hoje);
          const vencido = !venda.cancelado && venda.fim <= hoje;
          const situacao = venda.cancelado ? 'cancelado' : vencido ? 'vencido' : `válido até ${dataBr(somarDias(venda.fim, -1))}`;
          return (
            <div key={venda.id} className="cartao-lista detalhe-cliente__pacote">
              <div className="detalhe-cliente__pacote-topo">
                <span className="linha__principal">
                  {venda.nome}
                  <span className="linha__meta">{situacao}</span>
                </span>
              </div>
              {saldoDoPacote(venda, agendamentos).map((s) => (
                <div key={s.servico_id} className="linha">
                  <span className="linha__principal">{nomeServico(s.servico_id)}</span>
                  <span className="linha__valor numero">{s.restantes} de {s.quantidade} restantes</span>
                </div>
              ))}
              {valido && (
                <button type="button" className="linha detalhe-cliente__cancelar" onClick={() => cancelar(venda)}>
                  {cancelandoId === venda.id ? 'Toque de novo para cancelar' : 'Cancelar pacote'}
                </button>
              )}
            </div>
          );
        })
      )}

      <h2 className="rotulo-grupo">Vender pacote</h2>
      {pacotesVenda.length === 0 ? (
        <p className="vazio">Cadastre pacotes em Ajustes.</p>
      ) : (
        <div className="detalhe-cliente__vender">
          <div className="formulario__campo">
            <label htmlFor="campo-pacote">Pacote</label>
            <select id="campo-pacote" value={pacoteId} onChange={(e) => setPacoteId(e.target.value)}>
              {pacotesVenda.map((p) => (
                <option key={p.id} value={p.id}>{p.nome} · {formatarValor(p.preco_centavos)}</option>
              ))}
            </select>
          </div>
          <div className="formulario__campo">
            <label htmlFor="campo-inicio-pacote">Início</label>
            <input id="campo-inicio-pacote" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </div>
          <button type="button" className="botao-primario" disabled={vendendo} onClick={vender}>Vender</button>
        </div>
      )}
    </main>
  );
}
