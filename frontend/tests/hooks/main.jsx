/* oxlint-disable react/only-export-components -- harnais de test exécuté hors Fast Refresh */
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import api from '../../src/services/api';
import { AuthProvider } from '../../src/context/AuthProvider';
import { useAuth } from '../../src/hooks/useAuth';
import { useSessionManagement } from '../../src/hooks/useSessionManagement';
import { useUserManagement } from '../../src/hooks/useUserManagement';
import { useSessionPresences } from '../../src/hooks/delegue/useSessionPresences';
import { useSessionsPage } from '../../src/hooks/delegue/useSessionsPage';
import { useUsersPage } from '../../src/hooks/delegue/useUsersPage';
import { useStudentPresence } from '../../src/hooks/eleve/useStudentPresence';
import { useStudentHistory } from '../../src/hooks/eleve/useStudentHistory';
import { useProfileForm } from '../../src/hooks/eleve/useProfileForm';
import { useLoginForm } from '../../src/hooks/useLoginForm';
import { getHomePath } from '../../src/utils/roles';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* -------------------------------------------------------------------------- */
/* Mini framework de test exécuté dans le navigateur (sans dépendance)        */
/* -------------------------------------------------------------------------- */

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

const assert = (condition, message) => {
  if (!condition) throw new Error(message || 'Assertion échouée');
};

const assertEqual = (actual, expected, label = '') => {
  const same = Object.is(actual, expected);
  if (!same) {
    throw new Error(
      `${label ? `${label} : ` : ''}attendu ${JSON.stringify(expected)}, obtenu ${JSON.stringify(actual)}`
    );
  }
};

const flush = async (ms = 0) => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

const waitUntil = async (predicate, label, timeout = 2500) => {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await flush(15);
  }
  throw new Error(`Condition non satisfaite : ${label}`);
};

/**
 * Monte un hook dans un composant minimal et expose sa dernière valeur.
 * @param {Function} hookFn
 * @param {{ wrapper?: React.ComponentType<{children: React.ReactNode}> }} [options]
 */
const mountHook = async (hookFn, { wrapper: Wrapper } = {}) => {
  let latest;
  const Harness = () => {
    latest = hookFn();
    return null;
  };
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const element = Wrapper ? (
    <Wrapper>
      <Harness />
    </Wrapper>
  ) : (
    <Harness />
  );
  await act(async () => {
    root.render(element);
  });
  return {
    get current() {
      return latest;
    },
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    },
  };
};

/* -------------------------------------------------------------------------- */
/* Adaptateur Axios simulé                                                    */
/* -------------------------------------------------------------------------- */

let mockRoutes = [];

const resetMocks = () => {
  mockRoutes = [];
  localStorage.clear();
};

const mockRequest = (method, matcher, handler) => {
  mockRoutes.push({
    method: method.toLowerCase(),
    matcher,
    handler,
  });
};

const matchPath = (matcher, url) => {
  if (matcher instanceof RegExp) return matcher.exec(url);
  return matcher === url ? [] : null;
};

const createAxiosError = (config, status, data) => {
  const error = new Error(`Request failed with status code ${status}`);
  error.isAxiosError = true;
  error.config = config;
  error.response = {
    data,
    status,
    statusText: 'Erreur',
    headers: {},
    config,
  };
  return error;
};

api.defaults.adapter = async (config) => {
  const method = (config.method || 'get').toLowerCase();
  const url = (config.url || '').split('?')[0];
  let body = config.data;
  if (typeof body === 'string' && body.length > 0) {
    body = JSON.parse(body);
  }

  const route = mockRoutes.find(
    (candidate) => candidate.method === method && matchPath(candidate.matcher, url)
  );
  if (!route) {
    throw createAxiosError(config, 404, {
      error: `Route simulée inconnue : ${method.toUpperCase()} ${url}`,
    });
  }

  try {
    const result = await route.handler({
      config,
      body,
      match: matchPath(route.matcher, url),
    });
    if (Array.isArray(result) && result.length === 2) {
      const [status, data] = result;
      if (status >= 400) throw { status, data };
      return { data, status, statusText: 'OK', headers: {}, config };
    }
    if (result && typeof result === 'object' && 'status' in result && 'data' in result) {
      if (result.status >= 400) throw result;
      return {
        data: result.data,
        status: result.status,
        statusText: 'OK',
        headers: {},
        config,
      };
    }
    return { data: result, status: 200, statusText: 'OK', headers: {}, config };
  } catch (error) {
    const status = error?.status || 500;
    const data = error?.data || { error: error?.message || 'Erreur simulée' };
    throw createAxiosError(config, status, data);
  }
};

