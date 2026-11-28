import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expandirOcorrencias, pularOcorrencia, chaveOcorrencia, separarOcorrencia } from './recorrencia.js';

const serie = (repeticao, inicio, fim = null, excecoes = []) => ({ id: 's', titulo: 'R', inicio: inicio.toISOString(), fim: fim?.toISOString() ?? null, repeticao, excecoes });
const dias = (lista) => lista.map((a) => a.ocorrencia);

test('não repetida passa como está, mesmo fora da janela', () => {
  const a = { id: 'a', inicio: new Date(2020, 0, 1).toISOString(), repeticao: null };
  assert.deepEqual(expandirOcorrencias([a], new Date(2026, 0, 1), new Date(2026, 1, 1)), [a]);
});

test('semanal na janela, mantém horário e duração', () => {
  const s = serie('semanal', new Date(2026, 10, 2, 9, 0), new Date(2026, 10, 2, 10, 30));
  const r = expandirOcorrencias([s], new Date(2026, 10, 10), new Date(2026, 10, 24));
  assert.deepEqual(dias(r), ['2026-11-16', '2026-11-23']);
  assert.equal(new Date(r[0].inicio).getHours(), 9);
  assert.equal(new Date(r[0].fim) - new Date(r[0].inicio), 90 * 60 * 1000);
  assert.equal(r[0].id, 's');
});

test('não gera antes do início da série', () => {
  const s = serie('semanal', new Date(2026, 10, 18, 9));
  assert.deepEqual(dias(expandirOcorrencias([s], new Date(2026, 10, 1), new Date(2026, 10, 26))), ['2026-11-18', '2026-11-25']);
});

test('mensal no dia 31 pula meses curtos', () => {
  const s = serie('mensal', new Date(2026, 0, 31, 8));
  assert.deepEqual(dias(expandirOcorrencias([s], new Date(2026, 0, 1), new Date(2026, 5, 1))), ['2026-01-31', '2026-03-31', '2026-05-31']);
});

test('pular um dia e chave única', () => {
  const s = pularOcorrencia(serie('semanal', new Date(2026, 10, 2, 9)), '2026-11-09');
  const r = expandirOcorrencias([s], new Date(2026, 10, 1), new Date(2026, 10, 17));
  assert.deepEqual(dias(r), ['2026-11-02', '2026-11-16']);
  assert.equal(chaveOcorrencia(r[0]), 's:2026-11-02');
});

test('diária e dias úteis', () => {
  const sexta = new Date(2026, 10, 20, 9);
  assert.deepEqual(dias(expandirOcorrencias([serie('diaria', sexta)], new Date(2026, 10, 21), new Date(2026, 10, 24))), ['2026-11-21', '2026-11-22', '2026-11-23']);
  assert.deepEqual(dias(expandirOcorrencias([serie('diasuteis', sexta)], new Date(2026, 10, 20), new Date(2026, 10, 25))), ['2026-11-20', '2026-11-23', '2026-11-24']);
});

test('separar uma ocorrência: pula o dia na série e devolve atividade avulsa', () => {
  const s = serie('semanal', new Date(2026, 10, 2, 9), new Date(2026, 10, 2, 10));
  const [ocorrencia] = expandirOcorrencias([s], new Date(2026, 10, 9), new Date(2026, 10, 10));
  const { serie: nova, avulsa } = separarOcorrencia(s, ocorrencia);
  assert.deepEqual(nova.excecoes, ['2026-11-09']);
  assert.equal(avulsa.repeticao, null);
  assert.deepEqual(avulsa.excecoes, []);
  assert.equal(avulsa.id, undefined);
  assert.equal(avulsa.ocorrencia, undefined);
  assert.equal(avulsa.inicio, ocorrencia.inicio);
});
