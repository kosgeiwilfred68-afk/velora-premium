@echo off
setlocal
title VE LORA Admin Server
cd /d "%~dp0"
echo.
echo Starting the VE LORA Admin Control Center ...
echo Keep this window open while you use Admin.
echo.

set "PORT=3210"
set "OPEN_BROWSER=1"
set "START_PAGE=admin"

curl.exe -fsS "http://127.0.0.1:3210/api/health" >nul 2>nul
if %errorlevel%==0 (
  start "" "http://127.0.0.1:3210/admin.html"
  exit /b 0
)

where node >nul 2>nul
if %errorlevel%==0 (
  set "VE_LORA_NODE=node"
) else (
  set "VE_LORA_NODE=C:\Users\kosge\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
)

if not "%VE_LORA_NODE%"=="node" if not exist "%VE_LORA_NODE%" (
  echo Node.js could not be found.
  echo Install Node.js LTS from https://nodejs.org then run this file again.
  goto stopped
)

if exist ".env" (
  "%VE_LORA_NODE%" --env-file=.env backend\server.mjs
) else (
  "%VE_LORA_NODE%" backend\server.mjs
)

:stopped
echo.
echo VE LORA Admin server stopped or could not start. Read the message above.
pause
endlocal