/* -------------------------------------------------------------------------- */
/* Tests des hooks de gestion des séances et des utilisateurs (délégué)       */
/* -------------------------------------------------------------------------- */

test('useSessionManagement charge, crée, bascule et supprime les séances', async () => {
  resetMocks();
  let listPayload = [
    { id: 1, cours_name: 'Maths', date: '2026-01-05', is_active: 0 },
    { id: 2, cours_name: 'Info', date: '2026-01-06', is_active: 1 },
  ];
  mockRequest('get', '/sessions', () => [200, listPayload]);
  mockRequest('post', '/sessions', ({ body }) => [
    201,
    { id: 3, cours_name: body.cours_name, date: body.date, is_active: 0 },
  ]);
  mockRequest('put', /^\/sessions\/\d+\/toggle$/, ({ match }) => [
    200,
    { id: Number(match[0].split('/')[2]), is_active: 1 },
  ]);
  mockRequest('delete', /^\/sessions\/\d+$/, () => [200, { message: 'Séance supprimée.' }]);

  const hook = await mountHook(useSessionManagement);
  await act(async () => {
    await hook.current.getSessions();
  });
  assertEqual(hook.current.sessions.length, 2, 'liste initiale');
  assertEqual(hook.current.activeSession?.id, 2, 'séance active initiale');

  let created;
  await act(async () => {
    created = await hook.current.createSession({ cours_name: 'Physique', date: '2026-01-07' });
  });
  assertEqual(created.id, 3, 'identifiant créé');
  assertEqual(hook.current.sessions[0].cours_name, 'Physique', 'création en tête de liste');

  // L'ouverture de la séance 3 ferme automatiquement la séance 2 côté backend.
  listPayload = [
    { id: 3, cours_name: 'Physique', date: '2026-01-07', is_active: 1 },
    { id: 1, cours_name: 'Maths', date: '2026-01-05', is_active: 0 },
    { id: 2, cours_name: 'Info', date: '2026-01-06', is_active: 0 },
  ];
  let toggleResult;
  await act(async () => {
    toggleResult = await hook.current.toggleSession(3);
  });
  assertEqual(toggleResult.isActive, true, 'résultat de bascule');
  assertEqual(hook.current.activeSession?.id, 3, 'nouvelle séance active');

  await act(async () => {
    await hook.current.deleteSession(3);
  });
  assert(hook.current.sessions.every((item) => item.id !== 3), 'séance supprimée localement');
  assertEqual(hook.current.activeSession, null, 'plus de séance active après suppression');
  await hook.unmount();
});

test('useSessionManagement gère le 404 de séance active et les erreurs API', async () => {
  resetMocks();
  mockRequest('get', '/sessions/active', () => [
    404,
    { error: 'Aucune séance active trouvée.' },
  ]);
  mockRequest('get', '/sessions', () => [500, { error: 'Base indisponible.' }]);

  const hook = await mountHook(useSessionManagement);
  let active;
  await act(async () => {
    active = await hook.current.getActiveSession();
  });
  assertEqual(active, null, 'aucune séance active');
  assertEqual(hook.current.activeSession, null, 'état actif vidé');
  assertEqual(hook.current.error, null, 'le 404 est un cas normal');

  let message = null;
  await act(async () => {
    try {
      await hook.current.getSessions();
    } catch (error) {
      message = error.message;
    }
  });
  assertEqual(message, 'Base indisponible.', 'message backend remonté');
  assertEqual(hook.current.error, 'Base indisponible.', 'erreur stockée');
  await hook.unmount();
});

