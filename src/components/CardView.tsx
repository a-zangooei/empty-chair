import React from 'react';
import { getCardDef } from '../game/cards';
import { KEYWORD_META } from '../game/glossary';
import { CardType, Keyword, PlayerMark } from '../game/types';
import { ChronicIcon, CoupIcon, KeywordIcon, PlayerTokenBadge } from './Icons';

const TYPE_LABEL_FA: Record<CardType, string> = {
  Presidente: 'رئیس‌جمهور',
  Group: 'گروه',
  Reminder: 'یادآور',
  Personality: 'شخصیت',
  Agent: 'عامل',
  Crisis: 'بحران',
  PowerShift: 'تغییر موازنه',
  ScoringRound: 'امتیازشماری',
  HiddenAgenda: 'دستورکار پنهان',
};

const TYPE_STRIPE_COLOR: Record<CardType, string> = {
  Presidente: '#b88d3e',
  Group: '#2b4d6e',
  Reminder: '#575248',
  Personality: '#8e6b24',
  Agent: '#513c63',
  Crisis: '#8f302e',
  PowerShift: '#a86a24',
  ScoringRound: '#2b6b4c',
  HiddenAgenda: '#396b6b',
};

export function CardChipButton({
  cardId,
  exhausted = false,
  affiliated = false,
  ownerMark,
  ownerColor,
  ownerName,
  onClick,
  compact = false,
  faceDown = false,
  faceDownLabel = 'کارت پشت‌رو',
}: {
  cardId: string;
  exhausted?: boolean;
  affiliated?: boolean;
  ownerMark?: PlayerMark;
  ownerColor?: string;
  ownerName?: string;
  onClick?: () => void;
  compact?: boolean;
  faceDown?: boolean;
  faceDownLabel?: string;
}) {
  if (faceDown) {
    return (
      <div
        className={`rounded-md border border-[#e6dcc6]/20 bg-[#233832] px-2.5 py-2 text-xs text-[#d6ccb6]/70 select-none ${
          compact ? 'min-w-[84px]' : 'min-w-[116px]'
        }`}
        aria-label={faceDownLabel}
      >
        <div className="text-[11px] font-medium truncate">{faceDownLabel}</div>
        <div className="text-[10px] opacity-60">اطلاعات پنهان</div>
      </div>
    );
  }

  const def = getCardDef(cardId);
  const accent = TYPE_STRIPE_COLOR[def.type];

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`مشاهده جزئیات کارت ${def.nameFa} (${def.nameEn})${exhausted ? ' — ازکارافتاده' : ''}`}
      className={`card-paper group relative text-right rounded-md border border-[#1b1a17]/30 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c49a45] transition-all cursor-pointer min-h-[48px] sm:min-h-0 flex flex-col justify-between ${
        exhausted ? 'exhausted-card border-dashed border-[#8f302e]/60' : ''
      } ${compact ? 'px-2.5 py-2 sm:px-2 sm:py-1.5 w-full' : 'px-3 py-2.5 sm:px-2.5 sm:py-2 w-full'}`}
    >
      {/* Top hairline type stripe */}
      <div
        className="h-[3px] w-full rounded-t-sm absolute top-0 inset-x-0"
        style={{ backgroundColor: accent }}
        aria-hidden="true"
      />

      <div className="flex items-start justify-between gap-1.5 pt-0.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            {ownerMark && ownerColor && (
              <PlayerTokenBadge mark={ownerMark} color={ownerColor} size="xs" label={ownerName} />
            )}
            <span className={`font-semibold text-[#1b1a17] truncate ${compact ? 'text-[11px]' : 'text-xs'}`}>
              {def.nameFa}
            </span>
          </div>
          <div className="font-card-en text-[10px] text-[#575248] truncate leading-tight" dir="ltr">
            {def.nameEn}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {def.assistsCoup && (
            <span
              className="text-[#8f302e]"
              title="پشتیبان کودتا (Assists Coup)"
              aria-label="پشتیبان کودتا"
            >
              <CoupIcon className="w-3 h-3" />
            </span>
          )}
          {def.chronic && (
            <span
              className="text-[#8f302e]"
              title="بحران مزمن (Chronic)"
              aria-label="مزمن"
            >
              <ChronicIcon className="w-3 h-3" />
            </span>
          )}
          {def.keyNumber !== undefined && (
            <span className="font-bold text-sm leading-none text-[#1b1a17] tabular-nums bg-[#ede5d4] border border-[#1b1a17]/20 rounded px-1 py-0.5">
              {def.keyNumber}
            </span>
          )}
        </div>
      </div>

      {/* Clean unboxed keyword metadata row */}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#4a453c]">
        <div className="flex flex-wrap items-center gap-1.5">
          {def.keywords.length > 0 ? (
            def.keywords.map((kw: Keyword) => (
              <span
                key={kw}
                className="inline-flex items-center gap-0.5 font-medium"
                style={{ color: KEYWORD_META[kw].color }}
              >
                <KeywordIcon keyword={kw} className="w-2.5 h-2.5" />
                <span>{KEYWORD_META[kw].fa}</span>
              </span>
            ))
          ) : (
            <span className="text-[#6c655a]">{TYPE_LABEL_FA[def.type]}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[9.5px]">
          {affiliated && (
            <span className="font-semibold text-[#513c63]">وابسته</span>
          )}
          {exhausted && (
            <span className="font-semibold text-[#8f302e]">ازکارافتاده</span>
          )}
        </div>
      </div>
    </button>
  );
}

