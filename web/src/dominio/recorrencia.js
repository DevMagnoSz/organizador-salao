// Atividades que se repetem: as ocorrências são calculadas na leitura, nunca gravadas. Datas no fuso local.
import { chaveDia } from './calendario.js';

const repete = (a) => !!a.repeticao && !!a.inicio;

// Nome de cada repetição (formulário e leitor de tela).
export const REPETICOES = { diaria: 'Todo dia', diasuteis: 'Dias úteis (seg. a sex.)', semanal: 'Toda semana', mensal: 'Todo mês' };

const PASSO_DIAS = { diaria: 1, diasuteis: 1, semanal: 7 };
const UM_DIA_MS = 24 * 60 * 60 * 1000;

// Data da k-ésima repetição (0 = a original). Dia útil pula sábado e domingo; mensal no dia 31 pula
// os meses curtos → null.
function enesima(base, repeticao, k) {
  const passo = PASSO_DIAS[repeticao];
  if (passo) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + passo * k, base.getHours(), base.getMinutes());
    return repeticao === 'diasuteis' && (d.getDay() === 0 || d.getDay() === 6) ? null : d;
  }
  const d = new Date(base.getFullYear(), base.getMonth() + k, base.getDate(), base.getHours(), base.getMinutes());
  return d.getDate() === base.getDate() ? d : null;
}

// Primeiro k que pode cair em `de` (um passo antes, por segurança com horário de verão).
function primeiroK(base, repeticao, de) {
  const passo = PASSO_DIAS[repeticao];
  const k = passo
    ? Math.floor((de - base) / (passo * UM_DIA_MS))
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

// "Editar só este dia": a série pula o dia e a ocorrência vira modelo de uma atividade avulsa (sem id;
// o formulário gera ao salvar).
export function separarOcorrencia(serie, ocorrencia) {
  const { id, updated_at, ocorrencia: dia, ...resto } = ocorrencia;
  return { serie: pularOcorrencia(serie, dia), avulsa: { ...resto, repeticao: null, excecoes: [] } };
}

// Chave única para listas (várias ocorrências têm o mesmo id).
export const chaveOcorrencia = (a) => (a.ocorrencia ? `${a.id}:${a.ocorrencia}` : a.id);
