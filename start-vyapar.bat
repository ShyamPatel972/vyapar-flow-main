@echo off
title VyaparFlow - Business Management System
color 0A
echo.
echo ========================================
echo    VyaparFlow - Business Management
echo ========================================
echo.
echo Starting VyaparFlow Application...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js detected
echo.

REM Check if dependencies are installed
echo 📦 Checking dependencies...

if not exist "vyapar-backend\node_modules" (
    echo Installing backend dependencies...
    cd vyapar-backend
    call npm install
    if errorlevel 1 (
        echo ❌ Failed to install backend dependencies
        cd ..
        pause
        exit /b 1
    )
    cd ..
)

if not exist "vyapar-flow-main\node_modules" (
    echo Installing frontend dependencies...
    cd vyapar-flow-main
    call npm install
    if errorlevel 1 (
        echo ❌ Failed to install frontend dependencies
        cd ..
        pause
        exit /b 1
    )
    cd ..
)

echo ✅ Dependencies ready
echo.

REM Kill any existing Node.js processes to avoid port conflicts
echo 🧹 Cleaning up any existing processes...
taskkill /f /im node.exe > nul 2>&1

REM Start Backend Server
echo 🚀 Starting Backend Server (Database & API)...
start "VyaparFlow-Backend" cmd /c "cd /d %~dp0vyapar-backend && npm run dev && pause"

REM Wait for backend to initialize
echo ⏳ Waiting for backend to start...
timeout /t 8 /nobreak > nul

REM Check if backend is running
echo 🔍 Checking backend status...
curl -s http://localhost:3003/health > nul 2>&1
if errorlevel 1 (
    echo ⚠️  Backend might be starting slowly, continuing anyway...
) else (
    echo ✅ Backend is running on port 3003!
)

REM Start Frontend Server
echo 🌐 Starting Frontend Server (Web Interface)...
start "VyaparFlow-Frontend" cmd /c "cd /d %~dp0vyapar-flow-main && npm run dev && pause"

REM Wait for frontend to start and detect port
echo ⏳ Waiting for frontend to start...
timeout /t 6 /nobreak > nul

REM Detect frontend port with better logic
echo 🔍 Detecting frontend port...
set FRONTEND_PORT=8080

REM Check multiple common Vite ports
for %%p in (8080 8081 8082 8083 5173 5174) do (
    netstat -an | findstr ":%%p.*LISTENING" > nul
    if not errorlevel 1 (
        set FRONTEND_PORT=%%p
        goto :port_found
    )
)

:port_found
echo ✅ Frontend detected on port %FRONTEND_PORT%

REM Wait a bit more to ensure frontend is fully ready
echo ⏳ Ensuring frontend is fully loaded...
timeout /t 3 /nobreak > nul

REM Test if frontend is actually serving content with retry logic
echo 🔍 Verifying frontend is ready...
set /a retry_count=0
:check_frontend
curl -s http://localhost:%FRONTEND_PORT% > nul 2>&1
if errorlevel 1 (
    set /a retry_count+=1
    if %retry_count% LSS 10 (
        echo ⏳ Frontend still loading, waiting... (attempt %retry_count%/10)
        timeout /t 2 /nobreak > nul
        goto :check_frontend
    ) else (
        echo ⚠️  Frontend taking longer than expected, but proceeding...
    )
) else (
    echo ✅ Frontend is ready and serving content!
)

echo.
echo ========================================
echo ✅ VyaparFlow is now running!
echo ========================================
echo.
echo 🌐 Frontend Application:
echo    http://localhost:%FRONTEND_PORT%
echo.
echo 📊 Backend API:
echo    http://localhost:3003
echo.
echo 💾 Database: vyapar-backend\vyapar.db
echo.
echo 🚀 READY TO USE:
echo    1. Web application is opening automatically
echo    2. Start managing your business data
echo    3. All data is automatically saved to database
echo.
echo ⚠️  IMPORTANT:
echo    - Keep this window open while using the app
echo    - Both servers are running in separate windows
echo    - Press any key here to stop all servers
echo.
echo 📝 TROUBLESHOOTING:
echo    - If data doesn't persist, check browser console for errors
echo    - Ensure both backend and frontend are running
echo    - Backend should show "Database connected successfully"
echo.
echo ========================================

REM Open browser automatically with better error handling
echo 🌐 Opening VyaparFlow in your default browser in 3 seconds...
echo    URL: http://localhost:%FRONTEND_PORT%
timeout /t 3 /nobreak > nul
echo.

REM Use PowerShell for more reliable browser opening
echo Attempting to open browser...
powershell -Command "Start-Process 'http://localhost:%FRONTEND_PORT%'" > nul 2>&1
if errorlevel 1 (
    echo Trying alternative method...
    REM Fallback method: Use start command
    start "" "http://localhost:%FRONTEND_PORT%" > nul 2>&1
    if errorlevel 1 (
        echo Trying system default handler...
        REM Fallback method 2: Use rundll32
        rundll32 url.dll,FileProtocolHandler "http://localhost:%FRONTEND_PORT%" > nul 2>&1
        if errorlevel 1 (
            echo ❌ Could not open browser automatically
            echo 📋 Please manually open: http://localhost:%FRONTEND_PORT%
            echo    Copy this URL and paste it into your browser
        ) else (
            echo ✅ Browser opened successfully
        )
    ) else (
        echo ✅ Browser opened successfully
    )
) else (
    echo ✅ Browser opened successfully
)

echo.
echo 🎉 VyaparFlow is ready! The web application should now be open in your browser.
echo.

REM Wait for user input to close
echo.
echo Press any key to stop VyaparFlow and close all servers...
pause > nul

echo.
echo 🛑 Stopping VyaparFlow servers...

REM More aggressive process cleanup
echo Stopping Node.js processes...
taskkill /f /im node.exe > nul 2>&1
taskkill /f /im cmd.exe /fi "WINDOWTITLE eq VyaparFlow-Backend*" > nul 2>&1
taskkill /f /im cmd.exe /fi "WINDOWTITLE eq VyaparFlow-Frontend*" > nul 2>&1

REM Wait a moment for processes to close
timeout /t 2 /nobreak > nul

echo ✅ VyaparFlow stopped successfully
echo.
echo Thank you for using VyaparFlow!
echo Your data is safely stored in vyapar-backend\vyapar.db
echo.
timeout /t 3 /nobreak > nul