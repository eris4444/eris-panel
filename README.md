# Eris Panel

پنل مدیریت هسته‌ی Xray با بک‌اند FastAPI و فرانت‌اند React — طراحی مدرن با تم شیشه‌ای/نئون.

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

### روش ۱ — اسکریپت نصب خودکار (Ubuntu/Debian)

روی سرور، داخل پوشه‌ی پروژه:
```bash
sudo bash install.sh
```
این اسکریپت به‌صورت خودکار:
- پایتون/نود/وابستگی‌های سیستم را نصب می‌کند
- آخرین نسخه‌ی Xray-core متناسب با معماری سرور (amd64/arm64) را دانلود می‌کند
- پروژه را در `/opt/eris-panel` مستقر می‌کند
- بک‌اند را با یک سرویس `systemd` (`eris-panel.service`) راه‌اندازی می‌کند
- فرانت‌اند را build می‌کند (خروجی در `frontend/dist`)

بعد از نصب، برای سرو کردن فرانت‌اند و پراکسی API از نمونه‌ی [deploy/nginx.conf.example](deploy/nginx.conf.example) استفاده کنید.

مدیریت سرویس:
```bash
systemctl status eris-panel
journalctl -u eris-panel -f
systemctl restart eris-panel
```

### روش ۲ — Docker Compose

```bash
docker compose up -d --build
```
- بک‌اند روی پورت `8000` و فرانت‌اند (nginx) روی پورت `8080` با `network_mode: host` اجرا می‌شوند — چون Xray برای اینباندها باید بتواند مستقیم روی هر پورتی از هاست باز شود.
- برای سرور ARM (مثل Oracle Ampere)، در `docker-compose.yml` مقدار `TARGETARCH` را به `arm64` تغییر دهید.
- برای بروزرسانی نسخه‌ی Xray، آرگومان build `XRAY_VERSION` را در `backend/Dockerfile` عوض کنید.

## قابلیت‌ها

- مدیریت کامل کاربران: ساخت/ویرایش/حذف، محدودیت حجم، تاریخ انقضا، ریست ترافیک
- مدیریت اینباند: vless / vmess / trojan / shadowsocks با شبکه tcp/ws/grpc/http و امنیت tls/reality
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
