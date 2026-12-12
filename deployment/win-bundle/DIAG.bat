@echo off
setlocal
cd /d "%~dp0"

:: ============================================================
::  Hesabdar Hamyar ERP - diagnostic helper (v0.6.4)
::  Run this when START.bat seems stuck or fails. Every step is
::  shown visibly, one pause at a time. When asking for help,
::  send a screenshot of this whole window.
::  IMPORTANT: keep this file PURE ASCII with CRLF line endings.
::  v0.6.4: missing psql.exe/createdb.exe is NOT fatal anymore -
::  the app creates the database itself on first start.
:: ============================================================

set PGBIN=%~dp0pgsql\bin
set PGDATA=%~dp0data
set PGPORT=5433

echo ============================================================
echo  Hesabdar Hamyar ERP - DIAGNOSTIC (v0.6.4)
echo  This tool shows every step visibly. Read each result, then
echo  press a key to go to the next step.
echo ============================================================
echo.

echo [1] Required files:
if exist "Hesabdar.Api.Host.exe" (echo     OK        Hesabdar.Api.Host.exe) else (echo     MISSING   Hesabdar.Api.Host.exe - bundle incomplete)
if exist "%PGBIN%\pg_ctl.exe" (echo     OK        pgsql\bin\pg_ctl.exe) else (echo     MISSING   pgsql\bin\pg_ctl.exe - FATAL, bundle incomplete)
if exist "%PGBIN%\initdb.exe" (echo     OK        pgsql\bin\initdb.exe) else (echo     MISSING   pgsql\bin\initdb.exe - needed only on first run)
if exist "%PGBIN%\pg_isready.exe" (echo     OK        pgsql\bin\pg_isready.exe) else (echo     MISSING   pgsql\bin\pg_isready.exe - needed by START.bat step 2)
if exist "%PGBIN%\libpq.dll" (echo     OK        pgsql\bin\libpq.dll) else (echo     MISSING   pgsql\bin\libpq.dll - psql.exe would show a hidden error dialog)
if exist "%PGBIN%\psql.exe" (echo     OK        pgsql\bin\psql.exe) else (echo     MISSING   pgsql\bin\psql.exe - NOT fatal since v0.6.4)
if exist "%PGBIN%\createdb.exe" (echo     OK        pgsql\bin\createdb.exe) else (echo     MISSING   pgsql\bin\createdb.exe - NOT fatal since v0.6.4)
if exist "%PGDATA%\PG_VERSION" (echo     OK        data\PG_VERSION - database folder exists) else (echo     NOT YET   data\ not initialized - START.bat step 1 does this)
echo.
pause

echo [2] Is PostgreSQL running on port %PGPORT%?
if exist "%PGBIN%\pg_isready.exe" (
    "%PGBIN%\pg_isready.exe" -h 127.0.0.1 -p %PGPORT%
    echo     exit code %errorlevel%
) else (
    echo     SKIPPED - pg_isready.exe not present.
)
echo.
pause

echo [3] Database connection test:
if exist "%PGBIN%\psql.exe" (
    "%PGBIN%\psql.exe" -w -U hesabdar -h 127.0.0.1 -p %PGPORT% -d postgres -c "SELECT current_user;"
    echo     exit code %errorlevel%
    echo     If you saw an error or a password question here, that was the problem.
) else (
    echo     SKIPPED - psql.exe not present. NOT fatal since v0.6.4:
    echo     the app creates the database itself on first start.
)
echo.
pause

echo [4] Does the database "hesabdar" exist? (one row = yes, no rows = no)
if exist "%PGBIN%\psql.exe" (
    "%PGBIN%\psql.exe" -w -U hesabdar -h 127.0.0.1 -p %PGPORT% -d postgres -tAc "SELECT datname FROM pg_database WHERE datname='hesabdar'"
    echo     exit code %errorlevel%
) else (
    echo     SKIPPED - psql.exe not present. The app creates the
    echo     database on first start, so "no" is fine too.
)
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
echo  - [1] MISSING pg_ctl.exe or Hesabdar.Api.Host.exe = bundle
echo    incomplete - download the FULL offline bundle
echo    "hesabdar-win-bundle-vX.Y.Z.zip" from GitHub Releases
echo  - MISSING psql.exe/createdb.exe = OK since v0.6.4, the app
echo    creates the database itself on first start
echo  - [2] or [3] failing = PostgreSQL problem - see logs\pg.log
echo  - START.bat frozen with no message = press Enter once in its
echo    window (clicking inside a console window pauses it)
echo  Please send a screenshot of this whole window.
echo ============================================================
pause
