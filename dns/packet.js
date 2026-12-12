/**
 * Encodage / décodage minimal des messages DNS (RFC 1035).
 *
 * Ce module ne dépend d'aucune librairie externe : il sait lire une question,
 * construire une réponse A (IPv4) et renvoyer une erreur DNS.
 */

const TYPE_A = 1;
const TYPE_ANY = 255;
const TYPE_AAAA = 28;
const CLASS_IN = 1;

const RCODE = {
    NOERROR: 0,
    FORMERR: 1,
    SERVFAIL: 2,
    NXDOMAIN: 3,
    NOTIMP: 4,
    REFUSED: 5,
};

/**
 * Normalise un nom DNS : minuscules, sans point final.
 * @param {string} name
 * @returns {string}
 */
const normalizeName = (name) => name.toLowerCase().replace(/\.$/, '');

/**
 * Lit un nom DNS à une position donnée, en suivant les pointeurs de
 * compression éventuels.
 * @param {Buffer} buffer
 * @param {number} offset
 * @returns {{name: string, nextOffset: number}}
 */
const decodeName = (buffer, offset) => {
    const labels = [];
    let position = offset;
    let nextOffset = offset;
    let jumped = false;
    let hops = 0;

    while (true) {
        if (position >= buffer.length) throw new Error('Nom DNS tronqué');
        const length = buffer[position];

        if (length === 0) {
            if (!jumped) nextOffset = position + 1;
            break;
        }

        if ((length & 0xc0) === 0xc0) {
            if (position + 1 >= buffer.length) throw new Error('Pointeur DNS tronqué');
            const pointer = ((length & 0x3f) << 8) | buffer[position + 1];
            if (!jumped) nextOffset = position + 2;
            position = pointer;
            jumped = true;
            hops += 1;
            if (hops > 50) throw new Error('Boucle de pointeurs DNS');
            continue;
        }

        if (length & 0xc0) throw new Error('Label DNS invalide');
        position += 1;
        if (position + length > buffer.length) throw new Error('Label DNS tronqué');
        labels.push(buffer.subarray(position, position + length).toString('latin1'));
        position += length;
    }

    return { name: labels.join('.'), nextOffset };
};

/**
 * Encode un nom DNS en labels successifs terminés par zéro.
 * @param {string} name
 * @returns {Buffer}
 */
const encodeName = (name) => {
    const labels = normalizeName(name).split('.').filter(Boolean);
    const parts = [];
    for (const label of labels) {
        const bytes = Buffer.from(label, 'latin1');
        if (bytes.length > 63) throw new Error('Label DNS trop long');
        parts.push(Buffer.from([bytes.length]), bytes);
    }
    parts.push(Buffer.from([0]));
    return Buffer.concat(parts);
};

/**
 * Analyse l'en-tête et la (première) question d'une requête DNS.
 * @param {Buffer} message
 * @returns {{id: number, flags: number, questions: Array, questionEnd: number, raw: Buffer}}
 */
const parseQuery = (message) => {
    if (message.length < 12) throw new Error('Message DNS trop court');

    const id = message.readUInt16BE(0);
    const flags = message.readUInt16BE(2);
    const questionCount = message.readUInt16BE(4);

    const questions = [];
    let offset = 12;

    for (let i = 0; i < questionCount; i += 1) {
        const { name, nextOffset } = decodeName(message, offset);
        offset = nextOffset;
        if (offset + 4 > message.length) throw new Error('Question DNS tronquée');
        const type = message.readUInt16BE(offset);
        const klass = message.readUInt16BE(offset + 2);
        offset += 4;
        questions.push({ name, type, class: klass });
    }

    return { id, flags, questions, questionEnd: offset, raw: message };
};

/**
 * Construit l'en-tête de réponse en reprenant l'ID et le bit RD de la requête.
 */
const buildHeader = (query, { answerCount = 0, rcode = 0, authoritative = true }) => {
    const header = Buffer.alloc(12);
    header.writeUInt16BE(query.id, 0);

    let flags = 0x8000; // QR = réponse
    if (authoritative) flags |= 0x0400; // AA = réponse autoritaire
    flags |= query.flags & 0x0100; // recopie du bit RD
    flags |= 0x0080; // RA = récursion disponible (forwarding)
    flags |= rcode & 0x000f;

    header.writeUInt16BE(flags, 2);
    header.writeUInt16BE(query.questions.length > 0 ? 1 : 0, 4);
    header.writeUInt16BE(answerCount, 6);
    header.writeUInt16BE(0, 8);
    header.writeUInt16BE(0, 10);
    return header;
};

/**
 * Encode la section question pour la réponse.
 */
const buildQuestion = (question) => {
    const header = Buffer.alloc(4);
    header.writeUInt16BE(question.type, 0);
    header.writeUInt16BE(question.class, 2);
    return Buffer.concat([encodeName(question.name), header]);
};

/**
 * Construit un enregistrement de réponse de type A.
 * @param {string} ipv4 - Adresse IPv4 (ex. 192.168.16.103).
 * @param {number} ttl - Durée de vie en secondes.
 */
const buildAnswerA = (ipv4, ttl) => {
    const octets = ipv4.split('.').map(Number);
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
        throw new Error(`Adresse IPv4 invalide : ${ipv4}`);
    }

    const record = Buffer.alloc(12);
    record.writeUInt16BE(0xc00c, 0); // pointeur vers le nom de la question (offset 12)
    record.writeUInt16BE(TYPE_A, 2);
    record.writeUInt16BE(CLASS_IN, 4);
    record.writeUInt32BE(ttl, 6);
    record.writeUInt16BE(4, 10);
    return Buffer.concat([record, Buffer.from(octets)]);
};

/**
 * Réponse DNS complète.
 * @param {Object} query - Résultat de parseQuery.
 * @param {Object} options
 * @param {Array<Buffer>} [options.answers] - Enregistrements encodés.
 * @param {number} [options.rcode] - Code retour DNS.
 * @param {boolean} [options.authoritative] - Bit AA.
 * @returns {Buffer}
 */
const buildResponse = (query, { answers = [], rcode = RCODE.NOERROR, authoritative = true } = {}) => {
    const parts = [buildHeader(query, { answerCount: answers.length, rcode, authoritative })];
    if (query.questions.length > 0) parts.push(buildQuestion(query.questions[0]));
    parts.push(...answers);
    return Buffer.concat(parts);
};

/**
 * Réponse d'erreur simple.
 */
const buildErrorResponse = (query, rcode) => buildResponse(query, { rcode, authoritative: false });

module.exports = {
    TYPE_A,
    TYPE_AAAA,
    TYPE_ANY,
    CLASS_IN,
    RCODE,
    normalizeName,
    parseQuery,
    buildResponse,
    buildAnswerA,
    buildErrorResponse,
};
