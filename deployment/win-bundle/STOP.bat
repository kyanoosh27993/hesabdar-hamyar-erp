@echo off
setlocal
cd /d "%~dp0"

:: Hesabdar Hamyar ERP - stop app + database (ASCII-only batch file)

echo Stopping Hesabdar ERP application ...
taskkill /IM Hesabdar.Api.Host.exe /F >nul 2>&1

echo Stopping portable PostgreSQL ...
pgsql\bin\pg_ctl.exe -D "%~dp0data" -m fast stop >nul 2>&1

echo Done. Your data is safe in the "data" folder.
echo Start again with START.bat.
pause
