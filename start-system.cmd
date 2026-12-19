@echo off
setlocal enabledelayedexpansion
title SignSpeaker - Starting System
echo ========================================================
echo   STA x AIO SignSpeaker - System Launcher
echo ========================================================
echo.

set "ROOT_DIR=%~dp0"
cd /d "%ROOT_DIR%"

echo [1/4] Launching MQTT Broker in new window...
start "SignSpeaker - MQTT Broker (Port 1883)" cmd /k "cd /d "%ROOT_DIR%mqtt" && call start-broker.cmd"

ping 127.0.0.1 -n 3 >nul

echo [2/4] Launching Node-RED Engine in new window...
start "SignSpeaker - Node-RED Engine (Port 1880)" cmd /k "node-red"

echo [3/4] Waiting for Node-RED and auto-deploying latest flows...
set "DEPLOYED=0"
for /L %%i in (1,1,15) do (
    if "!DEPLOYED!"=="0" (
        ping 127.0.0.1 -n 2 >nul
        node "%ROOT_DIR%node-red\build-flows.js" >nul 2>&1 && set "DEPLOYED=1"
    )
)
if "!DEPLOYED!"=="1" (
    echo   Flows deployed successfully!
) else (
    echo   Warning: Node-RED did not respond yet. Run "node node-red\build-flows.js" once it finishes starting.
)

echo [4/4] Opening SignSpeaker Cockpit in default browser...
start http://127.0.0.1:1880/glove/dashboard

echo.
echo ========================================================
echo   System launched successfully!
echo   Cockpit URL:  http://127.0.0.1:1880/glove
echo   Landing Page: http://127.0.0.1:1880/glove/landing
echo   MQTT Broker:  mqtt://127.0.0.1:1883
echo ========================================================
echo.
pause
