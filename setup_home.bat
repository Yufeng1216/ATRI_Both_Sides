@echo off
cd /d %~dp0

echo ============================================
echo   Her home (Minecraft planets) - Setup
echo ============================================
echo Needs Node.js 22+ (https://nodejs.org) and Java 17+ (https://adoptium.net).
echo It gets the official Minecraft 1.19 server from Mojang and three npm packages.
echo Everything stays in this folder; your own Minecraft is not touched.
echo.

where node >nul 2>&1 || (echo [ERROR] Node.js not found. & pause & exit /b 1)
node -e "process.exit(parseInt(process.versions.node) < 22 ? 1 : 0)" || (echo [ERROR] This Node.js is too old, 22 or newer is needed. & pause & exit /b 1)
where java >nul 2>&1 || (echo [ERROR] Java not found. & pause & exit /b 1)

echo The server needs your agreement to the Minecraft EULA: https://aka.ms/MinecraftEULA
choice /C YN /M "Do you agree"
if errorlevel 2 exit /b 1

echo [1/2] npm packages...
pushd home
call npm install --omit=dev --no-audit --no-fund
if errorlevel 1 (popd & echo [ERROR] npm install failed & pause & exit /b 1)
popd

echo [2/2] Minecraft server...
set DIR=data\home\server
set SHA=e00c4052dac1d59a1188b2aa9d5a87113aaf1122
if not exist %DIR% mkdir %DIR%
if not exist %DIR%\server.jar curl -fL -o %DIR%\server.jar https://piston-data.mojang.com/v1/objects/%SHA%/server.jar
certutil -hashfile %DIR%\server.jar SHA1 | findstr /i %SHA% >nul
if errorlevel 1 (del %DIR%\server.jar & echo [ERROR] The download is broken, run this again. & pause & exit /b 1)
echo eula=true> %DIR%\eula.txt

echo.
echo Done. Restart ATRI; the way in is in her right-click menu.
pause
