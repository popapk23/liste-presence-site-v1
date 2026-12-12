/**
 * Chargement de la configuration du serveur DNS local.
 *
 * Priorité : variables d'environnement > dns/config.json > valeurs par défaut.
 * Aucune dépendance externe n'est nécessaire.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const dns = require('dns');

const CONFIG_PATH = process.env.DNS_CONFIG || path.join(__dirname, 'config.json');

const DEFAULT_DOMAIN = 'presence.lan';
const DEFAULT_PORT = 53;
const DEFAULT_TTL = 60;

/**
 * Normalise un nom de domaine.
 */
const normalizeDomain = (value) => String(value).trim().toLowerCase().replace(/\.$/, '');

/**
 * Lit dns/config.json s'il existe.
 */
const readConfigFile = () => {
    try {
        if (!fs.existsSync(CONFIG_PATH)) return {};
        return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    } catch (error) {
        console.error(`[DNS] Impossible de lire ${CONFIG_PATH} : ${error.message}`);
        process.exit(1);
    }
};

/**
 * Liste les adresses IPv4 utilisables de la machine (hors loopback).
 * @returns {Array<{name: string, address: string, cidr: string}>}
 */
const listLocalIpv4 = () => {
    const candidates = [];

    for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
        for (const address of addresses || []) {
            if (address.family !== 'IPv4' || address.internal) continue;
            candidates.push({ name, address: address.address, cidr: address.cidr || '' });
        }
    }

    return candidates;
};

/**
 * Note une interface : plus le score est haut, plus elle est probablement
 * celle du réseau « utile » (Wi-Fi / Ethernet plutôt que Docker/WSL/VMware).
 * @param {{name: string, address: string}} candidate
 * @param {string} [preferredInterface]
 * @returns {number}
 */
const scoreInterface = ({ name, address }, preferredInterface) => {
    if (preferredInterface && name.toLowerCase() === preferredInterface.toLowerCase()) return 1000;
    if (/wi-?fi|wlan|wireless/i.test(name)) return 100;
    if (/ethernet|^eth\d|^en\d/i.test(name)) return 80;
    if (/vEthernet|virtualbox|vmware|hyper-v|docker|wsl|loopback|tailscale|zerotier/i.test(name)) return -1000;
    if (address.startsWith('169.254.')) return -500;
    return 10;
};

/**
 * Trie les interfaces de la plus fiable à la moins fiable.
 */
const sortByScore = (candidates, preferredInterface) =>
    [...candidates].sort(
        (a, b) => scoreInterface(b, preferredInterface) - scoreInterface(a, preferredInterface)
    );

/**
 * Convertit une IPv4 en entier non signé (pour les calculs de sous-réseau).
 */
const ipToInt = (ip) => ip.split('.').reduce((acc, part) => ((acc << 8) + Number(part)) >>> 0, 0) >>> 0;

/**
 * Indique si une IPv4 appartient au sous-réseau décrit par un CIDR (ex. 10.0.0.5/24).
 */
const isInSubnet = (ip, cidr) => {
    const [network, bitsRaw] = String(cidr || '').split('/');
    const bits = Number(bitsRaw);
    if (!network || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip) || !/^\d{1,3}(\.\d{1,3}){3}$/.test(network)) return false;
    const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
    return (ipToInt(ip) & mask) === (ipToInt(network) & mask);
};

/**
 * Choisit l'adresse à renvoyer pour un client donné.
 *
 * - Si le client est sur le même sous-réseau qu'une interface, on renvoie
 *   l'adresse de cette interface (utile quand la machine a plusieurs réseaux :
 *   Wi-Fi + Ethernet + Docker…).
 * - Sinon, on retombe sur la meilleure interface (Wi-Fi / Ethernet).
 * - `fixedHost` (configuration explicite) court-circuite tout.
 *
 * @param {string} [remoteAddress] - Adresse IPv4 du client.
 * @param {{preferredInterface?: string, fixedHost?: string}} [options]
 * @returns {string|null}
 */
const selectHost = (remoteAddress, { preferredInterface, fixedHost } = {}) => {
    if (fixedHost && fixedHost !== 'auto') return fixedHost;

    const candidates = listLocalIpv4();
    if (candidates.length === 0) return null;

    if (remoteAddress) {
        const sameSubnet = candidates.filter((candidate) => isInSubnet(remoteAddress, candidate.cidr));
        if (sameSubnet.length > 0) return sortByScore(sameSubnet, preferredInterface)[0].address;
    }

    return sortByScore(candidates, preferredInterface)[0].address;
};

