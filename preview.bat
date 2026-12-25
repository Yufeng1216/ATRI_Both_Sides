@echo off
cd /d %~dp0
echo Starting ATRI expression/action preview (CPU rendering, no LLM, no voice)...
start "" venv\Scripts\pythonw.exe app\launch.pyw --preview --cpu
exit
