@echo off
cd /d %~dp0
echo Starting ATRI Chatbot...
start "" /min cmd /c "venv\Scripts\python.exe -u app\gui.py > data\gui.log 2>&1"
exit
