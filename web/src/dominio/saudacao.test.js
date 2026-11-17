import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saudacaoPara } from './saudacao.js';

const as = (hora, minuto = 0) => new Date(2026, 10, 16, hora, minuto);

test('cada período tem seu cumprimento, nas viradas certas', () => {
  assert.equal(saudacaoPara(as(0), 'Ana').periodo, 'madrugada');
  assert.equal(saudacaoPara(as(4, 59), 'Ana').periodo, 'madrugada');
  assert.equal(saudacaoPara(as(5), 'Ana').periodo, 'manha');
  assert.equal(saudacaoPara(as(11, 59), 'Ana').periodo, 'manha');
  assert.equal(saudacaoPara(as(12), 'Ana').periodo, 'tarde');
  assert.equal(saudacaoPara(as(18), 'Ana').periodo, 'noite');
  assert.equal(saudacaoPara(as(23, 59), 'Ana').periodo, 'noite');
});

test('textos com e sem nome', () => {
  assert.deepEqual(saudacaoPara(as(8), 'Ana'), { periodo: 'manha', titulo: 'Bom dia, Ana', subtitulo: 'Bom dia, flor do dia!', emoji: '🌻' });
  assert.deepEqual(saudacaoPara(as(2), ' Ana '), { periodo: 'madrugada', titulo: 'Boa madrugada, Ana', subtitulo: 'Vai dormir, Ana!', emoji: '😡' });
  assert.equal(saudacaoPara(as(2)).titulo, 'Boa madrugada, Ana'); // padrão: sempre Ana
  assert.equal(saudacaoPara(as(2)).subtitulo, 'Vai dormir, Ana!');
  assert.equal(saudacaoPara(as(2), '').titulo, 'Boa madrugada');
});
