@echo off
rem Serves the Hebrew Calendar at http://hebrew-calendar.localhost:8766/ so the browser can install it as an app.
rem After installing once, the app works offline and this window is no longer needed.
start "" http://hebrew-calendar.localhost:8766/index.html
python -m http.server 8766 --bind 127.0.0.1 --directory "%~dp0."
