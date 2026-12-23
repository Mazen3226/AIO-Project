@echo off
title SignSpeaker presentation
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" %*
