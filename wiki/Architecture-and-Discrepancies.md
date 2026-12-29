# معماری فنی و ممیزی منابع / Architecture & Discrepancies Audit

این صفحه برای توسعه‌دهندگان و نگهداری‌کنندگان شبیه‌ساز **The Chair Is Empty** نوشته شده است.

*This page documents the simulator architecture, invariants, resolved engine audit items, and source discrepancies for developers.*

---

## ۱. تفکیک سه‌لایه / Three-Layer Separation

| لایه / Layer | فایل‌ها / Files | مسئولیت / Responsibility |
| --- | --- | --- |
| **داده و قوانین پایه / Data & Core** | `src/game/cards.ts`, `src/game/types.ts`, `src/game/rng.ts`, `src/game/glossary.ts`, `src/game/rulesDocs.ts` | تعریف ۱۰۸ کارت اصلی، تایپ‌ها، PRNG بذرپذیر (`Mulberry32`)، واژه‌نامه/گزارش اختلاف‌ها و مستندات آفلاین راهنما و قوانین نسخهٔ ۱.۷ (FA/EN) |
| **موتور قوانین / Authoritative Engine** | `src/game/engine.ts`, `src/game/scoring.ts` | تولید کنش‌های مجاز (`getLegalActions`)، اعتبارسنجی مستقل (`validateAction`)، اجرای قطعی کنش‌ها (`applyPlayerAction`)، حل بحران‌ها و امتیازشماری |
| **هوش مصنوعی / Rule-Based AI** | `src/game/ai.ts` | انتخاب کنش برای ۴ تیپ شخصیتی صرفاً با مشاهدهٔ عمومی رقبا (`PublicRivalView` بدون نشت دست و Stash حریفان) |
| **روایتگر / Deterministic Narrator** | `src/game/narrator.ts` | تبدیل خروجی واقعی موتور به روایت داستانی و توضیح آموزشی فارسی |
| **رابط کاربری / React UI** | `src/App.tsx`, `src/components/*` | نمایش میز بازی، کنترل‌های پخش، مودال راهنما/قوانین/کارت‌ها و ذخیرهٔ `localStorage` |

---

## ۲. نامتغیرهای کلیدی موتور / Core Engine Invariants

1. **قانون ۱۴ مهره (`MAX_PLAYER_TOKENS = 14`):** در هر لحظه برای هر بازیکن:
   `unassignedTokens + powerBase.length + playerCrisisTokensCount + poolTokens === 14`
2. **بازتولیدپذیری کامل (Seeded Determinism):** با بذر یکسان و تنظیمات یکسان، دقیقاً همان توزیع کارت‌ها، تاس‌ها و نتیجه ساخته می‌شود.
3. **اعتبارسنجی مستقل قبل از اجرا:** `applyPlayerAction` پیش از تغییر وضعیت، همیشه `validateAction(prevState, action)` را صدا می‌زند و کنش غیرقانونی را با خطا رد می‌کند.
4. **عدم نشت اطلاعات پنهان:** هوش مصنوعی در `ai.ts` فقط به `PublicRivalView` دسترسی دارد.

---

## ۳. اصلاحات ممیزی موتور قوانین (نسخهٔ ۱.۷) / Resolved Engine Fixes

| اولویت / Priority | بخش / Area | اصلاح انجام‌شده / Fix Applied |
| --- | --- | --- |
| بحرانی / Critical | `validateAction` | اعتبارسنجی کامل و مستقل مالکیت، آماده بودن، ویژگی/پشتیبان کودتا، نبود کارت تکراری، تطبیق دقیق `keyNumber` در بحران، محدودهٔ صحیح `popSpend`، سقف ۲ کارت در `Communications Failures` (روی مهاجم، مدافع و مجموع دفاع+یاوران)، و اعتبارسنجی تمام سایر اکشن‌ها |
| بالا / High | `Help Thy Neighbor` (بند 9.3) | حذف محدودیت فقط به `coalition`؛ تابع `chooseHelpThyNeighborAssists` اکنون اجازه می‌دهد **هر بازیکن غیرحذف‌شده** با **۱ یا چند کارت واجد شرایط** کمک کند و پاداش `+1 Pop` را در صورت پیروزی مدافع بگیرد |
| بالا / High | `THREATEN` / `COUP` Pop & Defence (بند 5.14) | `getLegalActions` تمام مقادیر `0..popTokens` (یا `1..popTokens` برای رئیس‌جمهور در تهدید)، گزینه‌های کمینه/بیشینهٔ کارت‌ها و هر دو جایزهٔ کودتا را تولید می‌کند؛ `chooseDefenderResponse` با `defenseHoldProbability` تمام ترکیب‌های مجاز دفاع را ارزیابی می‌کند و انتخاب صریح `defenderExhaustUids`، `defenderPopSpend` و `helpThyNeighborAssists` نیز پشتیبانی می‌شود |
| متوسط / Medium | `CONSOLIDATE` (بند 5.16) | حذف شرط `unassignedTokens === 0`؛ گزینهٔ آزاد کردن مهره از هر گروه (غیر از آخرین گروه — منع خودکشی) و عامل در پایگاه قدرت همیشه تولید می‌شود |

