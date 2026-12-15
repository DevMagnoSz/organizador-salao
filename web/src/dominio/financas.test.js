import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paraCentavos, textoDeCentavos, formatarValor, hojeLocal, deslocarMes, nomeMes, nomeMesCurto, rotuloDia } from './financas.js';

const semNbsp = (t) => t.replace(/ /g, ' ');

test('paraCentavos aceita os formatos válidos', () => {
  assert.equal(paraCentavos('12'), 1200);
  assert.equal(paraCentavos('12,5'), 1250);
  assert.equal(paraCentavos('12,50'), 1250);
  assert.equal(paraCentavos('1.234,56'), 123456);
  assert.equal(paraCentavos('R$ 1.234,56'), 123456);
  assert.equal(paraCentavos('12.5'), 1250);
  assert.equal(paraCentavos('12.50'), 1250);
  assert.equal(paraCentavos('1.234'), 123400);
  assert.equal(paraCentavos(' 0,99 '), 99);
  assert.equal(paraCentavos('0'), 0);
});

test('paraCentavos rejeita inválidos', () => {
  for (const ruim of ['', '  ', 'abc', '-5', '-5,00', '1,234', '12,345', '1,2,3', 'R$', '12a', null, undefined]) {
    assert.equal(paraCentavos(ruim), null, String(ruim));
  }
});

test('textoDeCentavos e formatarValor', () => {
  assert.equal(textoDeCentavos(123456), '1234,56');
  assert.equal(textoDeCentavos(5), '0,05');
  assert.equal(textoDeCentavos(1200), '12,00');
  assert.equal(semNbsp(formatarValor(123456)), 'R$ 1.234,56');
});

test('hojeLocal', () => {
  assert.equal(hojeLocal(new Date(2026, 10, 5, 23, 59)), '2026-11-05');
});

test('deslocarMes nas viradas de ano', () => {
  assert.equal(deslocarMes('2026-01', -1), '2025-12');
  assert.equal(deslocarMes('2026-12', 1), '2027-01');
  assert.equal(deslocarMes('2026-03', 0), '2026-03');
  assert.equal(deslocarMes('2026-11', 14), '2028-01');
});

test('nomeMes e nomeMesCurto', () => {
  assert.equal(nomeMes('2026-11'), 'Novembro de 2026');
  assert.equal(nomeMesCurto('2026-11'), 'nov');
  assert.equal(nomeMesCurto('2026-05'), 'mai');
});

test('rotuloDia: Hoje, Ontem e outros, inclusive na virada de mês', () => {
  assert.equal(rotuloDia('2026-11-16', '2026-11-16'), 'Hoje');
  assert.equal(rotuloDia('2026-11-15', '2026-11-16'), 'Ontem');
  assert.equal(rotuloDia('2026-10-31', '2026-11-01'), 'Ontem');
  assert.equal(rotuloDia('2025-12-31', '2026-01-01'), 'Ontem');
  assert.equal(rotuloDia('2026-11-14', '2026-11-16'), 'Sáb., 14 de nov.');
  assert.equal(rotuloDia('2026-11-13', '2026-11-16'), 'Sex., 13 de nov.');
});
