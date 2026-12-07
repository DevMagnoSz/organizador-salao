import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarClientes, formatarTelefone, resumoCliente } from './clientes.js';

const clientes = [
  { id: 'a', nome: 'Ana Conceição', telefone: '(11) 98765-4321' },
  { id: 'b', nome: 'Joana Silva', telefone: '11 91234-0000' },
  { id: 'c', nome: 'Érica Souza', telefone: '' },
];

test('busca sem diferenciar acentos nem maiúsculas, e cada palavra precisa casar', () => {
  assert.deepEqual(buscarClientes(clientes, 'CONCEICAO').map((c) => c.id), ['a']);
  assert.deepEqual(buscarClientes(clientes, 'erica').map((c) => c.id), ['c']);
  assert.deepEqual(buscarClientes(clientes, 'conceicao silva').map((c) => c.id), []);
  assert.deepEqual(buscarClientes(clientes, 'joana sil').map((c) => c.id), ['b']);
});

test('busca por telefone com ou sem formatação, e termo vazio lista tudo', () => {
  assert.deepEqual(buscarClientes(clientes, '98765').map((c) => c.id), ['a']);
  assert.deepEqual(buscarClientes(clientes, '(11) 9123').map((c) => c.id), ['b']);
  assert.deepEqual(buscarClientes(clientes, '  ').map((c) => c.id), ['a', 'b', 'c']);
});

test('resumo separa próximos, histórico, gasto, faltas e última visita', () => {
  const agendamentos = [
    { id: '1', cliente_id: 'a', data: '2026-12-10', inicio_min: 600, status: 'agendado', itens: [] },
    { id: '2', cliente_id: 'a', data: '2026-12-08', inicio_min: 900, status: 'agendado', itens: [] },
    { id: '3', cliente_id: 'a', data: '2026-11-20', inicio_min: 540, status: 'concluido', itens: [{ preco_centavos: 3000 }, { preco_centavos: 2000 }] },
    { id: '4', cliente_id: 'a', data: '2026-11-27', inicio_min: 540, status: 'concluido', itens: [{ preco_centavos: 4000 }] },
    { id: '5', cliente_id: 'a', data: '2026-11-28', inicio_min: 540, status: 'faltou', itens: [{ preco_centavos: 4000 }] },
    { id: '6', cliente_id: 'b', data: '2026-12-01', inicio_min: 540, status: 'concluido', itens: [{ preco_centavos: 9999 }] },
  ];
  const r = resumoCliente('a', agendamentos, '2026-12-07');
  assert.deepEqual(r.proximos.map((a) => a.id), ['2', '1']);
  assert.deepEqual(r.historico.map((a) => a.id), ['5', '4', '3']);
  assert.equal(r.totalGasto, 9000);
  assert.equal(r.faltas, 1);
  assert.equal(r.ultimaVisita, '2026-11-27');
});

test('resumo sem visitas tem última visita nula', () => {
  const r = resumoCliente('x', [], '2026-12-07');
  assert.deepEqual(r, { proximos: [], historico: [], totalGasto: 0, faltas: 0, ultimaVisita: null });
});

test('formata telefone de 11 e 10 dígitos, e vazio', () => {
  assert.equal(formatarTelefone('11987654321'), '(11) 98765-4321');
  assert.equal(formatarTelefone('1187654321'), '(11) 8765-4321');
  assert.equal(formatarTelefone(''), '');
});
