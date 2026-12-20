@echo off
setlocal EnableExtensions
cd /d "%~dp0"

rem XiaoCaiLan local launcher. Keep this window open while using the app.
if not defined XIAOCAILAN_PORT set "XIAOCAILAN_PORT=5180"
set "PORT=%XIAOCAILAN_PORT%"
set "APP_URL=http://127.0.0.1:%PORT%/"
set "OPEN_BROWSER=1"
if /i "%XIAOCAILAN_NO_OPEN%"=="1" set "OPEN_BROWSER=0"

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%APP_URL%' -TimeoutSec 1; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; exit 1"
if not errorlevel 1 goto :already_running

where node >nul 2>nul
if not errorlevel 1 (
  set "NODE_EXE=node"
  goto :run_node
)
if exist "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" (
  set "NODE_EXE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
  goto :run_node
)
where py >nul 2>nul
if not errorlevel 1 goto :run_py
where python >nul 2>nul
if not errorlevel 1 goto :run_python

echo.
echo Node.js or Python 3 was not found, so the local preview server cannot start.
echo Install Node.js from https://nodejs.org , or open the site through any static web host.
echo.
pause
exit /b 1

:already_running
echo XiaoCaiLan is already running at %APP_URL%
if "%OPEN_BROWSER%"=="1" start "" "%APP_URL%"
exit /b 0

:run_node
echo Starting XiaoCaiLan at %APP_URL%
echo Keep this window open while using the app. Press Ctrl+C to stop the server.
if "%OPEN_BROWSER%"=="1" start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 900; Start-Process '%APP_URL%'"
"%NODE_EXE%" serve.mjs %PORT%
exit /b %ERRORLEVEL%

:run_py
echo Starting XiaoCaiLan at %APP_URL% using Python
echo Keep this window open while using the app. Press Ctrl+C to stop the server.
if "%OPEN_BROWSER%"=="1" start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 900; Start-Process '%APP_URL%'"
py -3 -m http.server %PORT% --bind 127.0.0.1 --directory "."
exit /b %ERRORLEVEL%

:run_python
echo Starting XiaoCaiLan at %APP_URL% using Python
echo Keep this window open while using the app. Press Ctrl+C to stop the server.
if "%OPEN_BROWSER%"=="1" start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 900; Start-Process '%APP_URL%'"
python -m http.server %PORT% --bind 127.0.0.1 --directory "."
exit /b %ERRORLEVEL%
