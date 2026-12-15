import { useState } from 'react';
import { useSalao } from './hooks/useSalao.js';
import { useAgora } from './hooks/useAgora.js';
import { useBackup } from './hooks/useBackup.js';
import { useAtualizacao } from './hooks/useAtualizacao.js';
import { useFinancas } from './hooks/useFinancas.js';
import { useArmazenamento } from './hooks/useArmazenamento.js';
import { hojeLocal } from './dominio/financas.js';
import { AvisoDesfazer } from './componentes/AvisoDesfazer.jsx';
import { AvisoAtualizacao } from './componentes/AvisoAtualizacao.jsx';
import { BarraAbas } from './componentes/BarraAbas.jsx';
import { BotaoNovo } from './componentes/BotaoNovo.jsx';
import { TelaErro } from './telas/TelaErro.jsx';
import { TelaHoje } from './telas/TelaHoje.jsx';
import { TelaAgenda } from './telas/TelaAgenda.jsx';
import { TelaFormularioAgendamento } from './telas/TelaFormularioAgendamento.jsx';
import { TelaDetalheAgendamento } from './telas/TelaDetalheAgendamento.jsx';
import { FluxoClientes } from './telas/clientes/FluxoClientes.jsx';
import { FluxoFinancas } from './telas/financas/FluxoFinancas.jsx';
import { TelaReceita } from './telas/financas/TelaReceita.jsx';
import { FluxoAjustes } from './telas/ajustes/FluxoAjustes.jsx';
import './App.css';

const MENSAGEM_STATUS = { concluido: 'Atendimento concluído', cancelado: 'Horário cancelado', faltou: 'Marcado como falta', agendado: 'Horário reaberto' };

