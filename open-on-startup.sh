#!/bin/sh
# Open the Hebrew Calendar each time you sign in, on macOS or Linux
# (Debian, Fedora: GNOME, KDE, Xfce and other desktops).
#   Turn on:   sh open-on-startup.sh on
#   Turn off:  sh open-on-startup.sh off
HERE="$(cd "$(dirname "$0")" && pwd)"
case "$1" in on|off) ;; *) echo "Usage: sh open-on-startup.sh on   (or: off)"; exit 1 ;; esac

if [ "$(uname)" = Darwin ]; then
  F="$HOME/Library/LaunchAgents/local.hebrew-calendar.plist"
  if [ "$1" = off ]; then
    launchctl unload "$F" 2>/dev/null; rm -f "$F"
    echo "Hebrew Calendar will no longer open when you sign in."; exit 0
  fi
  mkdir -p "$HOME/Library/LaunchAgents"
  cat > "$F" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>local.hebrew-calendar</string>
  <key>ProgramArguments</key><array><string>/bin/sh</string><string>$HERE/start-hebrew-calendar.sh</string></array>
  <key>RunAtLoad</key><true/>
  <key>AbandonProcessGroup</key><true/>
</dict></plist>
EOF
else
  F="$HOME/.config/autostart/hebrew-calendar.desktop"
  if [ "$1" = off ]; then
    rm -f "$F"
    echo "Hebrew Calendar will no longer open when you sign in."; exit 0
  fi
  mkdir -p "$HOME/.config/autostart"
  cat > "$F" <<EOF
[Desktop Entry]
Type=Application
Name=Hebrew Calendar
Comment=Hebrew dates, festivals and candle-lighting times
Exec=/bin/sh "$HERE/start-hebrew-calendar.sh"
Icon=$HERE/icons/icon-192.png
X-GNOME-Autostart-enabled=true
EOF
fi
echo "Hebrew Calendar will open each time you sign in. To stop: sh open-on-startup.sh off"
