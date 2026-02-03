@echo off
title VyaparFlow Debug - Troubleshooting
color 0E
echo.
echo ========================================
echo    VyaparFlow Debug Mode
echo ========================================
echo.

REM Kill any existing processes
echo 🧹 Cleaning up existing processes...
taskkill /f /im node.exe > nul 2>&1
timeout /t 2 /nobreak > nul

REM Check if ports are free
echo 🔍 Checking port availability...
netstat -an | findstr ":3003.*LISTENING" > nul
if not errorlevel 1 (
    echo ❌ Port 3003 is already in use!
    echo Please close any applications using port 3003
    pause
    exit /b 1
) else (
    echo ✅ Port 3003 is available
)

netstat -an | findstr ":8080.*LISTENING" > nul
if not errorlevel 1 (
    echo ❌ Port 8080 is already in use!
    echo Please close any applications using port 8080
    pause
    exit /b 1
) else (
    echo ✅ Port 8080 is available
)

echo.
echo 🚀 Starting Backend Server...
cd /d "%~dp0vyapar-backend"
echo Current directory: %CD%
echo.

REM Start backend and capture output
start "VyaparFlow-Backend-Debug" cmd /k "echo Starting backend... && npm run dev && echo Backend started successfully! && pause"

echo ⏳ Waiting 10 seconds for backend to start...
timeout /t 10 /nobreak > nul

REM Test backend connection
echo 🔍 Testing backend connection...
curl -s http://localhost:3003/health > nul 2>&1
if errorlevel 1 (
    echo ❌ Backend is not responding on port 3003!
    echo Please check the backend window for errors.
    echo.
    echo Common issues:
    echo - Node.js not installed
    echo - Dependencies not installed (run: npm install)
    echo - Port 3003 blocked by firewall
    echo - Database file permissions
    echo.
    pause
    exit /b 1
) else (
    echo ✅ Backend is responding correctly!
)

echo.
echo 🌐 Starting Frontend Server...
cd /d "%~dp0vyapar-flow-main"
echo Current directory: %CD%
echo.

start "VyaparFlow-Frontend-Debug" cmd /k "echo Starting frontend... && npm run dev && echo Frontend started successfully! && pause"

echo ⏳ Waiting 8 seconds for frontend to start...
timeout /t 8 /nobreak > nul

REM Test frontend
echo 🔍 Testing frontend...
curl -s http://localhost:8080 > nul 2>&1
if errorlevel 1 (
    echo ❌ Frontend is not responding on port 8080!
    echo Please check the frontend window for errors.
    pause
    exit /b 1
) else (
    echo ✅ Frontend is responding!
)

echo.
echo ========================================
echo ✅ Debug Complete - Both servers started!
echo ========================================
echo.
echo 🌐 Frontend: http://localhost:8080
echo 📊 Backend: http://localhost:3003
echo.
echo 📝 If you still see connection issues:
echo 1. Check both server windows for errors
echo 2. Try refreshing the browser (Ctrl+F5)
echo 3. Check Windows Firewall settings
echo 4. Ensure antivirus isn't blocking the ports
echo.
echo Press any key to open the application...
pause > nul

REM Open browser
start "" "http://localhost:8080"

echo.
echo Press any key to stop all servers...
pause > nul

REM Cleanup
taskkill /f /im node.exe > nul 2>&1
echo ✅ Servers stopped
timeout /t 2 /nobreak > nul