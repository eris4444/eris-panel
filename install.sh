#!/usr/bin/env bash
# Eris Panel — one-command installer for Debian/Ubuntu servers.
#
#   bash <(curl -fsSL https://raw.githubusercontent.com/eris4444/eris-panel/main/install.sh)
#
# Clones the repo, installs system deps, downloads Xray-core, sets up the
# backend as a systemd service, builds the frontend, and configures nginx
# to serve the panel on port 8080. Must be run as root.
set -euo pipefail

REPO_URL="https://github.com/eris4444/eris-panel.git"
INSTALL_DIR="/opt/eris-panel"
XRAY_VERSION="${XRAY_VERSION:-v25.6.8}"
PANEL_PORT="${PANEL_PORT:-8080}"

if [ "$(id -u)" -ne 0 ]; then
    echo "این اسکریپت باید با دسترسی root اجرا شود، مثلا:" >&2
    echo "  sudo bash <(curl -fsSL https://raw.githubusercontent.com/eris4444/eris-panel/main/install.sh)" >&2
    exit 1
fi

echo "==> نصب وابستگی‌های سیستم..."
apt-get update -y
apt-get install -y python3 python3-venv python3-pip curl unzip git nginx nodejs npm

echo "==> دریافت پروژه در ${INSTALL_DIR}..."
if [ -d "$INSTALL_DIR/.git" ]; then
    git -C "$INSTALL_DIR" pull --ff-only
elif [ -f "$(dirname "${BASH_SOURCE[0]}")/backend/requirements.txt" ] 2>/dev/null; then
    # running from an already-cloned checkout (e.g. `sudo bash install.sh` inside the repo)
    SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    mkdir -p "$INSTALL_DIR"
    cp -r "$SRC_DIR"/. "$INSTALL_DIR"/
else
    git clone --depth 1 "$REPO_URL" "$INSTALL_DIR"
fi
cd "$INSTALL_DIR"

echo "==> دانلود Xray-core (${XRAY_VERSION})..."
ARCH="$(uname -m)"
case "$ARCH" in
    x86_64) XRAY_ASSET="Xray-linux-64.zip" ;;
    aarch64|arm64) XRAY_ASSET="Xray-linux-arm64-v8a.zip" ;;
    *) echo "معماری پشتیبانی‌نشده: $ARCH" >&2; exit 1 ;;
esac
mkdir -p xray
curl -fsSL -o /tmp/xray.zip \
    "https://github.com/XTLS/Xray-core/releases/download/${XRAY_VERSION}/${XRAY_ASSET}"
unzip -o /tmp/xray.zip -d xray >/dev/null
chmod +x xray/xray
rm -f /tmp/xray.zip

echo "==> ساخت venv و نصب پکیج‌های پایتون..."
cd "$INSTALL_DIR/backend"
python3 -m venv .venv
./.venv/bin/pip install -q --upgrade pip
./.venv/bin/pip install -q -r requirements.txt

echo "==> ساخت فرانت‌اند (npm build)..."
cd "$INSTALL_DIR/frontend"
npm install --silent
npm run build --silent

echo "==> نصب سرویس systemd..."
cp "$INSTALL_DIR/deploy/eris-panel.service" /etc/systemd/system/eris-panel.service
systemctl daemon-reload
systemctl enable eris-panel
systemctl restart eris-panel

echo "==> پیکربندی nginx روی پورت ${PANEL_PORT}..."
sed "s#/opt/eris-panel/frontend/dist#${INSTALL_DIR}/frontend/dist#; s#listen 8080;#listen ${PANEL_PORT};#; s#server_name panel.example.com;#server_name _;#" \
    "$INSTALL_DIR/deploy/nginx.conf.example" > /etc/nginx/sites-available/eris-panel.conf
ln -sf /etc/nginx/sites-available/eris-panel.conf /etc/nginx/sites-enabled/eris-panel.conf
nginx -t
systemctl enable nginx
systemctl restart nginx

SERVER_IP="$(curl -fsSL -4 --max-time 3 ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')"

echo ""
echo "=========================================="
echo " نصب کامل شد."
echo " پنل: http://${SERVER_IP}:${PANEL_PORT}"
echo " کاربر پیش‌فرض: admin / admin — حتما پس از ورود عوض کنید."
echo " وضعیت سرویس بک‌اند: systemctl status eris-panel"
echo " لاگ زنده: journalctl -u eris-panel -f"
echo " برای تنظیم دامنه‌ی واقعی (لینک‌های اشتراک): در سرویس eris-panel"
echo " متغیر ERIS_DOMAIN را ست کنید (/etc/systemd/system/eris-panel.service)"
echo " و systemctl daemon-reload && systemctl restart eris-panel بزنید."
echo "=========================================="
