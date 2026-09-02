@echo off
setlocal
title VE LORA Admin
cd /d "%~dp0"
echo.
echo Opening the current live VE LORA Admin page...
echo.
start "" "https://ve-lora.onrender.com/admin-login.html?release=message-stability-v131"
