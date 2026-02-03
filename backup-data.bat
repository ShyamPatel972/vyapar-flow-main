@echo off
title VyaparFlow - Data Backup
color 0B
echo.
echo ========================================
echo    VyaparFlow - Data Backup Utility
echo ========================================
echo.

REM Check if database exists
if not exist "vyapar-backend\vyapar.db" (
    echo ❌ ERROR: Database file not found!
    echo Make sure VyaparFlow has been run at least once.
    echo.
    pause
    exit /b 1
)

REM Create backup folder with timestamp
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "YY=%dt:~2,2%" & set "YYYY=%dt:~0,4%" & set "MM=%dt:~4,2%" & set "DD=%dt:~6,2%"
set "HH=%dt:~8,2%" & set "Min=%dt:~10,2%" & set "Sec=%dt:~12,2%"
set "timestamp=%YYYY%-%MM%-%DD%_%HH%-%Min%-%Sec%"

set "backupFolder=VyaparFlow_Backup_%timestamp%"
mkdir "%backupFolder%" 2>nul

echo 📦 Creating backup...
echo.

REM Copy database file
copy "vyapar-backend\vyapar.db" "%backupFolder%\vyapar.db" >nul
if errorlevel 1 (
    echo ❌ ERROR: Failed to backup database!
    pause
    exit /b 1
)

REM Create backup info file
echo VyaparFlow Data Backup > "%backupFolder%\backup-info.txt"
echo Created: %date% %time% >> "%backupFolder%\backup-info.txt"
echo Database Size: >> "%backupFolder%\backup-info.txt"
dir "vyapar-backend\vyapar.db" | find "vyapar.db" >> "%backupFolder%\backup-info.txt"

echo ✅ Backup created successfully!
echo.
echo 📁 Backup location: %backupFolder%
echo 💾 Database backed up: vyapar.db
echo.
echo ========================================
echo 💡 BACKUP TIPS:
echo ========================================
echo.
echo 1. Store backups in a safe location
echo 2. Create backups regularly (weekly/monthly)
echo 3. Test restore process occasionally
echo 4. Keep multiple backup copies
echo.
echo To restore: Copy vyapar.db back to vyapar-backend folder
echo.
pause