import { useCallback, useEffect, useMemo, useState } from 'react';
import * as api from '../servicos/api.js';
import { problemasDeSeguranca } from '../dominio/segurancaSenhas.js';

// Credenciais da aba Senhas. Carrega só quando a aba é aberta (ativo = true).
export function useSenhas(ativo) {
  const [credenciais, setCredenciais] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState('');

  const recarregar = useCallback(async () => {
    try {
      const [listaCredenciais, listaGrupos] = await Promise.all([api.listarSenhas(), api.listarGruposSenhas()]);
      setCredenciais(listaCredenciais);
      setGrupos(listaGrupos);
      setErro('');
      setCarregado(true);
    } catch (falha) {
      setErro(falha.message);
    }
  }, []);

  useEffect(() => { if (ativo) recarregar(); }, [ativo, recarregar]);

  const problemas = useMemo(() => problemasDeSeguranca(credenciais), [credenciais]);

  // updated_at é a hora da edição no aparelho (último a gravar vence). Gravar também recupera de Apagadas.
  async function salvar(credencial) {
    const gravada = await api.salvarSenha({ ...credencial, updated_at: new Date().toISOString() });
    await recarregar();
    return gravada;
  }

  async function apagar(id) {
    await api.apagarSenha(id);
    await recarregar();
  }

  async function apagarDeVez(id) {
    await api.apagarSenha(id, true);
    await recarregar();
  }

  const recuperar = (credencial) => salvar({ ...credencial, deleted_at: null });

  async function salvarGrupo(grupo) {
    const guardado = await api.salvarGrupoSenhas({ ...grupo, updated_at: new Date().toISOString() });
    await recarregar();
    return guardado;
  }

  async function apagarGrupo(id) {
    await api.apagarGrupoSenhas(id);
    await recarregar();
  }

  return { credenciais, grupos, salvarGrupo, apagarGrupo, problemas, carregado, erro, recarregar, salvar, apagar, apagarDeVez, recuperar };
}
