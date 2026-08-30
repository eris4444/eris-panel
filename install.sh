#!/usr/bin/env bash
# Eris Panel — one-command installer for Debian/Ubuntu servers.
#
#   sudo bash <(curl -fsSL https://raw.githubusercontent.com/eris4444/eris-panel/main/install.sh)
#
# First run: asks for an admin username/password, a domain (optional) and
# how to set up TLS for the panel, then installs everything.
# Re-run later (or after a reboot): skips the prompts and just updates the
# code + restarts services, since /etc/eris-panel.env already exists.
set -euo pipefail

REPO_URL="https://github.com/eris4444/eris-panel.git"
INSTALL_DIR="/opt/eris-panel"
ENV_FILE="/etc/eris-panel.env"
XRAY_VERSION="${XRAY_VERSION:-v25.6.8}"
PANEL_PORT="${PANEL_PORT:-8080}"

if [ "$(id -u)" -ne 0 ]; then
    echo "این اسکریپت باید با دسترسی root اجرا شود، مثلا:" >&2
    echo "  sudo bash <(curl -fsSL https://raw.githubusercontent.com/eris4444/eris-panel/main/install.sh)" >&2
    exit 1
fi

FIRST_RUN=true
if [ -f "$ENV_FILE" ]; then
    FIRST_RUN=false
fi

# ---------------------------------------------------------------------------
# 1. System packages (Node.js from NodeSource — the Ubuntu/Debian repo build
#    is too old for Vite and fails with "Unexpected reserved word").
# ---------------------------------------------------------------------------
echo "==> نصب وابستگی‌های سیستم..."
apt-get update -y
apt-get install -y python3 python3-venv python3-pip curl unzip git nginx openssl

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/^v//;s/\..*//')" -lt 18 ]; then
    # Repair any half-installed package state left over from a previous
    # failed attempt, then purge the distro's old nodejs/libnode packages —
    # NodeSource's .deb ships headers that clash with libnode-dev and dpkg
    # refuses to overwrite them, aborting the install.
    dpkg --configure -a || true
    apt-get remove -y --purge nodejs npm libnode-dev libnode72 libnode64 libnode108 nodejs-doc >/dev/null 2>&1 || true
    apt-get autoremove -y >/dev/null 2>&1 || true
    apt-get install -f -y || true
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi

# ---------------------------------------------------------------------------
# 2. Interactive setup (first run only)
# ---------------------------------------------------------------------------
ADMIN_USERNAME="admin"
ADMIN_PASSWORD=""
DOMAIN=""
SSL_MODE="none"     # none | certbot | manual
CERT_FULLCHAIN=""
CERT_PRIVKEY=""

if [ "$FIRST_RUN" = true ] && [ -t 0 ]; then
    echo ""
    echo "----- تنظیمات اولیه پنل -----"
    read -rp "نام کاربری ادمین [admin]: " _u
    ADMIN_USERNAME="${_u:-admin}"

    while true; do
        read -rsp "رمز عبور ادمین (خالی = تولید خودکار): " _p; echo
        if [ -z "$_p" ]; then
            ADMIN_PASSWORD="$(openssl rand -base64 12 | tr -dc 'A-Za-z0-9' | head -c14)"
            echo "رمز تولید شد: $ADMIN_PASSWORD  (این را جایی ذخیره کنید)"
            break
        fi
        read -rsp "تکرار رمز عبور: " _p2; echo
        if [ "$_p" = "$_p2" ]; then
            ADMIN_PASSWORD="$_p"
            break
        fi
        echo "رمزها یکسان نبودند، دوباره تلاش کنید."
    done

    read -rp "دامنه‌ی پنل (اختیاری، خالی = فقط با IP در دسترس باشد): " DOMAIN

    if [ -n "$DOMAIN" ]; then
        echo "برای دامنه‌ی ${DOMAIN} گواهی SSL چطور تنظیم شود؟"
        echo "  1) خودکار بگیر (Let's Encrypt / certbot) — نیاز به DNS معتبر و پورت 80 آزاد"
        echo "  2) از قبل گواهی دارم، آدرس فایل‌هاش رو می‌دم"
        echo "  3) فعلا بدون SSL (http ساده)"
        read -rp "انتخاب [1]: " _ssl_choice
        case "${_ssl_choice:-1}" in
            1) SSL_MODE="certbot" ;;
            2)
                SSL_MODE="manual"
                while true; do
                    read -rp "مسیر فایل fullchain.pem: " CERT_FULLCHAIN
                    read -rp "مسیر فایل privkey.pem: " CERT_PRIVKEY
                    if [ -f "$CERT_FULLCHAIN" ] && [ -f "$CERT_PRIVKEY" ]; then
                        break
                    fi
                    echo "یکی از فایل‌ها پیدا نشد، دوباره وارد کنید."
                done
                ;;
            *) SSL_MODE="none" ;;
        esac
    fi
    echo "------------------------------"
    echo ""
