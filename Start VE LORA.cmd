@echo off
title VE LORA Server
cd /d "%~dp0"
echo.
echo Starting VE LORA at http://127.0.0.1:3000 ...
echo Keep this window open while you use the platform.
echo.

start "" powershell.exe -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:3000/login.html'"

where node >nul 2>nul
if %errorlevel%==0 (
  node backend\server.mjs
  goto stopped
)

set "CODEX_NODE=C:\Users\kosge\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%CODEX_NODE%" (
  "%CODEX_NODE%" backend\server.mjs
  goto stopped
)

echo Node.js could not be found. Install Node.js LTS from https://nodejs.org then run this file again.

:stopped
echo.
echo VE LORA server stopped or could not start. Read the message above.
pause