test('useUserManagement charge, crée, modifie, importe et supprime', async () => {
  resetMocks();
  let users = [
    { id: 1, username: 'delegue', role: 'delegue' },
    { id: 2, username: 'eleve1', role: 'eleve' },
  ];
  let importedPayload = null;
  mockRequest('get', '/users', () => [200, users]);
  mockRequest('post', '/users', ({ body }) => {
    users = [...users, { id: 3, username: body.username, role: body.role }];
    return [201, { id: 3, username: body.username, role: body.role }];
  });
  mockRequest('put', /^\/users\/\d+$/, ({ match, body }) => [
    200,
    { id: Number(match[0].split('/')[2]), username: body.username, role: 'eleve' },
  ]);
  mockRequest('post', '/users/import', ({ body }) => {
    importedPayload = body;
    users = [
      ...users,
      { id: 4, username: 'import1', role: 'eleve' },
      { id: 5, username: 'import2', role: 'eleve' },
    ];
    return [200, { message: 'Importation terminée. 2 utilisateurs importés avec succès.' }];
  });
  mockRequest('delete', /^\/users\/\d+$/, ({ match }) => {
    const id = Number(match[0].split('/')[2]);
    users = users.filter((item) => item.id !== id);
    return [200, { message: 'Utilisateur supprimé.' }];
  });

  const hook = await mountHook(useUserManagement);
  await act(async () => {
    await hook.current.getUsers();
  });
  assertEqual(hook.current.users.length, 2, 'liste initiale');

  await act(async () => {
    await hook.current.createUser({ username: 'eleve2', password: 'x', role: 'eleve' });
  });
  assert(hook.current.users.some((item) => item.username === 'eleve2'), 'utilisateur ajouté');

  await act(async () => {
    await hook.current.updateUser(3, { username: 'eleve2b' });
  });
  assertEqual(
    hook.current.users.find((item) => item.id === 3)?.username,
    'eleve2b',
    'utilisateur modifié'
  );

  await act(async () => {
    await hook.current.importUsers([{ username: 'import1', password: 'x', role: 'eleve' }]);
  });
  assertEqual(importedPayload.users[0].username, 'import1', 'payload transformé en { users }');
  assert(hook.current.users.some((item) => item.username === 'import2'), 'liste rechargée après import');

  await act(async () => {
    await hook.current.deleteUser(5);
  });
  assert(hook.current.users.every((item) => item.id !== 5), 'utilisateur supprimé');
  await hook.unmount();
});

test('useUserManagement expose le message d’erreur du backend', async () => {
  resetMocks();
  mockRequest('post', '/users', () => [400, { error: 'Le nom d\'utilisateur existe déjà.' }]);
  const hook = await mountHook(useUserManagement);
  let caught = null;
  await act(async () => {
    try {
      await hook.current.createUser({ username: 'delegue', password: 'x', role: 'eleve' });
    } catch (error) {
      caught = error.message;
    }
  });
  assertEqual(caught, "Le nom d'utilisateur existe déjà.", 'erreur remontée');
  assertEqual(hook.current.error, "Le nom d'utilisateur existe déjà.", 'erreur stockée');
  await hook.unmount();
});

test('useSessionsPage ouvre la modale et redirige vers la fiche créée', async () => {
  resetMocks();
  mockRequest('get', '/sessions', () => [200, []]);
  mockRequest('post', '/sessions', ({ body }) => [
    201,
    { id: 42, cours_name: body.cours_name, date: body.date, is_active: 0 },
  ]);

  const LocationProbe = () => {
    const current = useLocation();
    return <span id="location-probe">{current.pathname}</span>;
  };
  const RouterWrapper = ({ children }) => (
    <MemoryRouter initialEntries={['/delegue/seances']}>
      {children}
      <LocationProbe />
    </MemoryRouter>
  );

  const hook = await mountHook(useSessionsPage, { wrapper: RouterWrapper });
  await waitUntil(() => hook.current.loading === false, 'chargement initial terminé');
  assertEqual(hook.current.isCreateOpen, false, 'modale fermée par défaut');
  await act(async () => {
    hook.current.openCreateModal();
  });
  assertEqual(hook.current.isCreateOpen, true, 'modale ouverte');

  await act(async () => {
    const created = await hook.current.createSession({
      cours_name: 'Réseaux',
      date: '2026-02-01',
    });
    hook.current.handleCreated(created);
  });
  assertEqual(
    document.getElementById('location-probe')?.textContent,
    '/delegue/seances/42',
    'redirection vers la fiche'
  );
  assertEqual(hook.current.isCreateOpen, false, 'modale refermée');
  await hook.unmount();
});

