import React, { useEffect } from 'react';
import { BookOpen, Play, RotateCcw, Shuffle } from 'lucide-react';
import { AI_ROSTER } from '../game/engine';
import { OptionalRules } from '../game/types';
import { PlayerTokenBadge, PresidentePodiumIcon } from './Icons';

const OPTIONAL_RULES_LIST: Array<{
  key: keyof OptionalRules;
  titleFa: string;
  ref: string;
  descFa: string;
}> = [
  {
    key: 'powerShift',
    titleFa: 'کارت‌های تغییر موازنه (Power Shift)',
    ref: 'بند 9.3',
    descFa: '۶ کارت رویداد که قوانین آن دور را موقتاً تغییر می‌دهند (مثلاً آشوب سایبری یا اختلال ارتباطات).',
  },
  {
    key: 'shallowDeck',
    titleFa: 'دستهٔ کم‌عمق (Shallow Deck)',
    ref: 'بند 9.1',
    descFa: 'خروج تصادفی ۳ بحران، ۲ گروه، ۲ عامل، ۱ دستورکار پنهان (و ۱ تغییر موازنه) برای مسابقه کوتاه‌تر.',
  },
  {
    key: 'doomGeneration',
    titleFa: 'تولید قریب‌الوقوع (Doom Generation)',
    ref: 'بند 9.2',
    descFa: 'حذف دستهٔ Doom Pile؛ همهٔ ۲۴ بحران از ابتدا در دستهٔ اصلی بُر می‌خورند.',
  },
  {
    key: 'criminalCronies',
    titleFa: 'هم‌پیاله‌های تبهکار (Criminal Cronies)',
    ref: 'بند 9.4',
    descFa: 'اگر رئیس‌جمهور تبهکار نباشد اما گروه/عامل تبهکار داشته باشد، در خانه‌تکانی ۱ محبوبیت از دست می‌دهد.',
  },
  {
    key: 'voteEarlyAndOften',
    titleFa: 'رأی زود و مکرر (Vote Early and Often)',
    ref: 'بند 9.5',
    descFa: 'افزایش سقف کل مشارکت در هر بحران از ۴ نفر به ۵ مهره.',
  },
];

