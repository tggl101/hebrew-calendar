#!/bin/sh
# Hebrew Calendar launcher for macOS and Linux (Debian, Fedora and others).
# Serves the calendar at http://hebrew-calendar.localhost:8766/ (if it is not
# already being served) and opens it in your browser.
# Run it with:  sh start-hebrew-calendar.sh
cd "$(dirname "$0")" || exit 1
URL=http://hebrew-calendar.localhost:8766/index.html

# start the local server only if nothing is answering on port 8766 yet
if ! python3 -c "import socket,sys; sys.exit(0 if socket.socket().connect_ex(('127.0.0.1',8766))==0 else 1)"; then
  nohup python3 -m http.server 8766 --bind 127.0.0.1 --directory . >/dev/null 2>&1 &
  sleep 1
fi

if [ "$(uname)" = Darwin ]; then
  open "$URL"
else
  xdg-open "$URL" >/dev/null 2>&1 &
fi
