@echo off
chcp 65001 >nul
title Mediamatik-Kurzquiz
cd /d "%~dp0"

rem ---- 1. Ist PHP installiert? ----
where php >nul 2>nul
if errorlevel 1 (
    echo PHP fehlt noch. Es wird jetzt installiert ...
    winget install -e --id PHP.PHP.8.3 --accept-source-agreements --accept-package-agreements
    echo.
    echo Fertig. Dieses Fenster schliessen und start.bat nochmals doppelklicken.
    pause
    exit /b
)

rem ---- 2. SQLite fuer PHP einschalten (auch ohne php.ini) ----
for /f "delims=" %%d in ('php -n -r "echo dirname(realpath(PHP_BINARY));"') do set "PHPDIR=%%d"
set PHPOPT=-d extension_dir="%PHPDIR%\ext" -d extension=pdo_sqlite -d extension=mbstring -d display_startup_errors=0

rem ---- 3. Datenbank erstellen (nur beim ersten Start oder wenn schema.sql neu ist) ----
php %PHPOPT% datenbank-erstellen.php --wenn-noetig

rem ---- 4. Browser oeffnen und Server starten ----
echo.
echo Quiz laeuft auf http://localhost:8000
echo Zum Beenden dieses Fenster schliessen oder Ctrl + C druecken.
echo.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8000"
php %PHPOPT% -S localhost:8000
pause
