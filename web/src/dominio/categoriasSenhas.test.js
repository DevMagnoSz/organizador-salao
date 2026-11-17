import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIAS, filtrarPorCategoria, contarPorCategoria, buscarCredenciais, diasParaApagar, filtrarPorGrupo, contarPorGrupo } from './categoriasSenhas.js';

const credenciais = [
  { id: '1', tipo: 'conta', titulo: 'Zeta', usuario: 'ana', site: 'zeta.com', segredo_2fa: 'ABC', deleted_at: null },
  { id: '2', tipo: 'conta', titulo: 'Água', usuario: 'maria@x.com', site: '', segredo_2fa: '', deleted_at: null },
  { id: '3', tipo: 'wifi', titulo: 'Casa', usuario: '', site: '', segredo_2fa: '', deleted_at: null },
  { id: '4', tipo: 'conta', titulo: 'Velha', usuario: 'ana', site: '', segredo_2fa: 'X', deleted_at: '2026-11-01T00:00:00.000Z' },
];
const problemas = new Map([['2', ['fraca']], ['4', ['fraca']]]);
const ids = (lista) => lista.map((c) => c.id);

test('CATEGORIAS na ordem', () => {
  assert.deepEqual(CATEGORIAS.map((c) => c.id), ['todas', 'apagadas']);
});

test('filtrarPorCategoria, ordenado por título sem distinguir acento', () => {
  assert.deepEqual(ids(filtrarPorCategoria(credenciais, 'todas', problemas)), ['2', '3', '1']); // contas e Wi-Fi
  assert.deepEqual(ids(filtrarPorCategoria(credenciais, 'apagadas', problemas)), ['4']);
});

test('contarPorCategoria', () => {
  assert.deepEqual(contarPorCategoria(credenciais, problemas), { todas: 3, apagadas: 1 });
});

test('buscarCredenciais ignora caixa e acentos, só ativas', () => {
  assert.deepEqual(ids(buscarCredenciais(credenciais, 'AGUA')), ['2']);
  assert.deepEqual(ids(buscarCredenciais(credenciais, 'ana')), ['1']);
  assert.deepEqual(ids(buscarCredenciais(credenciais, 'zeta.com')), ['1']);
  assert.deepEqual(buscarCredenciais(credenciais, ''), []);
  assert.deepEqual(buscarCredenciais(credenciais, 'velha'), []);
});

test('diasParaApagar: 30 menos os dias inteiros, mínimo 0', () => {
  const c = { deleted_at: '2026-11-01T00:00:00.000Z' };
  assert.equal(diasParaApagar(c, new Date('2026-11-01T12:00:00.000Z')), 30);
  assert.equal(diasParaApagar(c, new Date('2026-11-11T00:00:00.000Z')), 20);
  assert.equal(diasParaApagar(c, new Date('2027-01-01T00:00:00.000Z')), 0);
});

test('listas e busca em ordem alfabética, sem diferenciar caixa nem acento', () => {
  const nomes = ['banana', 'Zeta', 'Ágil', 'abacate', 'Écran', 'eco'];
  const lista = nomes.map((titulo, i) => ({ id: String(i), tipo: 'conta', titulo, usuario: '', site: 'x.com', senha: '', segredo_2fa: '', deleted_at: null }));
  const esperado = ['abacate', 'Ágil', 'banana', 'eco', 'Écran', 'Zeta'];
  assert.deepEqual(filtrarPorCategoria(lista, 'todas', new Map()).map((c) => c.titulo), esperado);
  assert.deepEqual(buscarCredenciais(lista, 'x.com').map((c) => c.titulo), esperado);
});

test('filtrarPorGrupo e contarPorGrupo: só ativas do grupo, em ordem alfabética', () => {
  const lista = [
    { id: 'a', titulo: 'Zeta', grupo_id: 'g1', deleted_at: null },
    { id: 'b', titulo: 'Água', grupo_id: 'g1', deleted_at: null },
    { id: 'c', titulo: 'Casa', grupo_id: 'g2', deleted_at: null },
    { id: 'd', titulo: 'Velha', grupo_id: 'g1', deleted_at: '2026-11-01T00:00:00.000Z' },
    { id: 'e', titulo: 'Solta', grupo_id: null, deleted_at: null },
  ];
  assert.deepEqual(ids(filtrarPorGrupo(lista, 'g1')), ['b', 'a']);
  assert.deepEqual(ids(filtrarPorGrupo(lista, 'g3')), []);
  assert.deepEqual([...contarPorGrupo(lista)], [['g1', 2], ['g2', 1]]);
});
