// Pacotes: N sessões de serviços pagas antes, com validade. Funções puras.
// Venda (pacotes_clientes) guarda uma cópia do pacote: editar o pacote não muda o que já foi vendido.
// O saldo não é gravado: sai dos atendimentos que apontam para a venda (agendado ou concluído usam
// a sessão; cancelado e "faltou" devolvem).
import { ocupaHorario, somarDias } from './horarios.js';

export function venderPacote(pacote, clienteId, inicio, gerarId = () => crypto.randomUUID()) {
  return {
    id: gerarId(),
    cliente_id: clienteId,
    pacote_id: pacote.id,
    nome: pacote.nome,
    itens: pacote.itens.map((i) => ({ ...i })),
    preco_centavos: pacote.preco_centavos,
    inicio,
    fim: somarDias(inicio, pacote.validade_dias), // exclusivo: vale em [inicio, fim)
    cancelado: false,
  };
}

export const pacoteValido = (venda, dia) => !venda.cancelado && venda.inicio <= dia && dia < venda.fim;

// → [{ servico_id, quantidade, usados, restantes }]. `ignorarId` = o atendimento sendo editado.
export function saldoDoPacote(venda, agendamentos, ignorarId = null) {
  return venda.itens.map((item) => {
    let usados = 0;
    for (const a of agendamentos) {
      if (a.id === ignorarId || !ocupaHorario(a)) continue;
      usados += a.itens.filter((i) => i.pacote_cliente_id === venda.id && i.servico_id === item.servico_id).length;
    }
    return { servico_id: item.servico_id, quantidade: item.quantidade, usados, restantes: Math.max(0, item.quantidade - usados) };
  });
}

// Monta os itens do atendimento a partir dos serviços escolhidos. Cada serviço usa uma sessão de um
// pacote válido do cliente no dia (o que vence antes primeiro); sem saldo, cobra o preço do serviço.
// avulsos: ids de serviço que a cliente quer pagar à parte, sem gastar sessão do pacote.
export function montarItens(servicosEscolhidos, vendasDoCliente, agendamentos, dia, ignorarId = null, avulsos = new Set()) {
  const restantes = new Map(); // `${venda}:${servico}` → sessões livres
  const validas = vendasDoCliente.filter((v) => pacoteValido(v, dia)).sort((a, b) => a.fim.localeCompare(b.fim));
  for (const v of validas) {
    for (const s of saldoDoPacote(v, agendamentos, ignorarId)) restantes.set(`${v.id}:${s.servico_id}`, s.restantes);
  }
  return servicosEscolhidos.map((servico) => {
    const venda = !avulsos.has(servico.id) && validas.find((v) => (restantes.get(`${v.id}:${servico.id}`) ?? 0) > 0);
    if (venda) restantes.set(`${venda.id}:${servico.id}`, restantes.get(`${venda.id}:${servico.id}`) - 1);
    return {
      servico_id: servico.id,
      nome: servico.nome,
      duracao_min: servico.duracao_min,
      preco_centavos: venda ? 0 : servico.preco_centavos,
      pacote_cliente_id: venda?.id ?? null,
    };
  });
}

export const somarDuracao = (itens) => itens.reduce((t, i) => t + i.duracao_min, 0);
export const somarPreco = (itens) => itens.reduce((t, i) => t + i.preco_centavos, 0);

// Quanto o pacote custaria avulso e quanto a cliente economiza (serviços apagados não contam).
export function economiaDoPacote(pacote, servicos) {
  const avulso = pacote.itens.reduce((t, i) => t + (servicos.find((s) => s.id === i.servico_id)?.preco_centavos ?? 0) * i.quantidade, 0);
  return { avulso, economia: Math.max(0, avulso - pacote.preco_centavos) };
}
