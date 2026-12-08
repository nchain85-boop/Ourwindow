#!/usr/bin/env bash
# One-time OurWindow setup on a fresh Ubuntu/Debian VPS.
# Run from inside your checkout of the repo:
#   sudo DOMAIN=ourwindow.example.com ./deploy/install.sh
# Installs Node.js 22 + Caddy (automatic HTTPS), builds the app, and runs the
# app + PIN sync server as a systemd service behind Caddy.
set -euo pipefail

DOMAIN="${DOMAIN:-}"
PORT="${PORT:-8787}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA_DIR="/var/lib/ourwindow"
SERVICE_USER="ourwindow"

[[ $EUID -eq 0 ]] || { echo "Run with sudo."; exit 1; }
[[ -n "$DOMAIN" ]] || { echo "Set DOMAIN, e.g. sudo DOMAIN=ourwindow.example.com $0"; exit 1; }
command -v apt-get >/dev/null || { echo "This script supports Ubuntu/Debian only."; exit 1; }

echo "==> Installing base packages"
apt-get update -y
apt-get install -y curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https git

NODE_MAJOR="$(node -v 2>/dev/null | sed -E 's/^v([0-9]+).*/\1/' || echo 0)"
if [[ "${NODE_MAJOR:-0}" -lt 20 ]]; then
  echo "==> Installing Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if ! command -v caddy >/dev/null; then
  echo "==> Installing Caddy"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

echo "==> Creating service user and data directory"
id -u "$SERVICE_USER" >/dev/null 2>&1 || useradd --system --home "$DATA_DIR" --shell /usr/sbin/nologin "$SERVICE_USER"
mkdir -p "$DATA_DIR"
chown "$SERVICE_USER:$SERVICE_USER" "$DATA_DIR"
chmod 750 "$DATA_DIR"

echo "==> Building the app"
cd "$APP_DIR"
npm ci --no-audit --no-fund
npm run build
chmod -R a+rX "$APP_DIR"
if ! sudo -u "$SERVICE_USER" test -r "$APP_DIR/dist/index.html"; then
  echo "The '$SERVICE_USER' user can't read $APP_DIR (home folders are often private)."
  echo "Clone the repo to /opt/ourwindow instead and re-run this script from there."
  exit 1
fi

echo "==> Writing systemd service"
cat > /etc/systemd/system/ourwindow.service <<UNIT
[Unit]
Description=OurWindow app + PIN sync server
After=network-online.target
Wants=network-online.target

[Service]
User=$SERVICE_USER
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
Environment=PORT=$PORT
Environment=DATA_DIR=$DATA_DIR
Environment=ALLOW_ORIGIN=https://$DOMAIN
ExecStart=$(command -v node) $APP_DIR/server/sync-server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
ReadWritePaths=$DATA_DIR
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT

echo "==> Writing Caddy config for $DOMAIN"
[[ -f /etc/caddy/Caddyfile && ! -f /etc/caddy/Caddyfile.before-ourwindow ]] && cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.before-ourwindow
cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
	encode zstd gzip
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options nosniff
		Referrer-Policy no-referrer
	}
	reverse_proxy 127.0.0.1:$PORT
}
CADDY

systemctl daemon-reload
systemctl enable --now ourwindow
systemctl restart ourwindow
systemctl enable caddy
systemctl reload caddy || systemctl restart caddy

echo "==> Checking health"
sleep 2
curl -fsS "http://127.0.0.1:$PORT/api/health" && echo
echo
echo "Done! Open https://$DOMAIN on both phones (HTTPS can take a minute on first visit)."
echo "Room data lives in $DATA_DIR/rooms.json. To update later: sudo ./deploy/update.sh"
