# DNS local — Liste de Présence

Petit serveur DNS autonome, **sans dépendance externe**, qui évite de taper
l'adresse IP du serveur dans le navigateur.

- `presence.lan` (et ses sous-domaines) → adresse IPv4 de cette machine ;
- toutes les autres requêtes sont relayées vers les DNS du système / configurés,
  donc les appareils peuvent utiliser ce serveur comme DNS unique.

La logique DNS est totalement séparée du backend Express : elle vit dans ce
dossier `dns/` et se lance indépendamment.

## Ce que le DNS fait… et ne fait pas

| Fait | Ne fait pas |
| :--- | :--- |
| Associer un nom (`presence.lan`) à l'IP du serveur | Choisir le port HTTP |
| Relayer Internet (grâce aux upstreams) | Servir le site lui-même |

Le DNS ne gère pas les ports. Pour ouvrir `http://presence.lan` **sans port**,
le frontend doit écouter sur le port 80 — c'est déjà le cas du conteneur
`frontend` (Nginx) de `docker-compose.yml`.

En développement Vite, on utilisera `http://presence.lan:5173`.

> Pourquoi `.lan` plutôt que `.local` ? `.local` est réservé au mDNS
> (Bonjour/Avahi) : macOS et iOS refusent souvent d'interroger un DNS classique
> pour ce suffixe. `.lan` fonctionne partout. Le domaine reste configurable.

## Démarrage

```bash
# à la racine du projet
npm run dns
# ou
node dns/server.js
```

Le serveur écoute en UDP **et** TCP sur le port 53, sur toutes les interfaces.

### En double-clic (aucun droit administrateur)

| Fichier | Effet |
| :--- | :--- |
| `dns/demarrer-dns.bat` | démarre le serveur (laisser la fenêtre ouverte) |
| `dns/arreter-dns.bat` | arrête le serveur du projet uniquement |
| `dns/infos-reseau.bat` | affiche IP / MAC / passerelle à saisir dans la box |
| `dns/demarrer-tout.bat` | ouvre DNS + backend (3000) + frontend (5173) dans 3 fenêtres |

Pour un démarrage automatique à l'ouverture de session **sans droits admin** :
créer un raccourci de `dns/demarrer-dns.bat` dans le dossier Démarrage
(`Win+R` → `shell:startup`). Supprimer le raccourci désactive l'auto-démarrage.

## Configuration

Aucune configuration n'est obligatoire : le serveur détecte automatiquement
l'adresse IPv4 de la machine et les DNS du système.

Un `dns/config.json` est fourni avec des valeurs sûres (`host: "auto"`,
`upstreams` vides = DNS du système). Il est **ignoré par Git** : il peut être
adapté à chaque machine. Pour repartir du modèle :

```bash
cp dns/config.example.json dns/config.json
```

```json
{
  "domain": "presence.lan",
  "aliases": ["liste-presence.lan"],
  "wildcard": true,
  "ttl": 60,
  "port": 53,
  "bind": "0.0.0.0",
  "host": "auto",
  "interface": "",
  "upstreams": [],
  "allowPublicClients": false,
  "debug": false
}
```

| Clé | Description |
| :--- | :--- |
| `domain` | Nom principal résolu vers le serveur |
| `aliases` | autres noms résolus vers le serveur |
| `wildcard` | `true` : `*.presence.lan` pointe aussi vers le serveur |
| `ttl` | durée de mise en cache (secondes) |
| `port` / `bind` | port et interface d'écoute du DNS |
| `host` | `"auto"` : IP réévaluée à chaque requête (suit les changements de réseau) ; une IPv4 fixe force la réponse |
| `interface` | nom d'interface à privilégier pour la détection auto (ex. `Wi-Fi`) ; vide = automatique |
| `upstreams` | DNS de relais ; vide = DNS du système |
| `allowPublicClients` | `false` : n'accepte que les IP privées (anti open-resolver) |
| `debug` | journalise aussi les requêtes relayées |

Les variables d'environnement ont la priorité :
`DNS_DOMAIN`, `DNS_ALIASES`, `DNS_HOST`, `DNS_INTERFACE`, `DNS_PORT`,
`DNS_BIND`, `DNS_TTL`, `DNS_UPSTREAMS`, `DNS_WILDCARD`,
`DNS_ALLOW_PUBLIC`, `DNS_DEBUG`, `DNS_CONFIG`.

Exemple :

```bash
DNS_DOMAIN=presence.lan DNS_HOST=192.168.1.50 npm run dns
```

Pour connaître l'adresse retenue, il suffit de lire le démarrage du serveur :
la ligne `Adresse servie` affiche l'IPv4 détectée (ou configurée).

## Configurer les appareils

Remplacer `<ip-du-serveur>` par l'IPv4 affichée au démarrage (ex. `192.168.1.50`).
Pour obtenir directement les valeurs à recopier (IP, MAC, passerelle, masque) :

