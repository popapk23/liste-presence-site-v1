@echo off
chcp 65001 >nul
title Arret du DNS - presence.lan

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$p = Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*dns*server.js*' }; if (-not $p) { Write-Host 'Aucun serveur DNS du projet en cours.' } else { foreach ($x in $p) { Stop-Process -Id $x.ProcessId -Force; Write-Host ('Serveur DNS arrete (PID ' + $x.ProcessId + ').') } }"

ping -n 3 127.0.0.1 >nul
