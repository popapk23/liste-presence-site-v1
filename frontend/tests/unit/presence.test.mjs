import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findConfirmation,
  isAlreadyConfirmedMessage,
  isSessionOpen,
} from '../../src/utils/presence.js';

test('isSessionOpen reconnaît les valeurs SQLite et booléennes', () => {
  assert.equal(isSessionOpen({ is_active: 1 }), true);
  assert.equal(isSessionOpen({ is_active: true }), true);
  assert.equal(isSessionOpen({ is_active: 0 }), false);
  assert.equal(isSessionOpen({ is_active: false }), false);
  assert.equal(isSessionOpen(null), false);
});

test('findConfirmation compare les identifiants en chaîne', () => {
  const history = [
    { id: 12, cours_name: 'Maths', confirmation_time: '2026-12-28 14:00:00' },
    { id: 15, cours_name: 'Info', confirmation_time: '2026-12-29 09:00:00' },
  ];
  assert.equal(findConfirmation(history, '15').cours_name, 'Info');
  assert.equal(findConfirmation(history, 12).cours_name, 'Maths');
  assert.equal(findConfirmation(history, 99), null);
  assert.equal(findConfirmation(null, 12), null);
  assert.equal(findConfirmation(history, null), null);
});

test('isAlreadyConfirmedMessage détecte le message backend', () => {
  assert.equal(
    isAlreadyConfirmedMessage('Votre présence a déjà été confirmée pour cette session.'),
    true
  );
  assert.equal(isAlreadyConfirmedMessage('Erreur réseau'), false);
  assert.equal(isAlreadyConfirmedMessage(null), false);
});
