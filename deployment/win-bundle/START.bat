@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

:: ============================================================
::  Hesabdar Hamyar ERP - local offline Windows launcher (v0.6.4)
::  Portable PostgreSQL in pgsql\ ; database in data\ ; keys in config\
::  IMPORTANT: keep this file PURE ASCII with CRLF line endings.
::  Persian text or a codepage-switch line inside a .bat corrupts cmd parsing
::  (that was the root cause of the v0.6.0 startup failure).
::  v0.6.4: psql.exe/createdb.exe are OPTIONAL now - if they are missing
::  the app creates database hesabdar itself on first start
::  (report: a user bundle shipped without psql.exe/createdb.exe and
::  START.bat froze silently at step 1/3 because the error was hidden
::  by 2>nul). Persian instructions: see README-*.md in this folder.
:: ============================================================

set PGBIN=%~dp0pgsql\bin
set PGDATA=%~dp0data
set PGPORT=5433

if not exist "Hesabdar.Api.Host.exe" (
    echo ERROR: Hesabdar.Api.Host.exe not found next to START.bat.
    echo Extract the FULL bundle into one simple folder such as C:\HesabdarHamyar
    echo - no spaces or non-ASCII letters in the path, not on OneDrive/network drive.
    pause
    exit /b 1
)
if not exist "%PGBIN%\pg_ctl.exe" (
    echo ERROR: pgsql\bin\pg_ctl.exe not found next to START.bat - bundle incomplete.
    echo Download the full offline bundle from the project GitHub Releases page.
    pause
    exit /b 1
)

if not exist logs mkdir logs
if not exist config mkdir config

:: Is the app already running on port 5000? Then just open the browser.
powershell -NoProfile -Command "try{$c=New-Object Net.Sockets.TcpClient('127.0.0.1',5000);$c.Close();Set-Content -Path 'config\.port-ready.tmp' -Value 'True'}catch{Set-Content -Path 'config\.port-ready.tmp' -Value 'False'}"
set /p ALREADY_RUNNING=<"config\.port-ready.tmp"
del "config\.port-ready.tmp" >nul 2>&1
if "%ALREADY_RUNNING%"=="True" (
    echo Hesabdar ERP is already running on http://localhost:5000
    echo Opening the browser - to restart, first run STOP.bat.
    start "" http://localhost:5000
    pause
    exit /b 0
)

if not exist "%PGDATA%\PG_VERSION" (
    echo [1/4] First run - initializing local database, please wait ...
    "%PGBIN%\initdb.exe" -U hesabdar -A trust -E UTF8 --pgdata="%PGDATA%" --locale=C > logs\initdb.log 2>&1
    if not exist "%PGDATA%\PG_VERSION" (
        echo ERROR: database initialization failed - see logs\initdb.log
        pause
        exit /b 1
    )
)

echo [2/4] Starting PostgreSQL on port %PGPORT% ...
"%PGBIN%\pg_ctl.exe" -D "%PGDATA%" -o "-p %PGPORT%" -l "%~dp0logs\pg.log" start
if errorlevel 1 (
    "%PGBIN%\pg_isready.exe" -h 127.0.0.1 -p %PGPORT% >nul 2>&1
    if errorlevel 1 (
        echo ERROR: PostgreSQL did not start - see logs\pg.log
        pause
        exit /b 1
    )
    echo PostgreSQL is already running - reusing it.
)

echo [3/4] Preparing database hesabdar and this install's keys ...
:: v0.6.4: psql.exe/createdb.exe are OPTIONAL. The app creates the
:: database itself on first start (EnsureDatabaseAsync in the server).
:: If psql.exe exists we still use it - it makes first start a bit faster.
if exist "%PGBIN%\psql.exe" (
    echo   [3/4] step 1/3 - checking database hesabdar ...
    "%PGBIN%\psql.exe" -w -U hesabdar -h 127.0.0.1 -p %PGPORT% -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='hesabdar'" 2>nul | findstr "1" >nul
    if errorlevel 1 (
        echo   [3/4] step 2/3 - creating database hesabdar ...
        "%PGBIN%\createdb.exe" -w -U hesabdar -h 127.0.0.1 -p %PGPORT% hesabdar 2>nul
        if errorlevel 1 (
            echo   NOTE: psql could not create it - no problem,
            echo   the app creates the database itself on first start.
        )
    ) else (
        echo   [3/4] step 2/3 - database already exists - reusing it ...
    )
) else (
    echo   [3/4] psql.exe not found in pgsql\bin - NOT an error since v0.6.4:
    echo   the app creates database hesabdar itself on first start.
)
echo   [3/4] step 3/3 - writing this install's keys ...

