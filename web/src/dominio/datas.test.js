import test from 'node:test';
import assert from 'node:assert/strict';
import {
  paraCampoDataHora, deCampoDataHora, mesmoDia, formatarHora, formatarDiaCurto,
  formatarDataExtensa, descreverTempoRelativo, sugerirInicio, fimAoMudarInicio,
} from './datas.js';

const d = (h, min, dia = 13) => new Date(2026, 10, dia, h, min);

test('campo de data/hora: ida e volta no fuso local', () => {
  const iso = d(14, 30).toISOString();
  assert.equal(paraCampoDataHora(iso), '2026-11-13T14:30');
  assert.equal(deCampoDataHora('2026-11-13T14:30'), iso);
  assert.equal(paraCampoDataHora(null), '');
  assert.equal(deCampoDataHora(''), null);
});

test('mesmoDia usa datas locais', () => {
  assert.equal(mesmoDia(d(0, 0), d(23, 59)), true);
  assert.equal(mesmoDia(d(23, 59), d(0, 0, 14)), false);
});

test('formatadores pt-BR', () => {
  assert.equal(formatarHora(d(9, 5).toISOString()), '09:05');
  assert.equal(formatarHora(d(0, 0).toISOString()), '00:00');
  assert.equal(formatarDiaCurto(d(9, 0, 16).toISOString()), 'seg., 16 de nov.');
  assert.equal(formatarDataExtensa(d(10, 40)), 'Sexta-feira, 13 de novembro');
});

test('tempo relativo: agora', () => {
  assert.equal(descreverTempoRelativo(d(10, 0), d(11, 0), d(10, 0)), 'agora');
  assert.equal(descreverTempoRelativo(d(10, 0), d(11, 0), d(11, 0)), 'agora');
  assert.equal(descreverTempoRelativo(d(10, 0), d(11, 0), d(11, 1)), '');
  assert.equal(descreverTempoRelativo(d(10, 0), null, new Date(2026, 10, 13, 10, 0, 40)), 'agora');
  assert.equal(descreverTempoRelativo(d(10, 0), null, d(10, 1)), '');
});

test('tempo relativo: faltam minutos e horas', () => {
  assert.equal(descreverTempoRelativo(d(11, 30), d(12, 0), d(10, 40)), 'em 50 min');
  assert.equal(descreverTempoRelativo(d(10, 41), null, d(10, 40)), 'em 1 min');
  assert.equal(descreverTempoRelativo(d(11, 40), null, d(10, 40)), 'em 1 h');
  assert.equal(descreverTempoRelativo(d(12, 0), null, d(10, 40)), 'em 1 h 20 min');
  assert.equal(descreverTempoRelativo(d(12, 40), null, d(10, 40)), 'em 2 h');
  assert.equal(descreverTempoRelativo(d(12, 41), null, d(10, 40)), '');
});

test('sugerirInicio: hoje vai para a próxima hora cheia; outro dia, 09:00', () => {
  const agora = new Date(2026, 10, 13, 10, 40);
  assert.deepEqual(sugerirInicio(new Date(2026, 10, 13), agora), new Date(2026, 10, 13, 11, 0));
  assert.deepEqual(sugerirInicio(new Date(2026, 11, 10), agora), new Date(2026, 11, 10, 9, 0));
});

test('fimAoMudarInicio: fim acompanha o início no mesmo dia', () => {
  // sem fim: início + 1 h
  assert.equal(fimAoMudarInicio('', '2026-11-20T09:00', ''), '2026-11-20T10:00');
  // com fim válido: mantém a duração (1h30) ao trocar o dia
  assert.equal(fimAoMudarInicio('2026-11-13T14:00', '2026-11-20T09:00', '2026-11-13T15:30'), '2026-11-20T10:30');
  // fim inválido (antes do início): volta para + 1 h
  assert.equal(fimAoMudarInicio('2026-11-13T14:00', '2026-11-20T09:00', '2026-11-13T13:00'), '2026-11-20T10:00');
  // início apagado (tarefa sem data): fim some junto
  assert.equal(fimAoMudarInicio('2026-11-13T14:00', '', '2026-11-13T15:00'), '');
});
