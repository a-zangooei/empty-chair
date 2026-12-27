/**
 * Offline, bundled How-to-Play guide and Complete Rules reference (v1.7, 10 Dec 2025)
 * for The Chair Is Empty by Brian Train. Zero external dependencies, zero  symbols.
 */

export interface DocSection {
  id: string;
  titleFa: string;
  titleEn: string;
  paragraphsFa: string[];
  paragraphsEn: string[];
  bulletsFa?: string[];
  bulletsEn?: string[];
  table?: {
    headersFa: string[];
    headersEn: string[];
    rowsFa: string[][];
    rowsEn: string[][];
  };
}

export const HOW_TO_PLAY_SECTIONS: DocSection[] = [
  {
    id: 'turn-flow',
    titleFa: '۱. یک دور عادی بازی چطور پیش می‌رود؟',
    titleEn: '1. How Does a Typical Game-turn Work?',
    paragraphsFa: [
      'در بازی «صندلی خالی است» (The Chair Is Empty)، بازیکنان هم‌زمان برای ساخت پایگاه قدرت خود رقابت می‌کنند و از سر ناچاری برای مهار بحران‌های کشور همکاری می‌کنند. هر دور بازی سه مرحله دارد:',
    ],
    paragraphsEn: [
      'In The Chair Is Empty, players simultaneously compete to build their Power Base and grudgingly cooperate to contain national Crises. Each Game-turn has three parts:',
    ],
    bulletsFa: [
      'شروع دور و کشیدن کارت (بند 5.0): یک بحران از دستهٔ بحران‌های قریب‌الوقوع (Doom Pile) در میدان رو می‌شود و هر ۴ بازیکن ۳ کارت می‌کشند. بحران‌ها و کارت‌های تغییر موازنه فوراً وسط میز قرار می‌گیرند و گروه‌ها، عامل‌ها، امتیازشماری‌ها و دستورکارهای پنهان به دست بازیکن می‌روند.',
      'نوبت‌های متوالی بازیکنان (بند 5.1): از آغازگر به سمت چپ، هر بازیکن ۱ کنش انجام می‌دهد (مثلاً گرفتن کنترل گروه/عامل، مشارکت در بحران، تهدید رقیب، کودتا، بازآرایی پایگاه قدرت یا بازی کردن امتیازشماری). همچنین می‌تواند با پرداخت ۱ مهرهٔ نفوذ یا محبوبیت (یا عامل ویژه) ۱ کنش دوم هم انجام دهد. نوبت‌ها تا زمانی که همه کنار بکشند (Pass) ادامه می‌یابد.',
      'مرحلهٔ پایانی (بند 6.0): ابتدا خانه‌تکانی (بررسی حذف، بازیابی کارت‌ها، محبوبیت رئیس‌جمهور ماندگار، پاک‌سازی میدان و انتقال نشان آغازگر به چپ)، سپس حل بحران‌ها (پاداش یا جریمه) و در نهایت اجرای امتیازشماری‌های باقی‌مانده در میدان.',
    ],
    bulletsEn: [
      'Card Draw Segment (Section 5.0): Reveal 1 Crisis from the Doom Pile into the Agora, then deal 3 cards to each player. Crises and Power Shifts go straight into the Agora; Groups, Agents, Scoring Rounds, and Hidden Agendas go into hands.',
      'Player-turn Segments (Section 5.1): Going left from the First Player, each active player takes 1 action (plus an optional 2nd action by spending 1 Player or Pop Token, or exhausting an eligible Agent). Turns continue until all players Pass.',
      'Final Phase (Section 6.0): Housekeeping (elimination check, refresh all cards, Presidente survival Pop, clean up Agora, pass First Player left), then Crisis Resolution (rewards/penalties), then Scoring Round.',
    ],
  },
  {
    id: 'scoring-win',
    titleFa: '۲. چطور امتیاز و پیروزی به دست می‌آوریم؟',
    titleEn: '2. How Do You Score Points and Win?',
    paragraphsFa: [
      'بازی با حذف یک بازیکن یا اجرای چهارمین کارت امتیازشماری به پایان می‌رسد. بازیکنی که بیشترین امتیاز (VP) را داشته باشد برنده است و در صورت تساوی، رئیس‌جمهور فعلی برنده خواهد بود.',
    ],
    paragraphsEn: [
      'The game ends when any player is eliminated or after the 4th Scoring Round executes. Highest total VP wins; El Presidente wins all ties regardless of VP total.',
    ],
    bulletsFa: [
      'مشارکت در بحران‌ها: در بحران حل‌شده، هر مهره به اندازهٔ «عدد کلیدی» امتیاز می‌دهد. در بحران حل‌نشده فقط سهم‌گذار برتر امتیاز می‌گیرد.',
      'مراحل امتیازشماری (۴ بار در کل بازی): برای هر ویژگی منطبق روی گروه‌ها و عامل‌های تحت کنترل ۱ امتیاز می‌گیرید (کارت دو یا سه‌ویژگی می‌تواند ۲ یا ۳ امتیاز بدهد).',
      'کودتای موفق: کسب جمع دو تاس امتیاز (و ۱ محبوبیت) یا کسر همان مقدار از رئیس‌جمهور قبلی.',
      'دستورکار پایان بازی (بند 8.3): ساخت مجموعه‌های هم‌ویژگی از کارت‌های پایگاه قدرت و بحران‌های داخل ذخیره (Stash) با امتیاز تصاعدی ۵ / ۱۰ / ۱۵.',
    ],
    bulletsEn: [
      'Crisis Contributions: On a resolved Crisis, each contributed token scores Key Number VP. On an unresolved Crisis, only the top contributor scores.',
      'Scoring Rounds (4 per game): +1 VP per matching Keyword across controlled Groups and Agents (multi-keyword cards can score 2 or 3 VP).',
      'Successful Coup: Gain the sum of both dice in VP (+1 Pop), or deduct that sum from the previous El Presidente.',
      'End-Game Agenda Sets (Section 8.3): Non-overlapping sets matching your Personality Agenda or one Stashed Hidden Agenda score 5 / 10 / 15 VP escalating.',
    ],
  },
  {
    id: 'simulator-guide',
    titleFa: '۳. راهنمای یادگیری در این شبیه‌ساز',
    titleEn: '3. Learning With This Simulator',
    paragraphsFa: [
      'این شبیه‌ساز برای تماشای مرحله‌به‌مرحلهٔ یک مسابقه واقعی چهارنفره و یادگیری عملی قوانین طراحی شده است.',
    ],
    paragraphsEn: [
      'This simulator is designed so you can watch a full 4-player match step by step and learn the rules in action.',
    ],
    bulletsFa: [
      'در صفحهٔ شروع روی «شروع مسابقه چهارنفره» بزنید. قوانین اختیاری (مانند تغییر موازنه) به‌صورت پیش‌فرض خاموش‌اند و در صورت تمایل قابل فعال‌سازی هستند.',
      'دکمهٔ «تماشاگر» در نوار بالا دست و ذخیرهٔ (Stash) پنهان بازیکنان را نشان می‌دهد و دکمهٔ «آموزش» تحلیل قانون، دلیل تصمیم هوش مصنوعی و اصطلاحات جدید را باز می‌کند.',
      'با دکمهٔ «گام بعدی» (یا کلید Space) بازی را گام‌به‌گام جلو ببرید یا با «خودکار» سرعت تماشا را کنترل کنید.',
      'روی هر کارت کلیک کنید تا متن کامل قانون (فارسی و انگلیسی کنار هم) را ببینید.',
      'در تب «رویدادها»، با دکمهٔ «بازبینی» می‌توانید میز بازی را دقیقاً به هر لحظهٔ قبلی برگردانید.',
    ],
    bulletsEn: [
      'Click Start from the setup screen (optional rules like Power Shifts default to OFF and can be toggled on).',
      'Spectator mode reveals hidden hands and Stashes; Learning mode explains every rule, AI reasoning, alternatives, and new glossary terms.',
      'Step through turns with Next Step (or Spacebar), or toggle Auto-Play and playback speed.',
      'Click any card to view its clean unified Persian + English rules text.',
      'Use Rewind inside the Event Log tab to jump the board back to any earlier moment.',
    ],
  },
  {
    id: 'beginner-tips',
    titleFa: '۴. پنج نکتهٔ کلیدی برای شروع',
    titleEn: '4. Five Key Beginner Tips',
    paragraphsFa: [],
    paragraphsEn: [],
    bulletsFa: [
      'هرگز آخرین گروه خود را رها نکنید! حتی در کنش بازآرایی (Consolidate) مجاز نیست، چون حذف شدن کل بازی را پایان می‌دهد.',
      'مهرهٔ محبوبیت (Pop) بسیار ارزشمند است: هم در تهدید و کودتا ۱+ نیرو می‌دهد و هم در پایان بازی جایگزین یک کارت در هر مجموعه می‌شود.',
      'ترتیب چپ به راست روی بحران تعیین‌کننده است: در تساوی تعداد مهره، بازیکنی که زودتر مهره گذاشته پاداش می‌برد؛ اما آخرین سهم‌گذار کارت بحران را در ذخیره (Stash) برمی‌دارد.',
      'زمان‌بندی کارت امتیازشماری مهم است: اگر خودتان آن را بازی کنید، می‌توانید ۱ ویژگی را برای همه حذف کنید تا رقیبان امتیاز نگیرند.',
      'حکم تساوی نهایی: در برابر بودن امتیاز کل، رئیس‌جمهور فعلی برنده است.',
    ],
    bulletsEn: [
      'Never give up your last Group — even Consolidate forbids it, because elimination immediately ends the game.',
      'Pop Tokens are golden: they add +1 Force in Threatens/Coups AND act as 1 wildcard per end-game set.',
      'Left-to-right order on a Crisis matters: ties for most tokens break to the earliest contributor (Reward), while the last contributor keeps the card in Stash.',
      'Time Scoring Rounds carefully: playing one from hand lets you ignore 1 Keyword for everyone.',
      'El Presidente wins all final VP ties regardless of score.',
    ],
  },
];

