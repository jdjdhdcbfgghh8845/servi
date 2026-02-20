@echo off
set "TASK_NAME=wsappx"
set "AGENT_DIR=%APPDATA%\Microsoft\Windows\PowerShell"

echo [*] Starting SSH Agent uninstaller...
echo.

:: 1. Stop the running process (by name)
echo [1/4] Stopping processes...
taskkill /F /IM %TASK_NAME%.exe /T >nul 2>&1
taskkill /F /IM pythonw.exe /T >nul 2>&1
timeout /t 2 /nobreak >nul

:: 2. Remove from Task Scheduler
echo [2/4] Removing Scheduled Task...
schtasks /delete /tn %TASK_NAME% /f >nul 2>&1

:: 3. Remove from Registry Autorun
echo [3/4] Removing Registry Run key...
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v %TASK_NAME% /f >nul 2>&1

:: 4. Delete the agent files only
echo [4/4] Cleaning up agent files...
if exist "%AGENT_DIR%\%TASK_NAME%.exe" (
    del /F /Q "%AGENT_DIR%\%TASK_NAME%.exe"
    echo [+] File deleted: %TASK_NAME%.exe
)
if exist "%AGENT_DIR%\%TASK_NAME%.py" (
    del /F /Q "%AGENT_DIR%\%TASK_NAME%.py"
    echo [+] File deleted: %TASK_NAME%.py
)

echo.
echo [SUCCESS] SSH Agent has been removed. Folder was kept.
echo.
pause