elif [ "$FIRST_RUN" = true ]; then
    echo "اجرای غیرتعاملی تشخیص داده شد — از مقادیر پیش‌فرض/متغیرهای محیطی استفاده می‌شود."
    ADMIN_USERNAME="${ERIS_ADMIN_USERNAME:-admin}"
    ADMIN_PASSWORD="${ERIS_ADMIN_PASSWORD:-admin}"
    DOMAIN="${ERIS_DOMAIN:-}"
fi

# ---------------------------------------------------------------------------
# 3. Fetch the project
# ---------------------------------------------------------------------------
echo "==> دریافت پروژه در ${INSTALL_DIR}..."
if [ -d "$INSTALL_DIR/.git" ]; then
    git -C "$INSTALL_DIR" pull --ff-only
elif [ -f "$(dirname "${BASH_SOURCE[0]}")/backend/requirements.txt" ] 2>/dev/null; then
    SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    mkdir -p "$INSTALL_DIR"
    cp -r "$SRC_DIR"/. "$INSTALL_DIR"/
else
    git clone --depth 1 "$REPO_URL" "$INSTALL_DIR"
fi
cd "$INSTALL_DIR"

# ---------------------------------------------------------------------------
# 4. Xray-core
# ---------------------------------------------------------------------------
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

# ---------------------------------------------------------------------------
# 5. Backend
# ---------------------------------------------------------------------------
echo "==> ساخت venv و نصب پکیج‌های پایتون..."
cd "$INSTALL_DIR/backend"
python3 -m venv .venv
./.venv/bin/pip install -q --upgrade pip
./.venv/bin/pip install -q -r requirements.txt

if [ "$FIRST_RUN" = true ]; then
    echo "==> ساخت اکانت ادمین..."
    ERIS_ADMIN_USERNAME="$ADMIN_USERNAME" ERIS_ADMIN_PASSWORD="$ADMIN_PASSWORD" \
        ./.venv/bin/python scripts/seed_admin.py
fi

# ---------------------------------------------------------------------------
# 6. Frontend
# ---------------------------------------------------------------------------
echo "==> ساخت فرانت‌اند (npm build)..."
cd "$INSTALL_DIR/frontend"
npm install --silent
npm run build --silent

# ---------------------------------------------------------------------------
# 7. TLS certificate (first run only) — resolved *before* writing the env
#    file so the panel itself can learn its own cert paths (used by the
#    "استفاده از سرتیفیکیت پنل" button when adding a TLS inbound).
# ---------------------------------------------------------------------------
if [ "$FIRST_RUN" = true ] && [ "$SSL_MODE" = "certbot" ]; then
    echo "==> دریافت گواهی SSL برای ${DOMAIN} با certbot..."
    apt-get install -y certbot
    systemctl stop nginx || true
    if certbot certonly --standalone --non-interactive --agree-tos \
        --register-unsafely-without-email -d "$DOMAIN"; then
        CERT_FULLCHAIN="/etc/letsencrypt/live/${DOMAIN}/fullchain.pem"
        CERT_PRIVKEY="/etc/letsencrypt/live/${DOMAIN}/privkey.pem"
        mkdir -p /etc/letsencrypt/renewal-hooks/pre /etc/letsencrypt/renewal-hooks/post
        echo -e '#!/bin/sh\nsystemctl stop nginx' > /etc/letsencrypt/renewal-hooks/pre/eris-panel-nginx.sh
        echo -e '#!/bin/sh\nsystemctl start nginx' > /etc/letsencrypt/renewal-hooks/post/eris-panel-nginx.sh
        chmod +x /etc/letsencrypt/renewal-hooks/pre/eris-panel-nginx.sh /etc/letsencrypt/renewal-hooks/post/eris-panel-nginx.sh
    else
        echo "دریافت گواهی ناموفق بود (احتمالا DNS دامنه هنوز به این سرور اشاره نمی‌کند). ادامه بدون SSL..." >&2
        SSL_MODE="none"
    fi
