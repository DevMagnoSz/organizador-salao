import { useCallback, useEffect, useState } from 'react';
import * as api from '../servicos/api.js';

const CHAVE_FECHAMENTO = 'financas.fechamentoCartao'; // preferência do aparelho (fora do backup)

function lerFechamento() {
  try { return Number(localStorage.getItem(CHAVE_FECHAMENTO)) || null; } catch { return null; }
}

// Gastos e categorias da aba Finanças. Carrega só quando a aba é aberta (ativo = true).
export function useFinancas(ativo) {
  const [gastos, setGastos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState('');
  const [diaFechamento, setDiaFechamento] = useState(lerFechamento); // 1–28 ou null

  const recarregar = useCallback(async () => {
    try {
      const [listaGastos, listaCategorias] = await Promise.all([api.listarGastos(), api.listarCategoriasGastos()]);
      setGastos(listaGastos);
      setCategorias(listaCategorias);
      setErro('');
      setCarregado(true);
    } catch (falha) {
      setErro(falha.message);
    }
  }, []);

  useEffect(() => { if (ativo) recarregar(); }, [ativo, recarregar]);

  // updated_at é a hora da edição no aparelho (último a gravar vence).
  async function salvar(gasto) {
    const gravado = await api.salvarGasto({ ...gasto, updated_at: new Date().toISOString() });
    await recarregar();
    return gravado;
  }

  async function excluir(id) {
    await api.excluirGasto(id);
    await recarregar();
  }

  // Vários de uma vez (parcelas, fixos, desfazer).
  async function salvarVarios(lista) {
    const agora = new Date().toISOString();
    const gravados = await api.salvarGastos(lista.map((g) => ({ ...g, updated_at: agora })));
    await recarregar();
    return gravados;
  }

  // Exclui todas as parcelas do mesmo parcelamento; devolve as excluídas (para Desfazer).
  async function excluirParcelas(parcelasId) {
    const excluidas = await api.excluirParcelas(parcelasId);
    await recarregar();
    return excluidas;
  }

  // Desfazer exclusão: volta os gastos com deleted_at nulo.
  const restaurar = (lista) => salvarVarios(lista.map((g) => ({ ...g, deleted_at: null })));

  function mudarFechamento(dia) {
    try {
      if (dia) localStorage.setItem(CHAVE_FECHAMENTO, String(dia)); else localStorage.removeItem(CHAVE_FECHAMENTO);
    } catch { /* sem localStorage: vale só nesta abertura */ }
    setDiaFechamento(dia || null);
  }

  async function salvarCategoria(categoria) {
    const guardada = await api.salvarCategoriaGasto({ ...categoria, updated_at: new Date().toISOString() });
    await recarregar();
    return guardada;
  }

  async function apagarCategoria(id) {
    await api.apagarCategoriaGasto(id);
    await recarregar();
  }

  return {
    gastos, categorias, carregado, erro, recarregar, salvar, excluir, salvarCategoria, apagarCategoria,
    salvarVarios, excluirParcelas, restaurar, diaFechamento, mudarFechamento,
  };
}
