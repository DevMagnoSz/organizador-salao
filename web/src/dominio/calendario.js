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
