@echo off
chcp 65001 >nul
cd /d "%~dp0"
if "%~1"=="" (
  echo Keo tha file sao luu vao restore-db.bat hoac chay:
  echo   restore-db.bat backups\ten-file.sqlite
  pause
  exit /b 1
)
call npm.cmd run db:restore -- "%~1"
pause
