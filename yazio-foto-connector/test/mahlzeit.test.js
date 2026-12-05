import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mahlzeitFuer, ortszeit } from '../mahlzeit.js';

const um = (h, m = 0) => h * 60 + m;

test('Mahlzeit nach Uhrzeit', () => {
  assert.equal(mahlzeitFuer(um(7, 30)), 'breakfast');
  assert.equal(mahlzeitFuer(um(10, 59)), 'breakfast');
  assert.equal(mahlzeitFuer(um(11)), 'lunch');
  assert.equal(mahlzeitFuer(um(15, 30)), 'snack');
  assert.equal(mahlzeitFuer(um(19)), 'dinner');
  assert.equal(mahlzeitFuer(um(23)), 'snack');
  assert.equal(mahlzeitFuer(um(2)), 'snack');
});

test('Ortszeit Berlin (Winterzeit, UTC+1)', () => {
  const { datumZeit, minuten } = ortszeit(new Date('2026-12-05T11:30:15Z'), 'Europe/Berlin');
  assert.equal(datumZeit, '2026-12-05 12:30:15');
  assert.equal(minuten, um(12, 30));
});

test('Ortszeit Berlin (Sommerzeit, UTC+2)', () => {
  const { datumZeit } = ortszeit(new Date('2026-07-01T05:00:00Z'), 'Europe/Berlin');
  assert.equal(datumZeit, '2026-07-01 07:00:00');
});
