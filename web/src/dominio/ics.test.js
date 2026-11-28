import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarIcs } from './ics.js';

const agora = new Date(Date.UTC(2026, 10, 13, 12, 0));
// AAAAMMDDTHHMMSSZ de uma data local, para comparar sem depender do fuso da máquina.
const z = (data) => data.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const linhas = (atividade) => gerarIcs(atividade, agora).split('\r\n');

test('evento simples com início, fim e alerta de 15 min', () => {
  const ics = gerarIcs({
    id: 'a1', titulo: 'Reunião', cor: 'padrao',
    inicio: new Date(2026, 10, 13, 15, 0).toISOString(),
    fim: new Date(2026, 10, 13, 16, 30).toISOString(),
  }, agora);
  assert.equal(ics, [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Agenda//PT-BR',
    'BEGIN:VEVENT', 'UID:a1@agenda', 'DTSTAMP:20261113T120000Z',
    `DTSTART:${z(new Date(2026, 10, 13, 15, 0))}`, `DTEND:${z(new Date(2026, 10, 13, 16, 30))}`,
    'SUMMARY:Reunião',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reunião', 'TRIGGER:-PT15M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n'));
});

test('sem fim, o evento dura 1 h', () => {
  const l = linhas({ id: 'a1', titulo: 'Call', inicio: new Date(2026, 10, 13, 9, 0).toISOString(), fim: null });
  assert.ok(l.includes(`DTEND:${z(new Date(2026, 10, 13, 10, 0))}`));
});

test('dia inteiro usa VALUE=DATE e alerta às 9h', () => {
  const l = linhas({ id: 'a2', titulo: 'Feriado', inicio: new Date(2026, 10, 20).toISOString(), fim: null, dia_inteiro: true });
  assert.ok(l.includes('DTSTART;VALUE=DATE:20261120'));
  assert.ok(l.includes('DTEND;VALUE=DATE:20261121'));
  assert.ok(l.includes('TRIGGER:PT9H'));
});

test('repetição com exceção gera RRULE e EXDATE no horário local do início', () => {
  const l = linhas({
    id: 'a3', titulo: 'Semanal', inicio: new Date(2026, 10, 13, 15, 0).toISOString(), fim: null,
    repeticao: 'semanal', excecoes: ['2026-11-20'],
  });
  assert.ok(l.includes('RRULE:FREQ=WEEKLY'));
  assert.ok(l.includes(`EXDATE:${z(new Date(2026, 10, 20, 15, 0))}`));
});

test('dia inteiro com repetição mensal: EXDATE como data', () => {
  const l = linhas({
    id: 'a4', titulo: 'Mensal', inicio: new Date(2026, 10, 1).toISOString(), fim: null,
    dia_inteiro: true, repeticao: 'mensal', excecoes: ['2026-12-01'],
  });
  assert.ok(l.includes('RRULE:FREQ=MONTHLY'));
  assert.ok(l.includes('EXDATE;VALUE=DATE:20261201'));
});

test('escapa título e descrição', () => {
  const l = linhas({
    id: 'a5', titulo: 'a;b,c\\d', descricao: 'x\ny', inicio: new Date(2026, 10, 13, 9, 0).toISOString(), fim: null,
  });
  assert.ok(l.includes('SUMMARY:a\\;b\\,c\\\\d'));
  assert.ok(l.includes('DESCRIPTION:x\\ny'));
});

test('sem início lança erro', () => {
  assert.throws(() => gerarIcs({ id: 'a6', titulo: 'Sem data', inicio: null }, agora), { message: 'Atividade sem data.' });
});

test('dias úteis viram semanal de segunda a sexta', () => {
  const l = linhas({ id: 'a5', titulo: 'Daily', inicio: new Date(2026, 10, 13, 9).toISOString(), fim: null, repeticao: 'diasuteis' });
  assert.ok(l.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'));
});
