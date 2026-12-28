import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate } from '../../src/utils/pagination.js';

test('paginate découpe la liste et indique les pages', () => {
  const items = Array.from({ length: 45 }, (_, index) => index + 1);
  const page2 = paginate(items, 2, 20);
  assert.deepEqual(page2.items, Array.from({ length: 20 }, (_, index) => index + 21));
  assert.equal(page2.page, 2);
  assert.equal(page2.totalPages, 3);
  assert.equal(page2.totalItems, 45);
  assert.equal(page2.hasPrevious, true);
  assert.equal(page2.hasNext, true);
});

test('paginate borne la page demandée', () => {
  const items = [1, 2, 3, 4, 5];
  const result = paginate(items, 99, 2);
  assert.equal(result.page, 3);
  assert.deepEqual(result.items, [5]);
  assert.equal(result.hasNext, false);
  assert.equal(paginate(items, -4, 2).page, 1);
});

test('paginate gère une liste vide', () => {
  const result = paginate([], 1, 20);
  assert.deepEqual(result.items, []);
  assert.equal(result.totalPages, 0);
  assert.equal(result.totalItems, 0);
  assert.equal(result.hasPrevious, false);
  assert.equal(result.hasNext, false);
});