// Só decide qual tela mostrar e liga as telas ao estado.
export default function App() {
  const salao = useSalao();
  const backup = useBackup();
  const atualizacao = useAtualizacao();
  const agora = useAgora();
  const [aba, setAba] = useState('hoje');
  const [telaAjustes, setTelaAjustes] = useState('inicio'); // tela em que Ajustes abre
  const [toqueAba, setToqueAba] = useState(0); // tocar na aba atual volta ao começo dela (como no iPhone)
  const [visaoFinancas, setVisaoFinancas] = useState('receita'); // Finanças abre na receita
  const [diaSelecionado, setDiaSelecionado] = useState(() => hojeLocal());
  // Formulário de agendamento: null = fechado; { agendamento (null = novo), inicial: { data, inicio_min, servico_id, cliente_id } }
  const [formulario, setFormulario] = useState(null);
  const [detalheId, setDetalheId] = useState(null); // atendimento aberto
  const [clienteAberto, setClienteAberto] = useState(null); // id da cliente aberta na aba Clientes
  const [desfazer, setDesfazer] = useState(null); // { mensagem, acao }
  const [erroDesfazer, setErroDesfazer] = useState('');
  const financas = useFinancas(aba === 'financas' && salao.situacao === 'pronto');
  const armazenamento = useArmazenamento(aba === 'ajustes');

  if (salao.situacao === 'carregando') return null;
  if (salao.situacao === 'erro') return <TelaErro mensagem={salao.erro} aoTentarDeNovo={salao.recarregar} />;

  const novoAgendamento = (inicial = {}) => setFormulario({ agendamento: null, inicial: { data: diaSelecionado, ...inicial } });
  const abrirAgendamento = (agendamento) => setDetalheId(agendamento.id);
  const abrirCliente = (id) => { setDetalheId(null); setClienteAberto(id); setAba('clientes'); };

  if (formulario) {
    return (
      <TelaFormularioAgendamento
        agendamento={formulario.agendamento}
        inicial={formulario.inicial}
        clientes={salao.clientes}
        servicos={salao.servicos}
        vendas={salao.vendas}
        dados={salao.dados}
        agora={agora}
        aoSalvar={async (agendamento) => {
          await salao.salvarAgendamento(agendamento);
          setFormulario(null);
          setDiaSelecionado(agendamento.data);
        }}
        aoCriarCliente={salao.salvarCliente}
        aoCancelar={() => setFormulario(null)}
      />
    );
  }

  const detalhe = detalheId && salao.agendamentos.find((a) => a.id === detalheId);
  if (detalhe) {
    return (
      <TelaDetalheAgendamento
        agendamento={detalhe}
        cliente={salao.clientePorId.get(detalhe.cliente_id)}
        agora={agora}
        aoVoltar={() => setDetalheId(null)}
        aoRemarcar={() => setFormulario({ agendamento: detalhe, inicial: {} })}
        aoMudarStatus={async (status) => {
          const anterior = detalhe.status;
          await salao.mudarStatus(detalhe, status);
          setDetalheId(null);
          setErroDesfazer('');
          setDesfazer({
            mensagem: MENSAGEM_STATUS[status],
            // Voltar para "agendado" confere o horário de novo: se já foi ocupado, avisa.
            acao: () => salao.mudarStatus({ ...detalhe, status }, anterior).catch((e) => setErroDesfazer(e.message)),
          });
        }}
        aoAbrirCliente={() => abrirCliente(detalhe.cliente_id)}
      />
    );
  }

  return (
    <div className="casca">
      {salao.erro && <p role="alert" className="aviso">{salao.erro}</p>}
      {erroDesfazer && <p role="alert" className="aviso">{erroDesfazer}</p>}
      {atualizacao.disponivel && <AvisoAtualizacao aoAtualizar={atualizacao.atualizar} />}
      <div className="casca__tela" key={toqueAba}>
        {aba === 'hoje' && (
          <TelaHoje
            dados={salao.dados}
            servicos={salao.servicos}
            clientePorId={salao.clientePorId}
            agora={agora}
            aoNovoAgendamento={novoAgendamento}
            aoAbrirAgendamento={abrirAgendamento}
            aoCadastrarServicos={() => { setTelaAjustes('formServico'); setAba('ajustes'); }}
          />
        )}
        {aba === 'agenda' && (
          <TelaAgenda
            dados={salao.dados}
            servicos={salao.servicos}
            clientePorId={salao.clientePorId}
            agora={agora}
            diaSelecionado={diaSelecionado}
            aoSelecionarDia={setDiaSelecionado}
            aoNovoAgendamento={novoAgendamento}
            aoAbrirAgendamento={abrirAgendamento}
          />
        )}
        {aba === 'clientes' && (
          <FluxoClientes
            clientes={salao.clientes}
            servicos={salao.servicos}
            pacotes={salao.pacotes}
            vendas={salao.vendas}
            agendamentos={salao.agendamentos}
            agora={agora}
            clienteAberto={clienteAberto}
            aoAbrirCliente={setClienteAberto}
            aoSalvarCliente={salao.salvarCliente}
            aoExcluirCliente={salao.excluirCliente}
            aoVenderPacote={salao.venderPacote}
            aoCancelarVenda={salao.cancelarVenda}
            aoAbrirAgendamento={abrirAgendamento}
            aoNovoAgendamento={(clienteId) => novoAgendamento({ cliente_id: clienteId, data: hojeLocal(agora) })}
          />
        )}
        {aba === 'financas' && visaoFinancas === 'receita' && (
          <TelaReceita
            agendamentos={salao.agendamentos}
            vendas={salao.vendas}
            clientePorId={salao.clientePorId}
            agora={agora}
            aoVerGastos={() => setVisaoFinancas('gastos')}
          />
        )}
        {aba === 'financas' && visaoFinancas === 'gastos' && (
          <FluxoFinancas
            aoVerReceita={() => setVisaoFinancas('receita')}
            gastos={financas.gastos}
            categorias={financas.categorias}
            carregado={financas.carregado}
            erro={financas.erro}
            agora={agora}
            aoSalvar={financas.salvar}
            aoExcluir={financas.excluir}
            aoSalvarVarios={financas.salvarVarios}
            aoExcluirParcelas={financas.excluirParcelas}
            aoRestaurar={financas.restaurar}
            diaFechamento={financas.diaFechamento}
            aoMudarFechamento={financas.mudarFechamento}
            aoSalvarCategoria={financas.salvarCategoria}
            aoApagarCategoria={financas.apagarCategoria}
            aoTentarDeNovo={financas.recarregar}
          />
        )}
        {aba === 'ajustes' && (
          <FluxoAjustes
            telaInicial={telaAjustes}
            backup={backup}
            armazenamento={armazenamento}
            servicos={salao.servicos}
            pacotes={salao.pacotes}
            expediente={salao.expediente}
            folgas={salao.folgas}
            bloqueios={salao.bloqueios}
            agendamentos={salao.agendamentos}
            agora={agora}
            aoSalvarServico={salao.salvarServico}
            aoExcluirServico={salao.excluirServico}
            aoSalvarPacote={salao.salvarPacote}
            aoExcluirPacote={salao.excluirPacote}
            aoSalvarExpediente={salao.salvarExpediente}
            aoSalvarFolgas={salao.salvarFolgas}
            aoApagarFolga={salao.apagarFolga}
            aoSalvarBloqueio={salao.salvarBloqueio}
            aoApagarBloqueio={salao.apagarBloqueio}
          />
        )}
        {(aba === 'hoje' || aba === 'agenda') && (
          <BotaoNovo
            rotulo="Novo agendamento"
            aoCriar={() => novoAgendamento(aba === 'hoje' ? { data: hojeLocal(agora) } : {})}
          />
        )}
      </div>
      <BarraAbas abaAtual={aba} aoMudarAba={(nova) => { if (nova !== 'clientes') setClienteAberto(null); setTelaAjustes('inicio'); if (nova === aba) setToqueAba((n) => n + 1); setAba(nova); }} />
      {desfazer && <AvisoDesfazer mensagem={desfazer.mensagem} aoDesfazer={desfazer.acao} aoFechar={() => setDesfazer(null)} />}
    </div>
  );
}
