@echo off
setlocal
cd /d "%~dp0"
title MediLab X - POS-80 receipt printing
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js is required, as for the previous direct print patch.
 pause
 exit /b 1
)
echo Close MediLab X before installing. The current app.asar will be backed up.
node "%~dp0patch.js" fix %*
set "RC=%ERRORLEVEL%"
if "%RC%"=="0" echo Open the 10.4.28 update, select POS-80 and use Test Print once.
pause
exit /b %RC%
