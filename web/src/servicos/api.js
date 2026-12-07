// Único ponto do front que lê e grava os dados — agora no próprio aparelho (IndexedDB), sem servidor.
// Mantém as mesmas funções da antiga API HTTP; os hooks não precisam saber onde os dados ficam.
import { listar, ler, gravar, apagar, transacao, comoPromessa, exportarTudo } from './bancoLocal.js';
import { EXPEDIENTE_PADRAO, TEXTO_MOTIVO, motivoOcupado, ocupaHorario } from '../dominio/horarios.js';
import { pacoteValido, saldoDoPacote } from '../dominio/pacotes.js';
import {
  ErroValidacao, validarId, validarCategoriaGasto, validarGasto, validarCliente, validarServico, validarPacote,
  validarVendaPacote, validarAgendamento, validarBloqueio, validarFolga, validarExpediente,
} from '../dominio/validacao.js';

const agoraIso = () => new Date().toISOString();
const ativos = (lista) => lista.filter((r) => !r.deleted_at);
const porNome = (campo) => (a, b) => a[campo].localeCompare(b[campo], 'pt-BR', { sensitivity: 'base' });

async function excluirLogicamente(tabela, id) {
  validarId(id);
  const registro = await ler(tabela, id);
  if (registro && !registro.deleted_at) await gravar(tabela, { ...registro, deleted_at: agoraIso(), updated_at: agoraIso() });
}

// Salão. Regras de integridade que dependem de outras tabelas ficam aqui.
const hojeLocal = () => new Date().toLocaleDateString('sv'); // AAAA-MM-DD no fuso do aparelho

export const listarClientes = () => listar('clientes'); // inclui apagadas: o histórico ainda mostra o nome
export const listarServicos = async () => ativos(await listar('servicos')).sort(porNome('nome'));
export const listarPacotes = async () => ativos(await listar('pacotes')).sort(porNome('nome'));
export const listarVendasPacotes = () => listar('pacotes_clientes');
export const listarAgendamentos = async () => ativos(await listar('agendamentos'));
export const listarBloqueios = () => listar('bloqueios');
export const listarFolgas = () => listar('folgas');
export const lerExpediente = async () => (await ler('configuracoes', 'expediente')) ?? EXPEDIENTE_PADRAO;

export const salvarCliente = (cliente) => gravar('clientes', validarCliente(cliente));

// Cliente com horário marcado daqui para a frente não sai: cancele os horários antes.
export async function excluirCliente(id) {
  const hoje = hojeLocal();
  if ((await listarAgendamentos()).some((a) => a.cliente_id === id && a.status === 'agendado' && a.data >= hoje)) {
    throw new ErroValidacao('Ela tem horário marcado. Cancele o horário antes de excluir.');
  }
  await excluirLogicamente('clientes', id);
}

export async function salvarServico(servico) {
  return gravar('servicos', validarServico(servico, await listar('servicos')));
}

// Serviço que está num pacote não sai (os atendimentos guardam cópia do nome e do preço).
export async function excluirServico(id) {
  const pacote = (await listarPacotes()).find((p) => p.itens.some((i) => i.servico_id === id));
  if (pacote) throw new ErroValidacao(`Esse serviço está no pacote “${pacote.nome}”. Tire-o do pacote antes.`);
  await excluirLogicamente('servicos', id);
}

export async function salvarPacote(pacote) {
  return gravar('pacotes', validarPacote(pacote, await listar('pacotes'), await listarServicos()));
}

// Pacotes já vendidos continuam valendo (a venda guarda a própria cópia).
export const excluirPacote = (id) => excluirLogicamente('pacotes', id);

export async function salvarVendaPacote(venda) {
  return gravar('pacotes_clientes', validarVendaPacote(venda, await listarClientes()));
}

