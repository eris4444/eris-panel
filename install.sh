#!/usr/bin/env bash
# Eris Panel — one-shot installer for Debian/Ubuntu servers.
# Installs system deps, downloads Xray-core, sets up the backend (systemd)
# and builds the frontend. Run as root from the repo root:
#   sudo bash install.sh
set -euo pipefail

INSTALL_DIR="/opt/eris-panel"
XRAY_VERSION="${XRAY_VERSION:-v25.6.8}"

if [ "$(id -u)" -ne 0 ]; then
    echo "این اسکریپت باید با دسترسی root اجرا شود (sudo bash install.sh)" >&2
    exit 1
fi

echo "==> نصب وابستگی‌های سیستم..."
apt-get update -y
apt-get install -y python3 python3-venv python3-pip curl unzip nodejs npm

echo "==> کپی پروژه به ${INSTALL_DIR}..."
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ "$SRC_DIR" != "$INSTALL_DIR" ]; then
    mkdir -p "$INSTALL_DIR"
    cp -r "$SRC_DIR"/. "$INSTALL_DIR"/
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

echo ""
echo "=========================================="
echo " نصب کامل شد."
echo " بک‌اند روی پورت 8000 در حال اجراست."
echo " فرانت‌اند build‌شده در: ${INSTALL_DIR}/frontend/dist"
echo " برای سرو فرانت‌اند از nginx استفاده کنید — نمونه در deploy/nginx.conf.example"
echo " کاربر پیش‌فرض: admin / admin — حتما پس از ورود عوض کنید."
echo " وضعیت سرویس: systemctl status eris-panel"
echo " لاگ زنده: journalctl -u eris-panel -f"
echo "=========================================="
