@echo off
setlocal
title VE LORA
cd /d "%~dp0"
echo.
echo Starting the current VE LORA project from this folder...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-Velora.ps1" -Page home
if errorlevel 1 pause
