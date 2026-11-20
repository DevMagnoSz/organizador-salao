// Calendário mensal: funções puras, datas no fuso local.
const dois = (n) => String(n).padStart(2, '0');

export function chaveDia(data) {
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

// Semanas começando no domingo; posições fora do mês ficam null.
export function montarSemanas(ano, mes) {
  const dias = Array.from({ length: new Date(ano, mes, 1).getDay() }, () => null);
  const total = new Date(ano, mes + 1, 0).getDate();
  for (let dia = 1; dia <= total; dia++) dias.push(new Date(ano, mes, dia));
  while (dias.length % 7) dias.push(null);
  return Array.from({ length: dias.length / 7 }, (_, i) => dias.slice(i * 7, i * 7 + 7));
}

// Atividades com início agrupadas por dia (chaveDia), cada lista ordenada por início.
export function agruparPorDia(atividades) {
  const porDia = new Map();
  const ordenadas = atividades.filter((a) => a.inicio).sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  for (const atividade of ordenadas) {
    const chave = chaveDia(new Date(atividade.inicio));
    porDia.set(chave, [...(porDia.get(chave) ?? []), atividade]);
  }
  return porDia;
}

const formatoMes = new Intl.DateTimeFormat('pt-BR', { month: 'long' });

export function nomeDoMes(ano, mes) {
  const nome = formatoMes.format(new Date(ano, mes, 1));
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

// Os 7 dias (domingo a sábado) da semana que contém `dia`.
export function diasDaSemana(dia) {
  const domingo = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() - dia.getDay());
  return Array.from({ length: 7 }, (_, i) => new Date(domingo.getFullYear(), domingo.getMonth(), domingo.getDate() + i));
}
