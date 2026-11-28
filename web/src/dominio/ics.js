// Evento .ics (iCalendar) de uma atividade. Função pura: quem grava o arquivo fica fora.
import { chaveDia } from './calendario.js';

const UMA_HORA_MS = 60 * 60 * 1000;
const FREQUENCIA = { diaria: 'DAILY', diasuteis: 'WEEKLY;BYDAY=MO,TU,WE,TH,FR', semanal: 'WEEKLY', mensal: 'MONTHLY' };

// AAAAMMDDTHHMMSSZ (UTC).
const dataUtc = (data) => data.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

// Escapa texto de propriedade iCalendar.
const escapar = (texto) => texto
  .replace(/\\/g, '\\\\')
  .replace(/;/g, '\\;')
  .replace(/,/g, '\\,')
  .replace(/\r?\n/g, '\\n');

// ponytail: sem dobra de linhas de 75 bytes (o iOS aceita); dobrar se outro calendário reclamar.
export function gerarIcs(atividade, agora) {
  if (!atividade.inicio) throw new Error('Atividade sem data.');
  const inicio = new Date(atividade.inicio);
  const diaInteiro = !!atividade.dia_inteiro;
  const excecoes = atividade.excecoes ?? [];
  const diaSeguinte = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 1);

  const linhaExcecao = (dia) => {
    if (diaInteiro) return `EXDATE;VALUE=DATE:${dia.replace(/-/g, '')}`;
    const [ano, mes, diaDoMes] = dia.split('-').map(Number);
    return `EXDATE:${dataUtc(new Date(ano, mes - 1, diaDoMes, inicio.getHours(), inicio.getMinutes()))}`;
  };

  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Agenda//PT-BR',
    'BEGIN:VEVENT',
    `UID:${atividade.id}@agenda`,
    `DTSTAMP:${dataUtc(agora)}`,
    diaInteiro ? `DTSTART;VALUE=DATE:${chaveDia(inicio).replace(/-/g, '')}` : `DTSTART:${dataUtc(inicio)}`,
    diaInteiro
      ? `DTEND;VALUE=DATE:${chaveDia(diaSeguinte).replace(/-/g, '')}`
      : `DTEND:${dataUtc(atividade.fim ? new Date(atividade.fim) : new Date(inicio.getTime() + UMA_HORA_MS))}`,
    `SUMMARY:${escapar(atividade.titulo)}`,
    ...(atividade.descricao ? [`DESCRIPTION:${escapar(atividade.descricao)}`] : []),
    ...(atividade.repeticao ? [`RRULE:FREQ=${FREQUENCIA[atividade.repeticao]}`, ...excecoes.map(linhaExcecao)] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapar(atividade.titulo)}`,
    diaInteiro ? 'TRIGGER:PT9H' : 'TRIGGER:-PT15M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return linhas.join('\r\n') + '\r\n';
}
