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

test('atividade: dia inteiro e repetição', () => {
  const base = { id: id(), titulo: 'x', inicio: '2026-11-16T03:00:00Z', fim: '2026-11-16T04:00:00Z' };
  const d = validarAtividade({ ...base, dia_inteiro: true });
  assert.equal(d.fim, null);
  assert.equal(validarAtividade(base).repeticao, null);
  assert.deepEqual(validarAtividade({ ...base, repeticao: 'semanal', excecoes: ['2026-11-23', '2026-11-23'] }).excecoes, ['2026-11-23']);
  assert.deepEqual(validarAtividade({ ...base, excecoes: ['2026-11-23'] }).excecoes, []); // sem repetição, sem exceções
  assert.throws(() => validarAtividade({ id: id(), titulo: 'x', repeticao: 'semanal' }), /repetir/);
  assert.throws(() => validarAtividade({ ...base, repeticao: 'diaria' }), /Repetição/);
  assert.throws(() => validarAtividade({ ...base, repeticao: 'mensal', excecoes: ['23/11'] }), /pulados/);
  assert.throws(() => validarAtividade({ id: id(), titulo: 'x', dia_inteiro: true }), /dia/);
});

test('senha: nota segura só guarda título e notas', () => {
  const n = validarSenha({ id: id(), tipo: 'nota', titulo: 'Cartão', usuario: 'u', senha: 's', site: 'x.com', notas: 'n' }, []);
  assert.deepEqual([n.usuario, n.senha, n.site, n.notas], ['', '', '', 'n']);
});

test('categoria: orçamento só na principal', () => {
  const casa = { id: id(), nome: 'Casa', pai_id: null };
  assert.equal(validarCategoriaGasto({ ...casa, orcamento_centavos: 100000 }, [casa]).orcamento_centavos, 100000);
  assert.equal(validarCategoriaGasto({ id: id(), nome: 'Luz', pai_id: casa.id, orcamento_centavos: 5 }, [casa]).orcamento_centavos, null);
  assert.throws(() => validarCategoriaGasto({ ...casa, orcamento_centavos: 0 }, [casa]), /Orçamento/);
});

test('gasto: fixo e parcelas', () => {
  const base = { id: id(), valor_centavos: 100, data: '2026-11-16', forma_pagamento: 'credito' };
  const p = validarGasto({ ...base, fixo_id: id(), parcelas_id: id(), parcela: 2, parcelas: 6 }, []);
  assert.equal(p.parcelas, 6);
  assert.equal(validarGasto(base, []).parcelas_id, null);
  assert.throws(() => validarGasto({ ...base, parcelas_id: id(), parcela: 7, parcelas: 6 }, []), /Parcelamento/);
  assert.throws(() => validarGasto({ ...base, parcela: 1 }, []), /Parcelamento/);
});