```powershell
powershell -ExecutionPolicy Bypass -File dns/network-info.ps1
```

### Option A — via la box / le routeur (recommandé en réseau fixe)

1. **Réserver l'IP du serveur** (bail statique DHCP) : associer l'adresse MAC du
   PC à son IP actuelle. Sans cela, l'IP peut changer et les appareils
   pointeront vers une adresse morte.
2. **DNS primaire du DHCP** = `<ip-du-serveur>`.
3. **DNS secondaire** = l'IP de la box (secours si le serveur est arrêté).
4. Sur **le PC serveur**, mettre le DNS de sa carte réseau à **l'IP de la box**
   (pas `127.0.0.1`, pas sa propre IP) : sinon il se pointerait lui-même.
5. Désactiver la **protection contre le DNS rebinding** si la box en propose une,
   et vider le **DNS IPv6** distribué en DHCPv6/RA (le serveur ne répond qu'en
   IPv4, les clients préféreraient l'IPv6).
6. Reconnecter les appareils au Wi-Fi (ou `ipconfig /renew`) pour renouveler le bail.

> Les intitulés varient : *DHCP → Serveur DNS*, *LAN → DNS*, *Paramètres DHCP →
> DNS primaire*. L'IP de la box est la passerelle par défaut de la machine.

### Option B — appareil par appareil

- **Windows** : Paramètres → Réseau → Propriétés → DNS → `<ip-du-serveur>`
  (ou, plus simple, script fourni ci-dessous)
- **Android** : Wi-Fi → réseau → Modifier → DNS statique `<ip-du-serveur>`.
  Désactiver **DNS privé** (DoT), sinon le téléphone contourne ce serveur.
- **Linux** : `/etc/resolv.conf` ou NetworkManager → `nameserver <ip-du-serveur>`
- **iOS** : Wi-Fi → (i) → Configurer le DNS → Manuel → `<ip-du-serveur>`

#### Script Windows (PowerShell administrateur)

`dns/windows-dns.ps1` configure la carte Wi-Fi pour interroger ce serveur DNS,
en gardant le DNS actuel comme secours :

```powershell
# configurer (PowerShell en administrateur)
powershell -ExecutionPolicy Bypass -File dns/windows-dns.ps1

# autre carte reseau (voir Get-NetAdapter)
powershell -ExecutionPolicy Bypass -File dns/windows-dns.ps1 -InterfaceAlias "Ethernet"

# revenir a la configuration automatique
powershell -ExecutionPolicy Bypass -File dns/windows-dns.ps1 -Restore
```

## Vérifier

Depuis le serveur :

```bash
nslookup presence.lan 127.0.0.1
nslookup presence.lan <ip-du-serveur>
nslookup google.com <ip-du-serveur>
```

Depuis un autre appareil, utiliser l'IP du serveur comme second argument.
Le résultat attendu pour `presence.lan` est l'IPv4 du serveur.

Navigateur :

- Docker (frontend sur le port 80) : `http://presence.lan`
- Développement Vite : `http://presence.lan:5173`
- Backend directement : `http://presence.lan:3000/api/health`

> Vite refuse par défaut les noms d'hôte autres que `localhost` / les IP.
> `frontend/vite.config.js` autorise donc les domaines `.lan` et `.local`
> (`server.allowedHosts`). Pour un autre suffixe, ajouter le nom à
> `VITE_ALLOWED_HOSTS` avant de lancer Vite.

## Pare-feu Windows

Autoriser le port 53 en entrée (PowerShell **administrateur**) :

```powershell
New-NetFirewallRule -DisplayName "DNS local presence" -Direction Inbound -Protocol UDP -LocalPort 53 -Action Allow
New-NetFirewallRule -DisplayName "DNS local presence (TCP)" -Direction Inbound -Protocol TCP -LocalPort 53 -Action Allow
```

## Dépannage

| Symptôme | Piste |
| :--- | :--- |
| `EADDRINUSE` au démarrage | Un autre service occupe le port 53 (Docker, DNS de Windows…). Changer `port` ou arrêter le service. |
| `presence.lan` ne répond pas | Le client n'utilise pas le bon DNS, ou le pare-feu bloque UDP 53. |
| Le site s'ouvre mais pas l'API | Le frontend résout l'API sur `<nom>:3000` ; vérifier que le backend écoute sur `0.0.0.0:3000`. |
| `.lan` résolu mais pas `.local` | Comportement normal : `.local` est réservé au mDNS. Garder `.lan`. |
| Internet ne fonctionne plus sur un client | Les `upstreams` sont injoignables ; renseigner le DNS du routeur dans `dns/config.json`. |

## Sécurité

Par défaut, seules les adresses IP privées (LAN, loopback, CGNAT) sont
acceptées, afin de ne pas exposer un résolveur DNS ouvert. Ne passer
`allowPublicClients` à `true` qu'en connaissance de cause.
