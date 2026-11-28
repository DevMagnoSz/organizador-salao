import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FORMAS_PAGAMENTO, SEM_CATEGORIA, paraCentavos, textoDeCentavos, formatarValor, hojeLocal, chaveMes,
  deslocarMes, nomeMes, nomeMesCurto, rotuloDia, noPeriodo, total, raizDe, subcategoriasDe, raizes,
  nomeCategoria, daCategoria, agrupar, porDia, maisUsadas,
} from './financas.js';

const categorias = [
  { id: 'c2', nome: 'Mercado', pai_id: null },
  { id: 'c1', nome: 'Casa', pai_id: null },
  { id: 's2', nome: 'Água', pai_id: 'c1' },
  { id: 's1', nome: 'Luz', pai_id: 'c1' },
];
let n = 0;
const gasto = (valor, data, categoria_id = null, forma_pagamento = 'pix', extra = {}) => (
  { id: String(++n), valor_centavos: valor, data, categoria_id, forma_pagamento, updated_at: `2026-11-01T00:00:0${n % 10}Z`, deleted_at: null, ...extra }
);
const semNbsp = (t) => t.replace(/ /g, ' ');

test('FORMAS_PAGAMENTO e SEM_CATEGORIA', () => {
  assert.deepEqual(FORMAS_PAGAMENTO.map((f) => f.id), ['debito', 'credito', 'pix']);
  assert.equal(SEM_CATEGORIA, 'sem-categoria');
});

test('paraCentavos aceita os formatos válidos', () => {
  assert.equal(paraCentavos('12'), 1200);
  assert.equal(paraCentavos('12,5'), 1250);
  assert.equal(paraCentavos('12,50'), 1250);
  assert.equal(paraCentavos('1.234,56'), 123456);
  assert.equal(paraCentavos('R$ 1.234,56'), 123456);
  assert.equal(paraCentavos('12.5'), 1250);
  assert.equal(paraCentavos('12.50'), 1250);
  assert.equal(paraCentavos('1.234'), 123400);
  assert.equal(paraCentavos(' 0,99 '), 99);
  assert.equal(paraCentavos('0'), 0);
});

test('paraCentavos rejeita inválidos', () => {
  for (const ruim of ['', '  ', 'abc', '-5', '-5,00', '1,234', '12,345', '1,2,3', 'R$', '12a', null, undefined]) {
    assert.equal(paraCentavos(ruim), null, String(ruim));
  }
});

test('textoDeCentavos e formatarValor', () => {
  assert.equal(textoDeCentavos(123456), '1234,56');
  assert.equal(textoDeCentavos(5), '0,05');
  assert.equal(textoDeCentavos(1200), '12,00');
  assert.equal(semNbsp(formatarValor(123456)), 'R$ 1.234,56');
});

test('hojeLocal e chaveMes', () => {
  assert.equal(hojeLocal(new Date(2026, 10, 5, 23, 59)), '2026-11-05');
  assert.equal(chaveMes('2026-11-16'), '2026-11');
});

test('deslocarMes nas viradas de ano', () => {
  assert.equal(deslocarMes('2026-01', -1), '2025-12');
  assert.equal(deslocarMes('2026-12', 1), '2027-01');
  assert.equal(deslocarMes('2026-03', 0), '2026-03');
  assert.equal(deslocarMes('2026-11', 14), '2028-01');
});

test('nomeMes e nomeMesCurto', () => {
  assert.equal(nomeMes('2026-11'), 'Novembro de 2026');
  assert.equal(nomeMesCurto('2026-11'), 'nov');
  assert.equal(nomeMesCurto('2026-05'), 'mai');
});

