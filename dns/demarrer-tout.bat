@echo off
chcp 65001 >nul
title Presence - demarrage complet
cd /d "%~dp0.."

echo Ouverture des 3 services du projet...
echo   - DNS local     (presence.lan, port 53)
echo   - Backend API   (port 3000)
echo   - Frontend Vite (port 5173)
echo.
echo Chaque service s'ouvre dans sa propre fenetre.
echo Pour tout arreter : fermer les 3 fenetres (ou dns\arreter-dns.bat pour le DNS).
echo.

start "DNS presence.lan" /D "%~dp0.." cmd /k node dns\server.js
start "Backend API (3000)" /D "%~dp0..\backend" cmd /k pnpm run dev
start "Frontend Vite (5173)" /D "%~dp0..\frontend" cmd /k pnpm run dev

ping -n 3 127.0.0.1 >nul
