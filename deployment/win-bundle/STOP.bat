@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo توقف برنامه و پایگاه‌داده...
taskkill /IM Hesabdar.Api.Host.exe /F >nul 2>&1
pgsql\bin\pg_ctl.exe -D "%~dp0data" -m fast stop >nul 2>&1
echo توقف انجام شد.
pause
