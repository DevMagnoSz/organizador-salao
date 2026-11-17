import test from 'node:test';
import assert from 'node:assert/strict';
import { CORES, corDaAtividade } from './coresAtividade.js';

test('corDaAtividade devolve o id conhecido', () => {
  for (const { id } of CORES) assert.equal(corDaAtividade({ cor: id }), id);
});

test('corDaAtividade cai em padrao quando ausente ou desconhecida', () => {
  assert.equal(corDaAtividade({}), 'padrao');
  assert.equal(corDaAtividade({ cor: 'rosa' }), 'padrao');
  assert.equal(corDaAtividade(null), 'padrao');
});
