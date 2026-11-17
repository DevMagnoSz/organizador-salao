import { useCallback, useEffect, useState } from 'react';
import * as api from '../servicos/api.js';

// situacao: 'carregando' | 'pronto' | 'erro' (o banco do aparelho não abriu)
export function useAtividades() {
  const [atividades, setAtividades] = useState([]);
  const [situacao, setSituacao] = useState('carregando');
  const [mensagemErro, setMensagemErro] = useState('');
  const [aviso, setAviso] = useState('');

  const recarregar = useCallback(async () => {
    try {
      setAtividades(await api.listarAtividades());
      setSituacao('pronto');
    } catch (erro) {
      setMensagemErro(erro.message);
      setSituacao('erro');
    }
  }, []);

  useEffect(() => { recarregar(); }, [recarregar]);

  // updated_at é a hora da edição no aparelho.
  async function salvar(atividade) {
    await api.salvarAtividade({ ...atividade, updated_at: new Date().toISOString() });
    setAviso('');
    await recarregar();
  }

  async function excluir(id) {
    await api.excluirAtividade(id);
    await recarregar();
  }

  // Para ações rápidas (fora do formulário): a falha vira um aviso no topo da tela.
  async function atualizar(atividade) {
    try {
      await salvar(atividade);
    } catch (erro) {
      setAviso(`Não foi possível salvar: ${erro.message}`);
    }
  }

  return { atividades, situacao, mensagemErro, aviso, recarregar, salvar, atualizar, excluir };
}