test('rotuloDia: Hoje, Ontem e outros, inclusive na virada de mês', () => {
  assert.equal(rotuloDia('2026-11-16', '2026-11-16'), 'Hoje');
  assert.equal(rotuloDia('2026-11-15', '2026-11-16'), 'Ontem');
  assert.equal(rotuloDia('2026-10-31', '2026-11-01'), 'Ontem');
  assert.equal(rotuloDia('2025-12-31', '2026-01-01'), 'Ontem');
  assert.equal(rotuloDia('2026-11-14', '2026-11-16'), 'Sáb., 14 de nov.');
  assert.equal(rotuloDia('2026-11-13', '2026-11-16'), 'Sex., 13 de nov.');
});

test('noPeriodo filtra por mês ou ano e ignora apagados', () => {
  const lista = [gasto(100, '2026-11-01'), gasto(200, '2026-10-31'), gasto(300, '2025-11-01'), gasto(400, '2026-11-02', null, 'pix', { deleted_at: 'x' })];
  assert.deepEqual(noPeriodo(lista, '2026-11').map((g) => g.valor_centavos), [100]);
  assert.deepEqual(noPeriodo(lista, '2026').map((g) => g.valor_centavos), [100, 200]);
  assert.equal(total(lista), 1000);
  assert.equal(total([]), 0);
});

test('categorias: raizDe, raizes, subcategoriasDe, nomeCategoria', () => {
  assert.equal(raizDe('c1', categorias), 'c1');
  assert.equal(raizDe('s1', categorias), 'c1');
  assert.equal(raizDe(null, categorias), null);
  assert.equal(raizDe('x', categorias), null);
  assert.deepEqual(raizes(categorias).map((c) => c.id), ['c1', 'c2']);
  assert.deepEqual(subcategoriasDe('c1', categorias).map((c) => c.id), ['s2', 's1']);
  assert.deepEqual(subcategoriasDe('c2', categorias), []);
  assert.equal(nomeCategoria('s1', categorias), 'Casa › Luz');
  assert.equal(nomeCategoria('c1', categorias), 'Casa');
  assert.equal(nomeCategoria(null, categorias), 'Sem categoria');
  assert.equal(nomeCategoria('x', categorias), 'Sem categoria');
});

test('daCategoria, com SEM_CATEGORIA incluindo categoria inexistente', () => {
  const lista = [gasto(1, '2026-11-01', 'c1'), gasto(2, '2026-11-01', 's1'), gasto(4, '2026-11-01', 'c2'), gasto(8, '2026-11-01', null), gasto(16, '2026-11-01', 'x')];
  assert.deepEqual(daCategoria(lista, 'c1', categorias).map((g) => g.valor_centavos), [1, 2]);
  assert.deepEqual(daCategoria(lista, SEM_CATEGORIA, categorias).map((g) => g.valor_centavos), [8, 16]);
});

test('agrupar por categoria: subcategoria soma na mãe, sem categoria, ordem por total', () => {
  const lista = [
    gasto(1000, '2026-11-01', 's1'), gasto(500, '2026-11-02', 'c1'), gasto(1200, '2026-11-02', 'c2'),
    gasto(300, '2026-11-03', null), gasto(200, '2026-11-03', 'inexistente'),
  ];
  assert.deepEqual(agrupar(lista, 'categoria', categorias), [
    { chave: 'c1', nome: 'Casa', total: 1500, quantidade: 2 },
    { chave: 'c2', nome: 'Mercado', total: 1200, quantidade: 1 },
    { chave: SEM_CATEGORIA, nome: 'Sem categoria', total: 500, quantidade: 2 },
  ]);
});

test('agrupar empata por nome', () => {
  const lista = [gasto(100, '2026-11-01', 'c2'), gasto(100, '2026-11-01', 'c1')];
  assert.deepEqual(agrupar(lista, 'categoria', categorias).map((g) => g.nome), ['Casa', 'Mercado']);
});

