// Clientes: busca, resumo do histórico e formatação. Funções puras.
// Agendamento: { cliente_id, data 'AAAA-MM-DD', inicio_min, status, itens:[{ preco_centavos }] }.

const semAcento = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const soDigitos = (texto) => String(texto ?? '').replace(/\D/g, '');

// Cada palavra do termo precisa aparecer no nome ou no telefone (dígitos também casam com o telefone).
export function buscarClientes(clientes, termo) {
  const palavras = semAcento(termo ?? '').split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return clientes;
  return clientes.filter((cliente) => {
    const nome = semAcento(cliente.nome);
    const telefone = soDigitos(cliente.telefone);
    return palavras.every((palavra) => {
      const digitos = soDigitos(palavra);
      return nome.includes(palavra) || (digitos !== '' && telefone.includes(digitos));
    });
  });
}

const porDataHora = (a, b) => a.data.localeCompare(b.data) || a.inicio_min - b.inicio_min;

export function resumoCliente(clienteId, agendamentos, hoje) {
  const deCliente = agendamentos.filter((a) => a.cliente_id === clienteId);
  const proximos = deCliente
    .filter((a) => a.status === 'agendado' && a.data >= hoje)
    .sort(porDataHora);
  const historico = deCliente
    .filter((a) => !proximos.includes(a))
    .sort((a, b) => porDataHora(b, a));
  const concluidos = deCliente.filter((a) => a.status === 'concluido');
  const totalGasto = concluidos.reduce((soma, a) => soma + a.itens.reduce((t, i) => t + i.preco_centavos, 0), 0);
  const faltas = deCliente.filter((a) => a.status === 'faltou').length;
  const ultimaVisita = concluidos.reduce((ultima, a) => (ultima === null || a.data > ultima ? a.data : ultima), null);
  return { proximos, historico, totalGasto, faltas, ultimaVisita };
}

export function formatarTelefone(texto) {
  const d = soDigitos(texto);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d === '' ? '' : String(texto).trim();
}
