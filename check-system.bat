@echo off
title VyaparFlow - System Check
color 0E
echo.
echo ========================================
echo    VyaparFlow - System Requirements Check
echo ========================================
echo.

echo 🔍 Checking system requirements...
echo.

REM Check Node.js
echo [1/4] Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js: NOT INSTALLED
    echo    Download from: https://nodejs.org
    set "nodejs_ok=false"
) else (
    for /f "tokens=*" %%i in ('node --version') do set "node_version=%%i"
    echo ✅ Node.js: %node_version%
    set "nodejs_ok=true"
)

REM Check NPM
echo [2/4] Checking NPM (Node Package Manager)...
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ NPM: NOT AVAILABLE
    set "npm_ok=false"
) else (
    for /f "tokens=*" %%i in ('npm --version') do set "npm_version=%%i"
    echo ✅ NPM: %npm_version%
    set "npm_ok=true"
)

REM Check project structure
echo [3/4] Checking project files...
if exist "vyapar-backend" (
    echo ✅ Backend folder: Found
    set "backend_ok=true"
) else (
    echo ❌ Backend folder: Missing
    set "backend_ok=false"
)

if exist "vyapar-flow-main" (
    echo ✅ Frontend folder: Found
    set "frontend_ok=true"
) else (
    echo ❌ Frontend folder: Missing
    set "frontend_ok=false"
)

if exist "start-vyapar.bat" (
    echo ✅ Startup script: Found
    set "startup_ok=true"
) else (
    echo ❌ Startup script: Missing
    set "startup_ok=false"
)

REM Check dependencies
echo [4/4] Checking dependencies...
if exist "vyapar-backend\node_modules" (
    echo ✅ Backend dependencies: Installed
    set "backend_deps=true"
) else (
    echo ⚠️  Backend dependencies: Not installed (will install automatically)
    set "backend_deps=false"
)

if exist "vyapar-flow-main\node_modules" (
    echo ✅ Frontend dependencies: Installed
    set "frontend_deps=true"
) else (
    echo ⚠️  Frontend dependencies: Not installed (will install automatically)
    set "frontend_deps=false"
)

echo.
echo ========================================
echo           SYSTEM STATUS
echo ========================================
echo.

if "%nodejs_ok%"=="true" if "%npm_ok%"=="true" if "%backend_ok%"=="true" if "%frontend_ok%"=="true" if "%startup_ok%"=="true" (
    echo 🎉 READY TO RUN!
    echo.
    echo ✅ All requirements met
    echo ✅ VyaparFlow can be started
    echo.
    echo 🚀 To start VyaparFlow:
    echo    Double-click: start-vyapar.bat
    echo.
) else (
    echo ❌ SETUP REQUIRED
    echo.
    echo Please fix the issues above before running VyaparFlow
    echo.
    if "%nodejs_ok%"=="false" (
        echo 1. Install Node.js from https://nodejs.org
    )
    if "%backend_ok%"=="false" (
        echo 2. Make sure vyapar-backend folder exists
    )
    if "%frontend_ok%"=="false" (
        echo 3. Make sure vyapar-flow-main folder exists
    )
    if "%startup_ok%"=="false" (
        echo 4. Make sure start-vyapar.bat exists
    )
    echo.
)

echo ========================================
pause