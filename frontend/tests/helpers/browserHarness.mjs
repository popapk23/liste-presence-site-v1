/**
 * Outils communs aux tests navigateur (hooks et E2E).
 * Pilote Chrome sans dépendance externe via le protocole DevTools (CDP)
 * et démarre un serveur Vite isolé pointant vers un backend dédié.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const FRONTEND_DIR = path.resolve(__dirname, '..', '..');
export const REPO_ROOT = path.resolve(FRONTEND_DIR, '..');
export const TEMP_ROOT = process.env.OPENCODE_TEMP_DIR || path.join(os.tmpdir(), 'presence-tests');

/**
 * Retourne un port TCP libre sur la boucle locale.
 * @returns {Promise<number>}
 */
export const getFreePort = async () => {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
};

/**
 * Attend qu'une URL HTTP réponde (code < 500).
 * @param {string} url
 * @param {number} [timeout=30000]
 */
export const waitForHttp = async (url, timeout = 30000) => {
  const deadline = Date.now() + timeout;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.status < 500) return response;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Le serveur ${url} n'a pas répondu à temps (${lastError?.message || 'timeout'}).`);
};

/**
 * Démarre un serveur Vite de développement isolé.
 * @param {{ port: number, apiUrl?: string, extraEnv?: Record<string,string> }} options
 */
export const startViteServer = async ({ port, apiUrl, extraEnv = {} }) => {
  const viteBin = path.join(FRONTEND_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const env = { ...process.env, ...extraEnv };
  if (apiUrl) env.VITE_API_URL = apiUrl;
  if (!apiUrl) delete env.VITE_API_URL;

  const child = spawn(
    process.execPath,
    [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: FRONTEND_DIR, env, stdio: ['ignore', 'pipe', 'pipe'] }
  );

  let logs = '';
  child.stdout.on('data', (chunk) => {
    logs += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    logs += chunk.toString();
  });

  const url = `http://127.0.0.1:${port}`;
  try {
    await waitForHttp(url, 30000);
  } catch (error) {
    killProcessTree(child);
    throw new Error(`${error.message}\n--- Vite ---\n${logs}`);
  }

  return { child, url, logs: () => logs, stop: () => killProcessTree(child) };
};

/**
 * Démarre le backend Express sur un port et une base SQLite dédiés.
 * @param {{ port: number, databasePath: string, jwtSecret: string }} options
 */
export const startIsolatedBackend = async ({ port, databasePath, jwtSecret }) => {
  const backendEntry = path.join(REPO_ROOT, 'backend', 'src', 'index.js');
  const env = {
    ...process.env,
    PORT: String(port),
    DATABASE_PATH: databasePath,
    JWT_SECRET: jwtSecret,
    NODE_ENV: 'test',
  };
  const child = spawn(process.execPath, [backendEntry], {
    cwd: path.join(REPO_ROOT, 'backend'),
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let logs = '';
  child.stdout.on('data', (chunk) => {
    logs += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    logs += chunk.toString();
  });

  const url = `http://127.0.0.1:${port}`;
  try {
    await waitForHttp(`${url}/api/health`, 30000);
  } catch (error) {
    killProcessTree(child);
    throw new Error(`${error.message}\n--- Backend ---\n${logs}`);
  }

  return { child, url, logs: () => logs, stop: () => killProcessTree(child) };
};

/**
 * Termine un processus et ses enfants (utile sous Windows avec Vite/Chrome).
 * @param {import('node:child_process').ChildProcess} child
 */
export const killProcessTree = (child) => {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    try {
      spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      child.kill();
    }
  } else {
    child.kill('SIGTERM');
  }
};

/**
 * Localise un navigateur Chromium disponible.
 * @returns {string}
 */
export const findBrowserExecutable = () => {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);

  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error('Aucun navigateur Chrome/Chromium/Edge trouvé. Définissez CHROME_PATH.');
  }
  return found;
};

/**
 * Lance Chrome en mode headless avec le port de débogage CDP.
 * @param {{ debugPort: number, userDataDir: string }} options
 */
