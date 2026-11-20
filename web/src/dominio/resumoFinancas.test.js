import { test } from 'node:test';
import assert from 'node:assert/strict';
import { variacao, periodoFatura, totalFatura, progressoOrcamento } from './resumoFinancas.js';

test('variacao compara com o mês anterior', () => {
  assert.equal(variacao(112, 100), 12);
  assert.equal(variacao(92, 100), -8);
  assert.equal(variacao(100, 100), 0);
  assert.equal(variacao(50, 0), null);
});

test('periodoFatura antes e depois do fechamento', () => {
  assert.deepEqual(periodoFatura('2026-11-10', 20), { de: '2026-10-21', ate: '2026-11-20' });
  assert.deepEqual(periodoFatura('2026-11-20', 20), { de: '2026-10-21', ate: '2026-11-20' });
  assert.deepEqual(periodoFatura('2026-11-21', 20), { de: '2026-11-21', ate: '2026-12-20' });
});

test('periodoFatura vira o ano', () => {
  assert.deepEqual(periodoFatura('2026-12-25', 5), { de: '2026-12-06', ate: '2027-01-05' });
  assert.deepEqual(periodoFatura('2027-01-03', 5), { de: '2026-12-06', ate: '2027-01-05' });
});

test('totalFatura soma só crédito ativo dentro do período', () => {
  const gastos = [
    { valor_centavos: 1000, data: '2026-10-21', forma_pagamento: 'credito', deleted_at: null },
    { valor_centavos: 2000, data: '2026-11-20', forma_pagamento: 'credito', deleted_at: null },
    { valor_centavos: 4000, data: '2026-11-21', forma_pagamento: 'credito', deleted_at: null },
    { valor_centavos: 8000, data: '2026-11-05', forma_pagamento: 'pix', deleted_at: null },
    { valor_centavos: 16000, data: '2026-11-05', forma_pagamento: 'credito', deleted_at: '2026-11-06' },
  ];
  assert.equal(totalFatura(gastos, { de: '2026-10-21', ate: '2026-11-20' }), 3000);
});

test('progressoOrcamento limita a 1 e marca quando passa', () => {
  assert.deepEqual(progressoOrcamento(500, 1000), { fracao: 0.5, passou: false });
  assert.deepEqual(progressoOrcamento(1000, 1000), { fracao: 1, passou: false });
  assert.deepEqual(progressoOrcamento(1500, 1000), { fracao: 1, passou: true });
});
