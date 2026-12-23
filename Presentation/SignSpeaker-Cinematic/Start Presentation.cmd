@echo off
title SignSpeaker presentation server
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" %*
