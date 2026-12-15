import test from 'node:test';
import assert from 'node:assert/strict';
import { chaveDia, diasDaSemana } from './calendario.js';

test('chaveDia com zero à esquerda', () => {
  assert.equal(chaveDia(new Date(2026, 0, 5)), '2026-01-05');
});

test('diasDaSemana: domingo a sábado, atravessa o mês', () => {
  assert.deepEqual(diasDaSemana(new Date(2026, 9, 1)).map(chaveDia), // quinta, 1º de outubro
    ['2026-09-27', '2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-03']);
});
