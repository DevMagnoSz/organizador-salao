import { useCallback, useEffect, useState } from 'react';
import * as api from '../servicos/api.js';

// Gastos e categorias da aba Finanças. Carrega só quando a aba é aberta (ativo = true).
export function useFinancas(ativo) {
  const [gastos, setGastos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState('');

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

  async function salvarCategoria(categoria) {
    const guardada = await api.salvarCategoriaGasto({ ...categoria, updated_at: new Date().toISOString() });
    await recarregar();
    return guardada;
  }

  async function apagarCategoria(id) {
    await api.apagarCategoriaGasto(id);
    await recarregar();
  }

  return { gastos, categorias, carregado, erro, recarregar, salvar, excluir, salvarCategoria, apagarCategoria };
}
