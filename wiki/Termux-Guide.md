# راهنمای کامل راه‌اندازی آفلاین در Termux (اندروید) / Complete Termux Offline Guide

---

## بخش فارسی

این شبیه‌ساز به‌صورت **۱۰۰٪ محلی و آفلاین** طراحی شده است؛ پس از یک بار نصب وابستگی‌ها و build، هیچ نیازی به اینترنت، سرور ابری یا کلید API ندارد.

### ۱. پیش‌نیازها
1. **Termux** را حتماً از **F-Droid** یا GitHub Releases نصب کنید (نسخهٔ Google Play منسوخ شده و به‌روزرسانی بسته‌های آن با خطا روبه‌رو می‌شود).
2. حداقل ۵۰۰ مگابایت فضای خالی در حافظهٔ داخلی گوشی.

### ۲. نصب Node.js و Git
```bash
pkg update && pkg upgrade -y
pkg install -y nodejs git
node -v
npm -v
```

### ۳. کلون کردن پروژه
```bash
cd ~
git clone https://github.com/a-zangooei/empty-chair.git
cd empty-chair
```
> **هشدار مهم:** پروژه را داخل `/sdcard` یا `~/storage/downloads` اجرا نکنید؛ سیستم فایل اندروید از `symlink` مورد نیاز `npm install` پشتیبانی نمی‌کند. اگر فایل ZIP دارید، ابتدا آن را با `unzip` به `~/empty-chair` منتقل کنید.

### ۴. نصب وابستگی‌ها و ساخت نسخهٔ تولید
```bash
npm install
npm run build
```
> فایل `package-lock.json` در مخزن هماهنگ شده است (`esbuild@^0.28.0` با `vite@8.4.6` و `tsx@4.23.16`)؛ بنابراین `npm install` عادی بدون نیاز به `--force` یا `--legacy-peer-deps` اجرا می‌شود. نسخهٔ `esbuild@0.28.2` دارای باینری‌های رسمی آماده برای اندروید (`arm`، `arm64` و `x64`) است.

### ۵. اجرای آفلاین و باز کردن در مرورگر
```bash
npm run preview -- --port 4173 --host 127.0.0.1
```
سپس مرورگر گوشی (Chrome / Firefox / Brave) را باز کنید و وارد آدرس زیر شوید:
```text
http://127.0.0.1:4173
```

### ۶. اجرای تست‌های واحد و بررسی TypeScript
```bash
npm run lint
npm test
```

### ۷. به‌روزرسانی مخزن در آینده
```bash
cd ~/empty-chair
git pull
npm install
npm run build
```

### ۸. رفع خطاهای رایج
| خطا | علت | راه‌حل |
| --- | --- | --- |
| `EADDRINUSE` | پورت ۴۱۷۳ اشغال است | `--port 4174` را امتحان کنید |
| `EPERM` / symlink error | پروژه داخل `/sdcard` قرار دارد | پروژه را به `~/empty-chair` منتقل کنید |
| قطع شدن سرور در پس‌زمینه | محدودیت باتری اندروید | Battery Optimization را برای Termux روی `Unrestricted` بگذارید و در صورت نیاز `termux-wake-lock` بزنید |

---

## English Guide

This simulator is **100% local and offline**. After the initial install and build, it requires no internet connection, no backend server, and no API keys.

### 1. Prerequisites
- Install **Termux** from **F-Droid** or GitHub Releases (do **not** use the outdated Play Store build).

### 2. Install Tooling
```bash
pkg update && pkg upgrade -y
pkg install -y nodejs git
node -v && npm -v
```

### 3. Clone Inside Termux Home Directory
```bash
cd ~
git clone https://github.com/a-zangooei/empty-chair.git
cd empty-chair
```
> Always run `npm install` inside `~/` (Termux ext4 home), not `/sdcard`, because Android shared storage blocks symlinks.

### 4. Install, Build & Serve Offline
```bash
npm install
npm run build
npm run preview -- --port 4173 --host 127.0.0.1
```
> `package-lock.json` is committed with `esbuild@^0.28.0` aligned to `vite@8.4.6` and `tsx@4.23.16`, so plain `npm install` succeeds without `--force` or `--legacy-peer-deps`. `esbuild@0.28.2` ships official prebuilt Android binaries (`arm`, `arm64`, `x64`).
Open `http://127.0.0.1:4173` in your mobile browser.

### 5. Lint, Tests & Wiki Generation
```bash
npm run lint
npm test
npm run docs:wiki
```
