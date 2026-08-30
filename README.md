# Eris Panel

پنل مدیریت هسته‌ی Xray با بک‌اند FastAPI و فرانت‌اند React — طراحی مدرن با تم شیشه‌ای/نئون.

## نصب سریع روی سرور (یک دستور)

```bash
sudo bash <(curl -fsSL https://raw.githubusercontent.com/eris4444/eris-panel/main/install.sh)
```

جزئیات کامل‌تر در بخش [نصب روی سرور لینوکس](#نصب-روی-سرور-لینوکس-production).

## ساختار

```
eris-panel/
├── backend/          FastAPI + SQLAlchemy + کنترل پروسه Xray
│   ├── app/
│   │   ├── core/      config, database, security(JWT), xray controller, scheduler
│   │   ├── routers/   auth, users, inbounds, system, subscription
│   │   └── utils/     ساخت لینک‌های vless/vmess/trojan/ss
│   ├── run.sh / run.ps1
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/         React + Vite + Tailwind (RTL, فارسی)
│   └── Dockerfile
├── deploy/           systemd unit + نمونه‌ی nginx برای دیپلوی روی سرور
├── xray/             محل قرارگیری فایل اجرایی xray و geoip/geosite
├── install.sh        نصب یک‌مرحله‌ای روی سرور Ubuntu/Debian
└── docker-compose.yml
```

پنل روی **ویندوز** (توسعه) و **لینوکس** (سرور/production) به‌صورت کامل کار می‌کند؛ مسیر باینری Xray به‌صورت خودکار بر اساس سیستم‌عامل انتخاب می‌شود (`xray.exe` در ویندوز، `xray` در لینوکس).

## پیش‌نیازها

1. **Python 3.11+** و **Node.js 18+**
2. دانلود [Xray-core](https://github.com/XTLS/Xray-core/releases) (نسخه‌ی متناسب با سیستم‌عامل/معماری) و قرار دادن فایل اجرایی + `geoip.dat` + `geosite.dat` در پوشه‌ی `xray/`
   - روی لینوکس این مرحله را `install.sh` یا `Dockerfile` بک‌اند به‌صورت خودکار انجام می‌دهد.

## اجرا روی ویندوز (Development)

### بک‌اند
```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```
یا مستقیم: `powershell -File backend\run.ps1`

اولین اجرا به‌صورت خودکار یک ادمین با `admin/admin` می‌سازد — حتما بعد از ورود عوضش کنید.

### فرانت‌اند
```powershell
cd frontend
npm install
npm run dev
```
سپس پنل روی `http://localhost:5173` در دسترس است (پراکسی شده به بک‌اند روی پورت 8000).

## نصب روی سرور لینوکس (Production)

### روش ۱ — نصب با یک دستور (Ubuntu/Debian)

روی سرور، به‌عنوان root:
```bash
sudo bash <(curl -fsSL https://raw.githubusercontent.com/eris4444/eris-panel/main/install.sh)
```

در اولین اجرا از شما می‌پرسد:
- **نام کاربری و رمز عبور ادمین** (رمز رو خالی بذارید تا خودش یکی امن بسازه) — همین‌ها به‌جای `admin/admin` پیش‌فرض روی پنل ست می‌شن
- **دامنه‌ی پنل** (اختیاری — اگه بزنید، لینک‌های اشتراک هم بر همون دامنه ساخته می‌شن)
- اگه دامنه دادید، نحوه‌ی گواهی SSL:
  1. خودکار بگیر از Let's Encrypt (نیاز به DNS دامنه که از قبل به IP سرور اشاره کنه و پورت 80 آزاد)
  2. از قبل گواهی دارم — مسیر فایل‌های `fullchain.pem` و `privkey.pem` رو می‌پرسه و همونا رو ست می‌کنه
  3. فعلا بدون SSL

بعد به‌صورت کامل:
- پایتون/نود (نسخه‌ی جدید از NodeSource)/وابستگی‌های سیستم و nginx را نصب می‌کند
- پروژه را از گیت‌هاب در `/opt/eris-panel` clone می‌کند
- آخرین نسخه‌ی Xray-core متناسب با معماری سرور (amd64/arm64) را دانلود می‌کند
- اکانت ادمین رو با نام‌کاربری/رمزی که دادید می‌سازه
- بک‌اند را با یک سرویس `systemd` (`eris-panel.service`) راه‌اندازی می‌کند
- فرانت‌اند را build کرده و nginx را روی پورت `8080` (با یا بدون SSL بسته به انتخاب شما) پیکربندی می‌کند
- در پایان آدرس پنل + نام‌کاربری/رمز رو چاپ می‌کند

برای عوض کردن پورت پنل: `sudo PANEL_PORT=9090 bash <(curl -fsSL .../install.sh)`

اجرای دوباره‌ی همین دستور فقط پروژه رو به آخرین نسخه آپدیت و سرویس رو ری‌استارت می‌کنه — دیگه سوالی نمی‌پرسه (چون تنظیمات قبلی در `/etc/eris-panel.env` ذخیره شده).

مدیریت سرویس:
```bash
systemctl status eris-panel
journalctl -u eris-panel -f
systemctl restart eris-panel
```

### روش ۲ — کلون دستی و اجرای اسکریپت

```bash
git clone https://github.com/eris4444/eris-panel.git
cd eris-panel
sudo bash install.sh
```

### روش ۳ — Docker Compose

```bash
docker compose up -d --build
```
- بک‌اند روی پورت `8000` و فرانت‌اند (nginx) روی پورت `8080` با `network_mode: host` اجرا می‌شوند — چون Xray برای اینباندها باید بتواند مستقیم روی هر پورتی از هاست باز شود.
- برای سرور ARM (مثل Oracle Ampere)، در `docker-compose.yml` مقدار `TARGETARCH` را به `arm64` تغییر دهید.
- برای بروزرسانی نسخه‌ی Xray، آرگومان build `XRAY_VERSION` را در `backend/Dockerfile` عوض کنید.

## قابلیت‌ها

- مدیریت کامل کاربران: ساخت/ویرایش/حذف، محدودیت حجم، تاریخ انقضا، ریست ترافیک
- مدیریت اینباند: vless / vmess / trojan / shadowsocks با شبکه tcp/ws/grpc/http و امنیت tls/reality
  - برای اینباند با امنیت tls می‌توانید مسیر فایل‌های certificate/key را مستقیم وارد کنید، یا با دکمه‌ی «استفاده از سرتیفیکیت پنل» مسیر گواهی‌ای که خود پنل استفاده می‌کند (اگر با install.sh تنظیم شده باشد) را یک‌کلیکه کپی کنید
- مدیریت اوت‌باند: افزودن اوت‌باندهای دلخواه (freedom, socks, http, wireguard, vmess/vless/trojan chain, ...) و تعیین اوت‌باند پیش‌فرض برای مسیر خروجی ترافیک
  - ایمپورت مستقیم اوت‌باند از یک لینک اشتراک آماده (vless/vmess/trojan/ss) یا یک بلوک JSON اوت‌باند Xray
  - روتینگ: هر اینباند را می‌توان جدا به یک اوت‌باند مشخص (یا مسدودسازی) وصل کرد، مستقل از اوت‌باند پیش‌فرض
- تولید خودکار لینک‌های اشتراک (subscription) به‌صورت base64 برای هر کاربر + لینک مستقیم هر پروتکل
- کنترل زنده‌ی پروسه Xray (start/stop/restart) و بازتولید خودکار config.json از دیتابیس
- همگام‌سازی مصرف ترافیک هر کاربر از طریق `xray api statsquery` هر ۱۰ ثانیه
- غیرفعال‌سازی خودکار کاربر با اتمام حجم یا انقضای تاریخ
- داشبورد زنده با نمودار CPU/RAM، وضعیت هسته، مشاهده لاگ زنده
- طراحی UI/UX شیشه‌ای (glassmorphism) با گرادیان‌های نئون، تمام صفحات راست‌به‌چپ و فارسی

## نکات امنیتی قبل از استفاده در محیط واقعی

- `ERIS_SECRET_KEY` را به‌صورت متغیر محیطی تنظیم کنید (در غیر این‌صورت هر ری‌استارت کلید عوض می‌شود و توکن‌ها باطل می‌شوند)
- پشت یک ریورس‌پروکسی با TLS (nginx / caddy) اجرا کنید
- رمز پیش‌فرض ادمین را فورا تغییر دهید
- `ERIS_DOMAIN` را برابر دامنه واقعی سرور قرار دهید تا لینک‌های اشتراک درست ساخته شوند
