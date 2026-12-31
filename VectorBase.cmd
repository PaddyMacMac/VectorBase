@echo off
setlocal
set "PSModulePath="
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\VectorBase.ps1" %*
if errorlevel 1 (
    echo VectorBase could not complete the request. See README.md.
    if "%~1"=="" pause
    exit /b 1
)
exit /b 0
