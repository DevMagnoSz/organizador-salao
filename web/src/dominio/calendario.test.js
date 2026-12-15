import test from 'node:test';
import assert from 'node:assert/strict';
import { chaveDia, diasDaSemana, semanasDoMes } from './calendario.js';

test('chaveDia com zero à esquerda', () => {
  assert.equal(chaveDia(new Date(2026, 0, 5)), '2026-01-05');
});

test('diasDaSemana: domingo a sábado, atravessa o mês', () => {
  assert.deepEqual(diasDaSemana(new Date(2026, 9, 1)).map(chaveDia), // quinta, 1º de outubro
    ['2026-09-27', '2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-03']);
});

test('semanasDoMes: dezembro/2026 começa na terça e termina no sábado; fevereiro/2026 cabe em 4 semanas', () => {
  const dez = semanasDoMes('2026-12-15');
  assert.equal(dez.length, 5);
  assert.deepEqual(dez[0], [null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
  assert.equal(dez[4][4], '2026-12-31');
  assert.equal(dez[4][5], null);
  assert.equal(semanasDoMes('2026-02-10').length, 4);
});
