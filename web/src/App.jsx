import { useState } from 'react';
import { useAtividades } from './hooks/useAtividades.js';
import { useAgora } from './hooks/useAgora.js';
import { useSenhas } from './hooks/useSenhas.js';
import { useBackup } from './hooks/useBackup.js';
import { useAtualizacao } from './hooks/useAtualizacao.js';
import { useFinancas } from './hooks/useFinancas.js';
import { BarraAbas } from './componentes/BarraAbas.jsx';
import { BotaoNovaAtividade } from './componentes/BotaoNovaAtividade.jsx';
import { MenuAcoesAtividade } from './componentes/MenuAcoesAtividade.jsx';
import { Recepcao } from './componentes/Recepcao.jsx';
import { AvisoAtualizacao } from './componentes/AvisoAtualizacao.jsx';
import { podeMoverParaAmanha, moverParaAmanha, duplicar } from './dominio/acoesAtividade.js';
import { TelaErro } from './telas/TelaErro.jsx';
import { TelaHoje } from './telas/TelaHoje.jsx';
import { TelaMes } from './telas/TelaMes.jsx';
import { TelaAjustes } from './telas/TelaAjustes.jsx';
import { FluxoFinancas } from './telas/financas/FluxoFinancas.jsx';
import { FluxoSenhas } from './telas/senhas/FluxoSenhas.jsx';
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
  const [formulario, setFormulario] = useState(null); // null = fechado; { atividade, dataInicial, modelo }
  const [recepcao, setRecepcao] = useState(true); // cumprimento uma vez a cada abertura do app
  const [menu, setMenu] = useState(null); // atividade com o menu "…" aberto
  const financas = useFinancas(aba === 'financas' && estado.situacao === 'pronto');
  const senhas = useSenhas(aba === 'senhas' && estado.situacao === 'pronto');

  if (estado.situacao === 'carregando') return null;
  if (estado.situacao === 'erro') {
    return <TelaErro mensagem={estado.mensagemErro} aoTentarDeNovo={estado.recarregar} />;
  }

  if (formulario) {
    return (
      <TelaFormularioAtividade
        atividade={formulario.atividade}
        dataInicial={formulario.dataInicial}
        modelo={formulario.modelo}
        agora={agora}
        aoSalvar={async (atividade) => { await estado.salvar(atividade); setFormulario(null); }}
        aoExcluir={async (id) => { await estado.excluir(id); setFormulario(null); }}
        aoCancelar={() => setFormulario(null)}
      />
    );
  }

  const editar = (atividade) => setFormulario({ atividade });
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
            aoSalvarCategoria={financas.salvarCategoria}
            aoApagarCategoria={financas.apagarCategoria}
            aoTentarDeNovo={financas.recarregar}
          />
        )}
        {aba === 'senhas' && (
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
          />
        )}
        {(aba === 'hoje' || aba === 'mes') && (
          <BotaoNovaAtividade
            rotulo={aba === 'mes' ? 'Nova atividade no dia selecionado' : 'Nova atividade'}
            aoCriar={criar}
          />
        )}
      </div>
      <BarraAbas abaAtual={aba} aoMudarAba={setAba} />
      {recepcao && <Recepcao agora={agora} aoTerminar={fecharRecepcao} />}
      {menu && (
        <MenuAcoesAtividade
          atividade={menu}
          podeMoverParaAmanha={podeMoverParaAmanha(menu, agora)}
          aoFechar={fecharMenu}
          aoEditar={() => { fecharMenu(); editar(menu); }}
          aoMoverParaAmanha={() => { fecharMenu(); estado.atualizar(moverParaAmanha(menu, agora)); }}
          aoDuplicar={() => { fecharMenu(); setFormulario({ atividade: null, modelo: duplicar(menu) }); }}
          aoExcluir={async () => { await estado.excluir(menu.id); fecharMenu(); }}
        />
      )}
    </div>
  );
}
