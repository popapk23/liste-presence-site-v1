@echo off
chcp 65001 >nul
cd /d "%~dp0.."
title Infos reseau - presence.lan

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0network-info.ps1"

echo.
pause
