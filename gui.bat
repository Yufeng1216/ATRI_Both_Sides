@echo off
cd /d %~dp0
echo Starting ATRI Chatbot...
start "" venv\Scripts\pythonw.exe app\launch.pyw
exit
