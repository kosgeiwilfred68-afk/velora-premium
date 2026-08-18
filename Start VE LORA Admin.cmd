@echo off
setlocal
title VE LORA Admin
echo.
echo Opening the secure VE LORA Founder Control Center V2...
echo Administrator sign-in and email security verification are required.
echo.
start "" "https://ve-lora.onrender.com/admin-login.html?release=aa99c63"
timeout /t 2 /nobreak >nul
exit
