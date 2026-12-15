import { useState } from 'react';
import { TelaAjustes } from './TelaAjustes.jsx';
import { TelaServicos } from './TelaServicos.jsx';
import { TelaFormularioServico } from './TelaFormularioServico.jsx';
import { TelaPacotes } from './TelaPacotes.jsx';
import { TelaFormularioPacote } from './TelaFormularioPacote.jsx';
import { TelaExpediente } from './TelaExpediente.jsx';
import { TelaFolgas } from './TelaFolgas.jsx';

// Navegação interna de Ajustes: uma tela por vez. Os `ao…` vêm de hooks/useSalao.js e devolvem Promise;
// se lançarem, o formulário mostra a mensagem e mantém o que foi digitado.
export function FluxoAjustes({ telaInicial = 'inicio', backup, armazenamento, servicos, pacotes, expediente, folgas, bloqueios, agendamentos, agora, aoSalvarServico, aoExcluirServico, aoSalvarPacote, aoExcluirPacote, aoSalvarExpediente, aoSalvarFolgas, aoApagarFolga, aoSalvarBloqueio, aoApagarBloqueio }) {
  const [tela, setTela] = useState(telaInicial);
  const [editando, setEditando] = useState(null); // item aberto no formulário (null = novo)
  const abrirFormulario = (nome, item = null) => { setEditando(item); setTela(nome); };
  const voltarInicio = () => setTela('inicio');

  if (tela === 'servicos') {
    return (
      <TelaServicos
        servicos={servicos}
        aoNovo={() => abrirFormulario('formServico')}
        aoEditar={(servico) => abrirFormulario('formServico', servico)}
        aoVoltar={voltarInicio}
      />
    );
  }
  if (tela === 'formServico') {
    return (
      <TelaFormularioServico
        servico={editando}
        aoSalvar={async (servico) => { await aoSalvarServico(servico); setTela('servicos'); }}
        aoExcluir={async (id) => { await aoExcluirServico(id); setTela('servicos'); }}
        aoCancelar={() => setTela('servicos')}
      />
    );
  }
  if (tela === 'pacotes') {
    return (
      <TelaPacotes
        pacotes={pacotes}
        servicos={servicos}
        aoNovo={() => abrirFormulario('formPacote')}
        aoEditar={(pacote) => abrirFormulario('formPacote', pacote)}
        aoVoltar={voltarInicio}
      />
    );
  }
  if (tela === 'formPacote') {
    return (
      <TelaFormularioPacote
        pacote={editando}
        servicos={servicos}
        aoSalvar={async (pacote) => { await aoSalvarPacote(pacote); setTela('pacotes'); }}
        aoExcluir={async (id) => { await aoExcluirPacote(id); setTela('pacotes'); }}
        aoCancelar={() => setTela('pacotes')}
      />
    );
  }
  if (tela === 'expediente') {
    return (
      <TelaExpediente
        expediente={expediente}
        agendamentos={agendamentos}
        agora={agora}
        aoSalvar={aoSalvarExpediente}
        aoVoltar={voltarInicio}
      />
    );
  }
  if (tela === 'folgas') {
    return (
      <TelaFolgas
        folgas={folgas}
        bloqueios={bloqueios}
        agendamentos={agendamentos}
        agora={agora}
        aoSalvarFolgas={aoSalvarFolgas}
        aoApagarFolga={aoApagarFolga}
        aoSalvarBloqueio={aoSalvarBloqueio}
        aoApagarBloqueio={aoApagarBloqueio}
        aoVoltar={voltarInicio}
      />
    );
  }
  // Os nomes das seções de TelaAjustes são os próprios nomes de tela.
  return <TelaAjustes backup={backup} armazenamento={armazenamento} aoAbrir={setTela} />;
}
