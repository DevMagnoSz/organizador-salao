import test from 'node:test';
import assert from 'node:assert/strict';
import { buscar } from './busca.js';

const categorias = [
  { id: 'mercado', nome: 'Mercado', pai_id: null },
  { id: 'cafe', nome: 'Cafeteria', pai_id: 'mercado' },
];
const ativ = (id, campos = {}) => ({ id, titulo: id, descricao: null, inicio: null, deleted_at: null, ...campos });
const gasto = (id, campos = {}) => ({ id, descricao: null, notas: null, categoria_id: 'mercado', data: '2026-11-01', valor_centavos: 100, deleted_at: null, ...campos });
const ids = (lista) => lista.map((x) => x.id);

test('acento e maiúscula não importam', () => {
  const r = buscar('CAFE', {
    atividades: [ativ('a1', { titulo: 'Reunião com o Café da manhã' })],
    gastos: [gasto('g1', { descricao: 'Pão de Queijo' })],
    categorias,
  });
  assert.deepEqual(ids(r.atividades), ['a1']);
  assert.deepEqual(ids(r.gastos), []);
});

test('várias palavras: todas precisam aparecer, em campos diferentes', () => {
  const atividades = [
    ativ('a1', { titulo: 'Dentista', descricao: 'levar exames' }),
    ativ('a2', { titulo: 'Dentista' }),
  ];
  const r = buscar('dentista exames', { atividades, gastos: [], categorias });
  assert.deepEqual(ids(r.atividades), ['a1']);
});

test('gasto acha pelo nome da categoria e pelas notas; mais recente primeiro', () => {
  const gastos = [
    gasto('g1', { categoria_id: 'cafe', descricao: 'Latte', data: '2026-11-01' }),
    gasto('g2', { categoria_id: 'mercado', notas: 'farmacia', data: '2026-11-05' }),
  ];
  assert.deepEqual(ids(buscar('cafeteria', { atividades: [], gastos, categorias }).gastos), ['g1']);
  assert.deepEqual(ids(buscar('mercado', { atividades: [], gastos, categorias }).gastos), ['g2', 'g1']);
  assert.deepEqual(ids(buscar('farmacia', { atividades: [], gastos, categorias }).gastos), ['g2']);
});

test('excluídos ficam fora', () => {
  const r = buscar('x', {
    atividades: [ativ('a1', { titulo: 'x', deleted_at: '2026-11-02T00:00:00.000Z' })],
    gastos: [gasto('g1', { descricao: 'x', deleted_at: '2026-11-02T00:00:00.000Z' })],
    categorias,
  });
  assert.deepEqual(r, { atividades: [], gastos: [] });
});

test('termo vazio ou só espaços devolve listas vazias', () => {
  const atividades = [ativ('a1', { titulo: 'x' })];
  assert.deepEqual(buscar('   ', { atividades, gastos: [], categorias }), { atividades: [], gastos: [] });
  assert.deepEqual(buscar('', { atividades, gastos: [], categorias }), { atividades: [], gastos: [] });
});

test('atividades por início decrescente, sem data no fim', () => {
  const r = buscar('treino', {
    atividades: [
      ativ('semData', { titulo: 'treino' }),
      ativ('antiga', { titulo: 'treino', inicio: '2026-11-01T09:00:00.000Z' }),
      ativ('nova', { titulo: 'treino', inicio: '2026-11-10T09:00:00.000Z' }),
    ],
    gastos: [],
    categorias,
  });
  assert.deepEqual(ids(r.atividades), ['nova', 'antiga', 'semData']);
});