test('useUsersPage filtre, pagine et gère les modales et retours', async () => {
  resetMocks();
  const manyUsers = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1,
    username: `eleve${String(index + 1).padStart(2, '0')}`,
    role: 'eleve',
  }));
  mockRequest('get', '/users', () => [200, manyUsers]);
  mockRequest('delete', /^\/users\/\d+$/, () => [200, { message: 'ok' }]);

  const hook = await mountHook(useUsersPage);
  await waitUntil(() => hook.current.loading === false && hook.current.users.length === 25, 'liste chargée');
  assertEqual(hook.current.pagination.items.length, 20, '20 éléments en page 1');
  assertEqual(hook.current.pagination.totalPages, 2, '2 pages');

  await act(async () => {
    hook.current.goToNextPage();
  });
  assertEqual(hook.current.pagination.items.length, 5, '5 éléments en page 2');
  assertEqual(hook.current.pagination.page, 2, 'page courante');

  await act(async () => {
    hook.current.handleSearchChange('eleve05');
  });
  assertEqual(hook.current.filteredCount, 1, 'filtre appliqué');
  assertEqual(hook.current.pagination.page, 1, 'retour en page 1 après recherche');

  await act(async () => {
    hook.current.openCreateModal();
  });
  assertEqual(hook.current.isCreateOpen, true, 'modale d’ajout ouverte');
  await act(async () => {
    hook.current.handleCreated({ username: 'nouveau' });
  });
  assertEqual(hook.current.isCreateOpen, false, 'modale d’ajout refermée');
  assertEqual(hook.current.status?.type, 'success', 'retour de succès affiché');

  await act(async () => {
    hook.current.openDeleteModal(manyUsers[0]);
  });
  await act(async () => {
    await hook.current.handleDeleteConfirm();
  });
  assertEqual(hook.current.deleteTarget, null, 'modale de suppression refermée');
  assertEqual(hook.current.users.length, 24, 'utilisateur retiré de la liste');
  await hook.unmount();
});

/* -------------------------------------------------------------------------- */
/* Tests des hooks élève                                                      */
/* -------------------------------------------------------------------------- */

test('useStudentPresence confirme, persiste après remontage et suit la séance active', async () => {
  resetMocks();
  const activeSession = {
    id: 10,
    cours_name: 'Réseaux',
    date: '2026-12-28',
    is_active: 1,
  };
  let active = activeSession;
  let confirmed = false;
  let confirmCalls = 0;

  mockRequest('get', '/sessions/active', () => {
    if (!active) return [404, { error: 'Aucune séance active trouvée.' }];
    return [200, active];
  });
  mockRequest('get', '/presences/my-history', () => [
    200,
    confirmed
      ? [
          {
            id: 10,
            cours_name: 'Réseaux',
            date: '2026-12-28',
            confirmation_time: '2026-12-28 10:15:00',
          },
        ]
      : [],
  ]);
  mockRequest('post', '/presences/confirm', () => {
    confirmCalls += 1;
    if (confirmed) {
      return [400, { error: 'Votre présence a déjà été confirmée pour cette session.' }];
    }
    confirmed = true;
    return [201, { message: 'Présence confirmée.', presence: { id: 1, session_id: 10, user_id: 2 } }];
  });

  let hook = await mountHook(() => useStudentPresence(60));
  await waitUntil(() => hook.current.checking === false, 'chargement initial');
  assertEqual(hook.current.activeSession?.id, 10, 'séance active chargée');
  assertEqual(hook.current.isOpen, true, 'séance ouverte');
  assertEqual(hook.current.isConfirmed, false, 'pas encore confirmée');

  await act(async () => {
    await hook.current.confirm();
  });
  await waitUntil(() => hook.current.isConfirmed === true, 'confirmation enregistrée');
  assertEqual(hook.current.confirming, false, 'confirmation terminée');
  assertEqual(confirmCalls, 1, 'un seul appel de confirmation');
  assertEqual(hook.current.feedback?.type, 'success', 'retour de succès');
  assertEqual(
    hook.current.confirmedEntry?.confirmation_time,
    '2026-12-28 10:15:00',
    'heure resynchronisée depuis l’historique'
  );

  // Simule un rechargement complet de la page : nouveau montage du hook.
  await hook.unmount();
  hook = await mountHook(() => useStudentPresence(60));
  await waitUntil(() => hook.current.checking === false, 'rechargement');
  assertEqual(hook.current.isConfirmed, true, 'confirmation persistante après rechargement');
  assertEqual(hook.current.feedback, null, 'aucun faux retour après rechargement');

  // Fermeture de la séance côté délégué : le polling détecte le 404 sans erreur.
  active = null;
  await waitUntil(() => hook.current.activeSession === null, 'disparition de la séance active');
  await waitUntil(() => hook.current.error === null, '404 considéré comme normal');
  assertEqual(hook.current.isConfirmed, false, 'plus de séance active à confirmer');
  await hook.unmount();
});

