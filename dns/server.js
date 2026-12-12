/**
 * Serveur DNS local du projet Liste de Présence.
 *
 * Rôle :
 *   - répondre à <domaine> (et éventuellement ses sous-domaines) avec l'adresse
 *     IPv4 de cette machine ;
 *   - relayer toutes les autres requêtes vers les DNS configurés / du système,
 *     afin que les appareils puissent utiliser ce serveur comme DNS unique.
 *
 * Aucune dépendance externe : uniquement les modules natifs de Node.js.
 *
 * Démarrage : node dns/server.js   (ou npm run dns)
 */

const dgram = require('dgram');
const net = require('net');

const { loadConfig, listLocalIpv4 } = require('./config');
const {
    TYPE_A,
    TYPE_ANY,
    CLASS_IN,
    RCODE,
    normalizeName,
    parseQuery,
    buildResponse,
    buildAnswerA,
    buildErrorResponse,
} = require('./packet');

const config = loadConfig();

const localNames = new Set(config.names.map(normalizeName));

/**
 * Indique si un nom appartient à la zone locale.
 */
const isLocalName = (name) => {
    const normalized = normalizeName(name);
    if (localNames.has(normalized)) return true;
    if (!config.wildcard) return false;
    return [...localNames].some((domain) => normalized.endsWith(`.${domain}`));
};

/**
 * N'accepte que les clients du réseau local, sauf autorisation explicite.
 */
const isAllowedClient = (address) => {
    if (config.allowPublicClients) return true;
    return config.isPrivateAddress(address);
};

const log = (...args) => console.log('[DNS]', ...args);
const debug = (...args) => {
    if (config.debug) console.log('[DNS:debug]', ...args);
};

/**
 * Choisit l'adresse IPv4 à renvoyer pour un client.
 *
 * En mode `auto`, l'adresse est réévaluée à chaque requête : si le PC change
 * de réseau (Wi-Fi, partage de connexion, Ethernet…), la réponse suit
 * automatiquement sans redémarrer le serveur.
 * @param {string} remoteAddress
 * @returns {string|null}
 */
let lastNetworkSignature = null;
const watchNetworkChanges = () => {
    const signature = listLocalIpv4()
        .map((item) => `${item.address}/${item.cidr}`)
        .sort()
        .join(', ');

    if (lastNetworkSignature === null) {
        lastNetworkSignature = signature;
        return;
    }

    if (signature !== lastNetworkSignature) {
        log(`Réseau modifié, adresses locales : ${signature || '(aucune)'}`);
        lastNetworkSignature = signature;
    }
};

const resolveHost = (remoteAddress) => {
    watchNetworkChanges();

    return config.selectHost(remoteAddress, {
        preferredInterface: config.preferredInterface,
        fixedHost: config.hostMode === 'fixed' ? config.host : null,
    });
};

/**
 * Traite une requête DNS.
 * @returns {null|{reply: Buffer}|{forward: true, query: Object}}
 */
const resolveQuery = (message, remoteAddress) => {
    let query;
    try {
        query = parseQuery(message);
    } catch (error) {
        debug(`requête illisible de ${remoteAddress} : ${error.message}`);
        return null;
    }

    // Une réponse DNS ne doit jamais être traitée comme une requête.
    if (query.flags & 0x8000) return null;

    if (query.questions.length === 0) {
        return { reply: buildErrorResponse(query, RCODE.FORMERR) };
    }

    if (!isAllowedClient(remoteAddress)) {
        log(`requête refusée (client hors réseau local) : ${remoteAddress}`);
        return { reply: buildErrorResponse(query, RCODE.REFUSED) };
    }

    const question = query.questions[0];
    const name = normalizeName(question.name);

    if (isLocalName(name)) {
        if ((question.type === TYPE_A || question.type === TYPE_ANY) && question.class === CLASS_IN) {
            const target = resolveHost(remoteAddress);

            if (!target) {
                log(`aucune adresse IPv4 disponible pour répondre à ${name} (${remoteAddress})`);
                return { reply: buildErrorResponse(query, RCODE.SERVFAIL) };
            }

            log(`A ${name} -> ${target} (demandé par ${remoteAddress})`);
            return {
                reply: buildResponse(query, {
                    answers: [buildAnswerA(target, config.ttl)],
                }),
            };
        }

        // AAAA / MX / etc. : pas de donnée locale, le client utilisera l'enregistrement A.
        log(`${question.type} ${name} -> aucune donnée locale (${remoteAddress})`);
        return { reply: buildResponse(query, { answers: [] }) };
    }

    return { forward: true, query };
};

