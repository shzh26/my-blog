@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist "node_modules" (
  echo [First run] Installing dependencies, please wait...
  call npm install
)

echo.
echo Starting local blog server...
echo The browser will open http://localhost:5173 automatically.
echo Close this window to stop the server.
echo.

start "" /b cmd /c "timeout /t 6 /nobreak >nul && start http://localhost:5173"

call npm run dev
pause
