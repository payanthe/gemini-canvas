@echo off
title اجراکننده کد React - Gemini Canvas
chcp 65001 >nul

echo.
echo  ╔══════════════════════════════════════╗
echo  ║   اجراکننده کد React - Gemini Canvas  ║
echo  ╚══════════════════════════════════════╝
echo.

:: پیدا کردن پورت خالی از 3000 به بالا
set PORT=3000
:find_port
netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
    set /a PORT+=1
    goto find_port
)

echo  پورت آزاد پیدا شد: %PORT%
echo  آدرس: http://127.0.0.1:%PORT%
echo.
echo  در حال راه‌اندازی سرور...
echo  برای خاموش کردن، این پنجره را ببندید.
echo.

:: باز کردن مرورگر بعد از 3 ثانیه
start "" /b cmd /c "timeout /t 3 /nobreak >nul && start http://127.0.0.1:%PORT%"

:: اجرای سرور (با بستن پنجره، node هم kill می‌شه)
node server.mjs --port %PORT%

echo.
echo  سرور متوقف شد.
pause
