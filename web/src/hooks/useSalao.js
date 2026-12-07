import { useCallback, useEffect, useMemo, useState } from 'react';
import * as api from '../servicos/api.js';
import { EXPEDIENTE_PADRAO } from '../dominio/horarios.js';
import { venderPacote } from '../dominio/pacotes.js';

const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
const carimbar = (registro) => ({ ...registro, updated_at: new Date().toISOString() });

// Estado do salão: clientes, serviços, pacotes, agenda e expediente. Lê tudo do aparelho ao abrir
// (são poucos registros) e relê depois de cada gravação.
// ponytail: lê a agenda inteira; com muitos anos de atendimentos, carregar por período.
export function useSalao() {
  const [estado, setEstado] = useState({
    situacao: 'carregando', erro: '',
    todosClientes: [], servicos: [], pacotes: [], vendas: [], agendamentos: [], bloqueios: [], folgas: [], expediente: EXPEDIENTE_PADRAO,
  });

  const recarregar = useCallback(async () => {
    try {
      const [todosClientes, servicos, pacotes, vendas, agendamentos, bloqueios, folgas, expediente] = await Promise.all([
        api.listarClientes(), api.listarServicos(), api.listarPacotes(), api.listarVendasPacotes(),
        api.listarAgendamentos(), api.listarBloqueios(), api.listarFolgas(), api.lerExpediente(),
      ]);
      setEstado({ situacao: 'pronto', erro: '', todosClientes, servicos, pacotes, vendas, agendamentos, bloqueios, folgas, expediente });
    } catch (falha) {
      setEstado((atual) => ({ ...atual, situacao: atual.situacao === 'pronto' ? 'pronto' : 'erro', erro: falha.message }));
    }
  }, []);

  useEffect(() => { recarregar(); }, [recarregar]);

  const { todosClientes, agendamentos, bloqueios, folgas, expediente } = estado;
  const clientes = useMemo(() => todosClientes.filter((c) => !c.deleted_at).sort(porNome), [todosClientes]);
  const clientePorId = useMemo(() => new Map(todosClientes.map((c) => [c.id, c])), [todosClientes]);
  // O que as funções de dominio/horarios.js recebem.
  const dados = useMemo(() => ({ expediente, folgas, bloqueios, agendamentos }), [expediente, folgas, bloqueios, agendamentos]);

  // Grava e relê; os erros (ErroValidacao) sobem com .message para a tela mostrar.
  const gravando = (fn) => async (...args) => {
    const resultado = await fn(...args);
    await recarregar();
    return resultado;
  };

  return {
    ...estado, clientes, clientePorId, dados, recarregar,
    salvarCliente: gravando((c) => api.salvarCliente(carimbar(c))),
    excluirCliente: gravando(api.excluirCliente),
    salvarServico: gravando((s) => api.salvarServico(carimbar(s))),
    excluirServico: gravando(api.excluirServico),
    salvarPacote: gravando((p) => api.salvarPacote(carimbar(p))),
    excluirPacote: gravando(api.excluirPacote),
    // inicio = 'AAAA-MM-DD'
    venderPacote: gravando((pacote, clienteId, inicio) => api.salvarVendaPacote(carimbar(venderPacote(pacote, clienteId, inicio)))),
    cancelarVenda: gravando((venda) => api.salvarVendaPacote(carimbar({ ...venda, cancelado: true }))),
    salvarAgendamento: gravando((a) => api.salvarAgendamento(carimbar(a))),
    // status: 'agendado' | 'concluido' | 'cancelado' | 'faltou'
    mudarStatus: gravando((agendamento, status) => api.salvarAgendamento(carimbar({ ...agendamento, status }))),
    salvarBloqueio: gravando((b) => api.salvarBloqueio(carimbar(b))),
    apagarBloqueio: gravando(api.apagarBloqueio),
    // dias = ['AAAA-MM-DD', ...]
    salvarFolgas: gravando((dias, motivo = '') => api.salvarFolgas(dias.map((id) => carimbar({ id, motivo })))),
    apagarFolga: gravando(api.apagarFolga),
    salvarExpediente: gravando((e) => api.salvarExpediente(carimbar(e))),
  };
}
