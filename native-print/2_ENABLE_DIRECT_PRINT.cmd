@echo off
setlocal
cd /d "%~dp0"
title MediLab X - Enable direct receipt printing
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js LTS is required, as for the previous MediLab repair.
 pause
 exit /b 1
)
echo Close MediLab X before proceeding. A verified app.asar backup will be made.
node "%~dp0patch.js" fix %*
set "RC=%ERRORLEVEL%"
if "%RC%"=="23" echo Right-click this file and select Run as administrator.
if "%RC%"=="0" echo Restart MediLab X, install 10.4.25, and choose the thermal printer in the receipt preview.
pause
exit /b %RC%
