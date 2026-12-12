@echo off
setlocal
cd /d "%~dp0"

:: ============================================================
::  Hesabdar Hamyar ERP - diagnostic helper (v0.6.3)
::  Run this when START.bat seems stuck or fails. Every step is
::  shown visibly, one pause at a time. When asking for help,
::  send a screenshot of this whole window.
::  IMPORTANT: keep this file PURE ASCII with CRLF line endings.
:: ============================================================

set PGBIN=%~dp0pgsql\bin
set PGDATA=%~dp0data
set PGPORT=5433

echo ============================================================
echo  Hesabdar Hamyar ERP - DIAGNOSTIC (v0.6.3)
echo  This tool shows every step visibly. Read each result, then
echo  press a key to go to the next step.
echo ============================================================
echo.

echo [1] Required files:
if exist "Hesabdar.Api.Host.exe" (echo     OK        Hesabdar.Api.Host.exe) else (echo     MISSING   Hesabdar.Api.Host.exe - bundle incomplete)
if exist "%PGBIN%\pg_ctl.exe" (echo     OK        pgsql\bin\pg_ctl.exe) else (echo     MISSING   pgsql\bin\pg_ctl.exe)
if exist "%PGBIN%\psql.exe" (echo     OK        pgsql\bin\psql.exe) else (echo     MISSING   pgsql\bin\psql.exe - START.bat stops here)
if exist "%PGBIN%\createdb.exe" (echo     OK        pgsql\bin\createdb.exe) else (echo     MISSING   pgsql\bin\createdb.exe)
if exist "%PGBIN%\libpq.dll" (echo     OK        pgsql\bin\libpq.dll) else (echo     MISSING   pgsql\bin\libpq.dll - psql.exe would show a hidden error dialog)
if exist "%PGDATA%\PG_VERSION" (echo     OK        data\PG_VERSION - database folder exists) else (echo     NOT YET   data\ not initialized - START.bat step 1 does this)
echo.
pause

echo [2] Is PostgreSQL running on port %PGPORT%?
"%PGBIN%\pg_isready.exe" -h 127.0.0.1 -p %PGPORT%
echo     exit code %errorlevel%
echo.
pause

echo [3] Database connection test (this is where START.bat can silently stop):
"%PGBIN%\psql.exe" -w -U hesabdar -h 127.0.0.1 -p %PGPORT% -d postgres -c "SELECT current_user;"
echo     exit code %errorlevel%
echo     If you saw an error or a password question here, that was the problem.
echo.
pause

echo [4] Does the database "hesabdar" exist? (one row = yes, no rows = no)
"%PGBIN%\psql.exe" -w -U hesabdar -h 127.0.0.1 -p %PGPORT% -d postgres -tAc "SELECT datname FROM pg_database WHERE datname='hesabdar'"
echo     exit code %errorlevel%
echo.
pause

echo [5] Keys in config\:
if exist "config\signing-key.txt" (echo     OK        config\signing-key.txt) else (echo     NOT YET   config\signing-key.txt - created on first run)
if exist "config\bootstrap-password.txt" (echo     OK        config\bootstrap-password.txt) else (echo     NOT YET   config\bootstrap-password.txt - created on first run)
echo.
pause

echo [6] Is the app port 5000 answering?
powershell -NoProfile -Command "try{$c=New-Object Net.Sockets.TcpClient('127.0.0.1',5000);$c.Close();Write-Host '     YES - port 5000 answers (app is running)'}catch{Write-Host '     NO - nothing listens on port 5000 yet'}"
echo.
echo ============================================================
echo  DIAGNOSTIC FINISHED - how to read it:
echo  - [1] MISSING items = bundle incomplete - re-extract the ZIP
echo  - [2] or [3] failing = PostgreSQL problem - see logs\pg.log
echo  - [4] no rows = database hesabdar not created yet - normal if
echo    START.bat stopped before finishing its step 2/3
echo  - START.bat frozen with no message = press Enter once in its
echo    window (clicking inside a console window pauses it)
echo  Please send a screenshot of this whole window.
echo ============================================================
pause
