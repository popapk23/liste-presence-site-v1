import test from 'node:test';
import assert from 'node:assert/strict';
import { getHomePath, getRoleLabel } from '../../src/utils/roles.js';
import { getApiErrorMessage } from '../../src/utils/apiError.js';

test('getHomePath retourne l’accueil de chaque rôle', () => {
  assert.equal(getHomePath('delegue'), '/delegue/seances');
  assert.equal(getHomePath('eleve'), '/eleve/presence');
  assert.equal(getHomePath('inconnu'), '/login');
  assert.equal(getHomePath(null), '/login');
});

test('getRoleLabel retourne le libellé français', () => {
  assert.equal(getRoleLabel('delegue'), 'Délégué');
  assert.equal(getRoleLabel('eleve'), 'Élève');
  assert.equal(getRoleLabel(undefined), 'Utilisateur');
});

test('getApiErrorMessage privilégie le message backend puis le fallback', () => {
  assert.equal(
    getApiErrorMessage({ response: { data: { error: 'Accès refusé.' } } }, 'Erreur'),
    'Accès refusé.'
  );
  assert.equal(getApiErrorMessage(new Error('Erreur locale'), 'Erreur'), 'Erreur locale');
  assert.equal(getApiErrorMessage({}, 'Erreur par défaut'), 'Erreur par défaut');
});
