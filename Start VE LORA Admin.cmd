@echo off
setlocal
title VE LORA Admin
echo.
echo Opening the live VE LORA Admin Control Center...
echo Sign in with an administrator account if requested.
echo.
start "" "https://ve-lora.onrender.com/admin.html"
timeout /t 2 /nobreak >nul
exit
