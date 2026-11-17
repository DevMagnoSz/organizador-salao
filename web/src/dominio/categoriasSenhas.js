// Seções da aba Senhas: filtro, contagem, busca e prazo da lixeira. Funções puras.

export const CATEGORIAS = [
  { id: 'todas', nome: 'Todas' },
  { id: 'apagadas', nome: 'Apagadas' },
];

const DIAS_NA_LIXEIRA = 30;
const MS_DIA = 24 * 60 * 60 * 1000;

const ativa = (c) => !c.deleted_at;
const porTitulo = (a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' });
const semAcentos = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const FILTROS = {
  todas: ativa,
  apagadas: (c) => !ativa(c),
};

export function filtrarPorCategoria(credenciais, categoria, problemas) {
  return credenciais.filter((c) => FILTROS[categoria](c, problemas)).sort(porTitulo);
}

export function contarPorCategoria(credenciais, problemas) {
  return Object.fromEntries(
    CATEGORIAS.map(({ id }) => [id, credenciais.filter((c) => FILTROS[id](c, problemas)).length]),
  );
}

export function filtrarPorGrupo(credenciais, grupoId) {
  return credenciais.filter((c) => ativa(c) && c.grupo_id === grupoId).sort(porTitulo);
}

export function contarPorGrupo(credenciais) {
  const contagens = new Map();
  for (const c of credenciais) {
    if (ativa(c) && c.grupo_id) contagens.set(c.grupo_id, (contagens.get(c.grupo_id) ?? 0) + 1);
  }
  return contagens;
}

export function buscarCredenciais(credenciais, termo) {
  const busca = semAcentos(termo).trim();
  if (!busca) return [];
  return credenciais
    .filter((c) => ativa(c) && [c.titulo, c.usuario, c.site].some((campo) => semAcentos(campo).includes(busca)))
    .sort(porTitulo);
}

export function diasParaApagar(credencial, agora) {
  const decorridos = Math.floor((new Date(agora) - new Date(credencial.deleted_at)) / MS_DIA);
  return Math.max(0, DIAS_NA_LIXEIRA - decorridos);
}
