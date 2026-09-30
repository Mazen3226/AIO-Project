@echo off
rem Starts the SignSpeaker MQTT broker. Keep this window open.
if exist "C:\Program Files\mosquitto\mosquitto.exe" (
    echo Starting Mosquitto MQTT broker on port 1883...
    "C:\Program Files\mosquitto\mosquitto.exe" -c "%~dp0mosquitto.conf" -v
) else (
    echo Mosquitto not found at C:\Program Files\mosquitto\mosquitto.exe.
    echo Starting Node.js Aedes MQTT broker on 0.0.0.0:1883...
    npx aedes-cli start --host 0.0.0.0 --port 1883 --credentials "%~dp0credentials.json" -v
)