/**
 * Envoie une requête à un upstream en UDP.
 */
const forwardUdpOnce = (message, upstream, timeoutMs = 1500) => new Promise((resolve, reject) => {
    const family = net.isIPv6(upstream) ? 'udp6' : 'udp4';
    const socket = dgram.createSocket(family);
    let finished = false;

    const finish = (error, data) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        try {
            socket.close();
        } catch {
            // socket déjà fermée
        }
        if (error) reject(error);
        else resolve(data);
    };

    const timer = setTimeout(() => finish(new Error('délai dépassé')), timeoutMs);

    socket.on('error', (error) => finish(error));
    socket.on('message', (data) => finish(null, data));
    socket.send(message, 0, message.length, 53, upstream, (error) => {
        if (error) finish(error);
    });
});

/**
 * Essaie les upstreams un par un en UDP.
 */
const forwardUdp = async (message) => {
    let lastError = new Error('aucun serveur DNS disponible');
    for (const upstream of config.upstreams) {
        try {
            return await forwardUdpOnce(message, upstream);
        } catch (error) {
            lastError = error;
            debug(`upstream ${upstream} injoignable : ${error.message}`);
        }
    }
    throw lastError;
};

/**
 * Envoie une requête à un upstream en TCP (réponses volumineuses).
 */
const forwardTcpOnce = (message, upstream, timeoutMs = 3000) => new Promise((resolve, reject) => {
    const socket = net.connect({ host: upstream, port: 53 });
    let buffer = Buffer.alloc(0);
    let finished = false;

    const finish = (error, data) => {
        if (finished) return;
        finished = true;
        socket.destroy();
        if (error) reject(error);
        else resolve(data);
    };

    socket.setTimeout(timeoutMs, () => finish(new Error('délai dépassé')));
    socket.on('error', finish);
    socket.on('close', () => finish(new Error('connexion fermée par le serveur DNS')));

    socket.on('connect', () => {
        const length = Buffer.alloc(2);
        length.writeUInt16BE(message.length, 0);
        socket.write(Buffer.concat([length, message]));
    });

    socket.on('data', (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);
        if (buffer.length < 2) return;
        const length = buffer.readUInt16BE(0);
        if (buffer.length >= 2 + length) finish(null, buffer.subarray(2, 2 + length));
    });
});

const forwardTcp = async (message) => {
    let lastError = new Error('aucun serveur DNS disponible');
    for (const upstream of config.upstreams) {
        try {
            return await forwardTcpOnce(message, upstream);
        } catch (error) {
            lastError = error;
            debug(`upstream TCP ${upstream} injoignable : ${error.message}`);
        }
    }
    throw lastError;
};

// ---------------------------------------------------------------------------
// Écoute UDP
// ---------------------------------------------------------------------------
const udpServer = dgram.createSocket({ type: 'udp4', reuseAddr: true });

udpServer.on('message', (message, rinfo) => {
    const outcome = resolveQuery(message, rinfo.address);
    if (!outcome) return;

    const send = (reply) => {
        udpServer.send(reply, rinfo.port, rinfo.address, (error) => {
            if (error) debug(`envoi UDP vers ${rinfo.address}:${rinfo.port} impossible : ${error.message}`);
        });
    };

    if (outcome.reply) {
        send(outcome.reply);
        return;
    }

    forwardUdp(message)
        .then(send)
        .catch((error) => {
            debug(`échec du relais UDP pour ${normalizeName(outcome.query.questions[0].name)} : ${error.message}`);
            send(buildErrorResponse(outcome.query, RCODE.SERVFAIL));
        });
});

udpServer.on('error', (error) => {
    handleBindError(error, 'UDP');
});

