import { test } from 'node:test';
import assert from 'node:assert/strict';
import { economiaDoPacote, montarItens, pacoteValido, saldoDoPacote, venderPacote } from './pacotes.js';

const gel = { id: 'gel', nome: 'Alongamento em gel', duracao_min: 90, preco_centavos: 12000 };
const pe = { id: 'pe', nome: 'Pé', duracao_min: 40, preco_centavos: 4000 };
const pacote = { id: 'p1', nome: '4 alongamentos', itens: [{ servico_id: 'gel', quantidade: 4 }], preco_centavos: 40000, validade_dias: 60 };
const venda = venderPacote(pacote, 'cli', '2026-12-01', () => 'v1');
const atendimento = (id, status, itens) => ({ id, status, itens });
const usaGel = (id, status = 'agendado') => atendimento(id, status, [{ servico_id: 'gel', pacote_cliente_id: 'v1' }]);

test('venda copia o pacote e calcula a validade', () => {
  assert.equal(venda.fim, '2027-01-30');
  assert.ok(pacoteValido(venda, '2026-12-01'));
  assert.ok(pacoteValido(venda, '2027-01-29'));
  assert.ok(!pacoteValido(venda, '2027-01-30'));
  assert.ok(!pacoteValido(venda, '2026-11-30'));
  assert.ok(!pacoteValido({ ...venda, cancelado: true }, '2026-12-10'));
});

test('saldo: agendado e concluído usam; cancelado e faltou devolvem', () => {
  const lista = [usaGel('a', 'concluido'), usaGel('b'), usaGel('c', 'cancelado'), usaGel('d', 'faltou')];
  assert.deepEqual(saldoDoPacote(venda, lista), [{ servico_id: 'gel', quantidade: 4, usados: 2, restantes: 2 }]);
  assert.equal(saldoDoPacote(venda, lista, 'b')[0].restantes, 3);
});

test('montarItens usa o pacote enquanto houver saldo e cobra o resto', () => {
  const lista = [usaGel('a'), usaGel('b'), usaGel('c')];
  const itens = montarItens([gel, gel, pe], [venda], lista, '2026-12-10');
  assert.deepEqual(itens.map((i) => [i.servico_id, i.pacote_cliente_id, i.preco_centavos]), [
    ['gel', 'v1', 0], ['gel', null, 12000], ['pe', null, 4000],
  ]);
});

test('montarItens cobra avulso o serviço marcado, sem gastar sessão', () => {
  const itens = montarItens([gel, pe], [venda], [], '2026-12-10', null, new Set(['gel']));
  assert.deepEqual(itens.map((i) => [i.servico_id, i.pacote_cliente_id, i.preco_centavos]), [['gel', null, 12000], ['pe', null, 4000]]);
  assert.equal(saldoDoPacote(venda, [{ id: 'x', status: 'agendado', itens }])[0].restantes, 4);
});

test('montarItens ignora pacote vencido e prefere o que vence antes', () => {
  assert.equal(montarItens([gel], [venda], [], '2027-02-01')[0].pacote_cliente_id, null);
  const outra = { ...venderPacote(pacote, 'cli', '2026-11-20', () => 'v0') };
  assert.equal(montarItens([gel], [venda, outra], [], '2026-12-10')[0].pacote_cliente_id, 'v0');
});

test('economia do pacote', () => {
  assert.deepEqual(economiaDoPacote(pacote, [gel, pe]), { avulso: 48000, economia: 8000 });
});
