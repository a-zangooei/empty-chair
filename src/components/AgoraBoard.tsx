import React from 'react';
import { getCardDef } from '../game/cards';
import { getMaxCrisisContributions } from '../game/engine';
import { KEYWORD_META } from '../game/glossary';
import { GameState } from '../game/types';
import { CardChipButton } from './CardView';
import { ChronicIcon, KeywordIcon, PlayerTokenBadge } from './Icons';
import { InspectPayload } from './PlayerZone';

export function AgoraBoard({
  state,
  onInspectCard,
  onOpenDiscard,
}: {
  state: GameState;
  onInspectCard: (payload: InspectPayload) => void;
  onOpenDiscard: () => void;
}) {
  const maxContrib = getMaxCrisisContributions(state);

  return (
    <section
      aria-label="میدان مرکزی بازی"
      className="rounded-xl xl:rounded-lg border border-[#c49a45]/30 bg-[#14231e] p-3 sm:p-3.5 flex flex-col gap-3.5"
    >
      {/* Deck & Supply Strip */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-y-1.5 gap-x-3 pb-2.5 border-b border-[#e6dcc6]/12 text-xs tabular-nums">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[#d6ccb6]">
          <span>
            دسته: <strong className="text-[#f7f3e9]">{state.drawDeck.length}</strong>
          </span>
          <span>
            قریب‌الوقوع: <strong className="text-[#f7f3e9]">{state.doomPile.length}</strong>
          </span>
          <button
            type="button"
            onClick={onOpenDiscard}
            className="text-[#e6c470] hover:underline cursor-pointer min-h-[32px] sm:min-h-0 inline-flex items-center px-1 -mx-1"
            aria-label={`مشاهده دستهٔ دورریخته‌ها (${state.discardPile.length} کارت)`}
          >
            دورریخته‌ها: <strong className="mr-1">{state.discardPile.length}</strong>
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-3.5 gap-y-1 text-[11px] text-[#b8c4bc]">
          <span>
            بانک محبوبیت: <strong className="text-[#f7f3e9]">{state.popSupply}</strong>
          </span>
          <span>
            امتیازشماری:{' '}
            <strong className="text-[#f7f3e9]" dir="ltr">
              {state.scoringRoundsExecuted}/4
            </strong>
          </span>
          <span>
            سقف بحران: <strong className="text-[#f7f3e9]">{maxContrib}</strong>
          </span>
        </div>
      </div>

      {/* Active Power Shift Banner (Optional بند 9.3) */}
      {state.activePowerShifts.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="text-[11px] font-semibold text-[#e6c470]">
            تغییر موازنهٔ فعال در این دور (بند 9.3)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {state.activePowerShifts.map((ps) => {
              const d = getCardDef(ps.cardId);
              return (
                <button
                  key={ps.uid}
                  type="button"
                  onClick={() =>
                    onInspectCard({
                      cardId: ps.cardId,
                      statusTextFa: 'تغییر موازنهٔ فعال این دور',
                    })
                  }
                  className="text-right rounded-md border border-[#a86a24]/60 bg-[#a86a24]/18 hover:bg-[#a86a24]/28 active:scale-[0.99] px-3 py-2.5 min-h-[48px] cursor-pointer transition-all"
                >
                  <div className="text-xs font-bold text-[#f7f3e9]">
                    {d.nameFa}{' '}
                    <span className="font-card-en font-normal text-[#e6dcc6]/80" dir="ltr">
                      ({d.nameEn})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#ede5d4] mt-0.5 leading-snug">{d.rulesFa}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Crises in Agora */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 mb-2">
          <h2 className="text-xs font-bold text-[#f7f3e9]">
            بحران‌های فعال در میدان ({state.agoraCrises.length})
          </h2>
          <span className="text-[10.5px] sm:text-[10px] text-[#b8c4bc]">
            ثبت چپ ← راست (تساوی به سود زودتر)
          </span>
        </div>

        {state.agoraCrises.length === 0 ? (
          <div className="text-xs text-[#b8c4bc]/75 py-5 text-center border border-dashed border-[#e6dcc6]/15 rounded">
            در حال حاضر هیچ بحرانی در میدان فعال نیست.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {state.agoraCrises.map((entry) => {
              const def = getCardDef(entry.card.cardId);
              const keyNum = def.keyNumber ?? 1;
              const isResolved = entry.tokens.length >= keyNum;
              return (
                <div
                  key={entry.card.uid}
                  className={`card-paper rounded-lg sm:rounded-md border p-3 sm:p-2.5 flex flex-col gap-2 ${
                    isResolved
                      ? 'border-[#2f7d57] ring-1 ring-[#2f7d57]/35'
                      : 'border-[#1b1a17]/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onInspectCard({
                        cardId: entry.card.cardId,
                        statusTextFa: `بحران در میدان · \u2066${entry.tokens.length}/${keyNum}\u2069 مهره${isResolved ? ' (آمادهٔ حل)' : ' (حل‌نشده)'}`,
                      })
                    }
                    className="w-full min-h-[44px] text-right flex items-start justify-between gap-2 cursor-pointer group active:opacity-80"
                    aria-label={`مشاهده بحران ${def.nameFa} با ${entry.tokens.length} از ${keyNum} مهره`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#1b1a17] group-hover:underline truncate">
                          {def.nameFa}
                        </span>
                        {def.chronic && (
                          <span className="text-[#8f302e]" title="مزمن (Chronic)">
                            <ChronicIcon className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="font-card-en text-[10px] text-[#575248]" dir="ltr">
                        {def.nameEn}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[10px] font-semibold ${
                          isResolved ? 'text-[#2b6b4c]' : 'text-[#8f302e]'
                        }`}
                      >
                        {isResolved ? 'قابل حل' : 'در خطر'}
                      </span>
                      <span className="font-bold text-base leading-none tabular-nums bg-[#ede5d4] border border-[#1b1a17]/25 rounded px-1.5 py-1">
                        {keyNum}
                      </span>
                    </div>
                  </button>

                  {/* Keywords */}
                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    {def.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-0.5 font-semibold"
                        style={{ color: KEYWORD_META[kw].color }}
                      >
                        <KeywordIcon keyword={kw} className="w-3 h-3" />
                        {KEYWORD_META[kw].fa}
                      </span>
                    ))}
                    {def.chronic && (
                      <span className="text-[#8f302e] font-semibold">· مزمن</span>
                    )}
                  </div>

                  {/* Condensed rules */}
                  <p className="text-[10.5px] leading-snug text-[#34302a] whitespace-pre-line line-clamp-3">
                    {def.rulesFa}
                  </p>

                  {/* 5 Contribution Boxes (Left to Right matching original card PDF!) */}
                  <div className="pt-1 border-t border-[#1b1a17]/15">
                    <div className="flex items-center justify-between text-[10px] text-[#575248] mb-1 tabular-nums">
                      <span>مشارکت‌ها (چپ ← راست)</span>
                      <span dir="ltr">
                        {entry.tokens.length} / {maxContrib}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1" dir="ltr">
                      {[0, 1, 2, 3, 4].map((slotIdx) => {
                        const locked = slotIdx >= maxContrib;
                        const tok = entry.tokens[slotIdx];
                        const p = tok ? state.players[tok.playerId] : null;
                        return (
                          <div
                            key={slotIdx}
                            className={`h-8 sm:h-7 rounded-[3px] border flex items-center justify-center ${
                              locked
                                ? 'bg-[#1b1a17]/10 border-dashed border-[#1b1a17]/20'
                                : 'bg-white/75 border-[#1b1a17]/35'
                            }`}
                            title={
                              locked
                                ? 'خارج از سقف مشارکت این بازی'
                                : p
                                  ? `مهرهٔ ${p.name}`
                                  : `جایگاه خالی ${slotIdx + 1}`
                            }
                          >
                            {p && (
                              <PlayerTokenBadge
                                mark={p.mark}
                                color={p.color}
                                size="xs"
                                label={p.name}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Loose Agora Cards (Groups / Agents / Hidden Agendas / Scoring Rounds) */}
      {state.agoraCards.length > 0 && (
        <div className="pt-2 border-t border-[#e6dcc6]/12">
          <div className="text-[11px] font-semibold text-[#d6ccb6] mb-1.5">
            کارت‌های بدون مالک در میدان ({state.agoraCards.length})
          </div>
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-1.5">
            {state.agoraCards.map((c) => (
              <CardChipButton
                key={c.uid}
                cardId={c.cardId}
                compact
                onClick={() =>
                  onInspectCard({
                    cardId: c.cardId,
                    statusTextFa: 'روباز در میدان (Agora) — قابل کنترل با کنش بند 5.11',
                  })
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Compact Victory Point Track Strip (0–49 / +50) matching PAC PDF */}
      <div className="pt-2 border-t border-[#e6dcc6]/12">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11px] text-[#b8c4bc] mb-1.5">
          <span>
            مسیر امتیاز (VP Track · بند 2.2)
          </span>
          <span className="tabular-nums text-[10.5px]">مقیاس ۰ تا ۴۹</span>
        </div>
        <div className="relative h-8 sm:h-7 rounded bg-[#0f1b17] border border-[#e6dcc6]/15 overflow-hidden px-1">
          {/* Ruler ticks every 10 */}
          {[0, 10, 20, 30, 40, 50].map((mark) => {
            const pct = (mark / 50) * 92 + 4;
            const isEnd = mark === 50;
            return (
              <div
                key={mark}
                className={`absolute top-0 bottom-0 flex items-end pb-0.5 ${
                  isEnd ? 'border-l pl-1' : 'border-r pr-0.5'
                } border-[#e6dcc6]/15`}
                style={isEnd ? { left: '4%' } : { right: `${pct}%` }}
              >
                <span className="text-[9px] text-[#b8c4bc]/60 tabular-nums leading-none">{mark}</span>
              </div>
            );
          })}
          {state.players.map((p, idx) => {
            const modVp = Math.max(0, Math.min(49, ((p.vp % 50) + 50) % 50));
            const pct = (modVp / 50) * 92 + 4;
            const offsetPx = (idx - 1.5) * 4;
            return (
              <div
                key={p.id}
                className="absolute top-1/2 -translate-y-1/2 transition-all duration-200"
                style={{ right: `calc(${pct}% + ${offsetPx}px)` }}
                title={`${p.name}: ${p.vp} امتیاز${p.vp >= 50 ? ' (+50)' : ''}`}
              >
                <PlayerTokenBadge mark={p.mark} color={p.color} size="xs" label={`${p.name} (${p.vp})`} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
