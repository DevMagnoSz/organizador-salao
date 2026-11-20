// Comparações e totais do início de Finanças. Funções puras.
import { hojeLocal, total } from './financas.js';

// Variação percentual inteira; null quando não há base de comparação.
export function variacao(atual, anterior) {
  if (anterior === 0) return null;
  return Math.round((atual - anterior) / anterior * 100);
}

// Fatura atual pelo dia de fechamento: de (dia seguinte ao fechamento anterior) até fechamento, inclusive.
export function periodoFatura(hoje, diaFechamento) {
  const [ano, mes, dia] = hoje.split('-').map(Number);
  const m = mes - 1;
  if (dia <= diaFechamento) {
    return {
      de: hojeLocal(new Date(ano, m - 1, diaFechamento + 1)),
      ate: hojeLocal(new Date(ano, m, diaFechamento)),
    };
  }
  return {
    de: hojeLocal(new Date(ano, m, diaFechamento + 1)),
    ate: hojeLocal(new Date(ano, m + 1, diaFechamento)),
  };
}

export function totalFatura(gastos, { de, ate }) {
  return total(gastos.filter((g) => !g.deleted_at && g.forma_pagamento === 'credito' && g.data >= de && g.data <= ate));
}

export function progressoOrcamento(gasto, orcamento) {
  return { fracao: Math.min(1, gasto / orcamento), passou: gasto > orcamento };
}
