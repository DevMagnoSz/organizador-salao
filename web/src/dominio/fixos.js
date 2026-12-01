import { chaveMes } from './financas.js';
import { somarMeses } from './parcelas.js';

// Um por fixo_id: o lançamento mais recente, que é o modelo dos próximos meses. Ordem pelo dia do mês.
export function listarFixos(gastos) {
  const ultimos = new Map();
  for (const g of gastos) {
    if (g.deleted_at || !g.fixo_id) continue;
    const atual = ultimos.get(g.fixo_id);
    if (!atual || g.data > atual.data) ultimos.set(g.fixo_id, g);
  }
  return [...ultimos.values()].sort((a, b) => a.data.slice(8).localeCompare(b.data.slice(8)));
}

// Fixos lançados antes de `mes` que ainda faltam em `mes` (o último lançamento de cada um).
export function fixosPendentes(gastos, mes, hoje) {
  if (mes > chaveMes(hoje)) return [];
  const ate = gastos.filter((g) => !g.deleted_at && g.fixo_id && chaveMes(g.data) <= mes);
  const jaLancados = new Set(ate.filter((g) => chaveMes(g.data) === mes).map((g) => g.fixo_id));
  return listarFixos(ate.filter((g) => !jaLancados.has(g.fixo_id)));
}

// Parar de repetir: tira o fixo_id de todos os lançamentos (os gastos continuam).
export function pararFixo(gastos, fixoId) {
  return gastos.filter((g) => g.fixo_id === fixoId && !g.deleted_at).map((g) => ({ ...g, fixo_id: null }));
}

// Cópias dos pendentes em `mes`, mesmo dia (limitado ao fim do mês).
export function lancarFixos(pendentes, mes, gerarId = () => crypto.randomUUID()) {
  return pendentes.map(({ updated_at: _atualizado, ...g }) => ({
    ...g,
    id: gerarId(),
    data: somarMeses(`${mes}-${g.data.slice(8)}`, 0),
    deleted_at: null,
    parcelas_id: null,
    parcela: null,
    parcelas: null,
  }));
}
