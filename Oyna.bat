@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js bulunamadi. https://nodejs.org adresinden kurup tekrar dene. & pause & exit /b 1)
start "" http://localhost:8123
node sunucu.mjs
pause
