@echo off
title SignSpeaker - Starting System
echo ========================================================
echo   STA x AIO SignSpeaker - System Launcher
echo ========================================================
echo.

set "ROOT_DIR=%~dp0"
cd /d "%ROOT_DIR%"

echo [1/3] Launching MQTT Broker in new window...
start "SignSpeaker - MQTT Broker (Port 1883)" cmd /k "cd /d "%ROOT_DIR%mqtt" && call start-broker.cmd"

ping 127.0.0.1 -n 3 >nul

echo [2/3] Launching Node-RED Engine in new window...
start "SignSpeaker - Node-RED Engine (Port 1880)" cmd /k "node-red"

ping 127.0.0.1 -n 4 >nul

echo [3/3] Opening SignSpeaker Cockpit in default browser...
start http://127.0.0.1:1880/glove

echo.
echo ========================================================
echo   System launched successfully!
echo   Cockpit URL:  http://127.0.0.1:1880/glove
echo   Landing Page: http://127.0.0.1:1880/glove/landing
echo   MQTT Broker:  mqtt://127.0.0.1:1883
echo ========================================================
echo.
pause
