import test from 'node:test';
import assert from 'node:assert/strict';
import { agruparAtividades } from './agruparAtividades.js';

const agora = new Date(2026, 10, 13, 10, 40);
const em = (dia, h, min) => new Date(2026, 10, dia, h, min).toISOString();
const ativ = (id, campos = {}) => ({ id, titulo: id, descricao: '', inicio: null, fim: null, ...campos });
const ids = (lista) => lista.map((a) => a.id);

test('mais cedo: hoje com referência (fim ou início) antes de agora; em andamento é a seguir', () => {
  const g = agruparAtividades([
    ativ('hojeSemFim', { inicio: em(13, 10, 39) }),
    ativ('hojeComFimPassado', { inicio: em(13, 8, 0), fim: em(13, 10, 0) }),
    ativ('emAndamento', { inicio: em(13, 9, 0), fim: em(13, 11, 0) }),
  ], agora);
  assert.deepEqual(ids(g.maisCedo), ['hojeComFimPassado', 'hojeSemFim']);
  assert.equal(g.aSeguir.id, 'emAndamento');
});

test('dia anterior fica de fora', () => {
  const g = agruparAtividades([
    ativ('ontem', { inicio: em(12, 23, 59) }),
    ativ('semanaPassada', { inicio: em(6, 9, 0), fim: em(6, 10, 0) }),
  ], agora);
  assert.deepEqual([...g.maisCedo, ...g.maisTarde, ...g.proximosDias, ...g.semData], []);
  assert.equal(g.aSeguir, null);
});

test('referência exatamente agora ainda não passou', () => {
  const g = agruparAtividades([ativ('a', { inicio: em(13, 10, 40) })], agora);
  assert.equal(g.aSeguir.id, 'a');
  assert.deepEqual(g.maisCedo, []);
});

test('a seguir é a primeira de hoje; as demais vão para mais tarde', () => {
  const g = agruparAtividades([
    ativ('c', { inicio: em(13, 18, 30) }),
    ativ('a', { inicio: em(13, 11, 30), fim: em(13, 12, 0) }),
    ativ('b', { inicio: em(13, 13, 0) }),
  ], agora);
  assert.equal(g.aSeguir.id, 'a');
  assert.deepEqual(ids(g.maisTarde), ['b', 'c']);
});

test('sem atividades de hoje, aSeguir é null', () => {
  const g = agruparAtividades([], agora);
  assert.equal(g.aSeguir, null);
  assert.deepEqual(g.maisTarde, []);
});

test('meia-noite: 00:00 de hoje é hoje, 00:00 de amanhã é próximo dia', () => {
  const g = agruparAtividades([
    ativ('inicioDoDia', { inicio: em(13, 0, 0) }),
    ativ('amanha', { inicio: em(14, 0, 0) }),
    ativ('fimDoDia', { inicio: em(13, 23, 59) }),
  ], agora);
  assert.deepEqual(ids(g.maisCedo), ['inicioDoDia']);
  assert.equal(g.aSeguir.id, 'fimDoDia');
  assert.deepEqual(ids(g.proximosDias), ['amanha']);
});

test('próximos dias em ordem de início', () => {
  const g = agruparAtividades([
    ativ('b', { inicio: em(16, 9, 0) }),
    ativ('a', { inicio: em(14, 9, 0) }),
  ], agora);
  assert.deepEqual(ids(g.proximosDias), ['a', 'b']);
});

test('sem data: atividades sem início, por título', () => {
  const g = agruparAtividades([ativ('Zebra'), ativ('Abacate')], agora);
  assert.deepEqual(ids(g.semData), ['Abacate', 'Zebra']);
});

test('dia inteiro: hoje vai para diaInteiro (por título), futuro para próximos dias, passado fica de fora', () => {
  const g = agruparAtividades([
    ativ('B', { inicio: em(13, 0, 0), dia_inteiro: true }),
    ativ('A', { inicio: em(13, 0, 0), dia_inteiro: true }),
    ativ('amanha', { inicio: em(14, 0, 0), dia_inteiro: true }),
    ativ('ontem', { inicio: em(12, 0, 0), dia_inteiro: true }),
    ativ('normal', { inicio: em(13, 15, 0) }),
  ], agora);
  assert.deepEqual(ids(g.diaInteiro), ['A', 'B']);
  assert.deepEqual(ids(g.proximosDias), ['amanha']);
  assert.deepEqual(g.maisCedo, []);
  assert.equal(g.aSeguir.id, 'normal');
  assert.deepEqual(g.maisTarde, []);
});

test('dia inteiro de hoje nunca vira a seguir', () => {
  const g = agruparAtividades([ativ('d', { inicio: em(13, 0, 0), dia_inteiro: true })], agora);
  assert.equal(g.aSeguir, null);
  assert.deepEqual(ids(g.diaInteiro), ['d']);
});

test('o campo concluida é ignorado', () => {
  const g = agruparAtividades([ativ('a', { inicio: em(13, 15, 0), concluida: true })], agora);
  assert.equal(g.aSeguir.id, 'a');
});