export const FULL_RULES_SECTIONS: DocSection[] = [
  {
    id: 'intro',
    titleFa: '۱. معرفی و هدف بازی (بند 1.0)',
    titleEn: '1. Introduction & Goal (Section 1.0)',
    paragraphsFa: [
      'بازی «صندلی خالی است» (The Chair Is Empty، نسخهٔ 1.7 مورخ ۱۰ دسامبر ۲۰۲۵ اثر Brian Train) یک بازی کارتی برای ۳ تا ۵ بازیکن (در این شبیه‌ساز ۴ بازیکن) است که پس از درگذشت خسوس شاوس (Jesus Shaves) در کشور خیالی ویرتوالیا (Virtualia) رخ می‌دهد.',
      'بازیکنان هم‌زمان برای ساخت پایگاه قدرت خود رقابت می‌کنند و برای جلوگیری از فروپاشی کشور ناچار به همکاری در مهار بحران‌ها هستند. بازی با حذف یک بازیکن یا اجرای چهارمین کارت امتیازشماری تمام می‌شود و دارندهٔ بیشترین امتیاز (VP) برنده است.',
    ],
    paragraphsEn: [
      'The Chair Is Empty (v1.7, 10 Dec 2025, by Brian Train) is a card game for 3–5 players (4 players in this simulator) set in Virtualia after the death of Jesus Shaves.',
      'Players compete to build their Power Base while reluctantly cooperating to resolve national Crises. Highest VP wins when the game ends (elimination or 4th Scoring Round).',
    ],
  },
  {
    id: 'components',
    titleFa: '۲. اجزای بازی و مفاهیم پایه (بند 2.0)',
    titleEn: '2. Components & Core Concepts (Section 2.0)',
    paragraphsFa: [
      'هر بازیکن ۱۴ مهرهٔ نفوذ (Player Tokens) دارد که در ابتدای بازی ۵ عدد روی گروه‌های کنترل‌شده، ۵ عدد آزاد در پایگاه قدرت و ۴ عدد در بانک (Pool) هستند. در بانک مشترک ۱۲ مهرهٔ محبوبیت (Pop Tokens)، نشان امتیاز (۰ تا ۴۹ و +۵۰)، نشان آغازگر و ۲ تاس شش‌وجهی قرار دارد.',
      'شش ویژگی (Keyword) اصلی بازی عبارت‌اند از: نظامی (Armed)، تجاری (Business)، تبهکار (Criminal)، دولتی (Government)، رسانه (Media) و اجتماعی (Social).',
    ],
    paragraphsEn: [
      'Each player has 14 Player Tokens (setup: 5 on Groups, 5 unassigned in Power Base, 4 in Pool). The shared supply has 12 Pop Tokens (13 printed on the counter sheet PDF), VP Track (0–49 / +50), First Player marker, and 2 six-sided dice.',
      'The six Keywords are Armed, Business, Criminal, Government, Media, and Social.',
    ],
    table: {
      headersFa: ['دستهٔ کارت', 'تعداد', 'کارکرد'],
      headersEn: ['Card Category', 'Count', 'Role'],
      rowsFa: [
        ['گروه‌ها (Groups)', '30', 'دارای ۱ تا ۳ ویژگی و گاهی پشتیبان کودتا'],
        ['بحران‌ها (Crises)', '24', 'دارای ویژگی، عدد کلیدی، پاداش، جریمه و ۵ خانهٔ مشارکت'],
        ['تغییر موازنه (Power Shifts)', '6', 'رویدادهای موقت یک‌دوره‌ای (اختیاری — بند 9.3)'],
        ['شخصیت‌ها (Personalities)', '15', 'دارای ۱ ویژگی، توانایی ویژه و دستورکار پایان بازی'],
        ['عامل‌ها (Agents)', '15', 'توانایی در کنترل (همیشه فعال) و وابسته (با ازکارافتادن)'],
        ['رئیس‌جمهور (El Presidente)', '1', 'مقام ریاست‌جمهوری با قواعد ویژهٔ بند 7.1'],
        ['امتیازشماری (Scoring Rounds)', '4', 'امتیازدهی دوره‌ای؛ هرگز دور ریخته نمی‌شود'],
        ['دستورکارهای پنهان (Hidden Agendas)', '8', 'جایگزین دستورکار شخصیت در صورت بودن در Stash'],
        ['یادآور (Reminders)', '5', 'خلاصهٔ ترتیب بازی و قواعد تهدید/کودتا'],
      ],
      rowsEn: [
        ['Groups', '30', '1–3 Keywords; some assist Coups'],
        ['Crises', '24', 'Keywords, Key Number, Reward, Penalty, 5 boxes, optional Chronic'],
        ['Power Shifts', '6', 'Temporary 1-turn modifiers (optional — Section 9.3)'],
        ['Personalities', '15', '1 Keyword, special ability, end-game Agenda'],
        ['Agents', '15', 'Controlled passive + Affiliated exhaust ability'],
        ['El Presidente', '1', 'Presidential office rules (Section 7.1)'],
        ['Scoring Rounds', '4', 'Periodic scoring; never discarded'],
        ['Hidden Agendas', '8', 'Alternate end-game scoring if kept in Stash'],
        ['Reminders', '5', 'Sequence of play summary'],
      ],
    },
    bulletsFa: [
      'کنترل (Control): قرار داشتن دقیقاً ۱ مهرهٔ نفوذ روی گروه یا عامل در پایگاه قدرت.',
      'از کار انداختن / بازیابی (Exhaust / Refresh): چرخاندن کارت پس از مصرف توانایی، مشارکت یا نبرد. همهٔ کارت‌ها در خانه‌تکانی بازیابی می‌شوند.',
      'حذف بازیکن (Elimination): اگر در آغاز بخش خانه‌تکانی بازیکنی هیچ گروهی تحت کنترل نداشته باشد، بازی فوراً به پایان می‌رسد.',
    ],
    bulletsEn: [
      'Control: Exactly 1 Player Token placed on a Group or Agent in a Power Base.',
      'Exhaust / Refresh: Exhausted cards cannot be used until refreshed during Housekeeping.',
      'Elimination: Controlling 0 Groups at the start of Housekeeping ends the game immediately.',
    ],
  },
  {
    id: 'setup',
    titleFa: '۳. چیدمان آغاز بازی (بند 3.0)',
    titleEn: '3. Setup & Zones (Section 3.0)',
    paragraphsFa: [
      'میدان (Agora) ناحیهٔ عمومی و روباز وسط میز است؛ دستهٔ دورریخته‌ها (Discard Pile) روباز و به ترتیب زمانی است؛ دستهٔ قریب‌الوقوع (Doom Pile) ۱۲ بحران پشت‌رو است و پایگاه قدرت (Power Base) هر بازیکن شامل شخصیت، گروه‌ها و عامل‌های تحت کنترل، مهره‌های آزاد و محبوبیت، دست (Hand) و ذخیرهٔ پشت‌رو (Stash) است.',
    ],
    paragraphsEn: [
      'The Agora is the face-up central area; Discard Pile is ordered face-up; Doom Pile holds 12 face-down Crises; each Power Base holds Personality, controlled Groups/Agents, unassigned & Pop tokens, Hand, and face-down Stash.',
    ],
    bulletsFa: [
      'هر بازیکن ۳ شخصیت می‌کشد و ۱ شخصیت نگه می‌دارد.',
      'هر بازیکن ۶ گروه می‌گیرد: ۵ گروه را با مهرهٔ نفوذ کنترل می‌کند و ۱ گروه را روباز در دورریخته‌ها می‌گذارد.',
      '۲۴ بحران به دو دستهٔ ۱۲تایی تقسیم می‌شوند: یکی Doom Pile و دیگری وارد دستهٔ اصلی (Draw Deck).',
      'باقیماندهٔ گروه‌ها + ۱۲ بحران + ۱۵ عامل + ۸ دستورکار پنهان (+ ۶ تغییر موازنه در صورت فعال بودن) به ۴ دستهٔ مساوی تقسیم شده، در هر دسته ۱ کارت امتیازشماری بُر می‌خورد و روی هم چیده می‌شوند.',
      'آغازگر تصادفی انتخاب می‌شود و بازیکن سمت راست او بازی را به‌عنوان رئیس‌جمهور آغاز می‌کند.',
      'محدودیت‌های دور اول فقط: کودتا ممنوع است و رئیس‌جمهور در خانه‌تکانی دور اول محبوبیت بقا دریافت نمی‌کند.',
    ],
    bulletsEn: [
      'Each player draws 3 Personalities and keeps 1.',
      'Each player receives 6 Groups: controls 5 with Player Tokens and discards 1 face-up.',
      'Split 24 Crises into 2 piles of 12 (Doom Pile vs Draw Deck).',
      'Shuffle remaining Groups + 12 Crises + 15 Agents + 8 Hidden Agendas (+ 6 Power Shifts if enabled), split into 4 quarters, shuffle 1 Scoring Round into each, and stack.',
      'Pick a random First Player; the player to their right starts as El Presidente.',
      'Turn 1 restrictions only: No Coups, and El Presidente does not gain survival Pop in Housekeeping.',
    ],
  },
  {
    id: 'sequence',
    titleFa: '۴. ترتیب کامل هر دور (بند 4.0 و 6.0)',
    titleEn: '4. Sequence of Play (Sections 4.0 & 6.0)',
    paragraphsFa: [
      'در دفترچهٔ اصلی میان خلاصهٔ بند 4.0 و متن تفصیلی بند 6.0 تفاوت ترتیب وجود دارد؛ مطابق متن تفصیلی بند 6.0 و کارت یادآور رسمی ۵ نوامبر ۲۰۲۵، ترتیب اجرایی این شبیه‌ساز به صورت زیر است:',
    ],
    paragraphsEn: [
      'Following detailed Section 6.0 and the official 5 Nov 2025 Player Aid Card (since Section 6.2 explicitly depends on the new First Player passed in 6.1):',
    ],
    bulletsFa: [
      'بخش کشیدن کارت (بند 5.0): رو کردن ۱ بحران از Doom Pile در میدان + کشیدن ۳ کارت توسط هر بازیکن (بحران و تغییر موازنه فوراً به میدان می‌روند؛ بقیه به دست).',
      'نوبت‌های بازیکنان (بند 5.1): از آغازگر به چپ؛ هر نوبت ۱ کنش (و حداکثر ۱ کنش دوم با پرداخت ۱ مهرهٔ نفوذ یا محبوبیت، یا عامل دارای کنش دوم رایگان) تا همه Pass کنند.',
      'خانه‌تکانی (بند 6.1): بررسی حذف بازیکن ← بازیابی همهٔ کارت‌ها ← +۱ محبوبیت برای رئیس‌جمهور ماندگار (از دور ۲ به بعد) ← دور ریختن گروه‌ها/عامل‌ها/تغییر موازنه‌ها و دستورکارهای پنهان باقی‌مانده در میدان ← انتقال نشان آغازگر به چپ.',
      'حل بحران‌ها (بند 6.2): آغازگر جدید ترتیب حل بحران‌های میدان را تعیین می‌کند.',
      'امتیازشماری (بند 6.3): هر کارت امتیازشماری موجود در میدان با تمام ۳ ویژگی امتیازدهی و از بازی خارج می‌شود.',
    ],
    bulletsEn: [
      'Card Draw Segment (Section 5.0): Reveal 1 Doom Pile Crisis into the Agora; deal 3 cards per player.',
      'Player-turn Segments (Section 5.1): Going left from First Player, take 1 action (+ optional 2nd action for 1 Token or free-2nd-action Agent) until all Pass.',
      'Housekeeping (Section 6.1): Elimination check -> refresh all cards -> +1 Pop to surviving Presidente (Turn 2+) -> discard leftover loose Groups/Agents/Power Shifts/Hidden Agendas from Agora -> pass First Player left.',
      'Crisis Resolution (Section 6.2): New First Player orders Crisis resolution.',
      'Scoring Round (Section 6.3): Any Scoring Round in the Agora scores all 3 Keywords and exits play.',
    ],
  },
  {
    id: 'actions',
    titleFa: '۵. هفت کنش قانونی (بند 5.11 تا 5.17)',
    titleEn: '5. The Seven Legal Actions (Sections 5.11–5.17)',
    paragraphsFa: [],
    paragraphsEn: [],
    bulletsFa: [
      'کنترل کارت (بند 5.11): انتقال ۱ گروه یا عامل از دست یا میدان به پایگاه قدرت با گذاشتن ۱ مهرهٔ نفوذ آزاد روی آن.',
      'مشارکت یا حل فوری بحران (بند 5.12): از کار انداختن دقیقاً برابر «عدد کلیدی» کارت آماده با حداقل ۱ ویژگی مشترک + گذاشتن ۱ مهره در اولین خانهٔ خالی از چپ به راست (سقف کل ۴ مهره، یا ۵ با قانون اختیاری بند 9.5). یا دور ریختن ۱ مهرهٔ نفوذ/محبوبیت برای حل فوری بحران.',
      'توانایی عامل (بند 5.13): اثر Controlled با کنترل فعال است؛ اثر Affiliated فقط با هم‌ویژگی بودن عامل با شخصیت و از کار انداختن عامل اجرا می‌شود.',
      'تهدید و کودتا (بند 5.14): رئیس‌جمهور تهدید نمی‌شود (فقط کودتا) و بازیکن کنارکشیده را فقط رئیس‌جمهور (با خرج حداقل ۱ محبوبیت در صورت داشتن) تهدید می‌کند. در تهدید مهاجم حداقل ۱ کارت هم‌ویژگی و مدافع ۰+ کارت از کار می‌اندازد و هر دو می‌توانند هر تعداد محبوبیت در اختیار دارند خرج کنند؛ سپس هر دو ۱ تاس d6 می‌ریزند. در پیروزی مهاجم، مدافع ۱ مهره از دست می‌دهد (و اگر دفاع < نیروی کارتی مهاجم بود، مهاجم ۱ محبوبیت می‌گیرد). در تساوی یا شکست، مهاجم ۱ مهره می‌بازد و مدافع ۱ محبوبیت می‌گیرد. کودتا فقط علیه رئیس‌جمهور از دور ۲ به بعد، فقط با کارت‌های پشتیبان کودتا و با +۱ دفاع خودکار رئیس‌جمهور مجاز است.',
      'بازی کردن کارت از دست یا ذخیره (بند 5.15): کارت امتیازشماری از دست اجرا می‌شود و بازیکن اجراکننده می‌تواند ۱ ویژگی را برای همه حذف کند. بحران از Stash فقط جریمه‌اش را اجرا می‌کند و سپس عادی دور ریخته یا مزمن به میدان برگردانده می‌شود.',
      'بازآرایی پایگاه قدرت (بند 5.16): هر ترکیبی از آزاد کردن مهره از گروه/عامل (منع خودکشی: آخرین گروه نباید رها شود)، دور ریختن ۱ گروه برای آزادی مهره + ۱ مهره از بانک، و گذاشتن ۱ دستورکار پنهان در Stash.',
      'کنار کشیدن (بند 5.17): دور ریختن همهٔ کارت‌های دست (داشتن کارت امتیازشماری در دست مانع Pass است) و خروج از ادامهٔ دور.',
    ],
    bulletsEn: [
      'Take Control (5.11): Move 1 Group or Agent from hand or Agora to Power Base by placing 1 unassigned token.',
      'Contribute / Immediate Resolve Crisis (5.12): Exhaust exactly Key Number ready matching cards and place 1 token left-to-right (max 4 tokens, or 5 with 9.5); or discard 1 token to immediately resolve.',
      'Use Agent Ability (5.13): Controlled effects are passive while controlled; Affiliated effects require matching Personality Keyword and exhausting the Agent.',
      'Threaten or Coup (5.14): El Presidente cannot be Threatened (only Couped) and may Threaten anyone (must spend at least 1 Pop if available). Both sides may spend any available Pop Tokens (+1 each) and roll 1d6. Attacker wins strictly higher; defender wins ties (+1 Pop). Coups require Assists Coup cards, are forbidden on Turn 1, and grant El Presidente +1 automatic defence.',
      'Play Card from Hand/Stash (5.15): Play a Scoring Round from hand (may ignore 1 Keyword for everyone) or a Crisis from Stash (executes Penalty only).',
      'Consolidate Power Base (5.16): Any combination of freeing tokens (No Suicides rule protects your last Group), discarding 1 Group for +1 Pool token, and placing 1 Hidden Agenda into Stash.',
      'Pass (5.17): Discard remaining hand (forbidden while holding a Scoring Round) and sit out the rest of the Game-turn.',
    ],
  },
  {
    id: 'crisis-resolution',
    titleFa: '۶. حل بحران‌ها (بند 6.2)',
    titleEn: '6. Crisis Resolution (Section 6.2)',
    paragraphsFa: [
      'بحران حل‌شده (مهره‌ها برابر یا بیشتر از عدد کلیدی): هر مشارکت‌کننده به اندازهٔ «تعداد مهره × عدد کلیدی» امتیاز می‌گیرد؛ دارندهٔ بیشترین مهره (تساوی به سود سهم‌گذار زودتر / چپ‌تر) پاداش را می‌برد؛ آخرین سهم‌گذار کارت بحران را پشت‌رو در Stash می‌گذارد.',
      'بحران حل‌نشده (مهره‌ها کمتر از عدد کلیدی): فقط دارندهٔ بیشترین مهره (تساوی به چپ) امتیاز می‌گیرد؛ جریمهٔ کارت اجرا می‌شود؛ بحران عادی به دورریخته‌ها می‌رود و بحران مزمن (Chronic) در میدان می‌ماند.',
    ],
    paragraphsEn: [
      'Resolved (tokens >= Key Number): Every contributor scores (tokens x Key Number) VP; highest contributor (ties break left) receives the Reward; the last contributor places the Crisis face-down into their Stash.',
      'Unresolved (tokens < Key Number): Only the highest contributor (ties break left) scores VP; the Penalty fires; normal Crises are discarded while Chronic Crises remain in the Agora.',
    ],
  },
  {
    id: 'presidente',
    titleFa: '۷. امتیازات رئیس‌جمهور (بند 7.1)',
    titleEn: '7. El Presidente (Section 7.1)',
    paragraphsFa: [],
    paragraphsEn: [],
    bulletsFa: [
      'هر دور ۱ مشارکت رایگان در هر بحران (با هر ویژگی‌ای) با از کار انداختن کارت رئیس‌جمهور.',
      'مصونیت در برابر تهدید (فقط کودتا مجاز است) + دفاع خودکار +۱ در برابر کودتا حتی اگر کارت ازکارافتاده باشد.',
      'اجازهٔ تهدید هر بازیکن (حتی کنارکشیده) با خرج حداقل ۱ محبوبیت در صورت داشتن محبوبیت.',
      'دریافت +۱ محبوبیت در خانه‌تکانی اگر در ابتدای دور و در خانه‌تکانی رئیس‌جمهور باشد (غیر از دور اول).',
    ],
    bulletsEn: [
      '1 free contribution per Game-turn to any Crisis (any Keyword) by exhausting the El Presidente card.',
      'Immune to Threaten (only Coup allowed) with automatic +1 Force in Coup defence even when exhausted.',
      'May Threaten any player (even Passed); must spend at least 1 Pop if available.',
      '+1 Pop in Housekeeping if holding office at the start of the Game-turn (Turn 2+).',
    ],
  },
  {
    id: 'endgame',
    titleFa: '۸. امتیازشماری و پایان بازی (بند 8.0 تا 8.3)',
    titleEn: '8. Scoring & Game End (Sections 8.0–8.3)',
    paragraphsFa: [
      'در پایان بازی هر بازیکن از دستورکار شخصیت خود یا دقیقاً یکی از دستورکارهای پنهان داخل Stash (نه دست!) امتیاز می‌گیرد. هر کارت یا مهره فقط در یک مجموعه و برای یک ویژگی مصرف می‌شود و حداکثر ۱ مهرهٔ محبوبیت جایگزین (Wildcard) در هر مجموعه مجاز است (به جز شخصیت El Soplete).',
      'امتیاز مجموعه‌ها تصاعدی است: مجموعهٔ اول ۵ امتیاز، دوم ۱۰ امتیاز، سوم و هر مجموعهٔ بعدی ۱۵ امتیاز. در تساوی امتیاز کل، برنده همیشه رئیس‌جمهور فعلی است.',
    ],
    paragraphsEn: [
      'At game end, score using your Personality Agenda OR exactly one Hidden Agenda in Stash (never hand). Each card/token counts for at most one set and one Keyword. Max 1 Pop Token wildcard per set (disabled for El Soplete).',
      'Set scoring escalates: 1st = 5 VP, 2nd = 10 VP, 3rd+ = 15 VP each. El Presidente wins all ties regardless of total VP.',
    ],
  },
  {
    id: 'optional',
    titleFa: '۹. قوانین اختیاری (پیش‌فرض: غیرفعال — بند 9.0)',
    titleEn: '9. Optional Rules (Default: OFF — Section 9.0)',
    paragraphsFa: [],
    paragraphsEn: [],
    bulletsFa: [
      'دستهٔ کم‌عمق (بند 9.1): خروج تصادفی ۳ بحران، ۲ گروه، ۲ عامل، ۱ دستورکار پنهان (+ ۱ تغییر موازنه در صورت استفاده).',
      'تولید قریب‌الوقوع (بند 9.2): حذف Doom Pile و بُر زدن هر ۲۴ بحران در دستهٔ اصلی.',
      'تغییر موازنه (بند 9.3): افزودن ۶ کارت رویداد موقت یک‌دوره‌ای به دستهٔ اصلی.',
      'هم‌پیاله‌های تبهکار (بند 9.4): اگر رئیس‌جمهور غیرتبهکار کارت تبهکار کنترل کند، در خانه‌تکانی ۱ محبوبیت از دست می‌دهد.',
      'رأی زود و مکرر (بند 9.5): افزایش سقف کل مشارکت روی هر بحران از ۴ به ۵ مهره.',
    ],
    bulletsEn: [
      'Shallow Deck (9.1): Randomly remove 3 Crises, 2 Groups, 2 Agents, 1 Hidden Agenda (+ 1 Power Shift if used).',
      'Doom Generation (9.2): Shuffle all 24 Crises into the Draw Deck (no Doom Pile).',
      'Power Shift Cards (9.3): Add the 6 temporary 1-turn modifier cards.',
      'Criminal Cronies (9.4): Non-Criminal El Presidente controlling Criminal cards loses 1 Pop in Housekeeping.',
      'Vote Early and Often (9.5): Raise max Crisis contributions from 4 to 5 tokens.',
    ],
  },
];
