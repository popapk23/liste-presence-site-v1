/**
 * Test E2E du parcours complet (frontend React + backend Express + SQLite isolée).
 * Lance un backend et un serveur Vite dédiés, pilote Chrome headless via CDP
 * et vérifie les parcours délégué et élève, les protections de routes et le responsive.
 */
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import {
  CdpClient,
  REPO_ROOT,
  TEMP_ROOT,
  getFreePort,
  launchHeadlessBrowser,
  openPage,
  startIsolatedBackend,
  startViteServer,
} from '../helpers/browserHarness.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const assert = (condition, message) => {
  if (!condition) throw new Error(message || 'Assertion échouée');
};

const assertEqual = (actual, expected, label = '') => {
  if (!Object.is(actual, expected)) {
    throw new Error(
      `${label ? `${label} : ` : ''}attendu ${JSON.stringify(expected)}, obtenu ${JSON.stringify(actual)}`
    );
  }
};

const waitPath = (page, pathname, timeout = 10000) =>
  page.waitFor(`location.pathname === ${JSON.stringify(pathname)}`, {
    timeout,
    description: `URL ${pathname}`,
  });

const waitText = (page, text, timeout = 8000) =>
  page.waitFor(`(document.body.innerText || '').includes(${JSON.stringify(text)})`, {
    timeout,
    description: `texte « ${text} »`,
  });

const waitNoText = (page, text, timeout = 8000) =>
  page.waitFor(`!(document.body.innerText || '').includes(${JSON.stringify(text)})`, {
    timeout,
    description: `disparition du texte « ${text} »`,
  });

const waitSelector = (page, selector, timeout = 8000) =>
  page.waitFor(`Boolean(document.querySelector(${JSON.stringify(selector)}))`, {
    timeout,
    description: `sélecteur ${selector}`,
  });

const waitNoSelector = (page, selector, timeout = 8000) =>
  page.waitFor(`!document.querySelector(${JSON.stringify(selector)})`, {
    timeout,
    description: `disparition de ${selector}`,
  });

const waitButton = (page, text, timeout = 8000) =>
  page.waitFor(
    `[...document.querySelectorAll('button, a')].some((el) => (el.textContent || '').replace(/\\s+/g, ' ').includes(${JSON.stringify(text)}))`,
    { timeout, description: `bouton « ${text} »` }
  );

const waitNoButton = (page, text, timeout = 8000) =>
  page.waitFor(
    `![...document.querySelectorAll('button')].some((el) => (el.textContent || '').replace(/\\s+/g, ' ').includes(${JSON.stringify(text)}))`,
    { timeout, description: `disparition du bouton « ${text} »` }
  );

const bodyIncludes = (page, text) =>
  page.evaluate(`(document.body.innerText || '').includes(${JSON.stringify(text)})`);

const loginAs = async (page, credentials) => {
  await waitSelector(page, '#identifiant');
  await page.fill('#identifiant', credentials.username);
  await page.fill('#motDePasse', credentials.password);
  await page.click('button[type="submit"]');
};

const waitForDownloadedFile = async (dir, expectedName, timeout = 8000) => {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (existsSync(dir)) {
      const files = readdirSync(dir);
      const inProgress = files.some((file) => file.endsWith('.crdownload'));
      if (!inProgress && files.includes(expectedName)) {
        const filePath = path.join(dir, expectedName);
        if (statSync(filePath).size > 0) return filePath;
      }
    }
    await sleep(150);
  }
  const listing = existsSync(dir) ? readdirSync(dir).join(', ') : '(dossier absent)';
  throw new Error(`Téléchargement introuvable : ${expectedName}. Contenu : ${listing}`);
};

