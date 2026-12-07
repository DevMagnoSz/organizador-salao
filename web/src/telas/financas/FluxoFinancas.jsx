import { useCallback, useState } from 'react';
import { chaveMes, hojeLocal } from '../../dominio/financas.js';
import { AvisoDesfazer } from '../../componentes/AvisoDesfazer.jsx';
import { BotaoNovo } from '../../componentes/BotaoNovo.jsx';
import { BotaoNovoGrupo } from '../../componentes/financas/BotaoNovoGrupo.jsx';
import { MenuAcoesCategoria } from '../../componentes/financas/MenuAcoesCategoria.jsx';
import { fixosPendentes, lancarFixos, listarFixos, pararFixo } from '../../dominio/fixos.js';
import { parcelar } from '../../dominio/parcelas.js';
import { TelaInicioFinancas } from './TelaInicioFinancas.jsx';
import { TelaListaGastos } from './TelaListaGastos.jsx';
import { TelaFormularioGasto } from './TelaFormularioGasto.jsx';
import { TelaFormularioCategoria } from './TelaFormularioCategoria.jsx';
import { TelaRelatorio } from './TelaRelatorio.jsx';
import { TelaFixos } from './TelaFixos.jsx';
import './FluxoFinancas.css';

// Guarda a navegação interna da aba Finanças e mostra uma tela por vez.
export function FluxoFinancas({
  gastos, categorias, carregado, erro, agora,
  aoSalvar, aoExcluir, aoSalvarVarios, aoExcluirParcelas, aoRestaurar, diaFechamento, aoMudarFechamento,
  aoSalvarCategoria, aoApagarCategoria, aoTentarDeNovo, aoVerReceita,
}) {
  const [navegacao, setNavegacao] = useState(() => ({
    mes: chaveMes(hojeLocal(agora)), categoriaAberta: null, formulario: null, formularioCategoria: null, relatorio: false, fixos: false,
  }));
  const [menuCategoria, setMenuCategoria] = useState(false);
  const [aviso, setAviso] = useState(null); // { mensagem, excluidas }
  const fecharAviso = useCallback(() => setAviso(null), []);

  const { mes, categoriaAberta, formulario, formularioCategoria, relatorio, fixos } = navegacao;
  // Parar de repetir; `exceto` = gasto que acabou de ser salvo pelo formulário (não sobrescrever).
  async function pararDeRepetir(fixoId, exceto = null) {
    const alterados = pararFixo(gastos, fixoId).filter((g) => g.id !== exceto);
    if (alterados.length === 0) return;
    const originais = gastos.filter((g) => alterados.some((a) => a.id === g.id));
    await aoSalvarVarios(alterados);
    setAviso({ mensagem: 'Removido dos fixos', excluidas: originais });
  }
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
        modelo={formulario.modelo ?? null}
        fixoInicial={formulario.fixoInicial ?? false}
        categoriaInicial={formulario.categoriaInicial}
        categorias={categorias}
        gastos={gastos}
        agora={agora}
        aoSalvar={async (novo) => {
          await aoSalvar(novo);
          // Desmarcou "Repetir todo mês": para a série inteira, senão o mês anterior traria de volta.
          const fixoAntigo = formulario.gasto?.fixo_id;
          if (fixoAntigo && !novo.fixo_id) await pararDeRepetir(fixoAntigo, novo.id);
          atualizar({ formulario: null, mes: chaveMes(novo.data) });
        }}
        aoSalvarParcelado={async (novo, n) => {
          await aoSalvarVarios(parcelar(novo, n));
          atualizar({ formulario: null, mes: chaveMes(novo.data) });
        }}
        aoDuplicar={(g) => atualizar({ formulario: { gasto: null, modelo: g, categoriaInicial: null } })}
        aoExcluir={async () => {
          const original = formulario.gasto;
          let excluidas;
          let mensagem;
          if (original.parcelas_id) {
            excluidas = await aoExcluirParcelas(original.parcelas_id);
            mensagem = `${excluidas.length} parcelas excluídas`;
          } else {
            await aoExcluir(original.id);
            excluidas = [original];
            mensagem = 'Gasto excluído';
          }
          setAviso({ mensagem, excluidas });
          atualizar({ formulario: null });
        }}
        aoCancelar={() => atualizar({ formulario: null })}
      />
    );
  }

  if (relatorio) {
    return <TelaRelatorio gastos={gastos} categorias={categorias} mesInicial={mes} aoVoltar={() => atualizar({ relatorio: false })} />;
  }

  if (fixos) {
    return (
      <div className="fluxo-financas">
        <TelaFixos
          gastos={gastos}
          categorias={categorias}
          aoAbrirGasto={(gasto) => atualizar({ formulario: { gasto, categoriaInicial: null } })}
          aoRemover={(gasto) => pararDeRepetir(gasto.fixo_id)}
          aoVoltar={() => atualizar({ fixos: false })}
        />
        <BotaoNovo rotulo="Novo gasto fixo"
          aoCriar={() => atualizar({ formulario: { gasto: null, categoriaInicial: null, fixoInicial: true } })} />
        {aviso && <AvisoDesfazer mensagem={aviso.mensagem} aoDesfazer={() => aoRestaurar(aviso.excluidas)} aoFechar={fecharAviso} />}
      </div>
    );
  }

  const criar = (categoriaInicial) => atualizar({ formulario: { gasto: null, categoriaInicial } });
  const botaoNovo = (categoriaInicial) => (
    <BotaoNovo rotulo="Novo gasto" aoCriar={() => criar(categoriaInicial)} />
  );

  const pendentes = fixosPendentes(gastos, mes, hojeLocal(agora));
  const ativos = listarFixos(gastos);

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
          aoVerReceita={aoVerReceita}
          aoTentarDeNovo={aoTentarDeNovo}
          agora={agora}
          diaFechamento={diaFechamento}
          aoMudarFechamento={aoMudarFechamento}
          fixosPendentes={pendentes}
          aoLancarFixos={() => aoSalvarVarios(lancarFixos(pendentes, mes))}
          totalFixos={ativos.reduce((soma, g) => soma + g.valor_centavos, 0)}
          quantidadeFixosAtivos={ativos.length}
          aoAbrirFixos={() => atualizar({ fixos: true })}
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

  return (
    <div className="fluxo-financas">
      {tela}
      {aviso && <AvisoDesfazer mensagem={aviso.mensagem} aoDesfazer={() => aoRestaurar(aviso.excluidas)} aoFechar={fecharAviso} />}
    </div>
  );
}
