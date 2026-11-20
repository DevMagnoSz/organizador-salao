// Único ponto do front que lê e grava os dados — agora no próprio aparelho (IndexedDB), sem servidor.
// Mantém as mesmas funções da antiga API HTTP; os hooks não precisam saber onde os dados ficam.
import { listar, ler, gravar, transacao, comoPromessa, exportarTudo } from './bancoLocal.js';
import {
  validarId, validarAtividade, validarSenha, validarGrupoSenhas, validarCategoriaGasto, validarGasto,
} from '../dominio/validacao.js';

const TRINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;
const agoraIso = () => new Date().toISOString();
const ativos = (lista) => lista.filter((r) => !r.deleted_at);
const porNome = (campo) => (a, b) => a[campo].localeCompare(b[campo], 'pt-BR', { sensitivity: 'base' });

async function excluirLogicamente(tabela, id) {
  validarId(id);
  const registro = await ler(tabela, id);
  if (registro && !registro.deleted_at) await gravar(tabela, { ...registro, deleted_at: agoraIso(), updated_at: agoraIso() });
}

// Atividades
export async function listarAtividades() {
  const lista = ativos(await listar('atividades'));
  // Com início primeiro (em ordem), depois as sem data; empate pelo título — como o servidor fazia.
  return lista.sort((a, b) => (!a.inicio - !b.inicio) || (a.inicio ?? '').localeCompare(b.inicio ?? '')
    || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}

export const salvarAtividade = (atividade) => gravar('atividades', validarAtividade(atividade));

export const excluirAtividade = (id) => excluirLogicamente('atividades', id);

// Senhas (Apagadas continuam na lista por 30 dias; depois somem de vez)
export async function listarSenhas() {
  const limite = new Date(Date.now() - TRINTA_DIAS_MS).toISOString();
  const lista = await transacao(['senhas'], 'readwrite', async ({ senhas }) => {
    const todas = await comoPromessa(senhas.getAll());
    for (const s of todas) if (s.deleted_at && s.deleted_at < limite) senhas.delete(s.id);
    return todas.filter((s) => !s.deleted_at || s.deleted_at >= limite);
  });
  return lista.sort(porNome('titulo'));
}

export async function salvarSenha(credencial) {
  return gravar('senhas', validarSenha(credencial, await listar('grupos_senhas')));
}

// definitivo = false manda para Apagadas; true apaga de vez.
export async function apagarSenha(id, definitivo = false) {
  if (!definitivo) return excluirLogicamente('senhas', id);
  validarId(id);
  await transacao(['senhas'], 'readwrite', ({ senhas }) => { senhas.delete(id); });
}

export const listarGruposSenhas = async () => (await listar('grupos_senhas')).sort(porNome('nome'));

export async function salvarGrupoSenhas(grupo) {
  return gravar('grupos_senhas', validarGrupoSenhas(grupo, await listar('grupos_senhas')));
}

// Apagar o grupo não apaga senhas: elas ficam sem grupo.
export async function apagarGrupoSenhas(id) {
  validarId(id);
  await transacao(['grupos_senhas', 'senhas'], 'readwrite', async ({ grupos_senhas, senhas }) => {
    for (const s of await comoPromessa(senhas.getAll())) if (s.grupo_id === id) senhas.put({ ...s, grupo_id: null });
    grupos_senhas.delete(id);
  });
}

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
