import { useState } from 'react';
import { CATEGORIAS } from '../../dominio/categoriasSenhas.js';
import { BotaoNovaAtividade } from '../../componentes/BotaoNovaAtividade.jsx';
import { BotaoNovoGrupo } from '../../componentes/senhas/BotaoNovoGrupo.jsx';
import { MenuAcoesGrupo } from '../../componentes/senhas/MenuAcoesGrupo.jsx';
import { useCopiar } from '../../componentes/senhas/useCopiar.js';
import { TelaInicioSenhas } from './TelaInicioSenhas.jsx';
import { TelaListaSenhas } from './TelaListaSenhas.jsx';
import { TelaDetalheSenha } from './TelaDetalheSenha.jsx';
import { TelaFormularioSenha } from './TelaFormularioSenha.jsx';
import { TelaFormularioGrupo } from './TelaFormularioGrupo.jsx';
import './FluxoSenhas.css';

const NAVEGACAO_INICIAL = { categoria: null, grupoAberto: null, idAberto: null, formulario: null, formularioGrupo: null };

// Guarda a navegação interna da aba Senhas e mostra uma tela por vez.
export function FluxoSenhas({
  credenciais, grupos, problemas, carregado, erro, agora,
  aoSalvar, aoSalvarGrupo, aoApagarGrupo, aoApagar, aoApagarDeVez, aoRecuperar, aoTentarDeNovo,
}) {
  const [navegacao, setNavegacao] = useState(NAVEGACAO_INICIAL);
  const [busca, setBusca] = useState('');
  const [menuGrupo, setMenuGrupo] = useState(false);
  const { copiar, mensagem } = useCopiar();

  const { categoria, grupoAberto, idAberto, formulario, formularioGrupo } = navegacao;
  const atualizar = (parcial) => setNavegacao((atual) => ({ ...atual, ...parcial }));
  const aberta = idAberto ? credenciais.find((c) => c.id === idAberto) : null;
  const nomeCategoria = CATEGORIAS.find((c) => c.id === categoria)?.nome;
  const grupo = grupoAberto ? grupos.find((g) => g.id === grupoAberto) : null;

  if (formularioGrupo) {
    return (
      <TelaFormularioGrupo
        grupo={formularioGrupo.grupo}
        aoSalvar={async (novo) => {
          const guardado = await aoSalvarGrupo(novo);
          atualizar({ formularioGrupo: null, grupoAberto: (guardado ?? novo).id });
        }}
        aoCancelar={() => atualizar({ formularioGrupo: null })}
      />
    );
  }

  if (formulario) {
    return (
      <TelaFormularioSenha
        credencial={formulario.credencial}
        tipo={formulario.tipo}
        grupos={grupos}
        grupoInicial={formulario.grupoId}
        aoSalvar={async (nova) => {
          const gravada = await aoSalvar(nova);
          atualizar({ formulario: null, idAberto: (gravada ?? nova).id });
        }}
        aoCancelar={() => atualizar({ formulario: null })}
      />
    );
  }

  const criar = () => atualizar({ formulario: { credencial: null, tipo: 'conta', grupoId: grupo?.id ?? null } });
  const botaoNova = categoria === 'apagadas' ? null : <BotaoNovaAtividade rotulo="Nova senha" aoCriar={criar} />;

  let tela;
  if (aberta) {
    tela = (
      <TelaDetalheSenha
        credencial={aberta}
        nomeVoltar={grupo?.nome ?? nomeCategoria ?? 'Senhas'}
        nomeGrupo={grupos.find((g) => g.id === aberta.grupo_id)?.nome}
        problema={problemas.get(aberta.id)}
        aoVoltar={() => atualizar({ idAberto: null })}
        aoEditar={(credencial) => atualizar({ formulario: { credencial, tipo: credencial.tipo } })}
        aoCopiar={copiar}
        aoApagar={aoApagar}
        aoApagarDeVez={aoApagarDeVez}
        aoRecuperar={aoRecuperar}
      />
    );
  } else if (grupo) {
    tela = (
      <>
        <TelaListaSenhas
          grupo={grupo}
          credenciais={credenciais}
          problemas={problemas}
          agora={agora}
          aoAbrir={(id) => atualizar({ idAberto: id })}
          aoVoltar={() => atualizar({ grupoAberto: null })}
          aoEditarGrupo={() => setMenuGrupo(true)}
        />
        {botaoNova}
        {menuGrupo && (
          <MenuAcoesGrupo
            grupo={grupo}
            aoFechar={() => setMenuGrupo(false)}
            aoRenomear={() => { setMenuGrupo(false); atualizar({ formularioGrupo: { grupo } }); }}
            aoApagar={async () => {
              await aoApagarGrupo(grupo.id);
              setMenuGrupo(false);
              atualizar({ grupoAberto: null });
            }}
          />
        )}
      </>
    );
  } else if (categoria) {
    tela = (
      <>
        <TelaListaSenhas
          categoria={categoria}
          credenciais={credenciais}
          problemas={problemas}
          agora={agora}
          aoAbrir={(id) => atualizar({ idAberto: id })}
          aoVoltar={() => atualizar({ categoria: null })}
        />
        {botaoNova}
      </>
    );
  } else {
    tela = (
      <>
        <TelaInicioSenhas
          credenciais={credenciais}
          grupos={grupos}
          problemas={problemas}
          carregado={carregado}
          erro={erro}
          agora={agora}
          busca={busca}
          aoMudarBusca={setBusca}
          aoAbrirCategoria={(id) => atualizar({ categoria: id })}
          aoAbrirGrupo={(id) => atualizar({ grupoAberto: id })}
          aoAbrirCredencial={(id) => atualizar({ idAberto: id })}
          aoTentarDeNovo={aoTentarDeNovo}
        />
        {carregado && !erro && (
          <>
            <BotaoNovoGrupo aoCriar={() => atualizar({ formularioGrupo: { grupo: null } })} />
            {botaoNova}
          </>
        )}
      </>
    );
  }

  return (
    <div className="fluxo-senhas">
      {tela}
      <p role="status" className="aviso-copia">{mensagem}</p>
    </div>
  );
}
