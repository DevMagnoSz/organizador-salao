import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixosPendentes, lancarFixos } from './fixos.js';

const g = (id, data, fixo_id = null, extra = {}) => ({ id, data, fixo_id, valor_centavos: 5000, deleted_at: null, updated_at: 'x', ...extra });
const HOJE = '2026-11-20';

test('fixosPendentes traz os fixos do mês anterior ainda não lançados', () => {
  const gastos = [g('a', '2026-10-05', 'F1'), g('b', '2026-10-06', 'F2'), g('c', '2026-10-07'), g('d', '2026-11-05', 'F2')];
  assert.deepEqual(fixosPendentes(gastos, '2026-11', HOJE).map((x) => x.id), ['a']);
});

test('fixosPendentes ignora excluídos, repetidos e meses futuros', () => {
  const gastos = [g('a', '2026-10-05', 'F1', { deleted_at: 'z' }), g('b', '2026-10-05', 'F2'), g('c', '2026-10-09', 'F2'), g('d', '2026-11-05', 'F3', { deleted_at: 'z' })];
  assert.deepEqual(fixosPendentes(gastos, '2026-11', HOJE).map((x) => x.id), ['b']);
  assert.deepEqual(fixosPendentes(gastos, '2026-12', HOJE), []);
  assert.deepEqual(fixosPendentes([g('e', '2026-11-05', 'F4')], '2026-12', '2026-12-01').map((x) => x.id), ['e']);
});

test('lancarFixos copia para o mês, limitando ao fim e limpando campos', () => {
  const [novo] = lancarFixos([g('a', '2026-01-31', 'F1', { parcelas_id: 'p', parcela: 1, parcelas: 2 })], '2026-02', () => 'novo');
  assert.equal(novo.id, 'novo');
  assert.equal(novo.fixo_id, 'F1');
  assert.equal(novo.data, '2026-02-28');
  assert.equal(novo.deleted_at, null);
  assert.ok(!('updated_at' in novo));
  assert.deepEqual([novo.parcelas_id, novo.parcela, novo.parcelas], [null, null, null]);
});
