import test from 'node:test';
import assert from 'node:assert/strict';
import { parseImportContent } from '../../src/utils/userImportParser.js';

test('parseImportContent accepte un tableau JSON direct', () => {
  const users = parseImportContent(
    'eleves.json',
    JSON.stringify([{ username: 'a', password: 'p', role: 'eleve' }])
  );
  assert.deepEqual(users, [{ username: 'a', password: 'p', role: 'eleve' }]);
});

test('parseImportContent accepte un JSON avec clé users', () => {
  const users = parseImportContent(
    'eleves.JSON',
    JSON.stringify({ users: [{ username: 'b', password: 'q', role: 'delegue' }] })
  );
  assert.equal(users.length, 1);
  assert.equal(users[0].username, 'b');
});

test('parseImportContent rejette un JSON sans tableau', () => {
  assert.throws(
    () => parseImportContent('eleves.json', JSON.stringify({ foo: 'bar' })),
    /tableau d'utilisateurs/
  );
  assert.throws(() => parseImportContent('eleves.json', '{invalide'), SyntaxError);
});

test('parseImportContent accepte un CSV avec entêtes variables et lignes vides', () => {
  const csv = [
    ' Username , PASSWORD , Role ',
    'eleve1, motdepasse, eleve',
    '',
    'delegue2, secret, delegue',
    '',
  ].join('\r\n');
  const users = parseImportContent('liste.csv', csv);
  assert.deepEqual(users, [
    { username: 'eleve1', password: 'motdepasse', role: 'eleve' },
    { username: 'delegue2', password: 'secret', role: 'delegue' },
  ]);
});

test('parseImportContent rejette un CSV vide ou incomplet', () => {
  assert.throws(() => parseImportContent('liste.csv', 'username,password,role'), /vide/);
  assert.throws(
    () => parseImportContent('liste.csv', 'username,password\na,b'),
    /colonnes/
  );
});
