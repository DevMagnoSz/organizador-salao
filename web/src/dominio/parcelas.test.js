import { test } from 'node:test';
import assert from 'node:assert/strict';
import { somarMeses, parcelar } from './parcelas.js';

let n = 0;
const gerarId = () => `id${++n}`;
const gasto = { id: 'x', valor_centavos: 100000, data: '2026-01-31', forma_pagamento: 'credito', descricao: 'TV' };

test('somarMeses limita ao fim do mês e vira o ano', () => {
  assert.equal(somarMeses('2026-01-31', 1), '2026-02-28');
  assert.equal(somarMeses('2024-01-31', 1), '2024-02-29');
  assert.equal(somarMeses('2026-11-15', 2), '2027-01-15');
  assert.equal(somarMeses('2026-05-10', 0), '2026-05-10');
});

test('parcelar divide com soma exata e sobra na 1ª', () => {
  const lista = parcelar({ ...gasto, valor_centavos: 100001 }, 6, gerarId);
  assert.equal(lista.length, 6);
  assert.equal(lista[0].valor_centavos, 16671);
  assert.ok(lista.slice(1).every((g) => g.valor_centavos === 16666));
  assert.equal(lista.reduce((s, g) => s + g.valor_centavos, 0), 100001);
});

test('parcelar numera, datas, ids e campos copiados', () => {
  const lista = parcelar(gasto, 3, gerarId);
  assert.deepEqual(lista.map((g) => g.data), ['2026-01-31', '2026-02-28', '2026-03-31']);
  assert.deepEqual(lista.map((g) => g.parcela), [1, 2, 3]);
  assert.ok(lista.every((g) => g.parcelas === 3 && g.fixo_id === null && g.descricao === 'TV'));
  assert.equal(new Set(lista.map((g) => g.id)).size, 3);
  assert.equal(new Set(lista.map((g) => g.parcelas_id)).size, 1);
  assert.ok(!lista.some((g) => g.id === g.parcelas_id));
});
