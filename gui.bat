@echo off
cd /d %~dp0
echo Starting ATRI: Both Sides...
start "" venv\Scripts\pythonw.exe app\launch.pyw
exit
