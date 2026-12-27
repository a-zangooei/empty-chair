import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ALL_CARDS, TOTAL_PHYSICAL_CARDS } from '../game/cards';
import { DISCREPANCIES_AUDIT } from '../game/glossary';
import { CardInstance, CardType } from '../game/types';
import { CardChipButton } from './CardView';
import { InspectPayload } from './PlayerZone';

const FILTER_OPTIONS: Array<{ value: 'ALL' | CardType; labelFa: string }> = [
  { value: 'ALL', labelFa: 'همه' },
  { value: 'Group', labelFa: 'گروه‌ها (۳۰)' },
  { value: 'Crisis', labelFa: 'بحران‌ها (۲۴)' },
  { value: 'Personality', labelFa: 'شخصیت‌ها (۱۵)' },
  { value: 'Agent', labelFa: 'عامل‌ها (۱۵)' },
  { value: 'HiddenAgenda', labelFa: 'دستورکار (۸)' },
  { value: 'PowerShift', labelFa: 'تغییر موازنه (۶)' },
  { value: 'ScoringRound', labelFa: 'امتیازشماری (۴)' },
  { value: 'Presidente', labelFa: 'رئیس‌جمهور (۱)' },
  { value: 'Reminder', labelFa: 'یادآور (۵)' },
];

