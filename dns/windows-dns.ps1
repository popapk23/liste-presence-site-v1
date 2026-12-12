<#
.SYNOPSIS
    Fait utiliser le DNS local du projet (presence.lan) par cette machine Windows.

.DESCRIPTION
    Configure la carte reseau pour interroger d'abord le serveur DNS du projet
    (dns/server.js), puis le DNS actuel en secours (le serveur relaie de toute
    facon les autres domaines vers les DNS du systeme).

    A lancer dans un PowerShell **administrateur** :

        powershell -ExecutionPolicy Bypass -File dns/windows-dns.ps1

    Pour revenir a la configuration automatique (DHCP / routeur) :

        powershell -ExecutionPolicy Bypass -File dns/windows-dns.ps1 -Restore

.PARAMETER InterfaceAlias
    Nom de la carte reseau a configurer. Par defaut "Wi-Fi".
    Voir les cartes disponibles : Get-NetAdapter

.PARAMETER ServerAddress
    Adresse du serveur DNS local. Par defaut 127.0.0.1 (meme machine).

.PARAMETER Restore
    Retablit les serveurs DNS fournis par le DHCP / le routeur.
#>
[CmdletBinding()]
param(
    [string]$InterfaceAlias = 'Wi-Fi',
    [string]$ServerAddress = '127.0.0.1',
    [switch]$Restore
)

$ErrorActionPreference = 'Stop'

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Ce script doit etre lance dans un PowerShell administrateur." -ForegroundColor Red
    exit 1
}

$adapter = Get-NetAdapter -Name $InterfaceAlias -ErrorAction SilentlyContinue
if (-not $adapter) {
    Write-Host "Carte reseau introuvable : $InterfaceAlias" -ForegroundColor Red
    Write-Host "Cartes disponibles :"
    Get-NetAdapter | Select-Object -ExpandProperty Name | ForEach-Object { Write-Host "  - $_" }
    exit 1
}

if ($Restore) {
    Set-DnsClientServerAddress -InterfaceAlias $InterfaceAlias -ResetServerAddresses
    Clear-DnsClientCache
    Write-Host "DNS restaure en automatique (DHCP) sur $InterfaceAlias." -ForegroundColor Green
    exit 0
}

# Conserve le DNS actuel comme secours (si le serveur local est arrete).
$current = (Get-DnsClientServerAddress -InterfaceAlias $InterfaceAlias -AddressFamily IPv4).ServerAddresses |
    Where-Object { $_ -and $_ -ne $ServerAddress }

$servers = @($ServerAddress) + @($current)

Set-DnsClientServerAddress -InterfaceAlias $InterfaceAlias -ServerAddresses $servers -Validate
Clear-DnsClientCache

Write-Host "DNS configures sur $InterfaceAlias : $($servers -join ', ')" -ForegroundColor Green
Write-Host "Test : Resolve-DnsName presence.lan | Select-Object Name,IPAddress"
Write-Host "Le serveur DNS doit tourner : npm run dns" -ForegroundColor Yellow