// Horário livre (salvo encaixe) e saldo de pacote. Cancelado e "faltou" não precisam de nenhum dos dois.
export async function salvarAgendamento(agendamento) {
  const [clientes, agendamentos, bloqueios, folgas, expediente, vendas] = await Promise.all([
    listarClientes(), listarAgendamentos(), listarBloqueios(), listarFolgas(), lerExpediente(), listarVendasPacotes(),
  ]);
  const a = validarAgendamento(agendamento, clientes);
  if (!ocupaHorario(a)) return gravar('agendamentos', a);
  if (!a.encaixe) {
    const ocupado = motivoOcupado(a.data, a.inicio_min, a.duracao_min, { expediente, folgas, bloqueios, agendamentos }, a.id);
    if (ocupado) throw new ErroValidacao(`${TEXTO_MOTIVO[ocupado.motivo]} Escolha outro horário ou marque como encaixe.`);
  }
  const usados = new Map();
  for (const item of a.itens) {
    if (!item.pacote_cliente_id) continue;
    const venda = vendas.find((v) => v.id === item.pacote_cliente_id);
    if (!venda || venda.cliente_id !== a.cliente_id || !pacoteValido(venda, a.data)) throw new ErroValidacao('O pacote não vale nesse dia.');
    const chave = `${venda.id}:${item.servico_id}`;
    usados.set(chave, (usados.get(chave) ?? 0) + 1);
    const saldo = saldoDoPacote(venda, agendamentos, a.id).find((s) => s.servico_id === item.servico_id);
    if (!saldo || usados.get(chave) > saldo.restantes) throw new ErroValidacao(`O pacote “${venda.nome}” não tem mais sessões de ${item.nome}.`);
  }
  return gravar('agendamentos', a);
}

export const salvarBloqueio = (bloqueio) => gravar('bloqueios', validarBloqueio(bloqueio));
export const apagarBloqueio = (id) => apagar('bloqueios', validarId(id));

// Vários dias de uma vez (férias): tudo grava ou nada grava.
export async function salvarFolgas(lista) {
  const validadas = lista.map(validarFolga);
  await transacao(['folgas'], 'readwrite', ({ folgas }) => { for (const f of validadas) folgas.put(f); });
  return validadas;
}
export const apagarFolga = (dia) => apagar('folgas', dia);

export const salvarExpediente = (expediente) => gravar('configuracoes', validarExpediente(expediente));

// Finanças
export async function listarGastos() {
  return ativos(await listar('gastos'))
    .sort((a, b) => b.data.localeCompare(a.data) || b.updated_at.localeCompare(a.updated_at));
}

export async function salvarGasto(gasto) {
  return gravar('gastos', validarGasto(gasto, await listar('categorias_gastos')));
}

export const excluirGasto = (id) => excluirLogicamente('gastos', id);

// Vários de uma vez (parcelas, fixos lançados, desfazer): tudo grava ou nada grava.
export async function salvarGastos(lista) {
  const categorias = await listar('categorias_gastos');
  const validados = lista.map((g) => validarGasto(g, categorias));
  await transacao(['gastos'], 'readwrite', ({ gastos }) => { for (const g of validados) gastos.put(g); });
  return validados;
}

// Excluir uma parcela exclui todas do mesmo parcelamento. Devolve as excluídas (para Desfazer).
export async function excluirParcelas(parcelasId) {
  validarId(parcelasId);
  const agora = agoraIso();
  return transacao(['gastos'], 'readwrite', async ({ gastos }) => {
    const alvo = (await comoPromessa(gastos.getAll())).filter((g) => g.parcelas_id === parcelasId && !g.deleted_at);
    for (const g of alvo) gastos.put({ ...g, deleted_at: agora, updated_at: agora });
    return alvo;
  });
}

export const listarCategoriasGastos = async () => (await listar('categorias_gastos')).sort(porNome('nome'));

export async function salvarCategoriaGasto(categoria) {
  return gravar('categorias_gastos', validarCategoriaGasto(categoria, await listar('categorias_gastos')));
}

// Apagar categoria apaga as subcategorias; os gastos delas ficam "Sem categoria".
export async function apagarCategoriaGasto(id) {
  validarId(id);
  await transacao(['categorias_gastos', 'gastos'], 'readwrite', async ({ categorias_gastos, gastos }) => {
    const apagadas = new Set([id]);
    for (const c of await comoPromessa(categorias_gastos.getAll())) if (c.pai_id === id) apagadas.add(c.id);
    for (const g of await comoPromessa(gastos.getAll())) {
      if (apagadas.has(g.categoria_id)) gastos.put({ ...g, categoria_id: null });
    }
    for (const c of apagadas) categorias_gastos.delete(c);
  });
}

// Ajustes: quantos registros ativos há em cada tabela.
export async function contarRegistros() {
  const tudo = await exportarTudo();
  return Object.fromEntries(Object.entries(tudo).map(([tabela, lista]) => [tabela, ativos(lista).length]));
}
