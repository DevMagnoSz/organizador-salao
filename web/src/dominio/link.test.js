import { test } from 'node:test';
import assert from 'node:assert/strict';
import { primeiroLink } from './link.js';

test('acha o primeiro link e tira a pontuação do fim', () => {
  assert.equal(primeiroLink('Sala: https://teams.microsoft.com/l/meetup-join/abc?x=1. Depois https://b.com'), 'https://teams.microsoft.com/l/meetup-join/abc?x=1');
  assert.equal(primeiroLink('(link: http://meet.google.com/abc-def)'), 'http://meet.google.com/abc-def');
  assert.equal(primeiroLink('sem link, só zoom.us/j/1'), null);
  assert.equal(primeiroLink(''), null);
  assert.equal(primeiroLink(undefined), null);
});
