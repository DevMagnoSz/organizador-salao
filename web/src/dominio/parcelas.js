// Parcelamento no crédito: divide o total em n gastos mensais (a 1ª leva a sobra dos centavos).

const dois = (n) => String(n).padStart(2, '0');

// Mesmo dia, n meses depois; limitado ao último dia do mês ('2026-01-31' + 1 → '2026-02-28').
export function somarMeses(data, n) {
  const [ano, mes, dia] = data.split('-').map(Number);
  const alvo = new Date(ano, mes - 1 + n, 1);
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  return `${alvo.getFullYear()}-${dois(alvo.getMonth() + 1)}-${dois(Math.min(dia, ultimo))}`;
}

export function parcelar(gasto, n, gerarId = () => crypto.randomUUID()) {
  const base = Math.floor(gasto.valor_centavos / n);
  const sobra = gasto.valor_centavos - base * n;
  const parcelasId = gerarId();
  return Array.from({ length: n }, (_, i) => ({
    ...gasto,
    id: gerarId(),
    valor_centavos: i === 0 ? base + sobra : base,
    data: somarMeses(gasto.data, i),
    parcelas_id: parcelasId,
    parcela: i + 1,
    parcelas: n,
    fixo_id: null,
  }));
}
