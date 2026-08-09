@echo off
REM ACE-Step UI - stop all services
echo Stopping ACE-Step services...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":7860.*LISTENING" 2^>nul') do taskkill /f /pid %%a 2>/dev/null
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001.*LISTENING" 2^>nul') do taskkill /f /pid %%a 2>/dev/null
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000.*LISTENING" 2^>nul') do taskkill /f /pid %%a 2>/dev/null
echo Stopped.
timeout /t 2 /nobreak >/dev/null
