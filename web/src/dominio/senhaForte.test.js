import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarSenhaForte } from './senhaForte.js';

test('gerarSenhaForte: formato, uma maiúscula e um dígito', () => {
  for (let i = 0; i < 200; i++) {
    const senha = gerarSenhaForte();
    assert.match(senha, /^[a-zA-Z0-9]{6}-[a-zA-Z0-9]{6}-[a-zA-Z0-9]{6}$/);
    assert.equal((senha.match(/[A-Z]/g) ?? []).length, 1);
    assert.ok(/[0-9]/.test(senha));
  }
});

test('gerarSenhaForte: valores diferentes a cada chamada', () => {
  const senhas = new Set(Array.from({ length: 50 }, gerarSenhaForte));
  assert.equal(senhas.size, 50);
});
