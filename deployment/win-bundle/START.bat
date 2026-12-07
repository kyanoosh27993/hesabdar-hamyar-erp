@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
cd /d "%~dp0"

:: ============================================================
::  حسابدار همیار ERP — اجرای نسخه نصب‌شده ویندوز (کاملاً آفلاین)
::  PostgreSQL پرتابل در پوشه pgsql؛ داده در پوشه data؛ کلیدها در config
:: ============================================================

set PGBIN=%~dp0pgsql\bin
set PGDATA=%~dp0data
set PGPORT=5433

if not exist logs mkdir logs
if not exist config mkdir config

if not exist "%PGDATA%\PG_VERSION" (
    echo [۱/۴] اولین اجرا — مقداردهی پایگاه‌داده محلی...
    echo. | "%PGBIN%\initdb.exe" -U hesabdar -A trust -E UTF8 --pgdata="%PGDATA%" --locale=C > logs\initdb.log 2>&1
)

echo [۲/۴] شروع PostgreSQL روی درگاه %PGPORT%...
"%PGBIN%\pg_ctl.exe" -D "%PGDATA%" -o "-p %PGPORT%" -l "%~dp0logs\pg.log" start >nul 2>&1

:: ساخت پایگاه‌داده hesabdar (فقط بار اول)
"%PGBIN%\psql.exe" -U hesabdar -h 127.0.0.1 -p %PGPORT% -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='hesabdar'" 2>nul | findstr 1 >nul
if errorlevel 1 "%PGBIN%\createdb.exe" -U hesabdar -h 127.0.0.1 -p %PGPORT% hesabdar >nul 2>&1

:: کلیدهای این نصب — بار اول تولید و در config ذخیره می‌شوند (هیچ Secretی در سورس نیست — SECURITY ۷.۲)
if not exist "config\signing-key.txt" powershell -NoProfile -Command "[guid]::NewGuid().ToString('N')+'-'+[guid]::NewGuid().ToString('N')" > "config\signing-key.txt"
if not exist "config\audit-key.txt" powershell -NoProfile -Command "[guid]::NewGuid().ToString('N')+'-'+[guid]::NewGuid().ToString('N')" > "config\audit-key.txt"
if not exist "config\license-key.txt" powershell -NoProfile -Command "[guid]::NewGuid().ToString('N')+'-'+[guid]::NewGuid().ToString('N')" > "config\license-key.txt"
if not exist "config\bootstrap-password.txt" powershell -NoProfile -Command "[guid]::NewGuid().ToString()" > "config\bootstrap-password.txt"
set /p HESABDAR_JWT_SIGNING_KEY=<"config\signing-key.txt"
set /p HESABDAR_AUDIT_HMAC_KEY=<"config\audit-key.txt"
set /p HESABDAR_LICENSE_HMAC_KEY=<"config\license-key.txt"
set /p HESABDAR_BOOTSTRAP_PASSWORD=<"config\bootstrap-password.txt"

set HESABDAR_DB=Host=127.0.0.1;Port=%PGPORT%;Database=hesabdar;Username=hesabdar;Password=hesabdar
set HESABDAR_MIGRATE_ON_START=1
set ASPNETCORE_URLS=http://localhost:5000

echo ============================================================
echo   حسابدار همیار ERP — نسخه 0.6.0 (نصب محلی — کاملاً آفلاین)
echo.
echo   آدرس برنامه:        http://localhost:5000
echo   نام کاربری اولیه:   creator
echo   رمز اولیه:          !HESABDAR_BOOTSTRAP_PASSWORD!
echo   (رمز در فایل config\bootstrap-password.txt ذخیره شده است)
echo.
echo   برای بستن برنامه: این پنجره را ببندید، سپس STOP.bat را اجرا کنید
echo ============================================================
start "" http://localhost:5000
Hesabdar.Api.Host.exe
