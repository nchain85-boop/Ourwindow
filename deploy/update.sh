#!/usr/bin/env bash
# Pull the latest code, rebuild and restart OurWindow.  Usage: sudo ./deploy/update.sh
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run with sudo."; exit 1; }
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"
OWNER="$(stat -c %U .)"
sudo -u "$OWNER" git pull --ff-only
npm ci --no-audit --no-fund
npm run build
chmod -R a+rX "$APP_DIR"
systemctl restart ourwindow
sleep 2
curl -fsS "http://127.0.0.1:$(systemctl show ourwindow -p Environment --value | tr ' ' '\n' | sed -n 's/^PORT=//p')/api/health" && echo " — updated."
