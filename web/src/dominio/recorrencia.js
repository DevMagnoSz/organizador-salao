// Atividades que se repetem: as ocorrências são calculadas na leitura, nunca gravadas. Datas no fuso local.
import { chaveDia } from './calendario.js';

const repete = (a) => !!a.repeticao && !!a.inicio;

// Data da k-ésima repetição (0 = a original). Mensal no dia 31 pula os meses curtos → null.
function enesima(base, repeticao, k) {
  if (repeticao === 'semanal') {
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + 7 * k, base.getHours(), base.getMinutes());
  }
  const d = new Date(base.getFullYear(), base.getMonth() + k, base.getDate(), base.getHours(), base.getMinutes());
  return d.getDate() === base.getDate() ? d : null;
}

// Primeiro k que pode cair em `de` (um passo antes, por segurança com horário de verão).
function primeiroK(base, repeticao, de) {
  const k = repeticao === 'semanal'
    ? Math.floor((de - base) / (7 * 24 * 60 * 60 * 1000))
    : (de.getFullYear() - base.getFullYear()) * 12 + de.getMonth() - base.getMonth();
  return Math.max(0, k - 1);
}

// Devolve as atividades que não se repetem como estão, mais uma ocorrência de cada série por data em [de, ate).
// Ocorrência = { ...serie, inicio, fim, ocorrencia: 'AAAA-MM-DD' } — o id continua o da série.
export function expandirOcorrencias(atividades, de, ate) {
  const resultado = [];
  for (const a of atividades) {
    if (!repete(a)) { resultado.push(a); continue; }
    const base = new Date(a.inicio);
    const duracao = a.fim ? new Date(a.fim) - base : null;
    const pulados = new Set(a.excecoes ?? []);
    for (let k = primeiroK(base, a.repeticao, de); ; k++) {
      const inicio = enesima(base, a.repeticao, k);
      if (!inicio) continue;
      if (inicio >= ate) break;
      const dia = chaveDia(inicio);
      if (inicio < de || pulados.has(dia)) continue;
      resultado.push({
        ...a, inicio: inicio.toISOString(), fim: duracao === null ? null : new Date(inicio.getTime() + duracao).toISOString(),
        ocorrencia: dia,
      });
    }
  }
  return resultado;
}

// Pular um dia da série (o dia da ocorrência, 'AAAA-MM-DD').
export const pularOcorrencia = (serie, dia) => ({ ...serie, excecoes: [...(serie.excecoes ?? []), dia] });

// Chave única para listas (várias ocorrências têm o mesmo id).
export const chaveOcorrencia = (a) => (a.ocorrencia ? `${a.id}:${a.ocorrencia}` : a.id);