export const launchHeadlessBrowser = async ({ debugPort, userDataDir }) => {
  const executable = findBrowserExecutable();
  mkdirSync(userDataDir, { recursive: true });
  const child = spawn(
    executable,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-popup-blocking',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1366,900',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  const versionUrl = `http://127.0.0.1:${debugPort}/json/version`;
  const deadline = Date.now() + 30000;
  let wsUrl = null;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(versionUrl);
      const data = await response.json();
      if (data.webSocketDebuggerUrl) {
        wsUrl = data.webSocketDebuggerUrl;
        break;
      }
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  if (!wsUrl) {
    killProcessTree(child);
    throw new Error(`Chrome n'a pas exposé CDP : ${lastError?.message || 'timeout'}`);
  }

  return { child, wsUrl, stop: () => killProcessTree(child) };
};

/**
 * Client minimal du protocole DevTools au-dessus de WebSocket natif Node.
 */
export class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.closed = false;

    ws.addEventListener('message', (event) => {
      this.handleMessage(JSON.parse(event.data));
    });
    ws.addEventListener('close', () => {
      this.closed = true;
      for (const { reject } of this.pending.values()) {
        reject(new Error('Connexion CDP fermée.'));
      }
      this.pending.clear();
    });
  }

  /**
   * @param {string} wsUrl
   * @returns {Promise<CdpClient>}
   */
  static async connect(wsUrl) {
    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', () => reject(new Error('Impossible de se connecter à CDP.')), {
        once: true,
      });
    });
    return new CdpClient(ws);
  }

  handleMessage(message) {
    if (message.id) {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) {
        pending.reject(new Error(`${pending.method}: ${message.error.message}`));
      } else {
        pending.resolve(message.result || {});
      }
      return;
    }

    if (message.method) {
      const handlers = this.listeners.get(message.method) || [];
      for (const handler of handlers) handler(message.params || {}, message.sessionId);
    }
  }

  on(method, handler) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(handler);
    return () => this.listeners.get(method)?.delete(handler);
  }

  /**
   * @param {string} method
   * @param {Record<string, unknown>} [params]
   * @param {string} [sessionId]
   */
  send(method, params = {}, sessionId) {
    if (this.closed) return Promise.reject(new Error('Connexion CDP fermée.'));
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // Déjà fermé.
    }
  }
}

/**
 * Ouvre un onglet dans un contexte navigateur (isolé si browserContextId est fourni).
 * @param {CdpClient} cdp
 * @param {{ url?: string, browserContextId?: string, downloadDir?: string }} [options]
 */
export const openPage = async (cdp, { url = 'about:blank', browserContextId, downloadDir } = {}) => {
  const targetParams = { url: 'about:blank' };
  if (browserContextId) targetParams.browserContextId = browserContextId;
  const { targetId } = await cdp.send('Target.createTarget', targetParams);
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });

  const page = new PageSession(cdp, sessionId, targetId);
  await page.init({ downloadDir, browserContextId });
  if (url && url !== 'about:blank') await page.navigate(url);
  return page;
};

/**
 * Représente un onglet piloté via une session CDP attachée.
 */
export class PageSession {
  constructor(cdp, sessionId, targetId) {
    this.cdp = cdp;
    this.sessionId = sessionId;
    this.targetId = targetId;
    this.exceptions = [];
  }

  async init({ downloadDir, browserContextId } = {}) {
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('DOM.enable');
    this.cdp.on('Runtime.exceptionThrown', (params, sessionId) => {
      if (sessionId !== this.sessionId) return;
      const details = params.exceptionDetails;
      this.exceptions.push(details?.exception?.description || details?.text || 'Exception inconnue');
    });
    if (downloadDir) {
      mkdirSync(downloadDir, { recursive: true });
      const params = { behavior: 'allow', downloadPath: downloadDir, eventsEnabled: true };
      if (browserContextId) params.browserContextId = browserContextId;
      try {
        await this.cdp.send('Browser.setDownloadBehavior', params);
      } catch {
        await this.send('Page.setDownloadBehavior', {
          behavior: 'allow',
          downloadPath: downloadDir,
        });
      }
    }
  }

  send(method, params = {}) {
    return this.cdp.send(method, params, this.sessionId);
  }

  /**
   * Navigue vers une URL et attend la fin du chargement du document.
   * @param {string} url
   */
  async navigate(url) {
    await this.send('Page.navigate', { url });
    await this.waitFor("document.readyState === 'complete' && location.href !== 'about:blank'", {
      timeout: 15000,
      description: `chargement de ${url}`,
    });
  }

