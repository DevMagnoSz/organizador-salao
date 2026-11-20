// Busca em atividades e gastos. Funções puras.
import { nomeCategoria } from './financas.js';

const LIMITE = 50;

// Sem acentos e minúsculas: "cafe" acha "Café".
const normalizar = (texto) => String(texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Cada palavra do termo precisa aparecer (E). Termo vazio → nada.
export function buscar(termo, { atividades, gastos, categorias }) {
  const palavras = normalizar(termo).trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return { atividades: [], gastos: [] };
  const casa = (texto) => {
    const alvo = normalizar(texto);
    return palavras.every((palavra) => alvo.includes(palavra));
  };

  const achadasAtividades = atividades
    .filter((a) => !a.deleted_at && casa([a.titulo, a.descricao].join(' ')))
    .sort((a, b) => (b.inicio ?? '').localeCompare(a.inicio ?? '')) // sem data no fim
    .slice(0, LIMITE);

  const achados = gastos
    .filter((g) => !g.deleted_at && casa([g.descricao, g.notas, nomeCategoria(g.categoria_id, categorias)].join(' ')))
    .sort((a, b) => b.data.localeCompare(a.data))
    .slice(0, LIMITE);

  return { atividades: achadasAtividades, gastos: achados };
}