test('useStudentPresence signale « déjà confirmée » et marque la présence', async () => {
  resetMocks();
  mockRequest('get', '/sessions/active', () => [
    200,
    { id: 12, cours_name: 'BDD', date: '2026-12-29', is_active: 1 },
  ]);
  mockRequest('get', '/presences/my-history', () => [200, []]);
  mockRequest('post', '/presences/confirm', () => [
    400,
    { error: 'Votre présence a déjà été confirmée pour cette session.' },
  ]);

  const hook = await mountHook(() => useStudentPresence(500));
  await waitUntil(() => hook.current.checking === false, 'chargement');
  await act(async () => {
    await hook.current.confirm();
  });
  assertEqual(hook.current.isConfirmed, true, 'présence marquée malgré le doublon');
  assertEqual(hook.current.feedback?.type, 'error', 'message d’erreur affiché');
  assert(
    hook.current.feedback?.text.includes('déjà été confirmée'),
    'message backend conservé'
  );
  await hook.unmount();
});

test('useStudentPresence resynchronise l’historique par polling et efface une erreur historique', async () => {
  resetMocks();
  let historyFails = true;
  let sharedHistory = [];
  mockRequest('get', '/sessions/active', () => [
    200,
    { id: 20, cours_name: 'Compilation', date: '2026-12-30', is_active: 1 },
  ]);
  mockRequest('get', '/presences/my-history', () => {
    if (historyFails) return [400, { error: 'Historique momentanément indisponible.' }];
    return [200, sharedHistory];
  });

  const hook = await mountHook(() => useStudentPresence(60));
  await waitUntil(() => hook.current.checking === false, 'chargement initial');
  assertEqual(hook.current.activeSession?.id, 20, 'séance active chargée malgré l’échec historique');
  assertEqual(
    hook.current.error,
    'Historique momentanément indisponible.',
    'erreur de l’historique affichée'
  );

  // L'historique redevient disponible : le polling suivant efface l'erreur.
  historyFails = false;
  await waitUntil(() => hook.current.error === null, 'erreur historique effacée par le polling', 1500);

  // Confirmation effectuée dans un autre onglet : détectée par resynchronisation.
  sharedHistory = [
    {
      id: 20,
      cours_name: 'Compilation',
      date: '2026-12-30',
      confirmation_time: '2026-12-30 08:30:00',
    },
  ];
  await waitUntil(() => hook.current.isConfirmed === true, 'confirmation externe détectée', 1500);
  assertEqual(
    hook.current.confirmedEntry?.confirmation_time,
    '2026-12-30 08:30:00',
    'heure de confirmation externe récupérée'
  );
  await hook.unmount();
});

test('useStudentHistory charge et rafraîchit l’historique', async () => {
  resetMocks();
  let history = [{ id: 1, cours_name: 'Maths', date: '2026-01-01', confirmation_time: '2026-01-01 09:00:00' }];
  mockRequest('get', '/presences/my-history', () => [200, history]);

  const hook = await mountHook(useStudentHistory);
  await waitUntil(() => hook.current.loading === false, 'chargement historique');
  assertEqual(hook.current.history.length, 1, 'une entrée');

  history = [...history, { id: 2, cours_name: 'Info', date: '2026-01-02', confirmation_time: '2026-01-02 10:00:00' }];
  await act(async () => {
    hook.current.refresh();
  });
  await waitUntil(() => hook.current.history.length === 2, 'historique rafraîchi');
  assertEqual(hook.current.refreshing, false, 'état de rafraîchissement terminé');
  await hook.unmount();
});

