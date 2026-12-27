# صندلی خالی است — شبیه‌ساز تحت وب بازی رومیزی The Chair Is Empty

<div align="center">

![Version](https://img.shields.io/badge/rules-v1.7_(10_Dec_2025)-c49a45)
![Cards](https://img.shields.io/badge/cards-108%2F108-2f7d57)
![Offline](https://img.shields.io/badge/offline-100%25_local-182924)
![Tests](https://img.shields.io/badge/tests-11%2F11_passing-2b6b4c)
![License](https://img.shields.io/badge/license-MIT_(code)-blue)

**شبیه‌ساز کاملاً آفلاین، فارسی و راست‌به‌چپ (RTL) از بازی رومیزی *The Chair Is Empty* اثر Brian Train**

[مستندات کامل و ویکی](wiki/Home.md) · [مرجع قوانین فارسی](wiki/Rules-FA.md) · [English Rules](wiki/Rules-EN.md) · [فهرست ۱۰۸ کارت](wiki/Cards-Reference.md) · [راهنمای کامل Termux](#-راهنمای-کامل-راه‌اندازی-آفلاین-در-termux-اندروید)

</div>

---

## معرفی پروژه

این پروژه یک اپلیکیشن وب محلی (React + TypeScript + Vite + Tailwind CSS) است که بازی رومیزی چهار‌نفرهٔ **The Chair Is Empty** (نسخهٔ ۱.۷، ۱۰ دسامبر ۲۰۲۵) اثر **Brian Train** را با هدف **تماشای واقعی مسابقه و یادگیری گام‌به‌گام قوانین** پیاده‌سازی می‌کند.

- **وفاداری کامل به منابع اصلی:** هر **۱۰۸ کارت اصلی** (متن دقیق انگلیسی و ترجمهٔ فارسی) به‌همراه ارجاع مستقیم به PDF و CSV در `src/game/cards.ts` ثبت شده‌اند.
- **موتور قوانین مستقل و اعتبارسنجی سخت‌گیرانه:** تفکیک کامل میان `engine.ts` / `scoring.ts` (موتور قوانین)، `ai.ts` (هوش مصنوعی قانون‌محور بدون دسترسی به اطلاعات پنهان رقبا) و `narrator.ts` (تولید روایت داستانی و توضیح آموزشی از خروجی موتور).
- **۴ بازیکن هوش مصنوعی با سبک تصمیم‌گیری متفاوت:** قدرت‌طلب و فرصت‌جو (`opportunist`)، ائتلاف‌ساز (`coalition`)، اقتصادی (`economic`) و بحران‌ساز (`disruptor`).
- **نمای تماشاگر و حالت آموزشی دوگانه:** نمایش یا پنهان‌سازی دست و Stash، روایت داستانی + تحلیل قانون + گزینه‌های بررسی‌شده توسط AI، واژه‌نامهٔ تعاملی و نمایش محاسبهٔ تاس.
- **کنترل کامل پخش و ذخیرهٔ خودکار:** گام بعدی، گام قبل، پخش خودکار/مکث، سرعت عادی/سریع، پرش به لحظه‌های قبلی از تاریخچهٔ رویدادها (Snapshot) و ذخیره/ادامهٔ خودکار در `localStorage`.
- **کاملاً آفلاین و بدون نیاز به API:** بدون فونت CDN، بدون اینترنت و بدون کلید API؛ آمادهٔ اجرا روی دسکتاپ و اندروید (**Termux**).

---

## اصلاحات انجام‌شده در موتور قوانین (ممیزی نسخهٔ ۱.۷)

در بازبینی فنی موتور بازی، ۴ مغایرت مهم شناسایی و به‌طور کامل برطرف شدند (پوشش داده‌شده با تست‌های خودکار در `src/game/engine.test.ts`):

1. **اعتبارسنجی کامل و مستقل کنش‌ها (`validateAction`):**
   - در **کودتا (`COUP`)**: بررسی مالکیت، آماده بودن و `assistsCoup` بودن تمام کارت‌های مهاجم/مدافع/یاوران، نبود کارت تکراری و سقف `popSpend`.
   - در **تهدید (`THREATEN`)**: بررسی داشتن ویژگی اعلام‌شده (یا ویژگی `Armed` در زمان فعال بودن `Law and Disorder`)، آماده بودن کارت‌ها و الزام خرج حداقل ۱ محبوبیت برای رئیس‌جمهور در صورت داشتن محبوبیت.
   - در **مشارکت بحران (`CONTRIBUTE_CRISIS`)**: تطبیق دقیق تعداد کارت‌های مصرف‌شده با عدد کلیدی (`keyNumber`) بحران، اشتراک ویژگی هر کارت، نبود کارت تکراری و اعتبارسنجی مستقل حالت‌های رایگان (رئیس‌جمهور / شخصیت / عامل وابسته).
   - اعمال محدودیت حداکثر **۲ گروه/عامل** تغییر موازنهٔ **«اختلال ارتباطات» (`Communications Failures`)** روی مهاجم، مدافع و مجموع سمت دفاع (مدافع + یاوران) مستقیماً در `validateAction`.
   - اعتبارسنجی کامل `TAKE_CONTROL`، `IMMEDIATE_RESOLVE_CRISIS`، `USE_AGENT_AFFILIATED`، `USE_PERSONALITY_ABILITY`، `PLAY_SCORING_ROUND`، `PLAY_STASH_CRISIS` و `CONSOLIDATE`.
2. **تغییر موازنهٔ «به همسایه‌ات کمک کن» (`Help Thy Neighbor`):**
   - حذف محدودیت اشتباهِ کمک فقط توسط بازیکن `coalition`؛ اکنون **هر بازیکن غیرحذف‌شده** (به‌جز مهاجم و مدافع) می‌تواند با از کار انداختن **۱ یا چند کارت واجد شرایط** به دفاع کمک کند (`chooseHelpThyNeighborAssists`) و هر یاور در صورت برد مدافع، ۱ مهرهٔ محبوبیت دریافت می‌کند.
3. **دامنهٔ کامل خرج کردن مهرهٔ محبوبیت و دفاع تاکتیکی در تهدید و کودتا (بند 5.14):**
   - `getLegalActions` اکنون تمام مقادیر `0..popTokens` (یا `1..popTokens` برای رئیس‌جمهور در تهدید) و همچنین گزینه‌های کمینه/بیشینهٔ کارت‌ها و هر دو جایزهٔ کودتا را تولید می‌کند.
   - مدافع (`chooseDefenderResponse`) بر اساس احتمال دقیق پیروزی تاس (`defenseHoldProbability`) تمام ترکیب‌های مجاز `(تعداد کارت، تعداد محبوبیت)` را ارزیابی می‌کند و امکان ارسال انتخاب صریح `defenderExhaustUids`، `defenderPopSpend` و `helpThyNeighborAssists` نیز وجود دارد.
4. **بازآرایی پایگاه قدرت (`CONSOLIDATE` — بند 5.16):**
   - گزینهٔ آزاد کردن مهره از گروه‌ها (به‌جز آخرین گروه — منع خودکشی) و عامل‌ها اکنون **همیشه** در `getLegalActions` ارائه می‌شود و دیگر محدود به صفر بودن مهره‌های آزاد نیست.

---

## 📱 راهنمای کامل راه‌اندازی آفلاین در Termux (اندروید)

این برنامه برای اجرای ۱۰۰٪ آفلاین روی گوشی اندرویدی از طریق **Termux** طراحی شده است.

### گام ۱: نصب Termux
نسخهٔ به‌روز Termux را از **F-Droid** یا GitHub Releases نصب کنید (نسخهٔ Google Play قدیمی است).

### گام ۲: به‌روزرسانی بسته‌ها و نصب Node.js و Git
```bash
pkg update && pkg upgrade -y
pkg install -y nodejs git
node -v   # بررسی نسخه (ترجیحاً Node 20 یا بالاتر)
npm -v
```

### گام ۳: دریافت مخزن پروژه
```bash
git clone https://github.com/a-zangooei/empty-chair.git
cd empty-chair
```
*(اگر فایل پروژه را به‌صورت ZIP روی حافظهٔ گوشی دارید، ابتدا `termux-setup-storage` را بزنید و آن را از مسیر `~/storage/downloads` استخراج کنید.)*

### گام ۴: نصب وابستگی‌ها
```bash
npm install
```

### گام ۵: ساخت نسخهٔ نهایی (Build) و اجرای آفلاین
```bash
npm run build
npm run preview -- --port 4173 --host 127.0.0.1
```

سپس مرورگر گوشی (Chrome / Firefox / Brave) را باز کرده و به این آدرس بروید:

```text
http://127.0.0.1:4173
```

> **نکتهٔ آفلاین:** پس از انجام `npm install` و `npm run build`، برای دفعات بعد **هیچ نیازی به اینترنت ندارید**. تنها کافی است دستور `npm run preview -- --port 4173 --host 127.0.0.1` را اجرا کنید.

### گام ۶: اجرای تست‌ها و بررسی کد در Termux
```bash
npm run lint     # بررسی خطاهای TypeScript
npm test         # اجرای ۱۱ تست خودکار موتور قوانین
```

### رفع اشکال رایج در Termux
- **خطای پورت اشغال (`EADDRINUSE`):** از پورت دیگری استفاده کنید: `npm run preview -- --port 4174 --host 127.0.0.1`
- **خطای مجوز حافظه:** دستور `termux-setup-storage` را یک بار اجرا کرده و پروژه را داخل دایرکتوری خانگی Termux (`~/empty-chair`) کپی کنید (اجرای `npm install` داخل `/sdcard` به دلیل محدودیت symlink پشتیبانی نمی‌شود).
- **بسته شدن Termux در پس‌زمینه:** در تنظیمات اندروید، بهینه‌سازی باتری را برای Termux روی Unrestricted بگذارید.

---

## دستورات توسعه (Development)

```bash
npm run dev        # اجرای سرور توسعه روی پورت 3000
npm run lint       # بررسی نوع‌ها (tsc --noEmit)
npm test           # اجرای تست‌های واحد موتور قوانین (node:test)
npm run build      # ساخت نسخهٔ تولید در dist/
npm run preview    # پیش‌نمایش نسخهٔ ساخته‌شده
npm run docs:wiki  # تولید مجدد صفحات کارت‌ها در پوشهٔ wiki/ از روی src/game/cards.ts
```

---

## مستندات کامل و GitHub Wiki

تمام مستندات **دوزبانه (فارسی و انگلیسی)** شامل قوانین کامل، راهنمای گام‌به‌گام بازی، تمامی ۱۰۸ کارت، معماری موتور، گزارش ۸ اختلاف منبع و راهنمای Termux در پوشهٔ [`wiki/`](wiki/Home.md) آماده شده‌اند:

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
| [`wiki/Architecture-and-Discrepancies.md`](wiki/Architecture-and-Discrepancies.md) | معماری فنی، قراردادهای موتور و گزارش ۸ اختلاف منبع |
| [`wiki/Termux-Guide.md`](wiki/Termux-Guide.md) | راهنمای کامل Termux (فارسی و انگلیسی) |

### بالا آوردن مستندات روی GitHub Wiki

پس از فعال کردن تب **Wiki** در تنظیمات مخزن گیتهاب و ساخت اولین صفحهٔ پیش‌فرض:

```bash
git clone https://github.com/a-zangooei/empty-chair.wiki.git
cp wiki/*.md empty-chair.wiki/
cd empty-chair.wiki
git add .
git commit -m "docs: upload complete bilingual wiki and 108-card reference"
git push
```

*(فایل‌های `_Sidebar.md` و `_Footer.md` به‌طور خودکار توسط GitHub Wiki به‌عنوان منوی کناری و پاورقی نمایش داده می‌شوند.)*

---

## ساختار پروژه

```text
├── scripts/
│   └── generate-wiki-cards.ts   # تولید خودکار مستندات ۱۰۸ کارت برای ویکی
├── src/
│   ├── components/              # رابط کاربری میز بازی، کارت‌ها، پنل آموزش و مودال‌ها
│   ├── game/
│   │   ├── cards.ts             # دادهٔ کامل ۱۰۸ کارت اصلی (انگلیسی + فارسی)
│   │   ├── engine.ts            # موتور قوانین مستقل + اعتبارسنجی سخت‌گیرانه
│   │   ├── scoring.ts           # محاسبهٔ امتیازشماری دوره‌ای و پایان بازی
│   │   ├── ai.ts                # ۴ بازیکن هوش مصنوعی قانون‌محور
│   │   ├── narrator.ts          # تولید روایت داستانی و توضیح آموزشی قطعی
│   │   ├── glossary.ts          # واژه‌نامه و گزارش ۸ اختلاف منبع
│   │   ├── rng.ts               # مولد اعداد تصادفی بذرپذیر (Mulberry32)
│   │   ├── types.ts             # تعریف تایپ‌های مشترک
│   │   └── engine.test.ts       # مجموعه ۱۱ تست خودکار (node:test)
│   ├── App.tsx                  # پوستهٔ اصلی، کنترل‌های پخش و ذخیرهٔ localStorage
│   └── index.css                # استایل‌های آفلاین RTL و تم میز بازی
├── wiki/                        # مستندات کامل دوزبانه آمادهٔ انتشار روی GitHub Wiki
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## مجوز و حق نشر

- کد منبع این شبیه‌ساز تحت مجوز **MIT** منتشر شده است ([`LICENSE`](LICENSE)).
- طراحی بازی رومیزی **The Chair Is Empty**، دفترچهٔ قوانین (v1.7، ۱۰ دسامبر ۲۰۲۵)، کارت‌های یادآور و متن اصلی کارت‌ها متعلق به **Brian Train** (با همکاری توسعهٔ **David Turczi**) است.
