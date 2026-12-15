import { test } from 'node:test';
import assert from 'node:assert/strict';
import { periodoDe, deslocarPeriodo, periodoDeComparacao, lancamentos, resumoReceita, fatias, variacao } from './receita.js';

const venda = { id: 'v1', preco_centavos: 30000, cancelado: false, itens: [{ servico_id: 's2', quantidade: 4 }] };
const item = (servico_id, preco_centavos, pacote_cliente_id = null) => ({ servico_id, nome: servico_id, duracao_min: 45, preco_centavos, pacote_cliente_id });
const ag = (id, data, status, itens, cliente_id = 'c1') => ({ id, data, status, itens, cliente_id, inicio_min: 540, duracao_min: 45 });

const agendamentos = [
  ag('a1', '2026-12-07', 'concluido', [item('s1', 3500), item('s2', 0, 'v1')]),
  ag('a2', '2026-12-08', 'concluido', [item('s1', 3500)], 'c2'),
  ag('a3', '2026-12-08', 'cancelado', [item('s1', 3500)]),
  ag('a4', '2026-12-09', 'faltou', [item('s1', 3500)]),
  ag('a5', '2026-12-10', 'agendado', [item('s1', 3500)]),
  ag('a6', '2026-11-30', 'concluido', [item('s1', 9900)]),
];

test('períodos: semana de domingo, trimestre, semestre e ano', () => {
  assert.deepEqual([periodoDe('semana', '2026-12-09').inicio, periodoDe('semana', '2026-12-09').fim], ['2026-12-06', '2026-12-13']);
  assert.equal(periodoDe('trimestre', '2026-12-09').inicio, '2026-10-01');
  assert.equal(periodoDe('trimestre', '2026-12-09').fim, '2027-01-01');
  assert.equal(periodoDe('trimestre', '2026-12-09').nome, '4º trimestre de 2026');
  assert.equal(periodoDe('semestre', '2026-03-01').fim, '2026-07-01');
  assert.equal(periodoDe('ano', '2026-05-05').nome, '2026');
  assert.equal(deslocarPeriodo(periodoDe('mes', '2026-01-15'), -1).inicio, '2025-12-01');
  assert.equal(deslocarPeriodo(periodoDe('semana', '2026-12-09'), 1).inicio, '2026-12-13');
});

test('só concluído conta; sessão de pacote vale preço da venda ÷ sessões', () => {
  const lista = lancamentos(agendamentos, [venda], periodoDe('mes', '2026-12-01'));
  assert.deepEqual(lista.map((l) => l.valor), [3500, 7500, 3500]);
  assert.equal(lancamentos(agendamentos, [{ ...venda, cancelado: true }], periodoDe('mes', '2026-12-01'))[1].valor, 0);
});

test('resumo: total, ticket, faltas, grupos e colunas', () => {
  const r = resumoReceita(agendamentos, [venda], periodoDe('mes', '2026-12-01'));
  assert.equal(r.total, 14500);
  assert.equal(r.atendimentos, 2);
  assert.equal(r.ticketMedio, 7250);
  assert.equal(r.faltas, 1);
  assert.equal(r.cancelados, 1);
  assert.equal(r.taxaFaltas, 33);
  assert.equal(r.dePacote, 7500);
  assert.equal(r.avulso, 7000);
  assert.equal(r.porTempo.length, 31);
  assert.equal(r.porTempo[6].total, 11000);
  assert.deepEqual(r.porServico.map((s) => [s.chave, s.total, s.atendimentos]), [['s2', 7500, 1], ['s1', 7000, 2]]);
  assert.deepEqual(r.porCliente.map((c) => c.chave), ['c1', 'c2']);
  assert.equal(r.porDiaSemana[1].total, 11000);
  assert.equal(r.porDiaSemana[2].atendimentos, 1);
});

test('colunas do trimestre são semanas e do ano são meses', () => {
  const t = resumoReceita(agendamentos, [venda], periodoDe('trimestre', '2026-12-01'));
  assert.equal(t.porTempo[0].chave, '2026-10-01');
  assert.equal(t.porTempo.find((b) => b.chave === '2026-11-29').total, 9900);
  assert.equal(t.porTempo.find((b) => b.chave === '2026-12-06').total, 14500);
  const a = resumoReceita(agendamentos, [venda], periodoDe('ano', '2026-12-01'));
  assert.equal(a.porTempo.length, 12);
  assert.equal(a.porTempo[11].total, 14500);
});

test('fatias: 5 maiores e Outros', () => {
  const itens = [9, 8, 7, 6, 5, 4, 3].map((t) => ({ chave: String(t), nome: String(t), total: t }));
  assert.deepEqual(fatias(itens).map((f) => f.total), [9, 8, 7, 6, 5, 7]);
  assert.equal(fatias(itens.slice(0, 6))[5].nome, 'Outros');
  assert.equal(fatias(itens.slice(0, 5)).length, 5);
});

test('comparação: período em curso compara com o mesmo trecho do anterior', () => {
  const dez = periodoDe('mes', '2026-12-07');
  assert.deepEqual(periodoDeComparacao(dez, '2026-12-07').periodo.fim, '2026-11-08');
  assert.equal(periodoDeComparacao(dez, '2027-01-02').periodo.fim, '2026-12-01');
  assert.equal(periodoDeComparacao(periodoDe('mes', '2026-03-31'), '2026-03-31').periodo.fim, '2026-03-01');
  assert.equal(periodoDeComparacao(dez, '2026-12-07').parcial, true);
});

test('semestre com comparação parcial não perde o mês do corte', () => {
  const sem = periodoDe('semestre', '2026-12-07');
  const anterior = periodoDeComparacao(sem, '2026-12-07').periodo; // 1º semestre cortado no início de junho
  const r = resumoReceita([ag('x', '2026-06-02', 'concluido', [item('s1', 1000)])], [], anterior);
  assert.equal(r.total, 1000);
  assert.equal(r.porTempo.at(-1).chave, '2026-06');
});

test('variacao compara com o período anterior', () => {
  assert.equal(variacao(112, 100), 12);
  assert.equal(variacao(92, 100), -8);
  assert.equal(variacao(50, 0), null);
});