تست‌های رگرسیون در `src/game/engine.test.ts` (۱۱ تست، همگی موفق با `npm test`).

### هماهنگی وابستگی‌های ساخت / Build Dependency Alignment
- `devDependencies.esbuild` روی `^0.28.0` تنظیم و فایل `package-lock.json` (`lockfileVersion: 3`) ثبت شده است تا تداخل peer dependency بین `vite@8.4.6` و `esbuild@0.25.x` کاملاً برطرف شود.
- کل درخت وابستگی‌ها با یک نسخهٔ واحد `esbuild@0.28.2` (در ریشه، `vite@8.4.6` و `tsx@4.23.16`) هماهنگ است و `npm install` عادی بدون `--force` یا `--legacy-peer-deps` روی دسکتاپ و Termux اجرا می‌شود.

---

## ۴. گزارش شفاف ۸ اختلاف میان منابع اصلی / 8 Source Discrepancies Audit

این ۸ مورد عمداً بدون اختراع قانون فرضی در `src/game/glossary.ts` (`DISCREPANCIES_AUDIT`) ثبت شده‌اند:

1. **تعداد و رنگ مهره‌ها (`بند 2.2` vs `chair-ctrs-13-nov-22.pdf`):** دفترچه می‌گوید ۸۸ شمارنده و ۱۲ مهرهٔ محبوبیت (`green, purple, tan, grey, turquoise`)، اما PDF شامل ۱۳ مهرهٔ Pop و رنگ‌های گل سبز، ستارهٔ رز، خورشید زرد، پرندهٔ خاکستری و سرنیزهٔ آبی (مجموع ۸۹ شمارنده) است.
2. **ترتیب بخش‌های مرحلهٔ پایانی (`بند 4.0` vs `بند 6.0` & PAC):** بخش 6.0 و کارت یادآور رسمی ۵ نوامبر ۲۰۲۵ اجرا می‌شوند (`6.1 Housekeeping → 6.2 Crisis Resolution → 6.3 Scoring Round`).
3. **ویژگی‌های کارت `Medias Populares`:** مثال بند 5.12 می‌گوید `Business, Government`؛ اما PDF اصلی (صفحه ۲، خانه ۴) و CSV (ردیف ۱۳) آن را `Government, Media` ثبت کرده‌اند. موتور از کارت PDF پیروی می‌کند.
4. **نام کارت `Church of the New Lighter`:** مثال بند 8.3 می‌گوید `Light`؛ PDF اصلی (صفحه ۳، خانه ۴) `Lighter` است.
5. **اختصار `CM` روی چند کارت بحران:** اصطلاح قدیمی‌تر برای `Agora` (میدان)؛ متن انگلیسی اصلی حفظ شده و روی `Agora` اجرا می‌شود.
6. **توضیح ناقص `Presidente may interrupt` در PAC:** سازوکار وقفه‌زدن خارج از نوبت در دفترچه وجود ندارد؛ فقط تهدید بازیکنان کنارکشیده در نوبت خود با خرج ۱ محبوبیت پیاده‌سازی شده است.
7. **عبارت `Fully controlled` روی کارت‌های امتیازشماری:** معادل `controlled` (بند 8.2 — داشتن ۱ مهرهٔ نفوذ روی کارت).
8. **اختیاری بودن ۶ کارت `Power Shift` (بند 9.3):** به‌صورت پیش‌فرض خاموش و قابل فعال‌سازی در صفحهٔ شروع.