export function CatalogModal({
  open,
  initialTab = 'cards',
  discardPile,
  onClose,
  onInspectCard,
}: {
  open: boolean;
  initialTab?: 'cards' | 'discard' | 'audit' | 'termux';
  discardPile?: CardInstance[];
  onClose: () => void;
  onInspectCard: (payload: InspectPayload) => void;
}) {
  const [tab, setTab] = useState<'cards' | 'discard' | 'audit' | 'termux'>(initialTab);
  const [filterType, setFilterType] = useState<'ALL' | CardType>('ALL');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const normalizedQuery = query.trim().toLowerCase();
  const filteredCards = ALL_CARDS.filter((c) => {
    if (filterType !== 'ALL' && c.type !== filterType) return false;
    if (!normalizedQuery) return true;
    return (
      c.nameFa.includes(query.trim()) ||
      c.nameEn.toLowerCase().includes(normalizedQuery) ||
      c.rulesFa.includes(query.trim()) ||
      c.rulesEn.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/75 animate-pop"
      role="dialog"
      aria-modal="true"
      aria-label="فهرست کارت‌ها و مستندات منابع"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] bg-[#162621] border border-[#c49a45]/40 rounded-lg shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#e6dcc6]/15 flex items-center justify-between gap-4 bg-[#12201b]">
          <h2 className="text-base font-bold text-[#f7f3e9]">
            مرجع کامل بازی ({TOTAL_PHYSICAL_CARDS} کارت) و گزارش تطبیق منابع
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="w-8 h-8 rounded bg-white/10 hover:bg-white/20 text-[#f7f3e9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-2 border-b border-[#e6dcc6]/12 bg-[#14231e]">
          <button
            type="button"
            onClick={() => setTab('cards')}
            className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
              tab === 'cards' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
            }`}
          >
            فهرست ۱۰۸ کارت
          </button>
          {discardPile !== undefined && (
            <button
              type="button"
              onClick={() => setTab('discard')}
              className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                tab === 'discard' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
              }`}
            >
              دستهٔ دورریخته‌ها ({discardPile.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
              tab === 'audit' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
            }`}
          >
            تطبیق منابع و ابهامات ({DISCREPANCIES_AUDIT.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('termux')}
            className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
              tab === 'termux' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
            }`}
          >
            راهنمای اجرای Termux
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto scroll-thin flex-1">
          {tab === 'cards' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجوی نام فارسی، انگلیسی یا متن قانون..."
                  className="flex-1 rounded border border-[#e6dcc6]/25 bg-[#0f1b17] px-3 py-2 text-xs text-[#f7f3e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c49a45]"
                />
                <div className="flex flex-wrap gap-1">
                  {FILTER_OPTIONS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => setFilterType(f.value)}
                      className={`px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap ${
                        filterType === f.value
                          ? 'bg-[#2a4a3f] text-[#f7f3e9] font-semibold'
                          : 'bg-[#12201b] text-[#b8c4bc] hover:text-[#f7f3e9]'
                      }`}
                    >
                      {f.labelFa}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {filteredCards.map((c) => (
                  <CardChipButton
                    key={c.id}
                    cardId={c.id}
                    onClick={() =>
                      onInspectCard({
                        cardId: c.id,
                        statusTextFa: `نسخهٔ مرجع (${c.quantity} عدد در کل بازی)`,
                      })
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'discard' && discardPile && (
            <div>
              {discardPile.length === 0 ? (
                <p className="text-sm text-[#b8c4bc] text-center py-8">
                  دستهٔ دورریخته‌ها خالی است.
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[#b8c4bc]">
                    کارت‌ها به ترتیب از بالا (جدیدترین) به پایین نمایش داده می‌شوند — مبنای بازیابی
                    کارت‌هایی مانند Crime و Poverty.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {discardPile
                      .slice()
                      .reverse()
                      .map((c, idx) => (
                        <CardChipButton
                          key={c.uid}
                          cardId={c.cardId}
                          onClick={() =>
                            onInspectCard({
                              cardId: c.cardId,
                              statusTextFa: `در دستهٔ دورریخته‌ها (مرتبه از بالا: ${idx + 1})`,
                            })
                          }
                        />
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-3">
              <p className="text-xs text-[#d6ccb6] leading-relaxed">
                طبق قانون وفاداری به منابع اصلی، تمام اختلاف‌ها و ابهامات مشاهده‌شده بین دفترچهٔ
                قوانین (v1.7, 10 Dec 25)، کارت یادآور (5 Nov 25)، برگهٔ شمارنده‌ها و فایل‌های PDF کارت‌ها
                در اینجا به‌طور شفاف ثبت شده‌اند و برای هیچ‌یک قانون فرضی اختراع نشده است.
              </p>
              {DISCREPANCIES_AUDIT.map((item) => {
                const renderRefs = (text: string) =>
                  text.split(/(§\d+(?:\.\d+)?)/g).map((part, i) =>
                    part.startsWith('§') ? (
                      <span key={i} dir="ltr" className="inline-block">
                        {part}
                      </span>
                    ) : (
                      part
                    ),
                  );
                return (
                  <article
                    key={item.id}
                    className="rounded border border-[#e6dcc6]/18 bg-[#12201b] p-3 space-y-1.5"
                  >
                    <h3 className="text-sm font-bold text-[#e6c470]">{renderRefs(item.titleFa)}</h3>
                    <p className="text-xs text-[#f3efe4] leading-relaxed">
                      <strong>تفاوت در منابع: </strong>
                      {renderRefs(item.sourceConflictFa)}
                    </p>
                    <p className="text-xs text-[#b8c4bc] leading-relaxed">
                      <strong className="text-[#d6ccb6]">رویکرد پیاده‌سازی: </strong>
                      {renderRefs(item.resolutionFa)}
                    </p>
                  </article>
                );
              })}
            </div>
          )}

          {tab === 'termux' && (
            <div className="space-y-3 text-xs text-[#e6dcc6] leading-relaxed">
              <p>
                این شبیه‌ساز ۱۰۰٪ محلی و آفلاین کار می‌کند، به هیچ سرویس ابری یا کلید API نیاز ندارد
                و پیشرفت مسابقه را به‌طور خودکار در حافظهٔ مرورگر (localStorage) ذخیره می‌کند.
              </p>
              <div className="rounded bg-[#0e1815] border border-[#e6dcc6]/15 p-3 font-mono text-[11px] text-[#e6c470] space-y-1.5" dir="ltr">
                <div>pkg update &amp;&amp; pkg install nodejs</div>
                <div>cd &lt;project-folder&gt;</div>
                <div>npm install</div>
                <div>npm run build</div>
                <div>npm run preview -- --port 4173 --host 127.0.0.1</div>
              </div>
              <p>
                سپس مرورگر گوشی اندرویدی را باز کرده و به آدرس زیر بروید:
              </p>
              <div className="rounded bg-[#0e1815] border border-[#e6dcc6]/15 px-3 py-2 font-mono text-[11px] text-[#f7f3e9]" dir="ltr">
                http://127.0.0.1:4173
              </div>
              <p className="text-[#b8c4bc]">
                برای اجرای تست‌های خودکار موتور قوانین در Termux:
              </p>
              <div className="rounded bg-[#0e1815] border border-[#e6dcc6]/15 px-3 py-2 font-mono text-[11px] text-[#e6c470]" dir="ltr">
                npx tsx --test src/game/engine.test.ts
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
