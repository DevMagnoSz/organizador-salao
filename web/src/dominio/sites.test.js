import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dominioDoSite } from './sites.js';

test('dominioDoSite tira esquema, www, caminho e porta', () => {
  assert.equal(dominioDoSite('https://www.Itau.com.br/conta?x=1'), 'itau.com.br');
  assert.equal(dominioDoSite('mail.google.com'), 'mail.google.com');
  assert.equal(dominioDoSite('portal.empresa.com:8443/rh'), 'portal.empresa.com');
});

test('dominioDoSite devolve null sem domínio válido', () => {
  for (const site of ['', null, 'localhost', '192.168.0.1', 'não é site']) assert.equal(dominioDoSite(site), null);
});

test('nome que é endereço também serve ("gmail.com"); nome comum não', () => {
  assert.equal(dominioDoSite('gmail.com'), 'gmail.com');
  assert.equal(dominioDoSite('Banco Itaú'), null);
  assert.equal(dominioDoSite('Gmail'), null);
});
