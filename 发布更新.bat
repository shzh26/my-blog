@echo off
cd /d "%~dp0"

echo ============================================
echo   Publishing blog updates to GitHub Pages
echo ============================================
echo.

git add -A

git diff --cached --quiet
if errorlevel 1 (
  git commit -m "update: %date% %time%"
) else (
  echo No file changes to commit.
)

echo.
echo Pushing to GitHub...
git push origin main

if errorlevel 1 (
  echo.
  echo [FAILED] Push did not succeed. Check network / proxy, then run this file again.
  pause
  exit /b 1
)

echo.
echo [OK] Pushed. GitHub Actions will build and deploy in about 1 minute.
echo Site: https://shzh26.github.io/my-blog/
echo.
pause
