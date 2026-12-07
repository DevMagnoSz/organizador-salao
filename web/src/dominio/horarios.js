// Cálculo de horários da agenda. Funções puras.
// Dia = 'AAAA-MM-DD' (calendário local, sem fuso). Horário = minutos desde 00:00 (inicio_min).
//
// Intervalo entre atendimentos (expediente.intervalo_min, limpeza e preparo): todo atendimento ocupa
// a própria duração mais o intervalo depois dele. Para o último do dia poder terminar no fim do
// expediente, cada faixa de trabalho também ganha o intervalo no fim. Assim um atendimento de
// duração d cabe em s se [s, s + d + intervalo] estiver livre — e nunca cola no próximo sem pausa.

export const MINUTOS_DIA = 24 * 60;
const STATUS_OCUPAM = new Set(['agendado', 'concluido']);

const f = (h, m = 0) => h * 60 + m;
const MANHA_TARDE = [{ inicio: f(9), fim: f(12) }, { inicio: f(13), fim: f(19) }];

export const EXPEDIENTE_PADRAO = {
  id: 'expediente',
  // Índice 0 = domingo. Lista vazia = não atende nesse dia da semana.
  semana: [[], MANHA_TARDE, MANHA_TARDE, MANHA_TARDE, MANHA_TARDE, MANHA_TARDE, [{ inicio: f(8), fim: f(14) }]],
  passo_min: 15,
  intervalo_min: 0,
};

// Cancelado e "faltou" liberam o horário.
export const ocupaHorario = (a) => !a.deleted_at && STATUS_OCUPAM.has(a.status);

export function diaDaSemana(dia) {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d).getDay();
}

export function somarDias(dia, n) {
  const [a, m, d] = dia.split('-').map(Number);
  const data = new Date(a, m - 1, d + n);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}

const dois = (n) => String(n).padStart(2, '0');
export const formatarMinutos = (min) => `${dois(Math.floor(min / 60))}:${dois(min % 60)}`;

export function paraMinutos(texto) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(texto ?? '');
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

// 45 → "45 min"; 60 → "1h"; 90 → "1h30".
export function formatarDuracao(min) {
  if (min < 60) return `${min} min`;
  const resto = min % 60;
  return `${Math.floor(min / 60)}h${resto ? dois(resto) : ''}`;
}

// Tira `corte` de cada faixa.
function subtrair(faixas, corte) {
  return faixas.flatMap((r) => {
    if (corte.fim <= r.inicio || corte.inicio >= r.fim) return [r];
    const sobra = [];
    if (corte.inicio > r.inicio) sobra.push({ inicio: r.inicio, fim: corte.inicio });
    if (corte.fim < r.fim) sobra.push({ inicio: corte.fim, fim: r.fim });
    return sobra;
  });
}

// dados = { expediente, folgas, bloqueios, agendamentos } — listas inteiras; aqui se filtra o dia.
export function eFolga(dia, { folgas = [] }) {
  return folgas.some((x) => x.id === dia);
}

export function faixasDeTrabalho(dia, dados) {
  if (eFolga(dia, dados)) return [];
  return (dados.expediente ?? EXPEDIENTE_PADRAO).semana[diaDaSemana(dia)] ?? [];
}

// Faixas de trabalho do dia menos os bloqueios (folga = nenhuma).
function faixasUteis(dia, dados) {
  let faixas = faixasDeTrabalho(dia, dados).map((r) => ({ ...r }));
  for (const b of dados.bloqueios ?? []) if (b.data === dia) faixas = subtrair(faixas, { inicio: b.inicio_min, fim: b.fim_min });
  return faixas;
}

// Trechos em que um atendimento pode começar e terminar, já descontados bloqueios, os outros
// atendimentos e o intervalo depois de cada um. `ignorarId` = o próprio atendimento, ao remarcar.
// Antes de um bloqueio ou do fim do expediente não precisa sobrar intervalo (a limpeza cabe ali).
export function vagasDoDia(dia, dados, ignorarId = null) {
  const intervalo = (dados.expediente ?? EXPEDIENTE_PADRAO).intervalo_min ?? 0;
  let livre = faixasUteis(dia, dados).map((r) => ({ inicio: r.inicio, fim: r.fim + intervalo }));
  for (const a of dados.agendamentos ?? []) {
    if (a.data !== dia || a.id === ignorarId || !ocupaHorario(a)) continue;
    livre = subtrair(livre, { inicio: a.inicio_min, fim: a.inicio_min + a.duracao_min + intervalo });
  }
  return livre.map((r) => ({ inicio: r.inicio, fim: r.fim - intervalo })).filter((r) => r.fim > r.inicio);
}

export function cabe(dia, inicio, duracao, dados, ignorarId = null) {
  return vagasDoDia(dia, dados, ignorarId).some((v) => inicio >= v.inicio && inicio + duracao <= v.fim);
}

