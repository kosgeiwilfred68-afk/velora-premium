@echo off
setlocal
title VE LORA Admin
cd /d "%~dp0"
echo.
echo Starting the current VE LORA Admin page from this folder...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-Velora.ps1" -Page admin
if errorlevel 1 pause
