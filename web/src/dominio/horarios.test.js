import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPEDIENTE_PADRAO, cabe, formatarDuracao, formatarMinutos, linhaDoDia, motivoOcupado, ocupacaoDoDia,
  paraMinutos, proximosHorarios, servicoQueCabe, somarDias, sugerirHorarios, vagasDoDia,
} from './horarios.js';

const h = (hora, min = 0) => hora * 60 + min;
const TERCA = '2026-12-08';
const ag = (id, inicio, duracao, extra = {}) => ({ id, data: TERCA, inicio_min: inicio, duracao_min: duracao, status: 'agendado', itens: [], ...extra });
// Terça 9–12 e 13–19 (padrão).
const dados = (extra = {}) => ({ expediente: EXPEDIENTE_PADRAO, folgas: [], bloqueios: [], agendamentos: [], ...extra });

test('vagas: expediente menos atendimentos', () => {
  const d = dados({ agendamentos: [ag('a', h(9), 60), ag('b', h(10), 90)] });
  assert.deepEqual(vagasDoDia(TERCA, d), [{ inicio: h(11, 30), fim: h(12) }, { inicio: h(13), fim: h(19) }]);
});

test('vagas: cancelado e faltou liberam o horário; ignorarId (remarcar) também', () => {
  const d = dados({ agendamentos: [ag('a', h(9), 60, { status: 'cancelado' }), ag('b', h(10), 60, { status: 'faltou' }), ag('c', h(11), 60)] });
  assert.deepEqual(vagasDoDia(TERCA, d)[0], { inicio: h(9), fim: h(11) });
  assert.deepEqual(vagasDoDia(TERCA, d, 'c')[0], { inicio: h(9), fim: h(12) });
});

test('vagas: folga e domingo não têm vaga', () => {
  assert.deepEqual(vagasDoDia(TERCA, dados({ folgas: [{ id: TERCA }] })), []);
  assert.deepEqual(vagasDoDia('2026-12-06', dados()), []);
});

test('intervalo entre atendimentos: cobra a pausa depois de cada um, mas não antes do almoço nem do fim', () => {
  const exp = { ...EXPEDIENTE_PADRAO, intervalo_min: 10 };
  const d = dados({ expediente: exp, agendamentos: [ag('a', h(9), 60), ag('b', h(14), 60)] });
  // Depois de "a" (9–10) a próxima começa 10:10; o almoço (12h) pode começar colado.
  assert.deepEqual(vagasDoDia(TERCA, d), [
    { inicio: h(10, 10), fim: h(12) },
    { inicio: h(13), fim: h(13, 50) }, // termina 10 min antes de "b"
    { inicio: h(15, 10), fim: h(19) },
  ]);
  assert.equal(cabe(TERCA, h(13), 50, d), true);
  assert.equal(cabe(TERCA, h(13), 55, d), false);
  assert.equal(cabe(TERCA, h(18), 60, d), true); // termina às 19h, sem pausa depois
});

test('bloqueio do dia tira o trecho', () => {
  const d = dados({ bloqueios: [{ id: 'x', data: TERCA, inicio_min: h(15), fim_min: h(16) }] });
  assert.deepEqual(vagasDoDia(TERCA, d).slice(1), [{ inicio: h(13), fim: h(15) }, { inicio: h(16), fim: h(19) }]);
});

test('motivoOcupado explica cada caso', () => {
  const d = dados({ agendamentos: [ag('a', h(9), 60)], bloqueios: [{ id: 'x', data: TERCA, inicio_min: h(15), fim_min: h(16) }] });
  assert.equal(motivoOcupado(TERCA, h(10), 60, d), null);
  assert.equal(motivoOcupado(TERCA, h(9, 30), 60, d).motivo, 'conflito');
  assert.equal(motivoOcupado(TERCA, h(9, 30), 60, d).agendamento.id, 'a');
  assert.equal(motivoOcupado(TERCA, h(14, 30), 60, d).motivo, 'bloqueio');
  assert.equal(motivoOcupado(TERCA, h(11, 30), 60, d).motivo, 'fora'); // invade o almoço
  assert.equal(motivoOcupado(TERCA, h(19), 30, d).motivo, 'fora');
  assert.equal(motivoOcupado(TERCA, h(10), 30, dados({ folgas: [{ id: TERCA }] })).motivo, 'folga');
  const comPausa = dados({ expediente: { ...EXPEDIENTE_PADRAO, intervalo_min: 15 }, agendamentos: [ag('a', h(9), 60)] });
  assert.equal(motivoOcupado(TERCA, h(10), 30, comPausa).motivo, 'intervalo');
});

