@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ======================================================
echo   BAO VE THUC VAT MINH KHAI — KHOI DONG WEBSITE
echo ======================================================
if not exist "node_modules" (
  echo Dang cai dat thu vien lan dau...
  call npm.cmd install
)
if not exist "public\vendor\lucide.min.js" (
  call npm.cmd run build
)
echo Mo trinh duyet tai: http://localhost:3000
echo Trang quan tri:     http://localhost:3000/admin
echo Nhan Ctrl+C de dung server.
echo.
call npm.cmd start
pause
