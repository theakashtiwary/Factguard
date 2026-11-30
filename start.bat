@echo off
REM Starts the FactGuard backend and frontend dev servers in two separate windows.
start "FactGuard server" cmd /k "cd /d %~dp0server && npm run dev"
start "FactGuard client" cmd /k "cd /d %~dp0client && npm run dev"
