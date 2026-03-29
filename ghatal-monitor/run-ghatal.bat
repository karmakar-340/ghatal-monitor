@echo off
cd /d "%~dp0ghatal-monitor"
echo.
echo  =========================================
echo   GHATAL MONITOR - Local Server
echo  =========================================
echo   Opening at http://localhost:8080
echo   Press Ctrl+C to stop the server
echo  =========================================
echo.
start http://localhost:8080
python -m http.server 8080
pause
