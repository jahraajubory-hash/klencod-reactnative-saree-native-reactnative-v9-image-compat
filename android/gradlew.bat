@echo off
where gradle >nul 2>nul
if %ERRORLEVEL% EQU 0 (gradle -p "%~dp0" %*) else (echo Gradle wrapper JAR missing. & exit /b 1)
