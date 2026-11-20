import { mesmoDia } from './datas.js';

const porInicio = (a, b) => new Date(a.inicio) - new Date(b.inicio);
const porTitulo = (a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR');

// Agrupa como um calendário: o que já passou hoje, o que vem a seguir, os próximos dias.
// Dias anteriores a hoje ficam de fora (só aparecem no Mês).
export function agruparAtividades(atividades, agora) {
  const inicioDeHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const referencia = (a) => new Date(a.fim ?? a.inicio);
  const grupos = { diaInteiro: [], maisCedo: [], aSeguir: null, maisTarde: [], proximosDias: [], semData: [] };
  const restantesHoje = [];

  for (const a of atividades) {
    const inicio = a.inicio ? new Date(a.inicio) : null;
    if (!inicio) {
      grupos.semData.push(a);
    } else if (inicio < inicioDeHoje) {
      continue;
    } else if (!mesmoDia(inicio, agora)) {
      grupos.proximosDias.push(a);
    } else if (a.dia_inteiro) {
      grupos.diaInteiro.push(a);
    } else if (referencia(a) < agora) {
      grupos.maisCedo.push(a);
    } else {
      restantesHoje.push(a);
    }
  }

  grupos.diaInteiro.sort(porTitulo);
  grupos.maisCedo.sort(porInicio);
  grupos.proximosDias.sort(porInicio);
  grupos.semData.sort(porTitulo);
  restantesHoje.sort(porInicio);
  grupos.aSeguir = restantesHoje[0] ?? null;
  grupos.maisTarde = restantesHoje.slice(1);
  return grupos;
}
