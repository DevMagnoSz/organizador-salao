// Aviso de conflito de horário no formulário: atividades que se sobrepõem ao candidato.
import { expandirOcorrencias } from './recorrencia.js';

const UM_DIA_MS = 24 * 60 * 60 * 1000;
const UMA_HORA_MS = 60 * 60 * 1000;

// Fim ausente = início + 1 h. Devolve [início, fim] em milissegundos.
const intervalo = (a) => {
  const inicio = new Date(a.inicio).getTime();
  return [inicio, a.fim ? new Date(a.fim).getTime() : inicio + UMA_HORA_MS];
};

export function conflitos(candidato, atividades, idProprio) {
  if (!candidato.inicio || candidato.dia_inteiro) return [];
  const [cInicio, cFim] = intervalo(candidato);
  const validas = atividades.filter((a) => a.id !== idProprio && !a.deleted_at && !a.dia_inteiro);
  return expandirOcorrencias(validas, new Date(cInicio - UM_DIA_MS), new Date(cFim + UM_DIA_MS))
    .filter((a) => {
      if (!a.inicio) return false;
      const [aInicio, aFim] = intervalo(a);
      return aInicio < cFim && cInicio < aFim;
    })
    .sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
}
