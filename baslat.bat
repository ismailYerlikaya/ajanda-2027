@echo off
cd /d "%~dp0"
start "" http://localhost:2027/
python -m http.server 2027 --bind 127.0.0.1
pause