:: Keys are generated on first run and kept in config\ (no secrets in source - SECURITY 7.2)
:: WriteAllText keeps the files BOM-free ASCII - "> file" in PowerShell would be UTF-16.
if not exist "config\signing-key.txt" powershell -NoProfile -Command "[IO.File]::WriteAllText('config\signing-key.txt', [guid]::NewGuid().ToString('N')+'-'+[guid]::NewGuid().ToString('N'))"
if not exist "config\audit-key.txt" powershell -NoProfile -Command "[IO.File]::WriteAllText('config\audit-key.txt', [guid]::NewGuid().ToString('N')+'-'+[guid]::NewGuid().ToString('N'))"
if not exist "config\license-key.txt" powershell -NoProfile -Command "[IO.File]::WriteAllText('config\license-key.txt', [guid]::NewGuid().ToString('N')+'-'+[guid]::NewGuid().ToString('N'))"
if not exist "config\bootstrap-password.txt" powershell -NoProfile -Command "[IO.File]::WriteAllText('config\bootstrap-password.txt', [guid]::NewGuid().ToString())"
set /p HESABDAR_JWT_SIGNING_KEY=<"config\signing-key.txt"
set /p HESABDAR_AUDIT_HMAC_KEY=<"config\audit-key.txt"
set /p HESABDAR_LICENSE_HMAC_KEY=<"config\license-key.txt"
set /p HESABDAR_BOOTSTRAP_PASSWORD=<"config\bootstrap-password.txt"

set HESABDAR_DB=Host=127.0.0.1;Port=%PGPORT%;Database=hesabdar;Username=hesabdar;Password=hesabdar
set HESABDAR_MIGRATE_ON_START=1
set ASPNETCORE_URLS=http://localhost:5000

echo [4/4] Starting Hesabdar ERP - it opens in its own window ...
start "Hesabdar ERP (running - do not close this window)" Hesabdar.Api.Host.exe

:: Wait until port 5000 answers (first run can take up to 4 minutes - migrations)
powershell -NoProfile -Command "$ok=$false;for($i=0;$i -lt 480;$i++){try{$c=New-Object Net.Sockets.TcpClient('127.0.0.1',5000);$c.Close();$ok=$true;break}catch{Start-Sleep -Milliseconds 500}};Set-Content -Path 'config\.port-ready.tmp' -Value ([string]$ok)"
set /p PORT_READY=<"config\.port-ready.tmp"
del "config\.port-ready.tmp" >nul 2>&1

echo ============================================================
echo   Hesabdar Hamyar ERP - local offline install
echo.
echo   App URL:          http://localhost:5000
echo   First username:   creator
echo   First password:   !HESABDAR_BOOTSTRAP_PASSWORD!
echo   (also saved in config\bootstrap-password.txt)
echo.
echo   Server window: "Hesabdar ERP (running...)" - do not close it.
echo   To stop app and database: run STOP.bat
echo ============================================================

if "%PORT_READY%"=="True" (
    echo Server is ready - opening browser ...
    start "" http://localhost:5000
) else (
    echo WARNING: server did not answer on port 5000 within 240 seconds.
    echo The server window keeps running - wait one more minute and refresh
    echo the browser at http://localhost:5000 . If it never opens, look at
    echo the server window and the logs folder, or run DIAG.bat.
)
echo.
echo You can minimize or close THIS window; the server keeps running.
echo To stop the program and the database, run STOP.bat.
echo TIP: never click inside a black console window to select text -
echo selection pauses the script until you press Enter.
pause