test('sugestões: passo de 15 min, recomendadas as que encostam e a primeira', () => {
  const d = dados({ agendamentos: [ag('a', h(9), 60), ag('b', h(10), 90), ag('c', h(13), 45), ag('d', h(15, 30), 45)] });
  const s = sugerirHorarios(TERCA, 60, d);
  assert.deepEqual(s.slice(0, 2).map((x) => x.inicio), [h(13, 45), h(14)]); // 11:30–12 não comporta 1h
  assert.deepEqual(s.filter((x) => x.recomendado).map((x) => formatarMinutos(x.inicio)), ['13:45', '14:30', '16:15', '18:00']);
  assert.ok(s.every((x) => cabe(TERCA, x.inicio, 60, d)));
});

test('sugestões: encosta fora do passo depois de um serviço de 40 min', () => {
  const d = dados({ agendamentos: [ag('a', h(9), 40)] });
  assert.equal(sugerirHorarios(TERCA, 30, d)[0].inicio, h(9, 40));
});

test('sugestões: hoje não oferece o que já passou', () => {
  const s = sugerirHorarios(TERCA, 60, dados(), { naoAntesDe: h(14, 7) });
  assert.equal(s[0].inicio, h(14, 15));
  assert.equal(s[0].recomendado, true);
});

test('próximos horários pulam folga e dias cheios', () => {
  const d = dados({ folgas: [{ id: '2026-12-09' }] });
  // Terça às 18:30 só cabe 30 min; 1h vai para quinta (quarta é folga).
  const r = proximosHorarios(TERCA, h(18, 30), 60, d, { quantidade: 2 });
  assert.deepEqual(r.map((x) => [x.data, formatarMinutos(x.inicio)]), [['2026-12-10', '09:00'], ['2026-12-10', '11:00']]);
});

test('linha do dia intercala atendimentos, bloqueios e vagas; corta o passado', () => {
  const d = dados({ agendamentos: [ag('a', h(9), 60), ag('x', h(11), 30, { status: 'cancelado' })], bloqueios: [{ id: 'b', data: TERCA, inicio_min: h(17), fim_min: h(19) }] });
  const tipos = linhaDoDia(TERCA, d).map((i) => `${i.tipo}@${formatarMinutos(i.inicio)}`);
  assert.deepEqual(tipos, ['agendamento@09:00', 'vaga@10:00', 'vaga@13:00', 'bloqueio@17:00']);
  const agora = linhaDoDia(TERCA, d, h(14));
  assert.deepEqual(agora.filter((i) => i.tipo === 'vaga').map((i) => [i.inicio, i.minutos]), [[h(14), 180]]);
});

test('ocupação do dia', () => {
  const d = dados({ agendamentos: [ag('a', h(9), 90), ag('b', h(13), 90)] });
  assert.deepEqual(ocupacaoDoDia(TERCA, d), { trabalho: 540, livre: 360, ocupado: 180, percentual: 33 });
  assert.equal(ocupacaoDoDia('2026-12-06', d).percentual, 0);
});

test('serviço que cabe na vaga', () => {
  const servicos = [{ id: 1, nome: 'Pé', duracao_min: 40 }, { id: 2, nome: 'Mão + pé', duracao_min: 60 }, { id: 3, nome: 'Gel', duracao_min: 90, ativo: false }];
  assert.equal(servicoQueCabe(100, servicos).nome, 'Mão + pé');
  assert.equal(servicoQueCabe(45, servicos).nome, 'Pé');
  assert.equal(servicoQueCabe(30, servicos), null);
});

test('formatos de hora e duração', () => {
  assert.equal(formatarMinutos(h(9, 5)), '09:05');
  assert.equal(paraMinutos('13:45'), h(13, 45));
  assert.equal(paraMinutos('24:00'), null);
  assert.equal(formatarDuracao(45), '45 min');
  assert.equal(formatarDuracao(60), '1h');
  assert.equal(formatarDuracao(90), '1h30');
  assert.equal(somarDias('2026-12-30', 3), '2027-01-02');
});
