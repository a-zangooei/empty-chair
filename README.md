# صندلی خالی است — شبیه‌ساز تحت وب بازی The Chair Is Empty

<div align="center">

![Version](https://img.shields.io/badge/rules-v1.7_(10_Dec_2025)-c49a45)
![Cards](https://img.shields.io/badge/cards-108%2F108-2f7d57)
![Offline](https://img.shields.io/badge/offline-100%25_local-182924)
![Tests](https://img.shields.io/badge/tests-11%2F11_passing-2b6b4c)
![License](https://img.shields.io/badge/license-MIT_(code)-blue)

**شبیه‌ساز کاملاً آفلاین، فارسی و راست‌به‌چپ (RTL) از بازی رومیزی *The Chair Is Empty* اثر Brian Train**

[مستندات و ویکی](wiki/Home.md) · [مرجع قوانین فارسی](wiki/Rules-FA.md) · [English Rules](wiki/Rules-EN.md) · [فهرست ۱۰۸ کارت](wiki/Cards-Reference.md) · [راهنمای Termux](#راهنمای-termux-اندروید)

</div>

---

## معرفی و ویژگی‌های کلیدی

این پروژه یک اپلیکیشن وب محلی (React + TypeScript + Vite + Tailwind CSS) است که بازی رومیزی چهارنفرهٔ **The Chair Is Empty** (نسخهٔ ۱.۷، ۱۰ دسامبر ۲۰۲۵) اثر **Brian Train** را با هدف **تماشای واقعی مسابقه و یادگیری گام‌به‌گام قوانین** شبیه‌سازی می‌کند.

- **وفاداری کامل به منابع اصلی:** هر **۱۰۸ کارت اصلی** (متن دقیق انگلیسی و ترجمهٔ فارسی) به‌همراه ارجاع مستقیم به PDF و CSV در `src/game/cards.ts` ثبت شده‌اند.
- **قوانین و راهنمای آفلاین داخل برنامه:** از طریق دکمهٔ **«راهنما و قوانین»** در نوار بالا (و لینک‌های صفحهٔ شروع)، آموزش گام‌به‌گام و متن کامل قوانین نسخهٔ ۱.۷ با قابلیت تغییر زبان (فارسی / انگلیسی) و ناوبری سریع بین بخش‌ها در دسترس است.
- **نمایش یکپارچه و خوانای کارت‌ها:** هر کارت داخل بازی تنها یک بخش **`قانون`** دارد (خط فارسی در بالا و معادل انگلیسی بلافاصله زیر آن) و اطلاعات فنی اضافی از نمای بازیکن حذف شده است. ارجاعات قوانین در کل برنامه و مستندات با قالب یکدست `بند X.Y` (فارسی) و `Section X.Y` (انگلیسی) و بدون علامت بخش‌بندی (section sign) نوشته می‌شوند.
- **معماری مستقل سه‌لایه:** تفکیک کامل میان موتور قوانین (`engine.ts` / `scoring.ts`)، هوش مصنوعی قانون‌محور (`ai.ts` بدون نشت اطلاعات پنهان رقبا) و روایتگر آموزشی (`narrator.ts`).
- **۴ بازیکن هوش مصنوعی با سبک‌های متفاوت:** قدرت‌طلب و فرصت‌جو (`opportunist`)، ائتلاف‌ساز (`coalition`)، اقتصادی (`economic`) و بحران‌ساز (`disruptor`).
- **نمای تماشاگر و کنترل کامل پخش:** نمایش یا پنهان‌سازی دست و `Stash`، توضیح قانون و گزینه‌های بررسی‌شدهٔ هوش مصنوعی، واژه‌نامهٔ تعاملی، گام‌به‌گام (`Space`)، پخش خودکار، بازگشت به لحظه‌های قبلی از تاریخچه (`بازبینی`) و ذخیره/ادامهٔ خودکار در `localStorage`.
- **کاملاً آفلاین و نصب بی‌دردسر:** بدون نیاز به فونت CDN، اینترنت یا کلید API؛ همراه‌با `package-lock.json` هماهنگ‌شده تا دستور استاندارد `npm install` روی دسکتاپ و اندروید (**Termux**) بدون خطا اجرا شود.

---

## اصلاحات انجام‌شده در موتور قوانین (ممیزی نسخهٔ ۱.۷)

در بازبینی فنی موتور بازی، ۴ مغایرت مهم شناسایی و برطرف شدند (همگی با ۱۱ تست خودکار در `src/game/engine.test.ts` پوشش داده شده‌اند):

1. **اعتبارسنجی کامل و مستقل کنش‌ها (`validateAction`):**
   - **کودتا (`COUP`):** بررسی مالکیت، آماده بودن و `assistsCoup` بودن تمام کارت‌های مهاجم/مدافع/یاوران، نبود کارت تکراری و سقف `popSpend`.
   - **تهدید (`THREATEN`):** بررسی داشتن ویژگی اعلام‌شده (یا `Armed` در زمان فعال بودن `Law and Disorder`)، آماده بودن کارت‌ها و الزام خرج حداقل ۱ محبوبیت برای رئیس‌جمهور در صورت داشتن محبوبیت.
   - **مشارکت بحران (`CONTRIBUTE_CRISIS`):** تطبیق دقیق تعداد کارت‌های مصرف‌شده با عدد کلیدی (`keyNumber`)، اشتراک ویژگی، نبود کارت تکراری و اعتبارسنجی حالت‌های رایگان.
   - **اختلال ارتباطات (`Communications Failures`):** اعمال سقف حداکثر **۲ گروه/عامل** روی مهاجم، مدافع و مجموع سمت دفاع (مدافع + یاوران) مستقیماً در `validateAction`.
   - پوشش کامل سایر کنش‌ها (`TAKE_CONTROL`، `IMMEDIATE_RESOLVE_CRISIS`، `USE_AGENT_AFFILIATED`، `USE_PERSONALITY_ABILITY`، `PLAY_SCORING_ROUND`، `PLAY_STASH_CRISIS` و `CONSOLIDATE`).
2. **تغییر موازنهٔ «به همسایه‌ات کمک کن» (`Help Thy Neighbor` — بند 9.3):** حذف محدودیت فقط به بازیکن `coalition`؛ اکنون **هر بازیکن غیرحذف‌شده** (به‌جز مهاجم و مدافع) می‌تواند با **۱ یا چند کارت واجد شرایط** کمک کند (`chooseHelpThyNeighborAssists`) و در صورت پیروزی مدافع، ۱ محبوبیت بگیرد.
3. **دامنهٔ کامل محبوبیت و دفاع در تهدید و کودتا (بند 5.14):** `getLegalActions` تمام مقادیر مجاز `popSpend`، گزینه‌های کمینه/بیشینهٔ کارت‌ها و هر دو جایزهٔ کودتا را تولید می‌کند؛ `chooseDefenderResponse` نیز با احتمال دقیق تاس (`defenseHoldProbability`) تمام ترکیب‌های مجاز دفاع را می‌سنجد.
4. **بازآرایی پایگاه قدرت (`CONSOLIDATE` — بند 5.16):** گزینهٔ آزاد کردن مهره از گروه‌ها (به‌جز آخرین گروه — منع خودکشی) و عامل‌ها اکنون همیشه ارائه می‌شود و محدود به صفر بودن مهره‌های آزاد نیست.

---

## راهنمای Termux (اندروید)

این برنامه برای اجرای ۱۰۰٪ آفلاین روی اندروید از طریق **Termux** آماده است.

### گام ۱: نصب Termux و ابزارهای پایه
نسخهٔ به‌روز Termux را از **F-Droid** یا GitHub Releases نصب کنید (نسخهٔ Google Play قدیمی است):

```bash
pkg update && pkg upgrade -y
pkg install -y nodejs git
node -v   # ترجیحاً Node 20 یا بالاتر
npm -v
```

### گام ۲: دریافت مخزن پروژه
```bash
cd ~
git clone https://github.com/a-zangooei/empty-chair.git
cd empty-chair
```
> **نکته:** پروژه را داخل `/sdcard` یا `~/storage/downloads` اجرا نکنید؛ سیستم فایل اشتراکی اندروید از `symlink` پشتیبانی نمی‌کند. اگر فایل ZIP دارید، ابتدا آن را داخل `~/empty-chair` استخراج کنید.

### گام ۳: نصب وابستگی‌ها و ساخت نسخهٔ تولید
```bash
npm install
npm run build
```
> فایل `package-lock.json` به‌صورت هماهنگ در مخزن قرار دارد (`esbuild@^0.28.0` با `vite@8.4.6` و `tsx@4.23.16`) و دستور `npm install` عادی بدون نیاز به `--force` یا `--legacy-peer-deps` اجرا می‌شود. نسخهٔ `esbuild@0.28.2` دارای باینری‌های رسمی آماده برای معماری‌های اندروید (`arm`, `arm64`, `x64`) است.

### گام ۴: اجرای آفلاین و باز کردن در مرورگر
```bash
npm run preview -- --port 4173 --host 127.0.0.1
```
سپس مرورگر گوشی (Chrome / Firefox / Brave) را باز کرده و به آدرس زیر بروید:

```text
http://127.0.0.1:4173
```
*(پس از یک بار نصب و build، برای دفعات بعد هیچ نیازی به اینترنت نیست.)*

### گام ۵: بررسی کد و اجرای تست‌ها
```bash
npm run lint     # بررسی نوع‌ها (tsc --noEmit)
npm test         # اجرای ۱۱ تست خودکار موتور قوانین
```

### رفع اشکال رایج در Termux
- **خطای پورت اشغال (`EADDRINUSE`):** با پورت دیگری اجرا کنید: `npm run preview -- --port 4174 --host 127.0.0.1`
- **خطای مجوز/symlink:** پروژه را حتماً داخل دایرکتوری خانگی Termux (`~/empty-chair`) قرار دهید.
- **بسته شدن در پس‌زمینه:** در تنظیمات اندروید، Battery Optimization را برای Termux روی `Unrestricted` بگذارید.

---

## دستورات توسعه (Development)

```bash
npm install        # نصب استاندارد وابستگی‌ها (هماهنگ با package-lock.json)
npm run dev        # اجرای سرور توسعه روی پورت 3000
npm run lint       # بررسی نوع‌های TypeScript (tsc --noEmit)
npm test           # اجرای ۱۱ تست واحد موتور قوانین (node:test)
npm run build      # ساخت نسخهٔ تولید در dist/
npm run preview    # پیش‌نمایش نسخهٔ ساخته‌شده
npm run docs:wiki  # بازتولید صفحات کارت‌های پوشهٔ wiki/ از src/game/cards.ts
```

---

## مستندات کامل و GitHub Wiki

مستندات **دوزبانه (فارسی و انگلیسی)** شامل قوانین کامل، راهنمای بازی، تمامی ۱۰۸ کارت، معماری موتور، ممیزی ۸ اختلاف منبع و راهنمای Termux در پوشهٔ [`wiki/`](wiki/Home.md) نگهداری می‌شوند:

| صفحه | محتوا |
| --- | --- |
| [`wiki/Home.md`](wiki/Home.md) | صفحهٔ اصلی ویکی و فهرست مطالب |
| [`wiki/Rules-FA.md`](wiki/Rules-FA.md) | دفترچهٔ قوانین کامل فارسی (v1.7) |
| [`wiki/Rules-EN.md`](wiki/Rules-EN.md) | Complete English Rules Reference (v1.7) |
| [`wiki/How-to-Play-FA.md`](wiki/How-to-Play-FA.md) | آموزش گام‌به‌گام انجام بازی (فارسی) |
| [`wiki/How-to-Play-EN.md`](wiki/How-to-Play-EN.md) | Step-by-step How to Play Guide (English) |
| [`wiki/Cards-Reference.md`](wiki/Cards-Reference.md) | آمار و فهرست سریع همهٔ ۱۰۸ کارت |
| [`wiki/Cards-Groups.md`](wiki/Cards-Groups.md) | متن کامل ۱ رئیس‌جمهور، ۳۰ گروه و ۵ یادآور |
| [`wiki/Cards-Characters.md`](wiki/Cards-Characters.md) | متن کامل ۱۵ شخصیت و ۱۵ عامل |
| [`wiki/Cards-Events-and-Scoring.md`](wiki/Cards-Events-and-Scoring.md) | متن کامل ۲۴ بحران، ۶ تغییر موازنه، ۴ امتیازشماری و ۸ دستورکار پنهان |
| [`wiki/Architecture-and-Discrepancies.md`](wiki/Architecture-and-Discrepancies.md) | معماری فنی، اصلاحات موتور، هماهنگی وابستگی‌ها و گزارش ۸ اختلاف منبع |
| [`wiki/Termux-Guide.md`](wiki/Termux-Guide.md) | راهنمای کامل Termux (فارسی و انگلیسی) |

### انتشار روی GitHub Wiki

پس از فعال‌سازی تب **Wiki** در تنظیمات مخزن و ساخت اولین صفحهٔ پیش‌فرض:

```bash
git clone https://github.com/a-zangooei/empty-chair.wiki.git
cp wiki/*.md empty-chair.wiki/
cd empty-chair.wiki
git add .
git commit -m "docs: sync bilingual wiki and 108-card reference"
git push
```
*(فایل‌های `_Sidebar.md` و `_Footer.md` به‌طور خودکار توسط GitHub Wiki به‌عنوان نوار کناری و پاورقی نمایش داده می‌شوند.)*

---

## ساختار پروژه

```text
├── scripts/
│   └── generate-wiki-cards.ts   # تولید خودکار مستندات ۱۰۸ کارت برای ویکی
├── src/
│   ├── components/              # رابط کاربری میز بازی، کارت‌ها، راهنما/قوانین، پنل آموزش و مودال‌ها
│   ├── game/
│   │   ├── cards.ts             # دادهٔ کامل ۱۰۸ کارت اصلی (انگلیسی + فارسی)
│   │   ├── engine.ts            # موتور قوانین مستقل + اعتبارسنجی سخت‌گیرانه
│   │   ├── scoring.ts           # محاسبهٔ امتیازشماری دوره‌ای و پایان بازی
│   │   ├── ai.ts                # ۴ بازیکن هوش مصنوعی قانون‌محور
│   │   ├── narrator.ts          # تولید روایت داستانی و توضیح آموزشی قطعی
│   │   ├── rulesDocs.ts         # متن کامل راهنما و قوانین آفلاین داخل برنامه (FA/EN)
│   │   ├── glossary.ts          # واژه‌نامه و گزارش ۸ اختلاف منبع
│   │   ├── rng.ts               # مولد اعداد تصادفی بذرپذیر (Mulberry32)
│   │   ├── types.ts             # تعریف تایپ‌های مشترک
│   │   └── engine.test.ts       # مجموعهٔ ۱۱ تست خودکار (node:test)
│   ├── App.tsx                  # پوستهٔ اصلی، کنترل‌های پخش و ذخیرهٔ localStorage
│   └── index.css                # استایل‌های آفلاین RTL و تم میز بازی
├── wiki/                        # مستندات کامل دوزبانه آمادهٔ انتشار روی GitHub Wiki
├── package.json                 # اسکریپت‌ها و وابستگی‌ها (v1.7.0)
├── package-lock.json            # قفل هماهنگ وابستگی‌های npm (esbuild 0.28.2 / vite 8.4.6)
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## مجوز و حق نشر

- کد منبع این شبیه‌ساز تحت مجوز **MIT** منتشر شده است ([`LICENSE`](LICENSE)).
- طراحی بازی رومیزی **The Chair Is Empty**، دفترچهٔ قوانین (v1.7، ۱۰ دسامبر ۲۰۲۵)، کارت‌های یادآور و متن اصلی کارت‌ها متعلق به **Brian Train** (با همکاری توسعهٔ **David Turczi**) است.
