import { test } from 'node:test';
import assert from 'node:assert/strict';
import { podeMoverParaAmanha, moverParaAmanha, duplicar } from './acoesAtividade.js';

const agora = new Date(2026, 10, 13, 10, 40);
const iso = (...partes) => new Date(...partes).toISOString();

test('podeMoverParaAmanha: hoje ou dias anteriores, com início', () => {
  assert.equal(podeMoverParaAmanha({ inicio: iso(2026, 10, 13, 15, 0) }, agora), true);
  assert.equal(podeMoverParaAmanha({ inicio: iso(2026, 10, 10, 9, 0) }, agora), true);
  assert.equal(podeMoverParaAmanha({ inicio: iso(2026, 10, 14, 9, 0) }, agora), false);
  assert.equal(podeMoverParaAmanha({ inicio: null }, agora), false);
});

test('moverParaAmanha mantém horário e duração', () => {
  const anterior = {
    id: 'x', titulo: 'Relatório',
    inicio: iso(2026, 10, 10, 14, 30), fim: iso(2026, 10, 10, 15, 30),
  };
  const movida = moverParaAmanha(anterior, agora);
  assert.equal(movida.inicio, iso(2026, 10, 14, 14, 30));
  assert.equal(movida.fim, iso(2026, 10, 14, 15, 30));
  assert.equal(movida.titulo, 'Relatório');
  assert.equal(moverParaAmanha({ ...anterior, fim: null }, agora).fim, null);
});

test('duplicar tira id e updated_at', () => {
  const copia = duplicar({ id: 'x', updated_at: 'y', titulo: 'Call', inicio: null });
  assert.deepEqual(copia, { titulo: 'Call', inicio: null });
});