/**
 * Full-size faithful print-and-play card view used inside CardModal and Catalog.
 */
export function CardFaceFull({
  cardId,
  exhausted,
  statusTextFa,
}: {
  cardId: string;
  exhausted?: boolean;
  statusTextFa?: string;
}) {
  const def = getCardDef(cardId);
  const accent = TYPE_STRIPE_COLOR[def.type];

  const faLines = def.rulesFa ? def.rulesFa.split('\n').map((s) => s.trim()).filter(Boolean) : [];
  const enLines = def.rulesEn ? def.rulesEn.split('\n').map((s) => s.trim()).filter(Boolean) : [];
  const pairCount = Math.max(faLines.length, enLines.length);
  const rulePairs = Array.from({ length: pairCount }, (_, i) => ({
    fa: faLines[i] ?? '',
    en: enLines[i] ?? '',
  }));

  return (
    <article className="card-paper rounded-lg border-2 border-[#1b1a17] shadow-xl overflow-hidden text-[#1b1a17]">
      {/* Clean Header Band: only card type (and Chronic marker for Chronic Crises) */}
      <div
        className="px-4 py-2 flex items-center justify-between text-[#f7f3e9]"
        style={{ backgroundColor: accent }}
      >
        <div className="text-xs font-semibold tracking-wide">
          {TYPE_LABEL_FA[def.type]}
          {def.chronic ? ' · مزمن' : ''}
        </div>
        {def.quantity > 1 && (
          <div className="text-[11px] opacity-90 tabular-nums">
            {def.quantity} نسخه
          </div>
        )}
      </div>

      {/* Main Title & Key Number */}
      <div className="p-4 border-b border-[#1b1a17]/15 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-[#1b1a17] leading-snug">{def.nameFa}</h3>
          <p className="font-card-en text-sm text-[#4a453c] mt-0.5" dir="ltr">
            {def.nameEn}
          </p>
        </div>
        {def.keyNumber !== undefined && (
          <div className="flex flex-col items-center shrink-0 bg-[#ede5d4] border border-[#1b1a17]/30 rounded px-3 py-1.5">
            <span className="text-[10px] text-[#575248]">عدد آستانه</span>
            <span className="text-2xl font-bold leading-none tabular-nums mt-0.5">
              {def.keyNumber}
            </span>
          </div>
        )}
      </div>

      {/* Keywords Row (unboxed clean inline metadata) */}
      {def.keywords.length > 0 && (
        <div className="px-4 py-2 bg-[#ede5d4]/60 border-b border-[#1b1a17]/10 flex flex-wrap items-center gap-3 text-xs">
          {def.keywords.map((kw) => (
            <span
              key={kw}
              className="inline-flex items-center gap-1 font-semibold"
              style={{ color: KEYWORD_META[kw].color }}
            >
              <KeywordIcon keyword={kw} className="w-4 h-4" />
              <span>{KEYWORD_META[kw].fa}</span>
              <span className="text-[#575248] font-normal font-card-en" dir="ltr">
                ({KEYWORD_META[kw].en})
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Status bar if inspected from active game */}
      {(statusTextFa || exhausted !== undefined) && (
        <div className="px-4 py-2 bg-[#182924]/5 border-b border-[#1b1a17]/10 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="text-[#4a453c]">{statusTextFa ?? ''}</span>
          {exhausted !== undefined && (
            <span className={`font-semibold ${exhausted ? 'text-[#8f302e]' : 'text-[#2b6b4c]'}`}>
              {exhausted ? 'ازکارافتاده' : 'آماده'}
            </span>
          )}
        </div>
      )}

      {/* Unified Rules + Flavor Block */}
      {(rulePairs.length > 0 || def.flavorFa || def.flavorEn) && (
        <div className="p-4 space-y-3">
          {rulePairs.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-[#575248] mb-2">قانون</div>
              <div className="space-y-2.5">
                {rulePairs.map((pair, idx) => (
                  <div
                    key={idx}
                    className={idx > 0 ? 'pt-2 border-t border-[#1b1a17]/10 space-y-0.5' : 'space-y-0.5'}
                  >
                    {pair.fa && (
                      <p className="text-sm leading-relaxed text-[#1b1a17]">{pair.fa}</p>
                    )}
                    {pair.en && (
                      <p
                        className="font-card-en text-[11.5px] leading-relaxed text-[#4a453c] text-right"
                        dir="ltr"
                      >
                        {pair.en}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(def.flavorFa || def.flavorEn) && (
            <div className={`${rulePairs.length > 0 ? 'pt-2.5 border-t border-[#1b1a17]/12' : ''} space-y-0.5`}>
              {def.flavorFa && (
                <p className="text-xs italic text-[#575248] leading-relaxed">{def.flavorFa}</p>
              )}
              {def.flavorEn && (
                <p
                  className="font-card-en text-[11px] italic text-[#6d665b] leading-relaxed text-right"
                  dir="ltr"
                >
                  {def.flavorEn}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
