@echo off
title SPX FLOW Nexus Pilot Plant 622 Simulator (2D & 3D)
cd /d "%~dp0"
echo Starting SPX FLOW Nexus Pilot Plant 622 Simulator on http://127.0.0.1:8622 ...
start "" http://127.0.0.1:8622
node server.js
pause
