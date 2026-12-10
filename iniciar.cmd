@echo off
title themex
cd /d "%~dp0"
if not exist node_modules call npm install
start "" http://127.0.0.1:8795
npm run dev
