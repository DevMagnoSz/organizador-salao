import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criptografarBackup, descriptografarBackup } from './backup.js';

const DADOS = { atividades: [{ id: 'a', titulo: 'Reunião às 9h' }], senhas: [{ id: 's', senha: 'segredo' }] };

test('backup vai e volta com a frase certa e não expõe o conteúdo', async () => {
  const arquivo = await criptografarBackup(DADOS, 'frase longa');
  assert.ok(!arquivo.includes('segredo'));
  assert.deepEqual(await descriptografarBackup(arquivo, 'frase longa'), DADOS);
});

test('frase errada, arquivo estranho e frase vazia falham com mensagem clara', async () => {
  const arquivo = await criptografarBackup(DADOS, 'certa');
  await assert.rejects(descriptografarBackup(arquivo, 'errada'), /incorreta/);
  await assert.rejects(descriptografarBackup('{"x":1}', 'certa'), /não é um backup/);
  await assert.rejects(criptografarBackup(DADOS, ''), /frase-senha/);
});
