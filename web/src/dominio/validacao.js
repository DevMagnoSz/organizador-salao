// Regras de formato e consistência dos registros (antes ficavam no servidor). Funções puras.
export class ErroValidacao extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroValidacao';
  }
}

const falhar = (mensagem) => { throw new ErroValidacao(mensagem); };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMAS = ['debito', 'credito', 'pix'];
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const mesmoNome = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0;

export function validarId(id) {
  if (typeof id !== 'string' || !UUID.test(id)) falhar('Identificador inválido.');
  return id;
}

const idOpcional = (valor, mensagem) => (valor == null ? null : UUID.test(valor ?? '') ? valor : falhar(mensagem));

function dataHora(campo, valor) {
  if (valor == null) return null;
  const data = typeof valor === 'string' ? new Date(valor) : null;
  if (!data || Number.isNaN(data.getTime())) falhar(`Data inválida: ${campo}.`);
  return data.toISOString();
}

function texto(campo, valor, maximo, aparar = true) {
  valor ??= '';
  if (typeof valor !== 'string') falhar(`Valor inválido: ${campo}.`);
  if (aparar) valor = valor.trim();
  if (valor.length > maximo) falhar(`Valor inválido: ${campo}.`);
  return valor;
}

function nomeObrigatorio(valor, oQue, maximo) {
  const nome = typeof valor === 'string' ? valor.trim() : '';
  if (!nome) falhar(`Informe o ${oQue}.`);
  if (nome.length > maximo) falhar(`O ${oQue} pode ter até ${maximo} caracteres.`);
  return nome;
}

const carimbo = (dados) => dataHora('updated_at', dados.updated_at) ?? new Date().toISOString();

// Dia do calendário 'AAAA-MM-DD', sem fuso: rejeita 2026-02-30 conferindo o ida e volta.
function diaValido(valor, mensagem = 'Data inválida.') {
  const dia = typeof valor === 'string' && DIA.test(valor) ? valor : falhar(mensagem);
  const meiaNoite = new Date(`${dia}T00:00:00Z`);
  if (Number.isNaN(meiaNoite.getTime()) || meiaNoite.toISOString().slice(0, 10) !== dia) falhar(mensagem);
  return dia;
}

const inteiro = (valor, minimo, maximo, mensagem) =>
  (Number.isInteger(valor) && valor >= minimo && valor <= maximo ? valor : falhar(mensagem));

const MINUTOS_DIA = 24 * 60;
const STATUS = ['agendado', 'concluido', 'cancelado', 'faltou'];