test('useProfileForm valide les champs et n’envoie que les modifications', async () => {
  resetMocks();
  const user = { id: 7, username: 'alice', role: 'eleve' };
  const calls = [];
  let updatedUser = null;
  mockRequest('put', '/users/7', ({ body }) => {
    calls.push(body);
    return [200, { id: 7, username: body.username || 'alice', role: 'eleve' }];
  });

  const hook = await mountHook(() =>
    useProfileForm({
      user,
      onUserUpdated: (updated) => {
        updatedUser = updated;
      },
    })
  );

  const change = async (name, value) => {
    await act(async () => {
      hook.current.handleChange({ target: { name, value } });
    });
  };
  const submit = async () => {
    await act(async () => {
      await hook.current.handleSubmit({ preventDefault: () => {} });
    });
  };

  // Aucune saisie : aucune requête ne doit être envoyée.
  await submit();
  assertEqual(calls.length, 0, 'aucune requête sans modification');
  assertEqual(hook.current.status?.text, 'Aucune modification à enregistrer.', 'message sans changement');

  await change('username', 'alice2');
  await change('password', 'abcd');
  await change('confirmPassword', 'abce');
  await submit();
  assertEqual(hook.current.status?.type, 'error', 'mots de passe différents');
  assert(calls.length === 0, 'aucune requête envoyée');

  await change('confirmPassword', 'abcd');
  await submit();
  assertEqual(calls.length, 1, 'une requête envoyée');
  assertEqual(calls[0].username, 'alice2', 'identifiant modifié envoyé');
  assertEqual(calls[0].password, 'abcd', 'mot de passe envoyé');
  assertEqual(updatedUser.username, 'alice2', 'callback de mise à jour appelé');
  assertEqual(hook.current.status?.type, 'success', 'retour de succès');
  assertEqual(hook.current.password, '', 'mot de passe vidé après succès');
  await hook.unmount();
});

/* -------------------------------------------------------------------------- */
/* Tests d'intégration des hooks routés et du contexte d'authentification     */
/* -------------------------------------------------------------------------- */

test('useAuth partage l’état utilisateur, met à jour le profil et déconnecte', async () => {
  resetMocks();
  const credentials = {
    username: `delegue_${crypto.randomUUID().slice(0, 8)}`,
    password: crypto.randomUUID(),
  };
  mockRequest('post', '/auth/login', ({ body }) => {
    if (body.username === credentials.username && body.password === credentials.password) {
      return [
        200,
        {
          token: 'jeton-simule',
          user: { id: 1, username: credentials.username, role: 'delegue' },
        },
      ];
    }
    // Statut 400 dans le harnais : un 401 déclencherait la redirection globale
    // vers /login de l'intercepteur Axios et quitterait la page de tests.
    return [400, { error: 'Identifiants invalides.' }];
  });

  const hook = await mountHook(useAuth, { wrapper: AuthProvider });
  assertEqual(hook.current.user, null, 'utilisateur initial absent');
  assertEqual(hook.current.isAuthenticated(), false, 'non authentifié');

  let failed;
  await act(async () => {
    failed = await hook.current.login({ username: credentials.username, password: 'mauvais' });
  });
  assertEqual(failed.success, false, 'échec de connexion');
  assertEqual(hook.current.error, 'Identifiants invalides.', 'erreur exposée');

  let success;
  await act(async () => {
    success = await hook.current.login(credentials);
  });
  assertEqual(success.success, true, 'connexion réussie');
  assertEqual(hook.current.user?.role, 'delegue', 'rôle stocké');
  assertEqual(localStorage.getItem('token'), 'jeton-simule', 'jeton persisté');
  assertEqual(hook.current.isAuthenticated(), true, 'authentifié');

  await act(async () => {
    hook.current.updateCurrentUser({ username: 'nom_modifie' });
  });
  assertEqual(hook.current.user?.username, 'nom_modifie', 'profil fusionné');
  assertEqual(hook.current.user?.role, 'delegue', 'rôle conservé');
  assertEqual(
    JSON.parse(localStorage.getItem('user')).username,
    'nom_modifie',
    'profil persisté dans localStorage'
  );

  await act(async () => {
    hook.current.logout();
  });
  assertEqual(hook.current.user, null, 'utilisateur déconnecté');
  assertEqual(localStorage.getItem('token'), null, 'jeton supprimé');
  assertEqual(localStorage.getItem('user'), null, 'profil supprimé');
  await hook.unmount();
});

