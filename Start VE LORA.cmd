@echo off
setlocal
title VE LORA
echo.
echo Opening VE LORA...
echo Connecting your account and learning progress.
echo.
start "" "https://ve-lora.onrender.com/login.html?release=public-launch"
timeout /t 1 /nobreak >nul
exit