test('agrupar por subcategoria', () => {
  const lista = [gasto(100, '2026-11-01', 's1'), gasto(300, '2026-11-01', 'c1'), gasto(50, '2026-11-01', 's1'), gasto(10, '2026-11-01', null)];
  assert.deepEqual(agrupar(lista, 'subcategoria', categorias), [
    { chave: 'c1', nome: 'Casa', total: 300, quantidade: 1 },
    { chave: 's1', nome: 'Casa › Luz', total: 150, quantidade: 2 },
    { chave: SEM_CATEGORIA, nome: 'Sem categoria', total: 10, quantidade: 1 },
  ]);
});

test('agrupar por forma: só as usadas, ordem por total', () => {
  const lista = [gasto(100, '2026-11-01', null, 'pix'), gasto(500, '2026-11-01', null, 'credito'), gasto(50, '2026-11-01', null, 'pix')];
  assert.deepEqual(agrupar(lista, 'forma', categorias), [
    { chave: 'credito', nome: 'Crédito', total: 500, quantidade: 1 },
    { chave: 'pix', nome: 'Pix', total: 150, quantidade: 2 },
  ]);
});

test('agrupar por tempo no mês: um item por dia, inclusive zerados', () => {
  const lista = [gasto(100, '2026-11-01'), gasto(250, '2026-11-01'), gasto(70, '2026-11-30')];
  const dias = agrupar(lista, 'tempo', categorias, '2026-11');
  assert.equal(dias.length, 30);
  assert.deepEqual(dias[0], { chave: '2026-11-01', nome: '1', total: 350, quantidade: 2 });
  assert.deepEqual(dias[1], { chave: '2026-11-02', nome: '2', total: 0, quantidade: 0 });
  assert.deepEqual(dias[29], { chave: '2026-11-30', nome: '30', total: 70, quantidade: 1 });
  assert.equal(agrupar([], 'tempo', categorias, '2028-02').length, 29);
  assert.equal(agrupar([], 'tempo', categorias, '2027-02').length, 28);
  assert.equal(agrupar([], 'tempo', categorias, '2026-12').length, 31);
});

test('agrupar por tempo no ano: 12 meses, inclusive zerados', () => {
  const lista = [gasto(100, '2026-01-10'), gasto(200, '2026-01-20'), gasto(50, '2026-11-02')];
  const meses = agrupar(lista, 'tempo', categorias, '2026');
  assert.equal(meses.length, 12);
  assert.deepEqual(meses[0], { chave: '2026-01', nome: 'jan', total: 300, quantidade: 2 });
  assert.deepEqual(meses[1], { chave: '2026-02', nome: 'fev', total: 0, quantidade: 0 });
  assert.deepEqual(meses[10], { chave: '2026-11', nome: 'nov', total: 50, quantidade: 1 });
});

test('porDia: datas decrescentes, dentro do dia o mais recente primeiro, com total', () => {
  const a = gasto(100, '2026-11-01', null, 'pix', { updated_at: '2026-11-01T10:00:00Z' });
  const b = gasto(200, '2026-11-03', null, 'pix', { updated_at: '2026-11-03T08:00:00Z' });
  const c = gasto(300, '2026-11-01', null, 'pix', { updated_at: '2026-11-01T12:00:00Z' });
  const r = porDia([a, b, c]);
  assert.deepEqual(r.map((d) => d.data), ['2026-11-03', '2026-11-01']);
  assert.deepEqual(r.map((d) => d.total), [200, 400]);
  assert.deepEqual(r[1].gastos, [c, a]);
});

test('maisUsadas: por quantidade de gastos, empate pelo nome, ignora categoria apagada', () => {
  const gastos = [gasto(1, '2026-11-01', 's1'), gasto(1, '2026-11-02', 'c2'), gasto(1, '2026-11-03', 's1'),
    gasto(1, '2026-11-04', 'c1'), gasto(1, '2026-11-05', 'apagada'), gasto(1, '2026-11-06')];
  assert.deepEqual(maisUsadas(gastos, categorias).map((c) => c.id), ['s1', 'c1', 'c2']);
  assert.deepEqual(maisUsadas(gastos, categorias, 1).map((c) => c.id), ['s1']);
});
