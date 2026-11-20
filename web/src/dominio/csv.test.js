import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarCsv } from './csv.js';

const categorias = [
  { id: 'c1', nome: 'Casa', pai_id: null },
  { id: 's1', nome: 'Luz', pai_id: 'c1' },
];

test('começa com BOM e cabeçalho', () => {
  const csv = gerarCsv([], categorias);
  assert.equal(csv, '﻿Data;Descrição;Categoria;Pagamento;Valor;Notas');
});

test('formata data, valor, categoria e pagamento', () => {
  const csv = gerarCsv([
    { data: '2026-11-05', descricao: 'Conta', categoria_id: 's1', forma_pagamento: 'pix', valor_centavos: 123456, notas: '' },
  ], categorias);
  assert.equal(csv.split('\r\n')[1], '05/11/2026;Conta;Casa › Luz;Pix;1234,56;');
});

test('escapa ; " quebra de linha entre aspas, dobrando aspas', () => {
  const csv = gerarCsv([
    { data: '2026-11-01', descricao: 'a;b "c"', categoria_id: null, forma_pagamento: 'debito', valor_centavos: 500, notas: 'x\ny' },
  ], categorias);
  assert.equal(csv.slice(1), 'Data;Descrição;Categoria;Pagamento;Valor;Notas\r\n01/11/2026;"a;b ""c""";Sem categoria;Débito;5,00;"x\ny"');
});

test('ordena por data crescente', () => {
  const csv = gerarCsv([
    { data: '2026-11-10', descricao: 'b', categoria_id: null, forma_pagamento: 'pix', valor_centavos: 100, notas: '' },
    { data: '2026-11-02', descricao: 'a', categoria_id: null, forma_pagamento: 'pix', valor_centavos: 100, notas: '' },
  ], categorias);
  const linhas = csv.split('\r\n');
  assert.match(linhas[1], /^02\/11\/2026;a;/);
  assert.match(linhas[2], /^10\/11\/2026;b;/);
});