test('useSessionPresences charge les présences, les rafraîchit et s’arrête au démontage', async () => {
  resetMocks();
  let payload = [{ id: 1, username: 'alice', confirmation_time: '2026-12-28 10:00:00' }];
  let calls = 0;
  mockRequest('get', '/sessions/7/presences', () => {
    calls += 1;
    return [200, payload];
  });

  const hook = await mountHook(() => useSessionPresences(7, 80));
  await waitUntil(() => hook.current.loading === false && hook.current.presences.length === 1, 'chargement initial');
  assertEqual(hook.current.lastUpdated !== null, true, 'horodatage renseigné');

  payload = [
    ...payload,
    { id: 2, username: 'bob', confirmation_time: '2026-12-28 10:01:00' },
  ];
  await waitUntil(() => hook.current.presences.length === 2, 'rafraîchissement automatique', 1500);

  payload = [...payload, { id: 3, username: 'chloe', confirmation_time: '2026-12-28 10:02:00' }];
  await act(async () => {
    hook.current.refresh();
  });
  await waitUntil(() => hook.current.presences.length === 3, 'rafraîchissement manuel');
  assertEqual(hook.current.refreshing, false, 'indicateur manuel retombé');

  await hook.unmount();
  const callsAfterUnmount = calls;
  await flush(250);
  assertEqual(calls, callsAfterUnmount, 'plus aucune requête après démontage');
});

test('useSessionPresences retire une présence après confirmation et gère les erreurs', async () => {
  resetMocks();
  let payload = [
    { id: 1, username: 'alice', confirmation_time: '2026-12-28 10:00:00' },
    { id: 2, username: 'bob', confirmation_time: '2026-12-28 10:01:00' },
  ];
  let deleteStatus = 200;
  let deleteCalls = 0;
  mockRequest('get', '/sessions/7/presences', () => [200, payload]);
  mockRequest('delete', /^\/sessions\/7\/presences\/\d+$/, ({ match }) => {
    deleteCalls += 1;
    if (deleteStatus !== 200) return [deleteStatus, { error: 'Présence introuvable.' }];
    const userId = Number(match[0].split('/').pop());
    payload = payload.filter((item) => item.id !== userId);
    return [200, { message: 'Présence retirée avec succès.' }];
  });

  const hook = await mountHook(() => useSessionPresences(7, 80));
  await waitUntil(
    () => hook.current.loading === false && hook.current.presences.length === 2,
    'chargement initial'
  );
  assertEqual(hook.current.removeTarget, null, 'aucune modale ouverte initialement');

  await act(async () => {
    hook.current.requestRemove(payload[1]);
  });
  assertEqual(hook.current.removeTarget?.username, 'bob', 'cible du retrait');
  assertEqual(hook.current.removeError, null, 'aucune erreur initiale');

  await act(async () => {
    await hook.current.confirmRemove();
  });
  assertEqual(hook.current.removeTarget, null, 'modale refermée après retrait');
  assertEqual(hook.current.removing, false, 'indicateur de retrait retombé');
  assert(
    hook.current.presences.every((item) => item.id !== 2),
    'présence retirée de la liste locale'
  );
  assertEqual(
    hook.current.feedback?.text,
    'Présence de « bob » retirée.',
    'message de succès affiché'
  );

  // Échec côté serveur : la modale reste ouverte avec le message d'erreur.
  deleteStatus = 400;
  await act(async () => {
    hook.current.requestRemove(payload[0]);
  });
  await act(async () => {
    await hook.current.confirmRemove();
  });
  assertEqual(hook.current.removeTarget?.username, 'alice', 'cible conservée en cas d’erreur');
  assertEqual(hook.current.removeError, 'Présence introuvable.', 'message backend affiché');
  assert(hook.current.presences.some((item) => item.id === 1), 'liste inchangée en cas d’erreur');

  await act(async () => {
    hook.current.cancelRemove();
  });
  assertEqual(hook.current.removeTarget, null, 'modale refermée après annulation');
  assertEqual(deleteCalls, 2, 'deux appels de suppression');
  await hook.unmount();
});