fi

# ---------------------------------------------------------------------------
# 8. Env file + systemd
# ---------------------------------------------------------------------------
if [ "$FIRST_RUN" = true ]; then
    echo "==> نوشتن تنظیمات در ${ENV_FILE}..."
    {
        echo "ERIS_DOMAIN=${DOMAIN:-example.com}"
        echo "ERIS_SECRET_KEY=$(openssl rand -hex 32)"
        if [ -n "$CERT_FULLCHAIN" ] && [ -n "$CERT_PRIVKEY" ]; then
            echo "ERIS_CERT_FULLCHAIN=${CERT_FULLCHAIN}"
            echo "ERIS_CERT_PRIVKEY=${CERT_PRIVKEY}"
        fi
    } > "$ENV_FILE"
    chmod 600 "$ENV_FILE"
fi

echo "==> نصب سرویس systemd..."
cp "$INSTALL_DIR/deploy/eris-panel.service" /etc/systemd/system/eris-panel.service
systemctl daemon-reload
systemctl enable eris-panel
systemctl restart eris-panel

# ---------------------------------------------------------------------------
# 9. nginx
# ---------------------------------------------------------------------------
echo "==> پیکربندی nginx..."
SERVER_NAME="${DOMAIN:-_}"

if [ "$SSL_MODE" = "certbot" ] || [ "$SSL_MODE" = "manual" ]; then
    cat > /etc/nginx/sites-available/eris-panel.conf <<NGINX
server {
    listen ${PANEL_PORT} ssl;
    server_name ${SERVER_NAME};

    ssl_certificate ${CERT_FULLCHAIN};
    ssl_certificate_key ${CERT_PRIVKEY};

    root ${INSTALL_DIR}/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /sub/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
    }

    location / {
        try_files \$uri /index.html;
    }
}
NGINX
else
    cat > /etc/nginx/sites-available/eris-panel.conf <<NGINX
server {
    listen ${PANEL_PORT};
    server_name ${SERVER_NAME};

    root ${INSTALL_DIR}/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /sub/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
    }

    location / {
        try_files \$uri /index.html;
    }
}
NGINX
fi

ln -sf /etc/nginx/sites-available/eris-panel.conf /etc/nginx/sites-enabled/eris-panel.conf
nginx -t
systemctl enable nginx
systemctl restart nginx

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
SERVER_IP="$(curl -fsSL -4 --max-time 3 ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')"
if [ "$SSL_MODE" != "none" ]; then
    PANEL_URL="https://${DOMAIN}:${PANEL_PORT}"
elif [ -n "$DOMAIN" ]; then
    PANEL_URL="http://${DOMAIN}:${PANEL_PORT}"
else
    PANEL_URL="http://${SERVER_IP}:${PANEL_PORT}"
fi

echo ""
echo "=========================================="
echo " نصب کامل شد."
echo " پنل: ${PANEL_URL}"
if [ "$FIRST_RUN" = true ]; then
    echo " کاربر: ${ADMIN_USERNAME}"
    echo " رمز: ${ADMIN_PASSWORD}"
else
    echo " (این اجرای بروزرسانی بود — کاربر/رمز/دامنه/SSL تغییری نکردند)"
fi
echo " وضعیت سرویس بک‌اند: systemctl status eris-panel"
echo " لاگ زنده: journalctl -u eris-panel -f"
echo " تنظیمات دامنه/کلید در: ${ENV_FILE}"
echo "=========================================="
