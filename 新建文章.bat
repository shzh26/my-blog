@echo off
chcp 65001 >nul
cd /d "%~dp0"

set /p title="Input article title and press Enter: "
if "%title%"=="" (
  echo Title cannot be empty.
  pause
  exit /b 1
)

call npm run new "%title%"
echo.
pause
