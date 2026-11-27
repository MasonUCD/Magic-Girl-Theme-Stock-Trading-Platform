@echo off
chcp 65001 >nul
cd /d "%~dp0backend"

if not exist ".venv\Scripts\python.exe" (
  echo [SAKURA] Virtual environment not found. Creating one...
  python -m venv .venv
  if errorlevel 1 (
    echo [SAKURA] Failed to create the virtual environment. Please install Python 3.10+.
    pause
    exit /b 1
  )
  ".venv\Scripts\python.exe" -m pip install -r requirements.txt
)

echo [SAKURA] Starting Flask API...
".venv\Scripts\python.exe" app.py
pause
