@echo off
cd /d C:\Users\32142\ace-step-ui

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001.*LISTENING" 2^>nul') do taskkill /f /pid %%a 2>nul
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000.*LISTENING" 2^>nul') do taskkill /f /pid %%a 2>nul

echo ============================================
echo   ACE-Step UI
echo   http://localhost:3000
echo ============================================
echo.
echo [Backend] Starting on port 3001...
start "ACE-Backend" cmd /c "cd /d C:\Users\32142\ace-step-ui\server && npx tsx src/index.ts"

timeout /t 4 /nobreak >nul

echo [Frontend] Starting on port 3000...
start "ACE-Frontend" cmd /c "cd /d C:\Users\32142\ace-step-ui && npx vite --port 3000"

echo.
echo Both services started. DO NOT close the two popup windows.
echo Minimize them instead.
echo.

start http://localhost:3000
pause
