@echo off
setlocal

cd /d "%~dp0"
echo Starting AgriPulse AI demo...
echo Frontend will open at http://127.0.0.1:3000

start "AgriPulse AI Dev Server" cmd /k "npm run dev"
timeout /t 8 /nobreak >nul
start "" "http://127.0.0.1:3000"

endlocal
