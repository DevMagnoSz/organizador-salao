// Regras de formato e consistência dos registros (antes ficavam no servidor). Funções puras.
export class ErroValidacao extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroValidacao';
  }
}

const falhar = (mensagem) => { throw new ErroValidacao(mensagem); };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CORES = ['padrao', 'azul', 'petroleo', 'ambar', 'terracota', 'grafite'];
const FORMAS = ['debito', 'credito', 'pix'];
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

export function validarAtividade(dados) {
  const inicio = dataHora('inicio', dados.inicio);
  const fim = dataHora('fim', dados.fim);
  if (fim && !inicio) falhar('Informe o início antes do fim.');
  if (fim && fim < inicio) falhar('O fim precisa ser depois do início.');
  const descricao = dados.descricao ?? '';
  if (typeof descricao !== 'string' || descricao.length > 2000) falhar('A descrição pode ter até 2000 caracteres.');
  const cor = dados.cor ?? 'padrao';
  if (!CORES.includes(cor)) falhar('Cor inválida.');
  return {
    id: validarId(dados.id), titulo: nomeObrigatorio(dados.titulo, 'título', 200), descricao, inicio, fim, cor,
    updated_at: carimbo(dados), deleted_at: null,
  };
}

const PADRAO_BASE32 = /^[A-Z2-7]+$/;

export function validarSenha(dados, grupos) {
  if (dados.tipo !== 'conta' && dados.tipo !== 'wifi') falhar('Tipo inválido.');
  if (typeof (dados.segredo_2fa ?? '') !== 'string') falhar('Chave de verificação inválida.');
  const segredo = (dados.segredo_2fa ?? '').replace(/\s+/g, '').replace(/=+$/, '').toUpperCase();
  if (segredo && (!PADRAO_BASE32.test(segredo) || segredo.length > 200)) falhar('Chave de verificação inválida.');
  const grupo_id = idOpcional(dados.grupo_id, 'Grupo não encontrado.');
  if (grupo_id && !grupos.some((g) => g.id === grupo_id)) falhar('Grupo não encontrado.');
  return {
    id: validarId(dados.id), tipo: dados.tipo, titulo: nomeObrigatorio(dados.titulo, 'nome', 200),
    usuario: texto('usuario', dados.usuario, 200), senha: texto('senha', dados.senha, 500, false),
    site: texto('site', dados.site, 500), notas: texto('notas', dados.notas, 2000),
    segredo_2fa: segredo, grupo_id, updated_at: carimbo(dados), deleted_at: null,
  };
}

export function validarGrupoSenhas(dados, grupos) {
  const nome = nomeObrigatorio(dados.nome, 'nome do grupo', 60);
  if (grupos.some((g) => g.id !== dados.id && mesmoNome(g.nome, nome))) falhar('Já existe um grupo com esse nome.');
  return { id: validarId(dados.id), nome, updated_at: carimbo(dados) };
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
  return { id, nome, pai_id, updated_at: carimbo(dados) };
}

export function validarGasto(dados, categorias) {
  const valor = dados.valor_centavos;
  if (!Number.isInteger(valor) || valor < 1 || valor > 10_000_000_000) falhar('Informe um valor maior que zero.');
  if (!FORMAS.includes(dados.forma_pagamento)) falhar('Forma de pagamento inválida.');
  // Dia do calendário, sem fuso: rejeita 2026-02-30 conferindo o ida e volta.
  const dia = typeof dados.data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dados.data) ? dados.data : falhar('Data inválida.');
  const meiaNoite = new Date(`${dia}T00:00:00Z`);
  if (Number.isNaN(meiaNoite.getTime()) || meiaNoite.toISOString().slice(0, 10) !== dia) falhar('Data inválida.');
  const categoria_id = idOpcional(dados.categoria_id, 'Categoria não encontrada.');
  if (categoria_id && !categorias.some((c) => c.id === categoria_id)) falhar('Categoria não encontrada.');
  return {
    id: validarId(dados.id), descricao: texto('descricao', dados.descricao, 200), valor_centavos: valor, data: dia,
    forma_pagamento: dados.forma_pagamento, categoria_id, notas: texto('notas', dados.notas, 2000),
    updated_at: carimbo(dados), deleted_at: null,
  };
}