// Telefone: só os dígitos, com DDD (10 ou 11). Vazio pode.
export function validarCliente(dados) {
  const telefone = String(dados.telefone ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (telefone && !/^\d{10,11}$/.test(telefone)) falhar('Telefone com DDD: 10 ou 11 números.');
  return {
    id: validarId(dados.id), nome: nomeObrigatorio(dados.nome, 'nome', 80), telefone,
    observacoes: texto('observacoes', dados.observacoes, 1000), updated_at: carimbo(dados), deleted_at: null,
  };
}

export function validarServico(dados, servicos) {
  const nome = nomeObrigatorio(dados.nome, 'nome do serviço', 60);
  if (servicos.some((s) => s.id !== dados.id && !s.deleted_at && mesmoNome(s.nome, nome))) falhar('Já existe um serviço com esse nome.');
  const duracao = dados.duracao_min;
  if (!Number.isInteger(duracao) || duracao < 5 || duracao > 480 || duracao % 5) falhar('Duração entre 5 min e 8 h, de 5 em 5 min.');
  return {
    id: validarId(dados.id), nome, duracao_min: duracao,
    preco_centavos: inteiro(dados.preco_centavos, 0, 100_000_000, 'Preço inválido.'),
    ativo: dados.ativo !== false, updated_at: carimbo(dados), deleted_at: null,
  };
}

function itensDoPacote(itens, servicos) {
  if (!Array.isArray(itens) || itens.length === 0 || itens.length > 20) falhar('Escolha ao menos um serviço.');
  const vistos = new Set();
  return itens.map((i) => {
    if (!servicos.some((s) => s.id === i.servico_id && !s.deleted_at) || vistos.has(i.servico_id)) falhar('Serviço do pacote inválido.');
    vistos.add(i.servico_id);
    return { servico_id: i.servico_id, quantidade: inteiro(i.quantidade, 1, 50, 'Quantidade entre 1 e 50.') };
  });
}

export function validarPacote(dados, pacotes, servicos) {
  const nome = nomeObrigatorio(dados.nome, 'nome do pacote', 60);
  if (pacotes.some((p) => p.id !== dados.id && !p.deleted_at && mesmoNome(p.nome, nome))) falhar('Já existe um pacote com esse nome.');
  return {
    id: validarId(dados.id), nome, itens: itensDoPacote(dados.itens, servicos),
    preco_centavos: inteiro(dados.preco_centavos, 1, 100_000_000, 'Informe o preço do pacote.'),
    validade_dias: inteiro(dados.validade_dias, 1, 730, 'Validade entre 1 e 730 dias.'),
    ativo: dados.ativo !== false, updated_at: carimbo(dados), deleted_at: null,
  };
}

// Venda de pacote: cópia do pacote no dia da venda (os itens podem citar serviço já apagado).
export function validarVendaPacote(dados, clientes) {
  if (!clientes.some((c) => c.id === dados.cliente_id)) falhar('Cliente não encontrada.');
  const inicio = diaValido(dados.inicio);
  const fim = diaValido(dados.fim);
  if (fim <= inicio) falhar('Validade inválida.');
  if (!Array.isArray(dados.itens) || dados.itens.length === 0) falhar('Pacote sem serviços.');
  return {
    id: validarId(dados.id), cliente_id: dados.cliente_id, pacote_id: validarId(dados.pacote_id),
    nome: nomeObrigatorio(dados.nome, 'nome do pacote', 60),
    itens: dados.itens.map((i) => ({ servico_id: validarId(i.servico_id), quantidade: inteiro(i.quantidade, 1, 50, 'Quantidade inválida.') })),
    preco_centavos: inteiro(dados.preco_centavos, 0, 100_000_000, 'Preço inválido.'),
    inicio, fim, cancelado: dados.cancelado === true, updated_at: carimbo(dados),
  };
}

// Formato do atendimento. Horário livre e saldo de pacote são conferidos em servicos/api.js
// (precisam das outras tabelas).
export function validarAgendamento(dados, clientes) {
  if (!clientes.some((c) => c.id === dados.cliente_id)) falhar('Escolha a cliente.');
  const inicio = inteiro(dados.inicio_min, 0, MINUTOS_DIA - 5, 'Horário inválido.');
  const duracao = inteiro(dados.duracao_min, 5, 720, 'Duração entre 5 min e 12 h.');
  if (inicio + duracao > MINUTOS_DIA) falhar('O atendimento precisa terminar no mesmo dia.');
  if (!Array.isArray(dados.itens) || dados.itens.length === 0 || dados.itens.length > 20) falhar('Escolha ao menos um serviço.');
  const itens = dados.itens.map((i) => ({
    servico_id: validarId(i.servico_id),
    nome: nomeObrigatorio(i.nome, 'nome do serviço', 60),
    duracao_min: inteiro(i.duracao_min, 5, 480, 'Duração do serviço inválida.'),
    preco_centavos: inteiro(i.preco_centavos, 0, 100_000_000, 'Preço inválido.'),
    pacote_cliente_id: idOpcional(i.pacote_cliente_id, 'Pacote inválido.'),
  }));
  if (!STATUS.includes(dados.status)) falhar('Situação inválida.');
  return {
    id: validarId(dados.id), cliente_id: dados.cliente_id, data: diaValido(dados.data), inicio_min: inicio,
    duracao_min: duracao, itens, status: dados.status, encaixe: dados.encaixe === true,
    observacoes: texto('observacoes', dados.observacoes, 1000), updated_at: carimbo(dados), deleted_at: null,
  };
}

export function validarBloqueio(dados) {
  const inicio = inteiro(dados.inicio_min, 0, MINUTOS_DIA - 5, 'Horário inválido.');
  const fim = inteiro(dados.fim_min, 5, MINUTOS_DIA, 'Horário inválido.');
  if (fim <= inicio) falhar('O fim precisa ser depois do início.');
  return { id: validarId(dados.id), data: diaValido(dados.data), inicio_min: inicio, fim_min: fim, motivo: texto('motivo', dados.motivo, 80), updated_at: carimbo(dados) };
}

// Folga: o próprio dia é o id.
export function validarFolga(dados) {
  return { id: diaValido(dados.id), motivo: texto('motivo', dados.motivo, 80), updated_at: carimbo(dados) };
}

// Expediente: por dia da semana (0 = domingo), faixas em ordem, sem sobrepor.
export function validarExpediente(dados) {
  if (!Array.isArray(dados.semana) || dados.semana.length !== 7) falhar('Horário de atendimento inválido.');
  const semana = dados.semana.map((faixas) => {
    if (!Array.isArray(faixas) || faixas.length > 4) falhar('Até 4 faixas por dia.');
    const ordenadas = faixas.map((r) => ({
      inicio: inteiro(r.inicio, 0, MINUTOS_DIA - 5, 'Horário inválido.'), fim: inteiro(r.fim, 5, MINUTOS_DIA, 'Horário inválido.'),
    })).sort((a, b) => a.inicio - b.inicio);
    ordenadas.forEach((r, i) => {
      if (r.fim <= r.inicio) falhar('Em cada faixa, o fim precisa ser depois do início.');
      if (i > 0 && r.inicio < ordenadas[i - 1].fim) falhar('As faixas de um dia não podem se sobrepor.');
    });
    return ordenadas;
  });
  if (![5, 10, 15, 20, 30].includes(dados.passo_min)) falhar('Passo da agenda inválido.');
  return { id: 'expediente', semana, passo_min: dados.passo_min, intervalo_min: inteiro(dados.intervalo_min ?? 0, 0, 60, 'Intervalo entre 0 e 60 min.'), updated_at: carimbo(dados) };
}

export function validarCategoriaGasto(dados, categorias) {
  const id = validarId(dados.id);
  const nome = nomeObrigatorio(dados.nome, 'nome da categoria', 60);
  const pai_id = idOpcional(dados.pai_id, 'Categoria não encontrada.');
  if (pai_id) {
    if (pai_id === id) falhar('Categoria não pode ser subcategoria dela mesma.');
    const pai = categorias.find((c) => c.id === pai_id) ?? falhar('Categoria não encontrada.');
    if (pai.pai_id !== null || categorias.some((c) => c.pai_id === id)) falhar('Subcategoria não pode ter subcategorias.');
  }
  if (categorias.some((c) => c.id !== id && c.pai_id === pai_id && mesmoNome(c.nome, nome))) {
    falhar('Já existe uma categoria com esse nome.');
  }
  // Orçamento mensal: só em categoria principal.
  const orcamento = dados.orcamento_centavos ?? null;
  if (orcamento !== null && (!Number.isInteger(orcamento) || orcamento < 1 || orcamento > 10_000_000_000)) falhar('Orçamento inválido.');
  return { id, nome, pai_id, orcamento_centavos: pai_id ? null : orcamento, updated_at: carimbo(dados) };
}

export function validarGasto(dados, categorias) {
  const valor = dados.valor_centavos;
  if (!Number.isInteger(valor) || valor < 1 || valor > 10_000_000_000) falhar('Informe um valor maior que zero.');
  if (!FORMAS.includes(dados.forma_pagamento)) falhar('Forma de pagamento inválida.');
  const dia = diaValido(dados.data);
  const categoria_id = idOpcional(dados.categoria_id, 'Categoria não encontrada.');
  if (categoria_id && !categorias.some((c) => c.id === categoria_id)) falhar('Categoria não encontrada.');
  const fixo_id = idOpcional(dados.fixo_id, 'Gasto fixo inválido.');
  // Parcelas: as três juntas ou nenhuma.
  const parcelas_id = idOpcional(dados.parcelas_id, 'Parcelamento inválido.');
  const { parcela = null, parcelas = null } = dados;
  if (parcelas_id ? !(Number.isInteger(parcelas) && parcelas >= 2 && parcelas <= 24 && Number.isInteger(parcela)
    && parcela >= 1 && parcela <= parcelas) : parcela !== null || parcelas !== null) falhar('Parcelamento inválido.');
  return {
    id: validarId(dados.id), descricao: texto('descricao', dados.descricao, 200), valor_centavos: valor, data: dia,
    forma_pagamento: dados.forma_pagamento, categoria_id, notas: texto('notas', dados.notas, 2000),
    fixo_id, parcelas_id, parcela, parcelas,
    updated_at: carimbo(dados), deleted_at: null,
  };
}