export function SetupScreen({
  seedInput,
  onSeedChange,
  onRandomSeed,
  optionalRules,
  onToggleOptionalRule,
  onStart,
  hasSavedGame,
  savedSummaryFa,
  onResumeSaved,
  onOpenCatalog,
}: {
  seedInput: string;
  onSeedChange: (val: string) => void;
  onRandomSeed: () => void;
  optionalRules: OptionalRules;
  onToggleOptionalRule: (key: keyof OptionalRules) => void;
  onStart: () => void;
  hasSavedGame: boolean;
  savedSummaryFa?: string;
  onResumeSaved: () => void;
  onOpenCatalog: (tab: 'guide' | 'rules' | 'cards' | 'audit' | 'termux') => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <main className="min-h-screen felt-surface flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl space-y-6">
        {/* Emblem & Title Lockup */}
        <header className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-lg border border-[#c49a45]/60 bg-[#14231e] text-[#e6c470] shadow-lg mx-auto">
            <PresidentePodiumIcon className="w-8 h-8" />
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#f7f3e9] leading-tight">
            صندلی خالی است
          </h1>
          <p className="font-card-en text-base sm:text-lg text-[#e6c470]" dir="ltr">
            The Chair Is Empty · Brian Train (v1.7)
          </p>
          <p className="text-xs sm:text-sm text-[#d6ccb6] max-w-2xl mx-auto leading-relaxed">
            شبیه‌ساز کامل و کاملاً آفلاینِ بازی رومیزی چهارنفره با موتور قوانین دقیق، ۱۰۸ کارت اصلی،
            چهار بازیکن هوش مصنوعی قانون‌محور و گزارش آموزشی مرحله‌به‌مرحله در نمای تماشاگر.
          </p>
        </header>

        {/* Primary Action Strip */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-7 py-3 rounded-md bg-[#c49a45] hover:bg-[#d4ab54] text-[#14211d] font-bold text-sm inline-flex items-center gap-2 shadow-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7f3e9]"
          >
            <Play className="w-4 h-4 fill-current" />
            شروع مسابقه چهارنفره
          </button>

          {hasSavedGame && (
            <button
              type="button"
              onClick={onResumeSaved}
              className="px-5 py-3 rounded-md border border-[#e6dcc6]/35 bg-[#1b2f28] hover:bg-[#243d34] text-[#f7f3e9] font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              ادامهٔ مسابقه ذخیره‌شده
              {savedSummaryFa && (
                <span className="text-xs font-normal text-[#b8c4bc]">({savedSummaryFa})</span>
              )}
            </button>
          )}
        </div>

        {/* Two-column Setup Panel: 4 AI Roster + Seed & Optional Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 4 AI Players */}
          <section className="rounded-lg border border-[#e6dcc6]/15 bg-[#14231e]/90 p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#f7f3e9] border-b border-[#e6dcc6]/12 pb-2">
              چهار بازیکن هوش مصنوعی (قانون‌محور و آفلاین)
            </h2>
            <div className="space-y-2.5">
              {AI_ROSTER.map((p) => (
                <div
                  key={p.name}
                  className="flex items-start gap-2.5 pb-2.5 border-b border-[#e6dcc6]/10 last:border-b-0 last:pb-0"
                >
                  <PlayerTokenBadge mark={p.mark} color={p.color} size="md" label={p.name} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#f7f3e9]">{p.name}</span>
                      <span className="text-[11px] text-[#e6c470]">{p.archetypeLabelFa}</span>
                    </div>
                    <p className="text-[11.5px] text-[#c8bfab] leading-relaxed mt-0.5">
                      {p.archetypeDescFa}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Seed & Optional Rules */}
          <section className="rounded-lg border border-[#e6dcc6]/15 bg-[#14231e]/90 p-4 space-y-4">
            <div>
              <label
                htmlFor="match-seed-input"
                className="block text-sm font-bold text-[#f7f3e9] mb-1.5"
              >
                بذر تصادفی مسابقه (Seed)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="match-seed-input"
                  type="text"
                  value={seedInput}
                  onChange={(e) => onSeedChange(e.target.value)}
                  className="flex-1 rounded border border-[#e6dcc6]/25 bg-[#0f1b17] px-3 py-2 text-sm text-[#f7f3e9] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c49a45]"
                  dir="ltr"
                  placeholder="virtualia-1925"
                />
                <button
                  type="button"
                  onClick={onRandomSeed}
                  aria-label="تولید بذر تصادفی جدید"
                  className="px-3 py-2 rounded border border-[#e6dcc6]/25 bg-[#1e332c] hover:bg-[#284239] text-[#f7f3e9] inline-flex items-center gap-1.5 text-xs cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  تصادفی
                </button>
              </div>
              <p className="text-[11px] text-[#b8c4bc] mt-1">
                استفاده از یک بذر یکسان، دقیقاً همان توزیع کارت‌ها و همان مسابقه را بازتولید می‌کند.
              </p>
            </div>

            <div className="pt-2 border-t border-[#e6dcc6]/12">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-bold text-[#f7f3e9]">
                  قوانین اختیاری (بند 9.0)
                </h2>
                <span className="text-[10.5px] text-[#b8c4bc]">پیش‌فرض: غیرفعال</span>
              </div>
              <div className="space-y-2">
                {OPTIONAL_RULES_LIST.map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-start gap-2.5 cursor-pointer text-xs text-[#d6ccb6] hover:text-[#f7f3e9]"
                  >
                    <input
                      type="checkbox"
                      checked={optionalRules[opt.key]}
                      onChange={() => onToggleOptionalRule(opt.key)}
                      className="mt-0.5 w-4 h-4 accent-[#c49a45] shrink-0 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-[#f7f3e9]">{opt.titleFa}</span>{' '}
                      <span className="text-[10.5px] text-[#e6c470]">
                        {opt.ref}
                      </span>
                      <div className="text-[10.5px] text-[#b8c4bc] leading-snug mt-0.5">
                        {opt.descFa}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Bottom Quiet Reference Links */}
        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#b8c4bc] pt-1">
          <button
            type="button"
            onClick={() => onOpenCatalog('guide')}
            className="hover:text-[#f7f3e9] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            راهنمای بازی
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenCatalog('rules')}
            className="hover:text-[#f7f3e9] cursor-pointer"
          >
            قوانین کامل
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenCatalog('cards')}
            className="hover:text-[#f7f3e9] cursor-pointer"
          >
            ۱۰۸ کارت اصلی
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenCatalog('audit')}
            className="hover:text-[#f7f3e9] cursor-pointer"
          >
            تطبیق منابع
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenCatalog('termux')}
            className="hover:text-[#f7f3e9] cursor-pointer"
          >
            اجرای آفلاین (Termux)
          </button>
        </footer>
      </div>
    </main>
  );
}
