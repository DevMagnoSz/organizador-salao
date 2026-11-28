import { useState } from 'react';
import { useAtividades } from './hooks/useAtividades.js';
import { useAgora } from './hooks/useAgora.js';
import { useSenhas } from './hooks/useSenhas.js';
import { useBackup } from './hooks/useBackup.js';
import { useAtualizacao } from './hooks/useAtualizacao.js';
import { useFinancas } from './hooks/useFinancas.js';
import { useBloqueioSenhas } from './hooks/useBloqueioSenhas.js';
import { useArmazenamento } from './hooks/useArmazenamento.js';
import { AvisoDesfazer } from './componentes/AvisoDesfazer.jsx';
import { pularOcorrencia, separarOcorrencia } from './dominio/recorrencia.js';
import { gerarIcs } from './dominio/ics.js';
import { parcelar } from './dominio/parcelas.js';
import { compartilharArquivo } from './servicos/compartilharArquivo.js';
import { TelaBusca } from './telas/TelaBusca.jsx';
import { TelaFormularioGasto } from './telas/financas/TelaFormularioGasto.jsx';
import { BarraAbas } from './componentes/BarraAbas.jsx';
import { BotaoNovaAtividade } from './componentes/BotaoNovaAtividade.jsx';
import { MenuAcoesAtividade } from './componentes/MenuAcoesAtividade.jsx';
import { Recepcao } from './componentes/Recepcao.jsx';
import { AvisoAtualizacao } from './componentes/AvisoAtualizacao.jsx';
import { podeMoverParaAmanha, moverParaAmanha, moverParaDia, duplicar } from './dominio/acoesAtividade.js';
import { TelaErro } from './telas/TelaErro.jsx';
import { TelaHoje } from './telas/TelaHoje.jsx';
import { TelaMes } from './telas/TelaMes.jsx';
import { TelaAjustes } from './telas/TelaAjustes.jsx';
import { FluxoFinancas } from './telas/financas/FluxoFinancas.jsx';
import { FluxoSenhas } from './telas/senhas/FluxoSenhas.jsx';
import { TelaBloqueioSenhas } from './telas/senhas/TelaBloqueioSenhas.jsx';
import { TelaFormularioAtividade } from './telas/TelaFormularioAtividade.jsx';
import './App.css';

