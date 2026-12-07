@echo off
cd /d %~dp0
echo Starting ATRI expression/action preview (CPU rendering, no LLM, no voice)...
start "" /min cmd /c "venv\Scripts\python.exe app\gui.py --preview --cpu"
exit
