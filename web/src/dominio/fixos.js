import { chaveMes, deslocarMes } from './financas.js';
import { somarMeses } from './parcelas.js';

// Gastos fixos do mês anterior que ainda não foram lançados em `mes` (um por fixo_id).
export function fixosPendentes(gastos, mes, hoje) {
  if (mes > chaveMes(hoje)) return [];
  const ativos = gastos.filter((g) => !g.deleted_at && g.fixo_id);
  const jaLancados = new Set(ativos.filter((g) => chaveMes(g.data) === mes).map((g) => g.fixo_id));
  const anterior = deslocarMes(mes, -1);
  const vistos = new Set();
  return ativos.filter((g) => {
    if (chaveMes(g.data) !== anterior || jaLancados.has(g.fixo_id) || vistos.has(g.fixo_id)) return false;
    vistos.add(g.fixo_id);
    return true;
  });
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