// Só decide qual tela mostrar e liga as telas ao estado.
export default function App() {
  const estado = useAtividades();
  const backup = useBackup();
  const atualizacao = useAtualizacao();
  const agora = useAgora();
  const [aba, setAba] = useState('hoje');
  const [diaSelecionado, setDiaSelecionado] = useState(() => new Date());
  const [formulario, setFormulario] = useState(null); // null = fechado; { atividade, dataInicial, modelo, serie }
  const [recepcao, setRecepcao] = useState(true); // cumprimento uma vez a cada abertura do app
  const [menu, setMenu] = useState(null); // atividade com o menu "…" aberto
  const [busca, setBusca] = useState(false);
  const [gastoAberto, setGastoAberto] = useState(null); // formulário de gasto aberto pela Busca: { gasto, modelo }
  const [desfazer, setDesfazer] = useState(null); // { mensagem, acao } da última exclusão
  const financas = useFinancas((aba === 'financas' || busca) && estado.situacao === 'pronto');
  const armazenamento = useArmazenamento(aba === 'ajustes');
  const bloqueio = useBloqueioSenhas();
  const senhas = useSenhas(aba === 'senhas' && bloqueio.desbloqueado && estado.situacao === 'pronto');

  if (estado.situacao === 'carregando') return null;
  if (estado.situacao === 'erro') {
    return <TelaErro mensagem={estado.mensagemErro} aoTentarDeNovo={estado.recarregar} />;
  }

  // Ocorrências de uma série têm o id dela: editar, pular e exportar valem para o registro original.
  const serieDe = (a) => estado.atividades.find((x) => x.id === a.id) ?? a;
  const excluirAtividade = async (id) => {
    const original = estado.atividades.find((x) => x.id === id);
    await estado.excluir(id);
    if (original) setDesfazer({ mensagem: 'Atividade excluída', acao: () => estado.salvar({ ...original, deleted_at: null }) });
  };
  const excluirGasto = async (gasto) => {
    const excluidos = gasto.parcelas_id ? await financas.excluirParcelas(gasto.parcelas_id) : (await financas.excluir(gasto.id), [gasto]);
    setDesfazer({
      mensagem: excluidos.length > 1 ? `${excluidos.length} parcelas excluídas` : 'Gasto excluído',
      acao: () => financas.restaurar(excluidos),
    });
  };
  const avisoDesfazer = desfazer && (
    <AvisoDesfazer mensagem={desfazer.mensagem} aoDesfazer={desfazer.acao} aoFechar={() => setDesfazer(null)} />
  );

  if (formulario) {
    // "Editar só este dia": `serie` já pula o dia; grava a avulsa primeiro (se a 2ª gravação falhar, sobra um
    // dia repetido na tela, nada se perde).
    const { serie } = formulario;
    return (
      <TelaFormularioAtividade
        atividades={serie ? estado.atividades.map((a) => (a.id === serie.id ? serie : a)) : estado.atividades}
        atividade={formulario.atividade}
        dataInicial={formulario.dataInicial}
        modelo={formulario.modelo}
        soEsteDia={!!serie}
        agora={agora}
        aoSalvar={async (atividade) => {
          await estado.salvar(atividade);
          if (serie) await estado.salvar(serie);
          setFormulario(null);
        }}
        aoExcluir={async (id) => { await excluirAtividade(id); setFormulario(null); }}
        aoCancelar={() => setFormulario(null)}
      />
    );
  }

  if (gastoAberto) {
    const fechar = () => setGastoAberto(null);
    return (
      <TelaFormularioGasto
        key={gastoAberto.gasto?.id ?? 'novo'}
        gasto={gastoAberto.gasto}
        modelo={gastoAberto.modelo}
        categorias={financas.categorias}
        gastos={financas.gastos}
        agora={agora}
        aoSalvar={async (gasto) => { await financas.salvar(gasto); fechar(); }}
        aoSalvarParcelado={async (gasto, n) => { await financas.salvarVarios(parcelar(gasto, n)); fechar(); }}
        aoDuplicar={(gasto) => setGastoAberto({ gasto: null, modelo: gasto })}
        aoExcluir={async () => { await excluirGasto(gastoAberto.gasto); fechar(); }}
        aoCancelar={fechar}
      />
    );
  }

  if (busca) {
    return (
      <>
        <TelaBusca
          atividades={estado.atividades}
          gastos={financas.gastos}
          categorias={financas.categorias}
          aoAbrirAtividade={(a) => setFormulario({ atividade: serieDe(a) })}
          aoAbrirGasto={(gasto) => setGastoAberto({ gasto, modelo: null })}
          aoVoltar={() => setBusca(false)}
        />
        {avisoDesfazer}
      </>
    );
  }

  const editar = (atividade) => setFormulario({ atividade: serieDe(atividade) });
  const fecharMenu = () => setMenu(null);
  const fecharRecepcao = () => setRecepcao(false);
  const criar = () => setFormulario({ atividade: null, dataInicial: aba === 'mes' ? diaSelecionado : agora });

  return (
    <div className="casca">
      {estado.aviso && <p role="alert" className="aviso">{estado.aviso}</p>}
      {atualizacao.disponivel && <AvisoAtualizacao aoAtualizar={atualizacao.atualizar} />}
      <div className="casca__tela">
        {aba === 'hoje' && (
          <TelaHoje
            atividades={estado.atividades}
            agora={agora}
            aoEditar={editar}
            aoAbrirOpcoes={setMenu}
            aoBuscar={() => setBusca(true)}
          />
        )}
        {aba === 'mes' && (
          <TelaMes
            atividades={estado.atividades}
            agora={agora}
            diaSelecionado={diaSelecionado}
            aoSelecionarDia={setDiaSelecionado}
            aoEditar={editar}
            aoAbrirOpcoes={setMenu}
            aoBuscar={() => setBusca(true)}
          />
        )}
        {aba === 'financas' && (
          <FluxoFinancas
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
        {aba === 'senhas' && !bloqueio.desbloqueado && (
          <TelaBloqueioSenhas
            configurado={bloqueio.configurado}
            faceIdAtivo={bloqueio.faceIdAtivo}
            aoCriar={bloqueio.criarCodigo}
            aoEntrar={bloqueio.entrarComCodigo}
            aoUsarFaceId={bloqueio.entrarComFaceId}
          />
        )}
        {aba === 'senhas' && bloqueio.desbloqueado && (
          <FluxoSenhas
            credenciais={senhas.credenciais}
            grupos={senhas.grupos}
            problemas={senhas.problemas}
            carregado={senhas.carregado}
            erro={senhas.erro}
            agora={agora}
            aoSalvar={senhas.salvar}
            aoSalvarGrupo={senhas.salvarGrupo}
            aoApagarGrupo={senhas.apagarGrupo}
            aoApagar={senhas.apagar}
            aoApagarDeVez={senhas.apagarDeVez}
            aoRecuperar={senhas.recuperar}
            aoTentarDeNovo={senhas.recarregar}
          />
        )}
        {aba === 'ajustes' && (
          <TelaAjustes
            backup={backup}
            bloqueio={bloqueio}
            armazenamento={armazenamento}
          />
        )}
        {(aba === 'hoje' || aba === 'mes') && (
          <BotaoNovaAtividade
            rotulo={aba === 'mes' ? 'Nova atividade no dia selecionado' : 'Nova atividade'}
            aoCriar={criar}
          />
        )}
      </div>
      <BarraAbas abaAtual={aba} aoMudarAba={(nova) => { if (nova !== 'senhas') bloqueio.bloquear(); setAba(nova); }} />
      {avisoDesfazer}
      {recepcao && <Recepcao agora={agora} aoTerminar={fecharRecepcao} />}
      {menu && (
        <MenuAcoesAtividade
          atividade={menu}
          podeMoverParaAmanha={podeMoverParaAmanha(menu, agora)}
          aoFechar={fecharMenu}
          aoEditar={() => { fecharMenu(); editar(menu); }}
          aoEditarEsteDia={() => {
            fecharMenu();
            const { serie, avulsa } = separarOcorrencia(serieDe(menu), menu);
            setFormulario({ atividade: null, modelo: avulsa, serie });
          }}
          aoMoverParaAmanha={() => { fecharMenu(); estado.atualizar(moverParaAmanha(menu, agora)); }}
          aoMoverPara={(dia) => { fecharMenu(); estado.atualizar(moverParaDia(menu, dia)); }}
          aoPular={() => { fecharMenu(); estado.atualizar(pularOcorrencia(serieDe(menu), menu.ocorrencia)); }}
          aoAdicionarAoCalendario={async () => {
            const serie = serieDe(menu);
            const nome = serie.titulo.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'atividade';
            if (await compartilharArquivo(new File([gerarIcs(serie, new Date())], `${nome}.ics`, { type: 'text/calendar' }))) fecharMenu();
          }}
          aoDuplicar={() => { fecharMenu(); setFormulario({ atividade: null, modelo: duplicar(menu) }); }}
          aoExcluir={async () => { await excluirAtividade(menu.id); fecharMenu(); }}
        />
      )}
    </div>
  );
}
