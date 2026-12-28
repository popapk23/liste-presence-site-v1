import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDateTime,
  formatLongDate,
  formatTableDate,
  formatTime,
  formatTimeWithSeconds,
  toDate,
} from '../../src/utils/date.js';

const normalize = (value) => value.replace(/\s+/g, ' ');

test('toDate interprète une date seule en heure locale', () => {
  const date = toDate('2026-12-28');
  assert.ok(date);
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 11);
  assert.equal(date.getDate(), 28);
  assert.equal(date.getHours(), 0);
});

test('toDate gère les valeurs absentes ou invalides', () => {
  assert.equal(toDate(null), null);
  assert.equal(toDate(''), null);
  assert.equal(toDate('pas-une-date'), null);
  assert.equal(toDate(new Date('invalide')), null);
});

test('formatLongDate formate la date en français', () => {
  const formatted = normalize(formatLongDate('2026-12-28'));
  assert.match(formatted, /lundi 28 décembre 2026/);
});

test('formatTableDate et fallback', () => {
  assert.equal(normalize(formatTableDate('2026-12-28')), '28 décembre 2026');
  assert.equal(formatTableDate(null), '—');
  assert.equal(formatTableDate(null, 'Non renseignée'), 'Non renseignée');
});

test('formatDateTime, formatTime et formatTimeWithSeconds', () => {
  const date = new Date(2026, 11, 28, 14, 5, 7);
  assert.equal(normalize(formatDateTime(date)), '28/12/2026 14:05');
  assert.equal(normalize(formatTime(date)), '14:05');
  assert.equal(normalize(formatTimeWithSeconds(date)), '14:05:07');
  assert.equal(formatTime(null), '—');
});
