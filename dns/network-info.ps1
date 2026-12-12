<#
.SYNOPSIS
    Affiche les valeurs reseau a saisir dans la box / le routeur.

.DESCRIPTION
    Lit la configuration actuelle de la machine et affiche, pretes a recopier :
      - l'adresse IPv4 a reserver dans le DHCP de la box ;
      - l'adresse MAC de la carte (pour la reservation) ;
      - la passerelle (= adresse de la box) ;
      - le masque / prefixe et le sous-reseau.

    Aucun droit administrateur n'est necessaire.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File dns/network-info.ps1
#>
[CmdletBinding()]
param(
    [string]$InterfaceAlias
)

$ErrorActionPreference = 'Stop'

$configurations = Get-NetIPConfiguration | Where-Object { $_.IPv4Address -and $_.NetAdapter.Status -eq 'Up' }

if (-not $configurations) {
    Write-Host "Aucune interface reseau active avec une adresse IPv4." -ForegroundColor Red
    exit 1
}

if ($InterfaceAlias) {
    $configurations = $configurations | Where-Object { $_.InterfaceAlias -eq $InterfaceAlias }
    if (-not $configurations) {
        Write-Host "Interface introuvable ou inactive : $InterfaceAlias" -ForegroundColor Red
        exit 1
    }
}

# On ignore les adresses APIPA (169.254.x.x) : carte non connectee a un DHCP.
$configurations = $configurations | Where-Object { $_.IPv4Address.IPAddress -notlike '169.254.*' }

if (-not $configurations) {
    Write-Host "Aucune adresse IPv4 utilisable (les cartes sont en 169.254.x.x)." -ForegroundColor Yellow
    Write-Host "Verifie la connexion Wi-Fi / Ethernet." 
    exit 1
}

$ipToInt = {
    param([string]$ip)
    $parts = $ip.Split('.')
    return ([long]$parts[0] -shl 24) + ([long]$parts[1] -shl 16) + ([long]$parts[2] -shl 8) + [long]$parts[3]
}

function ConvertTo-Mask {
    param([int]$PrefixLength)
    $mask = [long]0
    for ($i = 0; $i -lt $PrefixLength; $i++) {
        $mask = $mask -bor ([long]1 -shl (31 - $i))
    }
    $bytes = @(
        (($mask -shr 24) -band 255)
        (($mask -shr 16) -band 255)
        (($mask -shr 8) -band 255)
        ($mask -band 255)
    )
    return ($bytes -join '.')
}

$dnsPortUtilise = Get-NetUDPEndpoint -LocalPort 53 -ErrorAction SilentlyContinue
$dnsEnMarche = [bool]$dnsPortUtilise

foreach ($cfg in $configurations) {
    $adapter = Get-NetAdapter -InterfaceIndex $cfg.InterfaceIndex -ErrorAction SilentlyContinue
    $ip = $cfg.IPv4Address.IPAddress
    $prefix = [int]$cfg.IPv4Address.PrefixLength
    $mask = ConvertTo-Mask -PrefixLength $prefix
    $gateway = $cfg.IPv4DefaultGateway.NextHop
    $dns = ($cfg.DNSServer | Where-Object { $_.AddressFamily -eq 2 }).ServerAddresses

    Write-Host ""
    Write-Host ("=" * 62) -ForegroundColor Cyan
    Write-Host ("Carte : {0}" -f $cfg.InterfaceAlias) -ForegroundColor Cyan
    Write-Host ("=" * 62) -ForegroundColor Cyan

    Write-Host ("  Adresse IPv4       : {0}/{1}" -f $ip, $prefix)
    Write-Host ("  Masque             : {0}" -f $mask)
    Write-Host ("  Passerelle (box)   : {0}" -f $(if ($gateway) { $gateway } else { '(aucune)' }))
    Write-Host ("  DNS actuel         : {0}" -f $(if ($dns) { $dns -join ', ' } else { '(aucun)' }))
    if ($adapter) {
        Write-Host ("  Adresse MAC        : {0}" -f $adapter.MacAddress)
        Write-Host ("  Debit              : {0}" -f $adapter.LinkSpeed)
    }
    Write-Host ("  Origine de l'IP    : {0}" -f $cfg.IPv4Address.PrefixOrigin)
    Write-Host ("  Serveur DNS local  : {0}" -f $(if ($dnsEnMarche) { "actif sur le port 53" } else { "ARRETE (lancer : npm run dns)" })) -ForegroundColor $(if ($dnsEnMarche) { 'Green' } else { 'Yellow' })

    Write-Host ""
    Write-Host "  A saisir dans la box / le routeur :" -ForegroundColor Yellow
    Write-Host ("    1. Reservation DHCP  : MAC {0}  ->  IP {1}" -f $(if ($adapter) { $adapter.MacAddress } else { '(voir carte)' }), $ip)
    Write-Host ("    2. DNS primaire DHCP : {0}" -f $ip)
    Write-Host ("    3. DNS secondaire    : {0}  (la box elle-meme)" -f $(if ($gateway) { $gateway } else { '(adresse de la box)' }))
    Write-Host ""
    Write-Host "  Sur CE PC (pour ne pas se pointer lui-meme) :" -ForegroundColor Yellow
    Write-Host ("    DNS de la carte {0} = {1}" -f $cfg.InterfaceAlias, $(if ($gateway) { $gateway } else { '(adresse de la box)' }))
    Write-Host ""
}

if ($dnsEnMarche) {
    Write-Host "Verification une fois la box configuree et les appareils reconnectes :" -ForegroundColor Green
    Write-Host "  nslookup presence.lan <ip-du-pc>"
    Write-Host "  puis dans le navigateur : http://presence.lan:5173  (dev)  ou  http://presence.lan  (Docker)"
} else {
    Write-Host "Le serveur DNS n'ecoute pas : lance 'npm run dns' avant de tester." -ForegroundColor Yellow
}
