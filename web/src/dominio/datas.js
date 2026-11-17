// Datas no fuso local do aparelho, formatadas em pt-BR.
const dois = (n) => String(n).padStart(2, '0');

export function paraCampoDataHora(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

export function deCampoDataHora(valor) {
  return valor ? new Date(valor).toISOString() : null;
}

export function mesmoDia(dataA, dataB) {
  const a = new Date(dataA);
  const b = new Date(dataB);
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const formatoHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const formatoDiaCurto = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
const formatoDataExtensa = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

export function formatarHora(iso) {
  return formatoHora.format(new Date(iso));
}

export function formatarDiaCurto(iso) {
  return formatoDiaCurto.format(new Date(iso));
}

export function formatarDataExtensa(data) {
  const texto = formatoDataExtensa.format(new Date(data));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const minutos = (data) => Math.floor(data.getTime() / 60_000);

export function descreverTempoRelativo(inicio, fim, agora) {
  const ini = new Date(inicio);
  const ag = new Date(agora);
  if (ini <= ag && (fim ? ag <= new Date(fim) : minutos(ini) === minutos(ag))) return 'agora';
  const faltam = minutos(ini) - minutos(ag);
  if (ini <= ag || faltam < 1 || faltam > 120) return '';
  if (faltam < 60) return `em ${faltam} min`;
  const horas = Math.floor(faltam / 60);
  const resto = faltam % 60;
  return resto ? `em ${horas} h ${resto} min` : `em ${horas} h`;
}

// Início sugerido ao criar a partir de um dia do calendário: hoje → próxima hora cheia; outro dia → 09:00.
export function sugerirInicio(dia, agora) {
  if (mesmoDia(dia, agora)) {
    const proximaHora = new Date(agora);
    proximaHora.setHours(proximaHora.getHours() + 1, 0, 0, 0);
    return proximaHora;
  }
  return new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 9, 0);
}

const UMA_HORA_MS = 60 * 60 * 1000;

// Formulário: ao escolher o início, o fim acompanha no mesmo dia (como no Calendário do iPhone).
// Valores no formato do campo datetime-local. Havia fim válido: mantém a duração; senão, início + 1 h.
// Início apagado apaga o fim.
export function fimAoMudarInicio(inicioAnterior, novoInicio, fimAtual) {
  if (!novoInicio) return ''; // sem início (tarefa sem data) não tem fim
  const novo = new Date(novoInicio);
  const duracao = inicioAnterior && fimAtual && new Date(fimAtual) >= new Date(inicioAnterior)
    ? new Date(fimAtual) - new Date(inicioAnterior)
    : UMA_HORA_MS;
  return paraCampoDataHora(new Date(novo.getTime() + duracao).toISOString());
}
