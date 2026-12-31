@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js が必要です。開いたページから入れて、もう一度実行してください。
  start "" https://nodejs.org/
  pause
  exit /b 1
)
if not exist node_modules\electron\path.txt (
  echo 初回の準備をしています。数分かかります。
  call npm install && node node_modules\electron\install.js
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
call npm start
if errorlevel 1 pause
