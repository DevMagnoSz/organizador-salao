// Ações rápidas do menu "…" de uma atividade. Funções puras: devolvem uma nova atividade.

const inicioDoDia = (data, deslocamentoDias = 0) =>
  new Date(data.getFullYear(), data.getMonth(), data.getDate() + deslocamentoDias);

// Só faz sentido para o que começa hoje ou em dias anteriores.
export function podeMoverParaAmanha(atividade, agora) {
  return !!atividade.inicio && new Date(atividade.inicio) < inicioDoDia(agora, 1);
}

// Leva para amanhã no mesmo horário; o fim anda junto (mantém a duração).
export function moverParaAmanha(atividade, agora) {
  const inicio = new Date(atividade.inicio);
  const amanha = inicioDoDia(agora, 1);
  const destino = new Date(amanha.getFullYear(), amanha.getMonth(), amanha.getDate(), inicio.getHours(), inicio.getMinutes());
  const deslocamento = destino - inicio;
  const deslocar = (iso) => (iso ? new Date(new Date(iso).getTime() + deslocamento).toISOString() : null);
  return { ...atividade, inicio: destino.toISOString(), fim: deslocar(atividade.fim) };
}

// Modelo para uma nova atividade igual (sem id). O formulário gera o id ao salvar.
export function duplicar(atividade) {
  const { id, updated_at, ...resto } = atividade;
  return resto;
}
