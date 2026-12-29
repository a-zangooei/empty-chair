import React, { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, ScrollText, X } from 'lucide-react';
import { ALL_CARDS, TOTAL_PHYSICAL_CARDS } from '../game/cards';
import { DISCREPANCIES_AUDIT } from '../game/glossary';
import { DocSection, FULL_RULES_SECTIONS, HOW_TO_PLAY_SECTIONS } from '../game/rulesDocs';
import { CardInstance, CardType } from '../game/types';
import { CardChipButton } from './CardView';
import { InspectPayload } from './PlayerZone';

export type CatalogTab = 'guide' | 'rules' | 'cards' | 'discard' | 'audit' | 'termux';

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

function DocSectionList({
  sections,
  lang,
}: {
  sections: DocSection[];
  lang: 'fa' | 'en';
}) {
  const isEn = lang === 'en';
  return (
    <div className="space-y-4" dir={isEn ? 'ltr' : 'rtl'}>
      {/* Quick jump navigation — single-row scroll on mobile, wrap on desktop */}
      <nav
        aria-label={isEn ? 'Jump to section' : 'پرش به بخش'}
        className="flex sm:flex-wrap items-center gap-1.5 pb-2 border-b border-[#e6dcc6]/12 overflow-x-auto no-scrollbar -mx-1 px-1"
      >
        {sections.map((sec) => (
          <a
            key={sec.id}
            href={`#doc-${sec.id}`}
            className="px-3 py-1.5 sm:px-2 sm:py-1 min-h-[36px] sm:min-h-0 inline-flex items-center text-[11px] rounded-md sm:rounded bg-[#12201b] hover:bg-[#243d34] text-[#d6ccb6] hover:text-[#f7f3e9] transition-colors whitespace-nowrap shrink-0"
          >
            {(isEn ? sec.titleEn : sec.titleFa).split('(')[0].trim()}
          </a>
        ))}
      </nav>

      {sections.map((sec) => {
        const paragraphs = isEn ? sec.paragraphsEn : sec.paragraphsFa;
        const bullets = isEn ? sec.bulletsEn : sec.bulletsFa;
        return (
          <article
            key={sec.id}
            id={`doc-${sec.id}`}
            className="rounded-md border border-[#e6dcc6]/15 bg-[#12201b] p-3.5 space-y-2.5 scroll-mt-4"
          >
            <h3 className="text-sm font-bold text-[#e6c470]">
              {isEn ? sec.titleEn : sec.titleFa}
            </h3>

            {paragraphs.map((p, idx) => (
              <p
                key={idx}
                className={`text-xs leading-relaxed text-[#f3efe4] ${isEn ? 'font-card-en' : ''}`}
              >
                {p}
              </p>
            ))}

            {sec.table && (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-[#e6dcc6]/20 text-[#e6c470]">
                      {(isEn ? sec.table.headersEn : sec.table.headersFa).map((h, i) => (
                        <th
                          key={i}
                          className={`py-1.5 px-2 font-semibold ${
                            i === 1 ? 'text-center' : isEn ? 'text-left' : 'text-right'
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(isEn ? sec.table.rowsEn : sec.table.rowsFa).map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-[#e6dcc6]/10 last:border-b-0">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-1.5 px-2 text-[#e6dcc6] ${
                              cIdx === 1 ? 'tabular-nums font-semibold text-center' : ''
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {bullets && bullets.length > 0 && (
              <ul className="space-y-1.5 text-xs text-[#e6dcc6] leading-relaxed list-disc list-inside">
                {bullets.map((b, idx) => (
                  <li key={idx} className={isEn ? 'font-card-en' : ''}>
                    {b}
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function CatalogModal({
  open,
  initialTab = 'cards',
  discardPile,
  escapeDisabled = false,
  onClose,
  onInspectCard,
}: {
  open: boolean;
  initialTab?: CatalogTab;
  discardPile?: CardInstance[];
  escapeDisabled?: boolean;
  onClose: () => void;
  onInspectCard: (payload: InspectPayload) => void;
}) {
  const [tab, setTab] = useState<CatalogTab>(initialTab);
  const [docLang, setDocLang] = useState<'fa' | 'en'>('fa');
  const [filterType, setFilterType] = useState<'ALL' | CardType>('ALL');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open || escapeDisabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, escapeDisabled, onClose]);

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

  const showLangSwitch = tab === 'guide' || tab === 'rules';

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label="راهنما، قوانین کامل و فهرست کارت‌ها"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[93dvh] sm:h-auto sm:max-h-[88vh] bg-[#162621] border-t sm:border border-[#c49a45]/40 rounded-t-2xl sm:rounded-lg shadow-2xl flex flex-col overflow-hidden animate-sheet-up pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-2 pb-1 flex justify-center bg-[#12201b] shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#e6dcc6]/35" />
        </div>

        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-[#e6dcc6]/15 flex items-center justify-between gap-2 bg-[#12201b] shrink-0">
          <h2 className="text-sm sm:text-base font-bold text-[#f7f3e9] truncate">
            راهنما، قوانین کامل و مرجع {TOTAL_PHYSICAL_CARDS} کارت
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            {showLangSwitch && (
              <div className="flex sm:hidden items-center rounded-lg bg-[#0f1b17] border border-[#e6dcc6]/15 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setDocLang('fa')}
                  className={`min-h-[34px] px-2.5 rounded-md cursor-pointer ${
                    docLang === 'fa' ? 'bg-[#2a4a3f] text-[#f7f3e9] font-semibold' : 'text-[#b8c4bc]'
                  }`}
                >
                  فا
                </button>
                <button
                  type="button"
                  onClick={() => setDocLang('en')}
                  className={`min-h-[34px] px-2.5 rounded-md cursor-pointer ${
                    docLang === 'en' ? 'bg-[#2a4a3f] text-[#f7f3e9] font-semibold' : 'text-[#b8c4bc]'
                  }`}
                >
                  EN
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="w-11 h-11 sm:w-8 sm:h-8 rounded-xl sm:rounded bg-white/10 hover:bg-white/20 active:scale-95 text-[#f7f3e9] flex items-center justify-center cursor-pointer transition-all"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Tabs — single-row scrollable on mobile */}
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 sm:p-2 border-b border-[#e6dcc6]/12 bg-[#14231e] shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:flex-wrap min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setTab('guide')}
              className={`min-h-[42px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded cursor-pointer inline-flex items-center gap-1.5 sm:gap-1 whitespace-nowrap shrink-0 transition-colors ${
                tab === 'guide' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              راهنما
            </button>
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`min-h-[42px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded cursor-pointer inline-flex items-center gap-1.5 sm:gap-1 whitespace-nowrap shrink-0 transition-colors ${
                tab === 'rules' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              قوانین کامل
            </button>
            <button
              type="button"
              onClick={() => setTab('cards')}
              className={`min-h-[42px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded cursor-pointer inline-flex items-center gap-1.5 sm:gap-1 whitespace-nowrap shrink-0 transition-colors ${
                tab === 'cards' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              کارت‌ها ({TOTAL_PHYSICAL_CARDS})
            </button>
            {discardPile !== undefined && (
              <button
                type="button"
                onClick={() => setTab('discard')}
                className={`min-h-[42px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'discard' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
                }`}
              >
                دورریخته‌ها ({discardPile.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('audit')}
              className={`min-h-[42px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                tab === 'audit' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
              }`}
            >
              تطبیق منابع ({DISCREPANCIES_AUDIT.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('termux')}
              className={`min-h-[42px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                tab === 'termux' ? 'bg-[#c49a45] text-[#14211d]' : 'text-[#d6ccb6] hover:bg-white/10'
              }`}
            >
              اجرای آفلاین (Termux)
            </button>
          </div>

          {showLangSwitch && (
            <div className="hidden sm:flex items-center rounded bg-[#0f1b17] border border-[#e6dcc6]/15 p-0.5 text-[11px] shrink-0">
              <button
                type="button"
                onClick={() => setDocLang('fa')}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  docLang === 'fa' ? 'bg-[#2a4a3f] text-[#f7f3e9] font-semibold' : 'text-[#b8c4bc]'
                }`}
              >
                فارسی
              </button>
              <button
                type="button"
                onClick={() => setDocLang('en')}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  docLang === 'en' ? 'bg-[#2a4a3f] text-[#f7f3e9] font-semibold' : 'text-[#b8c4bc]'
                }`}
              >
                EN
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-4 overflow-y-auto scroll-thin flex-1">
          {tab === 'guide' && <DocSectionList sections={HOW_TO_PLAY_SECTIONS} lang={docLang} />}

          {tab === 'rules' && <DocSectionList sections={FULL_RULES_SECTIONS} lang={docLang} />}

          {tab === 'cards' && (
            <div className="space-y-3">
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجوی نام فارسی، انگلیسی یا متن قانون..."
                  className="w-full min-h-[44px] sm:min-h-0 rounded-lg sm:rounded border border-[#e6dcc6]/25 bg-[#0f1b17] px-3 py-2 text-base sm:text-xs text-[#f7f3e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c49a45]"
                />
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
                  {FILTER_OPTIONS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => setFilterType(f.value)}
                      className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2 py-1.5 sm:py-1 text-[11px] rounded-md sm:rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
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
                        statusTextFa: c.quantity > 1 ? `${c.quantity} نسخه در بازی` : undefined,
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
              {DISCREPANCIES_AUDIT.map((item) => (
                <article
                  key={item.id}
                  className="rounded border border-[#e6dcc6]/18 bg-[#12201b] p-3 space-y-1.5"
                >
                  <h3 className="text-sm font-bold text-[#e6c470]">{item.titleFa}</h3>
                  <p className="text-xs text-[#f3efe4] leading-relaxed">
                    <strong>تفاوت در منابع: </strong>
                    {item.sourceConflictFa}
                  </p>
                  <p className="text-xs text-[#b8c4bc] leading-relaxed">
                    <strong className="text-[#d6ccb6]">رویکرد پیاده‌سازی: </strong>
                    {item.resolutionFa}
                  </p>
                </article>
              ))}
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
                npm test
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