/**
 * Détecte l'adresse IPv4 locale du serveur.
 * Évite les interfaces virtuelles (Docker, WSL, VMware, etc.) et privilégie
 * le Wi-Fi / Ethernet.
 * @param {string} [preferredInterface] - Nom d'interface à utiliser en priorité.
 * @returns {{address: string, interfaces: Array<{name: string, address: string}>}}
 */
const detectLocalIpv4 = (preferredInterface) => {
    const candidates = listLocalIpv4();

    if (candidates.length === 0) {
        throw new Error('Aucune adresse IPv4 locale détectée. Renseignez "host" dans dns/config.json.');
    }

    const sorted = sortByScore(candidates, preferredInterface);
    return { address: sorted[0].address, interfaces: candidates };
};

/**
 * Indique si une adresse IP appartient à une plage privée / locale.
 */
const isPrivateAddress = (ip) => {
    if (!ip) return false;

    if (ip === '::1' || ip === '127.0.0.1') return true;
    if (ip.startsWith('fe80:') || ip.startsWith('fc') || ip.startsWith('fd')) return true;

    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;

    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
};

/**
 * Nettoie une liste d'adresses de serveurs DNS.
 */
const parseUpstreams = (value) => {
    if (!value) return [];
    const list = Array.isArray(value) ? value : String(value).split(',');
    return list.map((item) => String(item).trim()).filter(Boolean);
};

/**
 * Charge et normalise toute la configuration.
 * @returns {Object}
 */
const loadConfig = () => {
    const file = readConfigFile();

    const domain = normalizeDomain(process.env.DNS_DOMAIN || file.domain || DEFAULT_DOMAIN);
    const aliases = parseUpstreams(process.env.DNS_ALIASES || file.aliases).map(normalizeDomain);

    const hostSetting = process.env.DNS_HOST || file.host || 'auto';
    const preferredInterface = process.env.DNS_INTERFACE || file.interface || '';
    const detected = detectLocalIpv4(preferredInterface);
    const hostMode = hostSetting === 'auto' ? 'auto' : 'fixed';
    const host = hostMode === 'auto' ? detected.address : hostSetting;

    const port = Number(process.env.DNS_PORT || file.port || DEFAULT_PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`Port DNS invalide : ${port}`);
    }

    const ttl = Number(process.env.DNS_TTL || file.ttl || DEFAULT_TTL);
    if (!Number.isInteger(ttl) || ttl < 0) {
        throw new Error(`TTL DNS invalide : ${ttl}`);
    }

    const configuredUpstreams = parseUpstreams(process.env.DNS_UPSTREAMS || file.upstreams);

    // Sans configuration explicite, on réutilise les DNS du système.
    const systemUpstreams = configuredUpstreams.length > 0 ? configuredUpstreams : dns.getServers();

    // On retire tout serveur qui pointerait vers nous-mêmes (boucle infinie).
    const selfAddresses = new Set([
        '127.0.0.1',
        '::1',
        host,
        ...detected.interfaces.map((item) => item.address),
    ]);

    let upstreams = systemUpstreams.filter((server) => {
        const clean = server.split('%')[0];
        return !selfAddresses.has(clean);
    });

    if (upstreams.length === 0) upstreams = ['1.1.1.1', '8.8.8.8'];

    const wildcard = String(process.env.DNS_WILDCARD ?? file.wildcard ?? 'true') !== 'false';
    const allowPublicClients = String(process.env.DNS_ALLOW_PUBLIC ?? file.allowPublicClients ?? 'false') === 'true';
    const debug = String(process.env.DNS_DEBUG ?? file.debug ?? 'false') === 'true';

    return {
        configPath: CONFIG_PATH,
        domain,
        aliases,
        names: [domain, ...aliases],
        wildcard,
        host,
        hostMode,
        preferredInterface,
        port,
        ttl,
        bind: process.env.DNS_BIND || file.bind || '0.0.0.0',
        upstreams,
        allowPublicClients,
        debug,
        localInterfaces: detected.interfaces,
        isPrivateAddress,
        selectHost,
    };
};

module.exports = {
    loadConfig,
    isPrivateAddress,
    normalizeDomain,
    detectLocalIpv4,
    listLocalIpv4,
    selectHost,
};