// Por que o horário não está livre (o formulário oferece "Encaixar mesmo assim").
// → null (livre) | { motivo: 'folga' | 'fora' | 'bloqueio' | 'intervalo' | 'conflito', agendamento? }
export function motivoOcupado(dia, inicio, duracao, dados, ignorarId = null) {
  if (cabe(dia, inicio, duracao, dados, ignorarId)) return null;
  if (eFolga(dia, dados)) return { motivo: 'folga' };
  const fim = inicio + duracao;
  const sobrepoe = (i, fimOutro) => inicio < fimOutro && fim > i;
  const conflito = (dados.agendamentos ?? []).find((a) => a.data === dia && a.id !== ignorarId && ocupaHorario(a)
    && sobrepoe(a.inicio_min, a.inicio_min + a.duracao_min));
  if (conflito) return { motivo: 'conflito', agendamento: conflito };
  if ((dados.bloqueios ?? []).some((b) => b.data === dia && sobrepoe(b.inicio_min, b.fim_min))) return { motivo: 'bloqueio' };
  const dentro = faixasDeTrabalho(dia, dados).some((r) => inicio >= r.inicio && fim <= r.fim);
  return { motivo: dentro ? 'intervalo' : 'fora' };
}

export const TEXTO_MOTIVO = {
  folga: 'É dia de folga.',
  fora: 'Fica fora do horário de atendimento.',
  bloqueio: 'Cai num horário bloqueado.',
  intervalo: 'Não sobra o intervalo entre atendimentos.',
  conflito: 'Já tem cliente nesse horário.',
};

// Horários possíveis para `duracao`, alinhados ao passo. `naoAntesDe` descarta o que já passou (hoje).
// Recomendado: encosta no começo ou no fim de uma vaga (não deixa buraco), e o primeiro do dia.
export function sugerirHorarios(dia, duracao, dados, { naoAntesDe = 0, ignorarId = null } = {}) {
  const passo = (dados.expediente ?? EXPEDIENTE_PADRAO).passo_min || 15;
  const porInicio = new Map();
  for (const v of vagasDoDia(dia, dados, ignorarId)) {
    const candidatos = new Set();
    for (let s = Math.ceil(Math.max(v.inicio, naoAntesDe) / passo) * passo; s + duracao <= v.fim; s += passo) candidatos.add(s);
    // Encostar no começo e no fim da vaga mesmo fora do passo (ex.: depois de um serviço de 40 min).
    if (v.inicio >= naoAntesDe && v.inicio + duracao <= v.fim) candidatos.add(v.inicio);
    const colado = v.fim - duracao;
    if (colado >= v.inicio && colado >= naoAntesDe) candidatos.add(colado);
    for (const s of candidatos) porInicio.set(s, { inicio: s, fim: s + duracao, recomendado: s === v.inicio || s + duracao === v.fim });
  }
  const lista = [...porInicio.values()].sort((a, b) => a.inicio - b.inicio);
  if (lista[0]) lista[0].recomendado = true;
  return lista;
}

// Próximos horários recomendados a partir de hoje (até `dias` à frente), para o cartão da tela Hoje.
export function proximosHorarios(hoje, agoraMin, duracao, dados, { quantidade = 3, dias = 14 } = {}) {
  const achados = [];
  for (let i = 0; i < dias && achados.length < quantidade; i++) {
    const dia = somarDias(hoje, i);
    for (const s of sugerirHorarios(dia, duracao, dados, { naoAntesDe: i === 0 ? agoraMin : 0 })) {
      if (s.recomendado) achados.push({ data: dia, inicio: s.inicio, fim: s.fim });
      if (achados.length === quantidade) break;
    }
  }
  return achados;
}

// O serviço ativo mais longo que cabe em `minutos` (para "cabe Mão + pé"); null se nenhum cabe.
export function servicoQueCabe(minutos, servicos) {
  return servicos
    .filter((s) => s.ativo !== false && !s.deleted_at && s.duracao_min <= minutos)
    .sort((a, b) => b.duracao_min - a.duracao_min)[0] ?? null;
}

// Linha do dia, em ordem: atendimentos que ocupam horário, bloqueios e vagas.
// `agoraMin` (só hoje) corta as vagas que já passaram.
// → [{ tipo: 'agendamento', inicio, fim, agendamento } | { tipo: 'bloqueio', inicio, fim, bloqueio }
//    | { tipo: 'vaga', inicio, fim, minutos }]
export function linhaDoDia(dia, dados, agoraMin = null) {
  const itens = [];
  for (const a of dados.agendamentos ?? []) {
    if (a.data === dia && ocupaHorario(a)) itens.push({ tipo: 'agendamento', inicio: a.inicio_min, fim: a.inicio_min + a.duracao_min, agendamento: a });
  }
  for (const b of dados.bloqueios ?? []) {
    if (b.data === dia) itens.push({ tipo: 'bloqueio', inicio: b.inicio_min, fim: b.fim_min, bloqueio: b });
  }
  for (const v of vagasDoDia(dia, dados)) {
    const inicio = agoraMin == null ? v.inicio : Math.max(v.inicio, agoraMin);
    if (v.fim > inicio) itens.push({ tipo: 'vaga', inicio, fim: v.fim, minutos: v.fim - inicio });
  }
  const ordem = { bloqueio: 0, agendamento: 1, vaga: 2 };
  return itens.sort((a, b) => a.inicio - b.inicio || ordem[a.tipo] - ordem[b.tipo]);
}

// Quanto do expediente do dia (sem os bloqueios) já está tomado por atendimentos e intervalos.
export function ocupacaoDoDia(dia, dados) {
  const trabalho = faixasUteis(dia, dados).reduce((t, r) => t + r.fim - r.inicio, 0);
  const livre = vagasDoDia(dia, dados).reduce((t, v) => t + v.fim - v.inicio, 0);
  const ocupado = Math.max(0, trabalho - livre);
  return { trabalho, livre, ocupado, percentual: trabalho ? Math.round((ocupado / trabalho) * 100) : 0 };
}
