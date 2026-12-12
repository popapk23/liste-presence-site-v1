@echo off
chcp 65001 >nul
cd /d "%~dp0.."
title DNS local - presence.lan

where node >nul 2>nul
if errorlevel 1 (
    echo.
    echo Node.js est introuvable dans le PATH.
    echo Installe Node.js puis relance ce fichier.
    echo.
    pause
    exit /b 1
)

echo Demarrage du serveur DNS local (presence.lan)...
echo Laisse cette fenetre ouverte. Ferme-la pour arreter le DNS.
echo.

node dns\server.js

echo.
echo Le serveur DNS s'est arrete.
pause
