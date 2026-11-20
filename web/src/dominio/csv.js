// Exportação de gastos em CSV (separador ';', decimal ',', BOM para o Excel). Funções puras.
import { FORMAS_PAGAMENTO, nomeCategoria, textoDeCentavos } from './financas.js';

const CABECALHO = ['Data', 'Descrição', 'Categoria', 'Pagamento', 'Valor', 'Notas'];

const campo = (valor) => {
  const texto = String(valor ?? '');
  return /[;"\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
};

// 'AAAA-MM-DD' → 'DD/MM/AAAA' (texto, sem Date para não cair no fuso).
const dataBrasil = (data) => {
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
};

export function gerarCsv(gastos, categorias) {
  const ordenados = [...gastos].sort((a, b) => a.data.localeCompare(b.data));
  const linhas = ordenados.map((g) => [
    dataBrasil(g.data),
    g.descricao,
    nomeCategoria(g.categoria_id, categorias),
    FORMAS_PAGAMENTO.find((f) => f.id === g.forma_pagamento)?.nome ?? g.forma_pagamento,
    textoDeCentavos(g.valor_centavos),
    g.notas,
  ]);
  return '﻿' + [CABECALHO, ...linhas].map((l) => l.map(campo).join(';')).join('\r\n');
}
