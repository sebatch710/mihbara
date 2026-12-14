@echo off
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Python is not installed. Install it from python.org and tick "Add Python to PATH".
  pause
  exit /b
)
if not exist venv python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt
if not exist .env (
  copy .env.example .env
  echo.
  echo Put your keys in the .env file, save it, then run run.bat again.
  notepad .env
  pause
  exit /b
)
start "" http://localhost:5000
python app.py
pause
