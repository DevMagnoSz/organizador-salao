import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validarAtividade, validarSenha, validarGrupoSenhas, validarCategoriaGasto, validarGasto,
} from './validacao.js';

const id = () => crypto.randomUUID();

test('atividade: título obrigatório, fim depois do início, cor conhecida', () => {
  const a = validarAtividade({ id: id(), titulo: '  Reunião ', inicio: '2026-11-16T12:00:00Z', fim: '2026-11-16T13:00:00Z' });
  assert.equal(a.titulo, 'Reunião');
  assert.equal(a.cor, 'padrao');
  assert.equal(a.deleted_at, null);
  assert.ok(a.updated_at);
  assert.throws(() => validarAtividade({ id: id(), titulo: ' ' }), /título/);
  assert.throws(() => validarAtividade({ id: id(), titulo: 'x', inicio: '2026-11-16T12:00:00Z', fim: '2026-11-16T11:00:00Z' }), /depois do início/);
  assert.throws(() => validarAtividade({ id: id(), titulo: 'x', fim: '2026-11-16T11:00:00Z' }), /início antes/);
  assert.throws(() => validarAtividade({ id: id(), titulo: 'x', cor: 'rosa' }), /Cor/);
  assert.throws(() => validarAtividade({ id: 'abc', titulo: 'x' }), /Identificador/);
});

test('senha: grupo precisa existir, 2FA normalizado, gravar recupera de Apagadas', () => {
  const grupo = { id: id(), nome: 'Banco' };
  const s = validarSenha({ id: id(), tipo: 'conta', titulo: 'Gmail', segredo_2fa: 'gezd gnbv==', grupo_id: grupo.id, deleted_at: 'x' }, [grupo]);
  assert.equal(s.segredo_2fa, 'GEZDGNBV');
  assert.equal(s.deleted_at, null);
  assert.throws(() => validarSenha({ id: id(), tipo: 'conta', titulo: 'x', grupo_id: id() }, [grupo]), /Grupo não encontrado/);
  assert.throws(() => validarSenha({ id: id(), tipo: 'cartao', titulo: 'x' }, []), /Tipo/);
  assert.throws(() => validarSenha({ id: id(), tipo: 'conta', titulo: 'x', segredo_2fa: '1890' }, []), /verificação/);
});

test('grupo: nome único sem diferenciar maiúsculas nem acentos; renomear a si mesmo pode', () => {
  const existente = { id: id(), nome: 'Família' };
  assert.throws(() => validarGrupoSenhas({ id: id(), nome: 'FAMILIA' }, [existente]), /Já existe/);
  assert.equal(validarGrupoSenhas({ id: existente.id, nome: 'família' }, [existente]).nome, 'família');
});

test('categoria: dois níveis, nome único entre irmãs', () => {
  const casa = { id: id(), nome: 'Casa', pai_id: null };
  const luz = { id: id(), nome: 'Luz', pai_id: casa.id };
  const todas = [casa, luz];
  assert.equal(validarCategoriaGasto({ id: id(), nome: 'Luz', pai_id: null }, todas).pai_id, null); // irmã diferente
  assert.throws(() => validarCategoriaGasto({ id: id(), nome: 'luz', pai_id: casa.id }, todas), /Já existe/);
  assert.throws(() => validarCategoriaGasto({ id: id(), nome: 'Conta', pai_id: luz.id }, todas), /não pode ter subcategorias/);
  assert.throws(() => validarCategoriaGasto({ ...casa, pai_id: casa.id }, todas), /dela mesma/);
  assert.throws(() => validarCategoriaGasto({ id: id(), nome: 'x', pai_id: id() }, todas), /não encontrada/);
});

test('gasto: centavos inteiros, dia do calendário válido, forma e categoria conhecidas', () => {
  const cat = { id: id(), nome: 'Mercado', pai_id: null };
  const base = { id: id(), valor_centavos: 1250, data: '2026-11-16', forma_pagamento: 'pix', categoria_id: cat.id };
  assert.equal(validarGasto(base, [cat]).valor_centavos, 1250);
  assert.throws(() => validarGasto({ ...base, valor_centavos: 12.5 }, [cat]), /valor/);
  assert.throws(() => validarGasto({ ...base, valor_centavos: 0 }, [cat]), /valor/);
  assert.throws(() => validarGasto({ ...base, data: '2026-02-30' }, [cat]), /Data/);
  assert.throws(() => validarGasto({ ...base, forma_pagamento: 'boleto' }, [cat]), /Forma/);
  assert.throws(() => validarGasto({ ...base, categoria_id: id() }, [cat]), /Categoria/);
  assert.equal(validarGasto({ ...base, categoria_id: null }, []).categoria_id, null);
});
