@echo off
cd /d "%~dp0"
node "%~dp0patch.js" check %*
pause
