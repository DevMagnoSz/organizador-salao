import { useState } from 'react';
import { chaveMes, hojeLocal } from '../../dominio/financas.js';
import { BotaoNovaAtividade } from '../../componentes/BotaoNovaAtividade.jsx';
import { BotaoNovoGrupo } from '../../componentes/senhas/BotaoNovoGrupo.jsx';
import { MenuAcoesCategoria } from '../../componentes/financas/MenuAcoesCategoria.jsx';
import { TelaInicioFinancas } from './TelaInicioFinancas.jsx';
import { TelaListaGastos } from './TelaListaGastos.jsx';
import { TelaFormularioGasto } from './TelaFormularioGasto.jsx';
import { TelaFormularioCategoria } from './TelaFormularioCategoria.jsx';
import { TelaRelatorio } from './TelaRelatorio.jsx';
import './FluxoFinancas.css';

// Guarda a navegação interna da aba Finanças e mostra uma tela por vez.
export function FluxoFinancas({
  gastos, categorias, carregado, erro, agora,
  aoSalvar, aoExcluir, aoSalvarCategoria, aoApagarCategoria, aoTentarDeNovo,
}) {
  const [navegacao, setNavegacao] = useState(() => ({
    mes: chaveMes(hojeLocal(agora)), categoriaAberta: null, formulario: null, formularioCategoria: null, relatorio: false,
  }));
  const [menuCategoria, setMenuCategoria] = useState(false);

  const { mes, categoriaAberta, formulario, formularioCategoria, relatorio } = navegacao;
  const atualizar = (parcial) => setNavegacao((atual) => ({ ...atual, ...parcial }));
  const categoria = categorias.find((c) => c.id === categoriaAberta);
  // Categoria apagada (ou ainda não carregada) volta para o início.
  const aberta = categoriaAberta === 'todos' || categoriaAberta === 'sem-categoria' || categoria ? categoriaAberta : null;

  if (formularioCategoria) {
    return (
      <TelaFormularioCategoria
        categoria={formularioCategoria.categoria}
        paiInicial={formularioCategoria.paiInicial}
        categorias={categorias}
        aoSalvar={async (nova) => {
          const guardada = (await aoSalvarCategoria(nova)) ?? nova;
          atualizar({ formularioCategoria: null, categoriaAberta: guardada.pai_id ?? guardada.id });
        }}
        aoCancelar={() => atualizar({ formularioCategoria: null })}
      />
    );
  }

  if (formulario) {
    return (
      <TelaFormularioGasto
        gasto={formulario.gasto}
        categoriaInicial={formulario.categoriaInicial}
        categorias={categorias}
        agora={agora}
        aoSalvar={async (novo) => {
          await aoSalvar(novo);
          atualizar({ formulario: null, mes: chaveMes(novo.data) });
        }}
        aoExcluir={async (id) => {
          await aoExcluir(id);
          atualizar({ formulario: null });
        }}
        aoCancelar={() => atualizar({ formulario: null })}
      />
    );
  }

  if (relatorio) {
    return <TelaRelatorio gastos={gastos} categorias={categorias} mesInicial={mes} aoVoltar={() => atualizar({ relatorio: false })} />;
  }

  const criar = (categoriaInicial) => atualizar({ formulario: { gasto: null, categoriaInicial } });
  const botaoNovo = (categoriaInicial) => (
    <BotaoNovaAtividade rotulo="Novo gasto" aoCriar={() => criar(categoriaInicial)} />
  );

  let tela;
  if (aberta) {
    tela = (
      <>
        <TelaListaGastos
          categoriaAberta={aberta}
          categorias={categorias}
          gastos={gastos}
          mes={mes}
          agora={agora}
          aoAbrirGasto={(gasto) => atualizar({ formulario: { gasto, categoriaInicial: null } })}
          aoVoltar={() => atualizar({ categoriaAberta: null })}
          aoEditarCategoria={() => setMenuCategoria(true)}
        />
        {botaoNovo(categoria ? categoria.id : null)}
        {menuCategoria && categoria && (
          <MenuAcoesCategoria
            categoria={categoria}
            aoFechar={() => setMenuCategoria(false)}
            aoRenomear={() => { setMenuCategoria(false); atualizar({ formularioCategoria: { categoria, paiInicial: null } }); }}
            aoNovaSubcategoria={() => { setMenuCategoria(false); atualizar({ formularioCategoria: { categoria: null, paiInicial: categoria.id } }); }}
            aoApagar={async () => {
              await aoApagarCategoria(categoria.id);
              setMenuCategoria(false);
              atualizar({ categoriaAberta: null });
            }}
          />
        )}
      </>
    );
  } else {
    tela = (
      <>
        <TelaInicioFinancas
          gastos={gastos}
          categorias={categorias}
          carregado={carregado}
          erro={erro}
          mes={mes}
          aoMudarMes={(novo) => atualizar({ mes: novo })}
          aoAbrirCategoria={(id) => atualizar({ categoriaAberta: id })}
          aoAbrirRelatorio={() => atualizar({ relatorio: true })}
          aoTentarDeNovo={aoTentarDeNovo}
        />
        {carregado && !erro && (
          <>
            <BotaoNovoGrupo rotulo="Nova categoria" aoCriar={() => atualizar({ formularioCategoria: { categoria: null, paiInicial: null } })} />
            {botaoNovo(null)}
          </>
        )}
      </>
    );
  }

  return <div className="fluxo-financas">{tela}</div>;
}
