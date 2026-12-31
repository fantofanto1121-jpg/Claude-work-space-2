@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nonode
node tools\start.js
if errorlevel 1 pause
exit /b

:nonode
echo Node.js is required. Install it from the page that opens, then run this file again.
start "" https://nodejs.org/
pause