const main = async () => {
  mkdirSync(TEMP_ROOT, { recursive: true });
  const workDir = mkdtempSync(path.join(TEMP_ROOT, 'e2e-'));
  const cleanupDirs = [workDir];
  const screenshotsDir = process.env.E2E_SCREENSHOT_DIR || path.join(workDir, 'screenshots');
  mkdirSync(screenshotsDir, { recursive: true });

  const suffix = randomBytes(3).toString('hex');
  const admin = {
    username: `delegue_${suffix}`,
    password: randomBytes(9).toString('hex'),
  };
  const eleve = {
    username: `eleve_${suffix}`,
    password: randomBytes(9).toString('hex'),
  };
  const addedUser = {
    username: `ajoute_${suffix}`,
    password: randomBytes(9).toString('hex'),
    role: 'eleve',
  };
  const renamedUser = { username: `modifie_${suffix}` };
  const importedUsers = [
    { username: `import1_${suffix}`, password: randomBytes(9).toString('hex'), role: 'eleve' },
    { username: `import2_${suffix}`, password: randomBytes(9).toString('hex'), role: 'eleve' },
  ];
  const renamedEleve = {
    username: `eleve_renomme_${suffix}`,
    password: randomBytes(9).toString('hex'),
  };
  const coursName = 'Algorithmique E2E';
  const sessionDate = '2026-12-28';
  const expectedPdfName = `liste-presence-Algorithmique-E2E-__SESSION__.pdf`;

  let backend = null;
  let viteServer = null;
  let browser = null;
  let cdp = null;
  let adminPage = null;
  let studentPage = null;

  const cleanup = async () => {
    try {
      cdp?.close();
    } catch {
      // Ignoré.
    }
    if (browser) {
      try {
        browser.stop();
      } catch {
        // Ignoré.
      }
    }
    if (viteServer) viteServer.stop();
    if (backend) backend.stop();
    await sleep(600);
    for (const dir of cleanupDirs) {
      try {
        rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
      } catch {
        // Nettoyage best-effort.
      }
    }
  };

  let success = false;
  try {
    /* ---------------------------------------------------------------------- */
    /* Mise en place de l'environnement isolé                                 */
    /* ---------------------------------------------------------------------- */
    const databasePath = path.join(workDir, 'presence-e2e.sqlite');
    const downloadsDir = path.join(workDir, 'downloads');
    mkdirSync(downloadsDir, { recursive: true });
    const apiPort = await getFreePort();
    const vitePort = await getFreePort();
    const debugPort = await getFreePort();
    const jwtSecret = randomBytes(24).toString('hex');

    backend = await startIsolatedBackend({ port: apiPort, databasePath, jwtSecret });
    const apiUrl = `http://127.0.0.1:${apiPort}`;

    // Le backend vient de créer le schéma SQLite : on insère les comptes de test.
    const requireBackend = createRequire(path.join(REPO_ROOT, 'backend', 'package.json'));
    const Database = requireBackend('better-sqlite3');
    const bcrypt = requireBackend('bcryptjs');
    const db = new Database(databasePath);
    const insertUser = db.prepare(
      'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)'
    );
    insertUser.run(admin.username, bcrypt.hashSync(admin.password, 10), 'delegue');
    insertUser.run(eleve.username, bcrypt.hashSync(eleve.password, 10), 'eleve');
    db.close();

    viteServer = await startViteServer({ port: vitePort, apiUrl });
    const appUrl = `http://127.0.0.1:${vitePort}`;
    console.log(`Environnement isolé : backend ${apiUrl}, frontend ${appUrl}`);

    browser = await launchHeadlessBrowser({
      debugPort,
      userDataDir: path.join(workDir, 'chrome-profile'),
    });
    cdp = await CdpClient.connect(browser.wsUrl);

    const adminContextId = (await cdp.send('Target.createBrowserContext')).browserContextId;
    const studentContextId = (await cdp.send('Target.createBrowserContext')).browserContextId;
    adminPage = await openPage(cdp, {
      url: `${appUrl}/`,
      browserContextId: adminContextId,
      downloadDir: downloadsDir,
    });

    /* ---------------------------------------------------------------------- */
    /* 1. Connexion délégué, redirections et protections de routes            */
    /* ---------------------------------------------------------------------- */
    await waitPath(adminPage, '/login');
    await waitSelector(adminPage, '#identifiant');
    await adminPage.screenshot(screenshotsDir, '01-login-desktop');

    await loginAs(adminPage, admin);
    await waitPath(adminPage, '/delegue/seances');
    await waitText(adminPage, 'Espace Délégué');
    await waitText(adminPage, 'Aucune séance pour le moment');
    await waitSelector(adminPage, 'aside a[href="/delegue/seances"]');
    await waitSelector(adminPage, 'aside a[href="/delegue/utilisateurs"]');
    await waitSelector(adminPage, 'aside button');
    console.log('✔ Connexion délégué → /delegue/seances avec menu latéral');

    for (const [legacyPath, expectedPath] of [
      ['/dashboard-delegue', '/delegue/seances'],
      ['/dashboard-eleve', '/delegue/seances'],
      ['/eleve/presence', '/delegue/seances'],
      ['/login', '/delegue/seances'],
      ['/delegue', '/delegue/seances'],
      ['/page-inconnue', '/delegue/seances'],
    ]) {
      await adminPage.navigate(`${appUrl}${legacyPath}`);
      await waitPath(adminPage, expectedPath);
    }
    console.log('✔ Redirections des anciennes URL et protections de rôle côté délégué');

    /* ---------------------------------------------------------------------- */
    /* 2. Création d'une séance, liste puis fiche                              */
    /* ---------------------------------------------------------------------- */
    await adminPage.clickText('Nouvelle séance', 'button');
    await waitSelector(adminPage, '#session-cours-name');
    await adminPage.fill('#session-cours-name', coursName);
    await adminPage.fill('#session-date', sessionDate);
    await adminPage.clickText('Créer la séance', 'button');
    await adminPage.waitFor("location.pathname.startsWith('/delegue/seances/')", {
      description: 'redirection vers la fiche de la séance créée',
    });
    const sessionId = (await adminPage.path()).split('/').pop();
    assert(/^\d+$/.test(sessionId), `identifiant de séance invalide : ${sessionId}`);
    await waitText(adminPage, coursName);
    await waitText(adminPage, 'Fermée');
    await waitText(adminPage, "Aucun élève n'a encore confirmé sa présence.");
    await waitButton(adminPage, 'Ouvrir la séance');
    console.log(`✔ Création de la séance #${sessionId} → redirection vers sa fiche (fermée)`);

    await adminPage.clickText('Toutes les séances', 'a');
    await waitPath(adminPage, '/delegue/seances');
    await waitText(adminPage, coursName);
    await waitText(adminPage, 'Fermée');
    await adminPage.click(`a[href="/delegue/seances/${sessionId}"]`);
    await waitPath(adminPage, `/delegue/seances/${sessionId}`);
    await waitButton(adminPage, 'Ouvrir la séance');
    console.log('✔ Liste des séances puis retour sur la fiche');

    await adminPage.clickText('Ouvrir la séance', 'button');
    await waitText(adminPage, `Séance « ${coursName} » ouverte`);
    await waitButton(adminPage, 'Fermer la séance');
    console.log('✔ Ouverture de la séance depuis sa fiche');

    /* ---------------------------------------------------------------------- */
    /* 3. Gestion des utilisateurs : ajout, import, modification, suppression  */
    /* ---------------------------------------------------------------------- */
    await adminPage.click('aside a[href="/delegue/utilisateurs"]');
    await waitPath(adminPage, '/delegue/utilisateurs');
    await waitText(adminPage, admin.username);
    await waitText(adminPage, eleve.username);
    assert(await bodyIncludes(adminPage, 'Liste des utilisateurs'), 'tableau des utilisateurs absent');
    await adminPage.screenshot(screenshotsDir, '02-delegue-utilisateurs-desktop');

    // Ajout individuel via sa propre modale.
    await adminPage.clickText('Ajouter un utilisateur', 'button');
    await waitSelector(adminPage, '#create-username');
    await adminPage.fill('#create-username', addedUser.username);
    await adminPage.fill('#create-password', addedUser.password);
    await adminPage.fill('#create-role', addedUser.role);
    await adminPage.clickText("Ajouter l'utilisateur", 'button');
    await waitNoSelector(adminPage, '#create-username');
    await waitText(adminPage, `Utilisateur « ${addedUser.username} » ajouté avec succès.`);
    await waitSelector(adminPage, `button[aria-label="Modifier ${addedUser.username}"]`);
    console.log('✔ Ajout individuel d’un utilisateur via la modale dédiée');

    // Import massif depuis un CSV.
    const csvPath = path.join(workDir, 'import-utilisateurs.csv');
    writeFileSync(
      csvPath,
      [
        'username,password,role',
        `${importedUsers[0].username},${importedUsers[0].password},eleve`,
        `${importedUsers[1].username},${importedUsers[1].password},eleve`,
      ].join('\r\n'),
      'utf8'
    );
    await adminPage.clickText('Importer', 'button');
    await waitSelector(adminPage, '#user-import-file');
    await adminPage.setFileInput('#user-import-file', csvPath);
    await waitText(adminPage, 'import-utilisateurs.csv');
    await adminPage.clickText("Lancer l'importation", 'button');
    await waitNoSelector(adminPage, '#user-import-file');
    await waitText(adminPage, '2 utilisateurs importés avec succès.');
    for (const user of importedUsers) {
      await waitSelector(adminPage, `button[aria-label="Modifier ${user.username}"]`);
    }
    console.log('✔ Import massif CSV de 2 utilisateurs via la modale dédiée');

    // Modification de l'utilisateur ajouté.
    await adminPage.click(`button[aria-label="Modifier ${addedUser.username}"]`);
    await waitSelector(adminPage, '#edit-username');
    assertEqual(
      await adminPage.evaluate("document.querySelector('#edit-username').value"),
      addedUser.username,
      'identifiant prérempli'
    );
    await adminPage.fill('#edit-username', renamedUser.username);
    await adminPage.clickText('Enregistrer', 'button');
    await waitNoSelector(adminPage, '#edit-username');
    await waitText(adminPage, `Utilisateur « ${renamedUser.username} » modifié avec succès.`);
    await waitSelector(adminPage, `button[aria-label="Modifier ${renamedUser.username}"]`);
    await waitNoSelector(adminPage, `button[aria-label="Modifier ${addedUser.username}"]`);
    console.log('✔ Modification d’un utilisateur');

    // Recherche.
    await adminPage.fill('input[type="search"]', importedUsers[0].username);
    await adminPage.waitFor(
      "document.querySelectorAll('tbody tr').length === 1 && (document.querySelector('tbody tr').innerText || '').includes(" +
        JSON.stringify(importedUsers[0].username) +
        ')',
      { description: 'filtrage de la recherche' }
    );
    await adminPage.fill('input[type="search"]', '');
    await waitText(adminPage, renamedUser.username);
    console.log('✔ Recherche d’un utilisateur dans le tableau');

    // Suppression d'un utilisateur.
    await adminPage.click(`button[aria-label="Supprimer ${importedUsers[1].username}"]`);
    await waitText(adminPage, "Supprimer l'utilisateur");
    await adminPage.clickText('Supprimer définitivement', 'button');
    await waitText(adminPage, `Utilisateur « ${importedUsers[1].username} » supprimé avec succès.`);
    await waitNoSelector(adminPage, `button[aria-label="Modifier ${importedUsers[1].username}"]`);
    console.log('✔ Suppression d’un utilisateur avec confirmation');

    /* ---------------------------------------------------------------------- */
    /* 4. Élève : confirmation, persistance, présence en direct côté délégué   */
    /* ---------------------------------------------------------------------- */
    await adminPage.navigate(`${appUrl}/delegue/seances/${sessionId}`);
    await waitText(adminPage, coursName);
    await waitButton(adminPage, 'Fermer la séance');

    studentPage = await openPage(cdp, {
      url: `${appUrl}/eleve/presence`,
      browserContextId: studentContextId,
    });
    await waitPath(studentPage, '/login');
    console.log('✔ Accès élève non connecté redirigé vers /login');

    await loginAs(studentPage, eleve);
    await waitPath(studentPage, '/eleve/presence');
    await waitText(studentPage, 'Espace Élève');
    await waitText(studentPage, coursName);
    await waitText(studentPage, 'Séance en cours');
    await waitButton(studentPage, 'Confirmer ma présence');
    await waitSelector(studentPage, 'aside a[href="/eleve/historique"]');
    await waitSelector(studentPage, 'aside a[href="/eleve/compte"]');
    await studentPage.screenshot(screenshotsDir, '03-eleve-presence-avant-desktop');

    const confirmStart = Date.now();
    await studentPage.clickText('Confirmer ma présence', 'button');
    await waitText(studentPage, 'Présence enregistrée');
    await waitNoButton(studentPage, 'Confirmer ma présence');
    await waitText(studentPage, 'Votre présence a été confirmée à');
    console.log(`✔ Confirmation de présence élève (${Date.now() - confirmStart} ms)`);

    // Rechargement complet : le statut confirmé doit persister.
    await studentPage.navigate(`${appUrl}/eleve/presence`);
    await waitPath(studentPage, '/eleve/presence');
    await waitText(studentPage, coursName);
    await waitText(studentPage, 'Présence enregistrée');
    await waitNoButton(studentPage, 'Confirmer ma présence');
    const confirmedTime = await studentPage.evaluate(
      "(document.body.innerText.match(/Confirmation enregistrée à ([0-9:]+)/) || [])[1] || null"
    );
    assert(confirmedTime, 'heure de confirmation absente après rechargement');
    await studentPage.screenshot(screenshotsDir, '04-eleve-presence-confirmee-desktop');
    console.log(`✔ Statut « Présence enregistrée » persistant après rechargement (${confirmedTime})`);

    // Le délégué doit voir l'élève apparaître sans recharger (polling 5 s).
    const liveStart = Date.now();
    const panelExpression = `(() => {
      const section = [...document.querySelectorAll('section')].find(
        (item) => item.querySelector('h2')?.textContent?.trim() === 'Présences confirmées'
      );
      if (!section) return false;
      const text = section.innerText || '';
      return text.includes(${JSON.stringify(eleve.username)}) && text.includes('Confirmé à');
    })()`;
    await adminPage.waitFor(panelExpression, {
      timeout: 9000,
      description: 'apparition de l’élève dans les présences du délégué',
    });
    const liveDelay = Date.now() - liveStart;
    assert(liveDelay <= 9000, `mise à jour trop lente (${liveDelay} ms)`);
    await adminPage.screenshot(screenshotsDir, '05-delegue-detail-presence-desktop');
    console.log(`✔ Présence visible côté délégué sans rechargement (${liveDelay} ms)`);

    // Retrait de la présence par le délégué (anti-fraude), avec confirmation.
    await adminPage.click(`button[aria-label="Retirer la présence de ${eleve.username}"]`);
    await waitSelector(adminPage, '[role="dialog"]');
    await waitText(adminPage, 'Voulez-vous vraiment retirer la présence de');
    await adminPage.screenshot(screenshotsDir, '05b-delegue-retrait-presence-modale-desktop');
    await adminPage.clickText('Retirer la présence', 'button');
    await waitNoSelector(adminPage, '[role="dialog"]');
    await waitText(adminPage, `Présence de « ${eleve.username} » retirée.`);
    await waitNoSelector(adminPage, `button[aria-label="Retirer la présence de ${eleve.username}"]`);
    await waitText(adminPage, "Aucun élève n'a encore confirmé sa présence.");
    console.log('✔ Retrait d’une présence confirmée par le délégué');

    // Côté élève, la présence retirée ne figure plus : il peut de nouveau confirmer.
    await studentPage.navigate(`${appUrl}/eleve/presence`);
    await waitPath(studentPage, '/eleve/presence');
    await waitText(studentPage, coursName);
    await waitButton(studentPage, 'Confirmer ma présence');
    await waitNoText(studentPage, 'Présence enregistrée');

    await studentPage.clickText('Confirmer ma présence', 'button');
    await waitText(studentPage, 'Présence enregistrée');
    await waitNoButton(studentPage, 'Confirmer ma présence');

    // L'élève réapparaît côté délégué sans rechargement.
    await adminPage.waitFor(panelExpression, {
      timeout: 9000,
      description: 'réapparition de l’élève après reconfirmation',
    });
    console.log('✔ Présence retirée puis reconfirmée par l’élève, visible côté délégué');

    /* ---------------------------------------------------------------------- */
    /* 5. Élève : historique, compte, re-connexion et protections de routes    */
    /* ---------------------------------------------------------------------- */
    await studentPage.click('aside a[href="/eleve/historique"]');
    await waitPath(studentPage, '/eleve/historique');
    await waitText(studentPage, 'Historique');
    await waitText(studentPage, '1 présence enregistrée');
    await waitText(studentPage, coursName);
    await studentPage.screenshot(screenshotsDir, '06-eleve-historique-desktop');
    console.log('✔ Page Historique de l’élève');

    await studentPage.click('aside a[href="/eleve/compte"]');
    await waitPath(studentPage, '/eleve/compte');
    await waitText(studentPage, 'Mon compte');
    await waitSelector(studentPage, '#profile-username');
    assertEqual(
      await studentPage.evaluate("document.querySelector('#profile-username').value"),
      eleve.username,
      'identifiant élève prérempli'
    );
    await studentPage.fill('#profile-username', renamedEleve.username);
    await studentPage.fill('#profile-password', renamedEleve.password);
    await studentPage.fill('#profile-confirm', renamedEleve.password);
    await studentPage.clickText('Mettre à jour', 'button');
    await waitText(studentPage, 'Vos informations ont été mises à jour');
    await waitText(studentPage, renamedEleve.username);
    assertEqual(
      await studentPage.evaluate("JSON.parse(localStorage.getItem('user')).username"),
      renamedEleve.username,
      'profil persisté dans AuthContext / localStorage'
    );
    await studentPage.screenshot(screenshotsDir, '07-eleve-compte-desktop');
    console.log('✔ Mise à jour du compte élève et synchronisation du menu');

    // Déconnexion puis reconnexion avec les nouveaux identifiants.
    await studentPage.clickText('Déconnexion', 'aside button');
    await waitPath(studentPage, '/login');
    assertEqual(
      await studentPage.evaluate("localStorage.getItem('token')"),
      null,
      'jeton supprimé à la déconnexion'
    );
    await loginAs(studentPage, renamedEleve);
    await waitPath(studentPage, '/eleve/presence');
    await waitText(studentPage, coursName);
    await waitText(studentPage, 'Présence enregistrée');
    console.log('✔ Reconnexion élève avec le nouvel identifiant et statut conservé');

    for (const [guardPath, expectedPath] of [
      ['/delegue/seances', '/eleve/presence'],
      ['/delegue/utilisateurs', '/eleve/presence'],
      ['/dashboard-delegue', '/eleve/presence'],
      ['/dashboard-eleve', '/eleve/presence'],
      ['/page-inconnue', '/eleve/presence'],
    ]) {
      await studentPage.navigate(`${appUrl}${guardPath}`);
      await waitPath(studentPage, expectedPath);
    }
    await studentPage.navigate(`${appUrl}/delegue/seances/${sessionId}`);
    await waitPath(studentPage, '/eleve/presence');
    console.log('✔ Protections de rôle et redirections côté élève');

    /* ---------------------------------------------------------------------- */
    /* 6. Fermeture de séance : disparition automatique côté élève             */
    /* ---------------------------------------------------------------------- */
    await adminPage.clickText('Fermer la séance', 'button');
    await waitText(adminPage, `Séance « ${coursName} » fermée`);
    await waitButton(adminPage, 'Ouvrir la séance');
    const closeStart = Date.now();
    await waitText(studentPage, 'Aucune séance ouverte pour le moment', 18000);
    await waitNoText(studentPage, 'Présence enregistrée');
    const closeDelay = Date.now() - closeStart;
    assert(closeDelay <= 18000, `disparition trop lente côté élève (${closeDelay} ms)`);
    console.log(`✔ Fermeture de séance détectée par l’élève sans rechargement (${closeDelay} ms)`);

    /* ---------------------------------------------------------------------- */
    /* 7. Export PDF puis suppression de la séance                             */
    /* ---------------------------------------------------------------------- */
    await adminPage.clickText('Exporter en PDF', 'button');
    await waitText(adminPage, `Export PDF de « ${coursName} » téléchargé.`);
    const expectedPdf = expectedPdfName.replace('__SESSION__', sessionId);
    const pdfPath = await waitForDownloadedFile(downloadsDir, expectedPdf);
    const pdfHeader = readFileSync(pdfPath).subarray(0, 5).toString('ascii');
    assertEqual(pdfHeader, '%PDF-', 'en-tête du fichier PDF');
    console.log(`✔ Export PDF téléchargé (${path.basename(pdfPath)})`);

    await adminPage.clickText('Supprimer la séance', 'button');
    await waitText(adminPage, 'Cette action est irréversible');
    await adminPage.screenshot(screenshotsDir, '08-delegue-suppression-modale-desktop');
    await adminPage.clickText('Supprimer définitivement', 'button');
    await waitPath(adminPage, '/delegue/seances');
    await waitText(adminPage, 'Aucune séance pour le moment');
    await waitNoSelector(adminPage, `a[href="/delegue/seances/${sessionId}"]`);
    await adminPage.navigate(`${appUrl}/delegue/seances/${sessionId}`);
    await waitText(adminPage, 'Séance introuvable');
    console.log('✔ Suppression de la séance puis fiche introuvable');

    /* ---------------------------------------------------------------------- */
    /* 8. Responsive mobile : tiroir de navigation et captures                 */
    /* ---------------------------------------------------------------------- */
    await studentPage.setViewport({ width: 390, height: 844, mobile: true });
    await studentPage.navigate(`${appUrl}/eleve/presence`);
    await waitText(studentPage, 'Aucune séance ouverte pour le moment');
    assertEqual(
      await studentPage.evaluate("getComputedStyle(document.querySelector('aside')).display"),
      'none',
      'menu latéral masqué sur mobile (élève)'
    );
    await studentPage.screenshot(screenshotsDir, '09-eleve-presence-mobile');
    await studentPage.click('button[aria-label="Ouvrir le menu"]');
    await waitSelector(studentPage, '[role="dialog"][aria-label="Menu de navigation"]');
    await studentPage.screenshot(screenshotsDir, '10-eleve-menu-mobile');
    await studentPage.click('[role="dialog"] a[href="/eleve/historique"]');
    await waitPath(studentPage, '/eleve/historique');
    await waitNoSelector(studentPage, '[role="dialog"]');
    // La séance a été supprimée à l'étape précédente : l'historique est vidé.
    await waitText(studentPage, 'Aucune présence enregistrée');
    await studentPage.screenshot(screenshotsDir, '11-eleve-historique-mobile');
    console.log('✔ Navigation mobile élève (tiroir + liens)');

    await adminPage.setViewport({ width: 390, height: 844, mobile: true });
    await adminPage.navigate(`${appUrl}/delegue/utilisateurs`);
    await waitText(adminPage, renamedUser.username);
    assertEqual(
      await adminPage.evaluate("getComputedStyle(document.querySelector('aside')).display"),
      'none',
      'menu latéral masqué sur mobile (délégué)'
    );
    await adminPage.screenshot(screenshotsDir, '12-delegue-utilisateurs-mobile');
    await adminPage.click('button[aria-label="Ouvrir le menu"]');
    await waitSelector(adminPage, '[role="dialog"][aria-label="Menu de navigation"]');
    await adminPage.screenshot(screenshotsDir, '13-delegue-menu-mobile');
    await adminPage.click('button[aria-label="Fermer le menu"]');
    await waitNoSelector(adminPage, '[role="dialog"]');
    console.log('✔ Navigation mobile délégué (tiroir + fermeture)');

    /* ---------------------------------------------------------------------- */
    /* 9. Déconnexion et dernière vérification                                 */
    /* ---------------------------------------------------------------------- */
    await adminPage.setViewport({ width: 1366, height: 900, mobile: false });
    await adminPage.navigate(`${appUrl}/delegue/seances`);
    await waitText(adminPage, 'Espace Délégué');
    await adminPage.clickText('Déconnexion', 'aside button');
    await waitPath(adminPage, '/login');
    await adminPage.navigate(`${appUrl}/delegue/seances`);
    await waitPath(adminPage, '/login');
    console.log('✔ Déconnexion délégué et route protégée redirigée vers /login');

    const exceptions = [...adminPage.exceptions, ...studentPage.exceptions];
    assert(
      exceptions.length === 0,
      `Exceptions JavaScript non gérées : ${exceptions.join(' | ')}`
    );

    console.log(`\nCaptures enregistrées dans : ${screenshotsDir}`);
    console.log('E2E : tous les scénarios sont passés.');
    success = true;
  } catch (error) {
    console.error(`\n✖ Échec E2E : ${error?.message || error}`);
    if (error?.stack) console.error(error.stack);
    if (adminPage) {
      try {
        const url = await adminPage.evaluate('location.href');
        const text = await adminPage.evaluate(
          "(document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 600)"
        );
        console.error(`Page délégué (${url}) : ${text}`);
        await adminPage.screenshot(screenshotsDir, 'echec-delegue');
      } catch {
        // Page potentiellement fermée.
      }
    }
    if (studentPage) {
      try {
        const url = await studentPage.evaluate('location.href');
        const text = await studentPage.evaluate(
          "(document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 600)"
        );
        console.error(`Page élève (${url}) : ${text}`);
        await studentPage.screenshot(screenshotsDir, 'echec-eleve');
      } catch {
        // Page potentiellement fermée.
      }
    }
    console.error(`Captures d'échec dans : ${screenshotsDir}`);
  } finally {
    await cleanup();
  }
  return success;
};

const ok = await main();
process.exit(ok ? 0 : 1);
