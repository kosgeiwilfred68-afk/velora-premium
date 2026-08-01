@echo off
title Reset VE LORA Admin Password
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "backend\reset-admin-password.ps1"
pause
