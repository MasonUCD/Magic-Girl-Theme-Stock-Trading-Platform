@echo off
chcp 65001 >nul
cd /d "%~dp0frontend"

if not exist "node_modules" (
  echo [SAKURA] Installing frontend dependencies...
  call npm.cmd install
  if errorlevel 1 (
    echo [SAKURA] Dependency installation failed. Please install Node.js 18+.
    pause
    exit /b 1
  )
)

echo [SAKURA] Starting Vite dev server...
call npm.cmd run dev
pause
