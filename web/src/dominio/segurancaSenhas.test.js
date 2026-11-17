import { test } from 'node:test';
import assert from 'node:assert/strict';
import { problemasDeSeguranca, descreverProblemas } from './segurancaSenhas.js';

const cred = (id, senha, extra = {}) => ({ id, tipo: 'conta', senha, deleted_at: null, ...extra });

test('detecta senhas fracas', () => {
  const p = problemasDeSeguranca([
    cred('curta', 'Ab1!xyz'),
    cred('poucos-tipos', 'abcdefghij'),
    cred('comum', 'Password'),
    cred('ok-longa', 'abcdefghijkl'),
    cred('ok-tipos', 'Abcdef1x'),
  ]);
  assert.deepEqual(p.get('curta'), ['fraca']);
  assert.deepEqual(p.get('poucos-tipos'), ['fraca']);
  assert.deepEqual(p.get('comum'), ['fraca']);
  assert.equal(p.has('ok-longa'), false);
  assert.equal(p.has('ok-tipos'), false);
});

test('detecta senhas repetidas entre ativas, ignora apagadas e vazias', () => {
  const p = problemasDeSeguranca([
    cred('a', 'Xk9#mP2qLw7z'),
    cred('b', 'Xk9#mP2qLw7z'),
    cred('c', 'Xk9#mP2qLw7z', { deleted_at: '2026-11-01T00:00:00Z' }),
    cred('d', ''),
    cred('e', '123456'),
    cred('f', '123456'),
  ]);
  assert.deepEqual(p.get('a'), ['repetida']);
  assert.deepEqual(p.get('b'), ['repetida']);
  assert.equal(p.has('c'), false);
  assert.equal(p.has('d'), false);
  assert.deepEqual(p.get('e'), ['fraca', 'repetida']);
});

test('descreverProblemas', () => {
  assert.equal(descreverProblemas(['fraca']), 'Senha fraca');
  assert.equal(descreverProblemas(['repetida']), 'Senha repetida');
  assert.equal(descreverProblemas(['fraca', 'repetida']), 'Senha fraca e repetida');
});
