// Dias da semana da Agenda: funções puras, datas no fuso local.
const dois = (n) => String(n).padStart(2, '0');

export function chaveDia(data) {
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

// Os 7 dias (domingo a sábado) da semana que contém `dia`.
export function diasDaSemana(dia) {
  const domingo = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() - dia.getDay());
  return Array.from({ length: 7 }, (_, i) => new Date(domingo.getFullYear(), domingo.getMonth(), domingo.getDate() + i));
}

// Semanas (domingo a sábado) do mês de `dia` ('AAAA-MM-DD'), como no calendário do iPhone.
// Cada semana tem 7 posições: o dia 'AAAA-MM-DD' ou null fora do mês.
export function semanasDoMes(dia) {
  const [ano, mes] = dia.split('-').map(Number);
  const dias = Array.from({ length: new Date(ano, mes - 1, 1).getDay() }, () => null);
  const total = new Date(ano, mes, 0).getDate();
  for (let d = 1; d <= total; d++) dias.push(`${ano}-${dois(mes)}-${dois(d)}`);
  while (dias.length % 7) dias.push(null);
  return Array.from({ length: dias.length / 7 }, (_, i) => dias.slice(i * 7, i * 7 + 7));
}
