@echo off
REM ACE-Step UI - one-click launcher (portable, works from any clone path)
cd /d "%~dp0"

REM Locate ACE-Step engine: sibling directory by default
set "ACESTEP_DIR=%~dp0..\ACE-Step-1.5"
if not exist "%ACESTEP_DIR%\start_gradio_ui.bat" (
    echo [ERROR] ACE-Step-1.5 engine not found at: %ACESTEP_DIR%
    echo Please install it there, or set ACESTEP_PATH in server\.env
    echo See README.md for install steps.
    pause
    exit /b 1
)

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":7860.*LISTENING" 2^>nul') do taskkill /f /pid %%a 2>/dev/null
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001.*LISTENING" 2^>nul') do taskkill /f /pid %%a 2>/dev/null
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000.*LISTENING" 2^>nul') do taskkill /f /pid %%a 2>/dev/null

echo ============================================
echo   ACE-Step UI - ALL-IN-ONE LAUNCHER
echo   AI Gradio : http://localhost:7860
echo   Backend   : http://localhost:3001
echo   Frontend  : http://localhost:3000
echo ============================================
echo.
echo [1/3] Starting ACE-Step Gradio UI (7860)...
start "ACE-Step-Gradio" cmd /c "cd /d ""%ACESTEP_DIR%"" && call start_gradio_ui.bat"

timeout /t 6 /nobreak >/dev/null

echo [2/3] Starting backend (3001)...
start "ACE-Backend" cmd /c "cd /d ""%~dp0server"" && npx tsx src/index.ts"

timeout /t 4 /nobreak >/dev/null

echo [3/3] Starting frontend (3000)...
start "ACE-Frontend" cmd /c "cd /d ""%~dp0"" && npx vite --port 3000"

echo.
echo All services starting. DO NOT close the popup windows - minimize them.
echo The AI model takes a few minutes to load/download on first run.
echo.
start http://localhost:3000
pause
