import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validarAgendamento, validarCategoriaGasto, validarCliente, validarExpediente, validarFolga, validarGasto, validarPacote, validarServico,
} from './validacao.js';

const id = () => crypto.randomUUID();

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

const ID = () => crypto.randomUUID();

test('cliente: nome obrigatório, telefone só com dígitos e DDD', () => {
  const c = validarCliente({ id: ID(), nome: ' Ana ', telefone: '+55 (11) 98765-4321' });
  assert.equal(c.nome, 'Ana');
  assert.equal(c.telefone, '11987654321');
  assert.equal(validarCliente({ id: ID(), nome: 'Bia' }).telefone, '');
  assert.throws(() => validarCliente({ id: ID(), nome: '' }), /nome/);
  assert.throws(() => validarCliente({ id: ID(), nome: 'Ana', telefone: '98765' }), /DDD/);
});

test('serviço: duração de 5 em 5, nome único entre os não apagados', () => {
  const existente = { id: ID(), nome: 'Pé', deleted_at: null };
  const ok = validarServico({ id: ID(), nome: 'Mão', duracao_min: 45, preco_centavos: 3500 }, [existente]);
  assert.equal(ok.ativo, true);
  assert.throws(() => validarServico({ id: ID(), nome: 'pe', duracao_min: 45, preco_centavos: 0 }, [existente]), /Já existe/);
  assert.doesNotThrow(() => validarServico({ id: ID(), nome: 'Pé', duracao_min: 45, preco_centavos: 0 }, [{ ...existente, deleted_at: 'x' }]));
  assert.throws(() => validarServico({ id: ID(), nome: 'X', duracao_min: 42, preco_centavos: 0 }, []), /Duração/);
});

test('pacote: serviços existentes, sem repetir, preço e validade', () => {
  const s = { id: ID(), nome: 'Gel' };
  const base = { id: ID(), nome: '4 géis', itens: [{ servico_id: s.id, quantidade: 4 }], preco_centavos: 40000, validade_dias: 60 };
  assert.equal(validarPacote(base, [], [s]).itens[0].quantidade, 4);
  assert.throws(() => validarPacote({ ...base, itens: [] }, [], [s]), /ao menos um/);
  assert.throws(() => validarPacote({ ...base, itens: [...base.itens, ...base.itens] }, [], [s]), /inválido/);
  assert.throws(() => validarPacote({ ...base, validade_dias: 0 }, [], [s]), /Validade/);
});

test('agendamento: cliente existente, termina no mesmo dia, status conhecido', () => {
  const cli = { id: ID() };
  const servico_id = ID();
  const base = {
    id: ID(), cliente_id: cli.id, data: '2026-12-08', inicio_min: 600, duracao_min: 60, status: 'agendado',
    itens: [{ servico_id, nome: 'Mão', duracao_min: 60, preco_centavos: 4000 }],
  };
  const a = validarAgendamento(base, [cli]);
  assert.equal(a.encaixe, false);
  assert.equal(a.itens[0].pacote_cliente_id, null);
  assert.throws(() => validarAgendamento({ ...base, cliente_id: ID() }, [cli]), /cliente/);
  assert.throws(() => validarAgendamento({ ...base, inicio_min: 1420, duracao_min: 60 }, [cli]), /mesmo dia/);
  assert.throws(() => validarAgendamento({ ...base, data: '2026-02-30' }, [cli]), /Data/);
  assert.throws(() => validarAgendamento({ ...base, status: 'feito' }, [cli]), /Situação/);
});

test('expediente: faixas ordenadas e sem sobrepor; folga pela data', () => {
  const semana = Array.from({ length: 7 }, () => []);
  semana[1] = [{ inicio: 780, fim: 1140 }, { inicio: 540, fim: 720 }];
  assert.equal(validarExpediente({ semana, passo_min: 15 }).semana[1][0].inicio, 540);
  semana[2] = [{ inicio: 540, fim: 720 }, { inicio: 700, fim: 800 }];
  assert.throws(() => validarExpediente({ semana, passo_min: 15 }), /sobrepor/);
  assert.throws(() => validarExpediente({ semana: semana.slice(0, 6), passo_min: 15 }), /inválido/);
  assert.equal(validarFolga({ id: '2026-12-25', motivo: 'Natal' }).id, '2026-12-25');
  assert.throws(() => validarFolga({ id: '25/12' }), /Data/);
});
