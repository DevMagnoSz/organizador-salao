import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validarAgendamento, validarCliente, validarExpediente, validarFolga, validarPacote, validarServico,
} from './validacao.js';

const id = () => crypto.randomUUID();

test('cliente: nome obrigatório, telefone só com dígitos e DDD', () => {
  const c = validarCliente({ id: id(), nome: ' Ana ', telefone: '+55 (11) 98765-4321' });
  assert.equal(c.nome, 'Ana');
  assert.equal(c.telefone, '11987654321');
  assert.equal(validarCliente({ id: id(), nome: 'Bia' }).telefone, '');
  assert.throws(() => validarCliente({ id: id(), nome: '' }), /nome/);
  assert.throws(() => validarCliente({ id: id(), nome: 'Ana', telefone: '98765' }), /DDD/);
});

test('serviço: duração de 5 em 5, nome único entre os não apagados', () => {
  const existente = { id: id(), nome: 'Pé', deleted_at: null };
  const ok = validarServico({ id: id(), nome: 'Mão', duracao_min: 45, preco_centavos: 3500 }, [existente]);
  assert.equal(ok.ativo, true);
  assert.throws(() => validarServico({ id: id(), nome: 'pe', duracao_min: 45, preco_centavos: 0 }, [existente]), /Já existe/);
  assert.doesNotThrow(() => validarServico({ id: id(), nome: 'Pé', duracao_min: 45, preco_centavos: 0 }, [{ ...existente, deleted_at: 'x' }]));
  assert.throws(() => validarServico({ id: id(), nome: 'X', duracao_min: 42, preco_centavos: 0 }, []), /Duração/);
});

test('pacote: serviços existentes, sem repetir, preço e validade', () => {
  const s = { id: id(), nome: 'Gel' };
  const base = { id: id(), nome: '4 géis', itens: [{ servico_id: s.id, quantidade: 4 }], preco_centavos: 40000, validade_dias: 60 };
  assert.equal(validarPacote(base, [], [s]).itens[0].quantidade, 4);
  assert.throws(() => validarPacote({ ...base, itens: [] }, [], [s]), /ao menos um/);
  assert.throws(() => validarPacote({ ...base, itens: [...base.itens, ...base.itens] }, [], [s]), /inválido/);
  assert.throws(() => validarPacote({ ...base, validade_dias: 0 }, [], [s]), /Validade/);
});

test('agendamento: cliente existente, termina no mesmo dia, status conhecido', () => {
  const cli = { id: id() };
  const servico_id = id();
  const base = {
    id: id(), cliente_id: cli.id, data: '2026-12-08', inicio_min: 600, duracao_min: 60, status: 'agendado',
    itens: [{ servico_id, nome: 'Mão', duracao_min: 60, preco_centavos: 4000 }],
  };
  const a = validarAgendamento(base, [cli]);
  assert.equal(a.encaixe, false);
  assert.equal(a.itens[0].pacote_cliente_id, null);
  assert.throws(() => validarAgendamento({ ...base, cliente_id: id() }, [cli]), /cliente/);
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
