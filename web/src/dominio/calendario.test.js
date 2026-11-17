import test from 'node:test';
import assert from 'node:assert/strict';
import { chaveDia, montarSemanas, agruparPorDia, nomeDoMes } from './calendario.js';

test('novembro/2026 começa no domingo', () => {
  const semanas = montarSemanas(2026, 10);
  assert.equal(semanas[0][0].getDate(), 1);
  assert.ok(semanas.every((s) => s.length === 7));
});

test('dezembro/2026 começa na terça (2 nulos antes)', () => {
  const semanas = montarSemanas(2026, 11);
  assert.deepEqual(semanas[0].slice(0, 3).map((d) => d && d.getDate()), [null, null, 1]);
  assert.equal(semanas.flat().filter(Boolean).length, 31);
});

test('fevereiro/2026 cabe em 4 semanas', () => {
  assert.equal(montarSemanas(2026, 1).length, 4);
});

test('agruparPorDia agrupa por dia, ordena por início e ignora sem início', () => {
  const porDia = agruparPorDia([
    { id: 'c', inicio: new Date(2026, 10, 13, 16).toISOString() },
    { id: 'a', inicio: new Date(2026, 10, 13, 9).toISOString() },
    { id: 'd', inicio: new Date(2026, 10, 14, 8).toISOString() },
    { id: 'x', inicio: null },
  ]);
  assert.equal(porDia.size, 2);
  assert.deepEqual(porDia.get('2026-11-13').map((a) => a.id), ['a', 'c']);
  assert.deepEqual(porDia.get('2026-11-14').map((a) => a.id), ['d']);
});

test('chaveDia com zero à esquerda', () => {
  assert.equal(chaveDia(new Date(2026, 0, 5)), '2026-01-05');
});

test('nomeDoMes com primeira maiúscula', () => {
  assert.equal(nomeDoMes(2026, 11), 'Dezembro');
});
