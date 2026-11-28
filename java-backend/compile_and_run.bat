@echo off
title Student Information System - Java Backend Server
echo ==================================================================
echo    Compiling and Launching Student Information Java Server...
echo ==================================================================

if not exist "bin" mkdir bin

echo [1/2] Compiling Java source files...
javac -d bin -sourcepath src src/models/*.java src/data/*.java src/controllers/*.java src/Main.java

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Java compilation failed. Please ensure JDK 8+ is installed and 'javac' is in your PATH.
    pause
    exit /b %ERRORLEVEL%
)

echo [2/2] Starting Java Server on http://localhost:8080 ...
echo.
java -cp bin Main
pause