test('useLoginForm connecte, redirige selon le rôle et ne boucle pas sur un rôle inconnu', async () => {
  resetMocks();
  mockRequest('post', '/auth/login', () => [
    200,
    { token: 'jeton-login', user: { id: 1, username: 'delegue_test', role: 'delegue' } },
  ]);

  const LocationProbe = () => {
    const current = useLocation();
    return <span id="login-location-probe">{current.pathname}</span>;
  };
  const LoginWrapper = ({ children }) => (
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        {children}
        <LocationProbe />
      </MemoryRouter>
    </AuthProvider>
  );

  const hook = await mountHook(useLoginForm, { wrapper: LoginWrapper });
  assertEqual(hook.current.credentials.identifiant, '', 'identifiant vide initialement');
  assertEqual(hook.current.redirectTo, null, 'aucune redirection sans session');

  await act(async () => {
    hook.current.handleChange({ target: { name: 'identifiant', value: 'delegue_test' } });
  });
  await act(async () => {
    hook.current.handleChange({ target: { name: 'motDePasse', value: 'secret' } });
  });
  assertEqual(hook.current.credentials.identifiant, 'delegue_test', 'identifiant saisi');
  assertEqual(hook.current.credentials.motDePasse, 'secret', 'mot de passe saisi');

  await act(async () => {
    await hook.current.handleSubmit({ preventDefault: () => {} });
  });
  assertEqual(
    document.getElementById('login-location-probe')?.textContent,
    '/delegue/seances',
    'redirection du délégué vers ses séances'
  );
  await hook.unmount();

  // Utilisateur déjà connecté (session restaurée depuis localStorage).
  resetMocks();
  localStorage.setItem('token', 'jeton-existant');
  localStorage.setItem('user', JSON.stringify({ id: 2, username: 'eleve_test', role: 'eleve' }));
  const connected = await mountHook(useLoginForm, { wrapper: LoginWrapper });
  assertEqual(
    connected.current.redirectTo,
    '/eleve/presence',
    'redirection de l’élève déjà connecté'
  );
  await connected.unmount();

  // Rôle inconnu : aucune redirection pour éviter une boucle sur /login.
  resetMocks();
  localStorage.setItem('token', 'jeton-existant');
  localStorage.setItem('user', JSON.stringify({ id: 3, username: 'mystere', role: 'invite' }));
  const unknown = await mountHook(useLoginForm, { wrapper: LoginWrapper });
  assertEqual(unknown.current.redirectTo, null, 'aucune redirection pour un rôle inconnu');
  await unknown.unmount();
  resetMocks();
});

test('getHomePath oriente chaque rôle vers son espace', () => {
  assertEqual(getHomePath('delegue'), '/delegue/seances', 'accueil délégué');
  assertEqual(getHomePath('eleve'), '/eleve/presence', 'accueil élève');
  assertEqual(getHomePath('autre'), '/login', 'rôle inconnu');
});

/* -------------------------------------------------------------------------- */
/* Exécution et publication des résultats                                     */
/* -------------------------------------------------------------------------- */

const run = async () => {
  const results = [];
  for (const { name, fn } of tests) {
    try {
      await fn();
      results.push({ name, passed: true });
    } catch (error) {
      results.push({ name, passed: false, error: error?.stack || String(error) });
      await flush(0);
    }
  }
  globalThis.__HOOK_RESULTS__ = results;
  const root = document.getElementById('root');
  if (root) {
    root.textContent = results.every((item) => item.passed)
      ? `Tous les tests de hooks sont passés (${results.length}).`
      : `${results.filter((item) => !item.passed).length} test(s) de hooks en échec.`;
  }
};

run();
