/**
 * Exécute les tests unitaires des hooks React dans Chrome headless.
 * Vite sert le harnais `tests/hooks/index.html`, qui utilise un adaptateur Axios simulé.
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import {
  CdpClient,
  TEMP_ROOT,
  getFreePort,
  launchHeadlessBrowser,
  openPage,
  startViteServer,
} from '../helpers/browserHarness.mjs';

const cleanupPaths = [];
let viteServer = null;
let browser = null;
let cdp = null;

const cleanup = async () => {
  try {
    cdp?.close();
  } catch {
    // Ignoré.
  }
  browser?.stop();
  viteServer?.stop();
  await new Promise((resolve) => setTimeout(resolve, 400));
  for (const dir of cleanupPaths) {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    } catch {
      // Nettoyage best-effort.
    }
  }
};

const main = async () => {
  mkdirSync(TEMP_ROOT, { recursive: true });
  const workDir = mkdtempSync(path.join(TEMP_ROOT, 'hooks-'));
  cleanupPaths.push(workDir);
  const vitePort = await getFreePort();
  const debugPort = await getFreePort();

  viteServer = await startViteServer({ port: vitePort });
  browser = await launchHeadlessBrowser({
    debugPort,
    userDataDir: path.join(workDir, 'chrome-profile'),
  });
  cdp = await CdpClient.connect(browser.wsUrl);
  const page = await openPage(cdp, { url: `${viteServer.url}/tests/hooks/index.html` });

  await page.waitFor('Array.isArray(window.__HOOK_RESULTS__)', {
    timeout: 30000,
    description: 'résultats des tests de hooks',
  });
  const results = await page.evaluate('window.__HOOK_RESULTS__');

  let failures = 0;
  for (const result of results) {
    if (result.passed) {
      console.log(`✔ ${result.name}`);
    } else {
      failures += 1;
      console.log(`✖ ${result.name}`);
      console.log(`  ${String(result.error).split('\n').join('\n  ')}`);
    }
  }

  if (page.exceptions.length > 0) {
    failures += 1;
    console.log('✖ Exceptions non capturées dans la page :');
    for (const exception of page.exceptions) console.log(`  ${exception}`);
  }

  console.log(`\nTests de hooks : ${results.length - failures}/${results.length} réussis.`);
  return failures === 0;
};

let success = false;
try {
  success = await main();
} catch (error) {
  console.error(`Erreur du lanceur de tests de hooks : ${error?.stack || error}`);
} finally {
  await cleanup();
}
process.exit(success ? 0 : 1);
