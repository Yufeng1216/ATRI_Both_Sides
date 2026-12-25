@echo off
cd /d %~dp0

echo ============================================
echo   ATRI: Both Sides - Setup
echo ============================================
echo.

echo Needs Python 3.9. What else to install, and why: docs\SETUP.md
echo.

REM ---- Check Python ----
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python 3.9 not found.
    pause
    exit /b 1
)
if not exist venv\ (
    python -c "import sys; sys.exit(sys.version_info[:2] != (3, 9))"
    if errorlevel 1 (
        echo [ERROR] "python" is another version here. Python 3.9 is needed, first in PATH.
        pause
        exit /b 1
    )
)

REM ---- Create venv ----
if exist venv\ (
    echo [SKIP] venv/ already exists
) else (
    echo [1/4] Creating virtual environment...
    python -m venv venv
    if errorlevel 1 (
        echo [ERROR] Failed to create venv
        pause
        exit /b 1
    )
    echo   Done.
)

REM ---- Install deps ----
echo [2/4] Installing Python dependencies...
venv\Scripts\python -m pip install --no-deps -r requirements.txt
if %errorlevel% neq 0 (
    echo [ERROR] pip install failed
    pause
    exit /b 1
)
echo   Done.

REM ---- What her voice needs ----
echo [3/4] Voice data for Genie-TTS (about 1 GB, what is there is kept)...
venv\Scripts\python app\genie_data.py
if %errorlevel% neq 0 (
    echo   [INFO] Without it she only writes. Run setup.bat again to go on.
)

REM ---- Prepare local config and check models ----
echo [4/4] Preparing local configuration...
if not exist config.yaml (
    copy /Y config.example.yaml config.yaml >nul
    echo   Created config.yaml from config.example.yaml
) else (
    echo   [SKIP] config.yaml already exists
)

echo   Done.

echo.
echo ============================================
echo   Setup complete. What is left (docs\SETUP.md):
echo.
echo   1. A mind:   ollama create ATRI -f ollama/ATRI.Modelfile
echo      or, with an API key, cloud_api_key and "mode: cloud" in config.yaml
echo   2. A voice:  a Genie-TTS model in onnx_model/, a reference clip in ref/,
echo      their paths in config.yaml. Without them she only writes.
echo   3. gui.bat starts her. preview.bat only shows her, without mind or voice.
echo ============================================
echo.
pause