  /**
   * Évalue une expression dans la page et renvoie sa valeur.
   * @param {string} expression
   */
  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const description =
        result.exceptionDetails.exception?.description ||
        result.exceptionDetails.text ||
        'Erreur inconnue';
      throw new Error(description);
    }
    return result.result?.value;
  }

  /**
   * Répète une expression jusqu'à ce qu'elle renvoie une valeur vraie.
   * @param {string} expression
   * @param {{ timeout?: number, interval?: number, description?: string }} [options]
   */
  async waitFor(expression, { timeout = 10000, interval = 100, description } = {}) {
    const deadline = Date.now() + timeout;
    let lastError = null;
    while (Date.now() < deadline) {
      try {
        const value = await this.evaluate(expression);
        if (value) return value;
      } catch (error) {
        lastError = error;
      }
      await new Promise((resolve) => setTimeout(resolve, interval));
    }
    const pathname = await this.evaluate('location.href').catch(() => 'inconnu');
    const body = await this.evaluate(
      "(document.body?.innerText || '').replace(/\\s+/g, ' ').slice(0, 400)"
    ).catch(() => '');
    throw new Error(
      `Condition non satisfaite${description ? ` (${description})` : ''} : ${expression}\n` +
        `URL: ${pathname}\nTexte: ${body}\nDernière erreur: ${lastError?.message || 'aucune'}`
    );
  }

  /**
   * @param {string} selector
   * @param {string} value
   */
  async fill(selector, value) {
    const expression = `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) throw new Error('Champ introuvable : ' + ${JSON.stringify(selector)});
      const proto = el instanceof HTMLSelectElement
        ? window.HTMLSelectElement.prototype
        : el instanceof HTMLTextAreaElement
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return el.value;
    })()`;
    await this.evaluate(expression);
  }

  /**
   * Clique sur le premier élément dont le texte contient la chaîne fournie.
   * @param {string} text
   * @param {string} [selector='button, a']
   */
  async clickText(text, selector = 'button, a') {
    const expression = `(() => {
      const normalize = (value) => (value || '').replace(/\\s+/g, ' ').trim();
      const target = [...document.querySelectorAll(${JSON.stringify(selector)})].find((el) =>
        normalize(el.textContent).includes(${JSON.stringify(text)})
      );
      if (!target) throw new Error('Élément introuvable avec le texte : ' + ${JSON.stringify(text)});
      if (target.disabled) throw new Error('Élément désactivé : ' + ${JSON.stringify(text)});
      target.click();
      return true;
    })()`;
    await this.evaluate(expression);
  }

  /** @param {string} selector */
  async click(selector) {
    await this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) throw new Error('Élément introuvable : ' + ${JSON.stringify(selector)});
      if (el.disabled) throw new Error('Élément désactivé : ' + ${JSON.stringify(selector)});
      el.click();
      return true;
    })()`);
  }

  /**
   * Associe un fichier à un input[type=file] via CDP.
   * @param {string} selector
   * @param {string} filePath
   */
  async setFileInput(selector, filePath) {
    const result = await this.send('Runtime.evaluate', {
      expression: `document.querySelector(${JSON.stringify(selector)})`,
      returnByValue: false,
    });
    if (result.exceptionDetails || !result.result?.objectId) {
      throw new Error(`Input fichier introuvable : ${selector}`);
    }
    await this.send('DOM.setFileInputFiles', {
      files: [filePath],
      objectId: result.result.objectId,
    });
  }

  /** @param {string} selector */
  text(selector) {
    return this.evaluate(
      `document.querySelector(${JSON.stringify(selector)})?.textContent?.replace(/\\s+/g, ' ').trim() ?? null`
    );
  }

  /** @param {string} selector */
  exists(selector) {
    return this.evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  }

  /** @returns {Promise<string>} */
  path() {
    return this.evaluate('location.pathname + location.search');
  }

  /**
   * Capture une capture d'écran PNG dans un dossier.
   * @param {string} dir
   * @param {string} name
   */
  async screenshot(dir, name) {
    mkdirSync(dir, { recursive: true });
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    const { writeFileSync } = await import('node:fs');
    const file = path.join(dir, `${name}.png`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    return file;
  }

  /** @param {{width:number,height:number,mobile?:boolean}} metrics */
  async setViewport({ width, height, mobile = false }) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile,
    });
  }
}
