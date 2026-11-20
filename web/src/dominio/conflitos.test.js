import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conflitos } from './conflitos.js';

const em = (hora, minuto = 0, dia = 10) => new Date(2026, 10, dia, hora, minuto).toISOString();
const ativ = (id, inicio, fim, extra = {}) => ({ id, titulo: id, inicio, fim, ...extra });
const ids = (lista) => lista.map((a) => a.id);

test('sobreposição simples, ordenada por início', () => {
  const lista = [ativ('b', em(11), em(12)), ativ('a', em(9), em(10, 30)), ativ('longe', em(15), em(16))];
  assert.deepEqual(ids(conflitos({ inicio: em(10), fim: em(11, 30) }, lista)), ['a', 'b']);
});

test('encostar não é conflito', () => {
  const lista = [ativ('a', em(9), em(10)), ativ('b', em(11), em(12))];
  assert.deepEqual(conflitos({ inicio: em(10), fim: em(11) }, lista), []);
});

test('sem fim vale 1 hora (atividade e candidato)', () => {
  assert.deepEqual(ids(conflitos({ inicio: em(10), fim: em(11) }, [ativ('a', em(10, 30), null)])), ['a']);
  assert.deepEqual(conflitos({ inicio: em(11), fim: em(12) }, [ativ('a', em(10), null)]), []);
  assert.deepEqual(ids(conflitos({ inicio: em(10, 30), fim: null }, [ativ('a', em(10), em(11))])), ['a']);
});

test('ocorrência de série semanal', () => {
  const serie = ativ('s', em(10, 0, 3), em(11, 0, 3), { repeticao: 'semanal' });
  const achadas = conflitos({ inicio: em(10, 30), fim: em(11, 30) }, [serie]);
  assert.deepEqual(ids(achadas), ['s']);
  assert.equal(achadas[0].inicio, em(10));
});

test('ignora o próprio id, apagadas e dia inteiro', () => {
  const lista = [
    ativ('eu', em(10), em(11)),
    ativ('apagada', em(10), em(11), { deleted_at: em(8) }),
    ativ('dia', new Date(2026, 10, 10).toISOString(), null, { dia_inteiro: true }),
  ];
  assert.deepEqual(conflitos({ inicio: em(10), fim: em(11) }, lista, 'eu'), []);
});

test('candidato sem início ou dia inteiro não tem conflito', () => {
  const lista = [ativ('a', em(10), em(11))];
  assert.deepEqual(conflitos({ inicio: null, fim: null }, lista), []);
  assert.deepEqual(conflitos({ inicio: em(10), fim: null, dia_inteiro: true }, lista), []);
});