// ---------------------------------------------------------------------------
// Écoute TCP (fallback des clients quand la réponse UDP est tronquée)
// ---------------------------------------------------------------------------
const tcpServer = net.createServer((socket) => {
    let buffer = Buffer.alloc(0);
    let queue = Promise.resolve();
    const remoteAddress = (socket.remoteAddress || '').replace('::ffff:', '');

    socket.on('error', () => socket.destroy());

    socket.on('data', (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);

        while (buffer.length >= 2) {
            const length = buffer.readUInt16BE(0);
            if (buffer.length < 2 + length) break;

            const message = buffer.subarray(2, 2 + length);
            buffer = buffer.subarray(2 + length);

            queue = queue.then(async () => {
                const outcome = resolveQuery(message, remoteAddress);
                if (!outcome) return;

                let reply;
                if (outcome.reply) {
                    reply = outcome.reply;
                } else {
                    try {
                        reply = await forwardTcp(message);
                    } catch (error) {
                        debug(`échec du relais TCP : ${error.message}`);
                        reply = buildErrorResponse(outcome.query, RCODE.SERVFAIL);
                    }
                }

                const prefix = Buffer.alloc(2);
                prefix.writeUInt16BE(reply.length, 0);
                if (!socket.destroyed) socket.write(Buffer.concat([prefix, reply]));
            });
        }
    });
});

tcpServer.on('error', (error) => {
    handleBindError(error, 'TCP');
});

/**
 * Message d'erreur clair si le port 53 est déjà utilisé ou protégé.
 */
function handleBindError(error, protocol) {
    if (error.code === 'EADDRINUSE') {
        console.error(`[DNS] Port ${config.port}/${protocol} déjà utilisé.`);
        console.error('[DNS] Une instance du serveur DNS tourne peut-être déjà (vérifiez le port).');
        console.error('[DNS] Pour lister le processus qui occupe le port :');
        console.error(`[DNS]   Get-NetTCPConnection -LocalPort ${config.port} -State Listen`);
        console.error(`[DNS]   Get-NetUDPEndpoint -LocalPort ${config.port}`);
        console.error('[DNS] Sinon, changez "port" dans dns/config.json.');
    } else if (error.code === 'EACCES') {
        console.error(`[DNS] Accès refusé au port ${config.port}/${protocol}.`);
        console.error('[DNS] Lancez le terminal en administrateur (ou changez de port).');
    } else {
        console.error(`[DNS] Erreur ${protocol} : ${error.message}`);
    }
    process.exit(1);
}

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------
udpServer.bind(config.port, config.bind, () => {
    log(`UDP en écoute sur ${config.bind}:${config.port}`);
});

tcpServer.listen(config.port, config.bind, () => {
    log(`TCP en écoute sur ${config.bind}:${config.port}`);
});

log('--------------------------------------------------------------');
log(`Zone locale     : ${config.names.join(', ')}${config.wildcard ? ' (+ sous-domaines)' : ''}`);
if (config.hostMode === 'fixed') {
    log(`Adresse servie  : ${config.host} (fixée dans la configuration)`);
} else {
    log(`Adresse servie  : automatique, par client (actuellement ${config.host})`);
}
log(`TTL             : ${config.ttl}s`);
log(`Upstreams       : ${config.upstreams.join(', ')}`);
log(`Configuration   : ${config.configPath}`);
if (config.allowPublicClients) {
    log('ATTENTION : les clients hors réseau local sont autorisés.');
}

const localAddresses = new Set(config.localInterfaces.map((item) => item.address));
if (config.hostMode === 'fixed' && !localAddresses.has(config.host)) {
    log(`ATTENTION : ${config.host} n'appartient à aucune interface locale.`);
    log(`            Adresses disponibles : ${[...localAddresses].join(', ')}`);
}

log('Interfaces IPv4 détectées :');
for (const item of config.localInterfaces) {
    log(`  - ${item.name} : ${item.address}${item.address === config.host ? '  <= utilisée' : ''}`);
}
log('L\'adresse est réévaluée à chaque requête : un changement de réseau');
log('(Wi-Fi, partage de connexion, Ethernet) est pris en compte sans redémarrage.');
log(`Test local : nslookup ${config.domain} ${config.host}`);
log('Arrêt : Ctrl+C');
log('--------------------------------------------------------------');

// ---------------------------------------------------------------------------
// Arrêt propre
// ---------------------------------------------------------------------------
let stopping = false;
const shutdown = () => {
    if (stopping) return;
    stopping = true;
    log('Arrêt du serveur DNS...');
    try {
        udpServer.close();
    } catch {
        // déjà fermé
    }
    try {
        tcpServer.close();
    } catch {
        // déjà fermé
    }
    setTimeout(() => process.exit(0), 100);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
