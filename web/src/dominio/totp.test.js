import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodificarBase32, lerSegredo, gerarCodigo, segundosRestantes } from './totp.js';

const SEGREDO = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

test('decodificarBase32 ignora espaços, "=" e caixa', () => {
  assert.equal(new TextDecoder().decode(decodificarBase32('gezd gnbv gy3t qojq gezd gnbv gy3t qojq==')), '12345678901234567890');
  assert.throws(() => decodificarBase32('ABC1'), /inválida/);
});

test('lerSegredo aceita base32 puro e URI otpauth', () => {
  assert.equal(lerSegredo(' gezd gnbv= '), 'GEZDGNBV');
  assert.equal(lerSegredo('otpauth://totp/Banco:ana?secret=gezdgnbv&issuer=Banco'), 'GEZDGNBV');
  assert.throws(() => lerSegredo(''), /inválida/);
  assert.throws(() => lerSegredo('otpauth://totp/x?issuer=y'), /inválida/);
  assert.throws(() => lerSegredo('abc!'), /inválida/);
});

test('gerarCodigo bate com os vetores da RFC 6238', async () => {
  assert.equal(await gerarCodigo(SEGREDO, 59000), '287082');
  assert.equal(await gerarCodigo(SEGREDO, 1111111109000), '081804');
});

test('segundosRestantes vai de 1 a 30', () => {
  assert.equal(segundosRestantes(59000), 1);
  assert.equal(segundosRestantes(60000), 30);
});
