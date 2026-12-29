import React from 'react';
import { ChevronDown } from 'lucide-react';
import { getCardDef } from '../game/cards';
import { isAffiliated } from '../game/engine';
import { KEYWORD_META } from '../game/glossary';
import { PlayerState } from '../game/types';
import { CardChipButton } from './CardView';
import { KeywordIcon, PlayerTokenBadge, PresidentePodiumIcon } from './Icons';

export interface InspectPayload {
  cardId: string;
  exhausted?: boolean;
  statusTextFa?: string;
}

export function PlayerZone({
  player,
  isActive,
  isPresidente,
  isFirstPlayer,
  presidenteCardExhausted,
  spectatorMode,
  onInspectCard,
  collapsible = false,
  expanded = true,
  onToggleExpand,
}: {
  player: PlayerState;
  isActive: boolean;
  isPresidente: boolean;
  isFirstPlayer: boolean;
  presidenteCardExhausted: boolean;
  spectatorMode: boolean;
  onInspectCard: (payload: InspectPayload) => void;
  collapsible?: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
}) {
  const persDef = getCardDef(player.personalityId);
  const persKw = persDef.keywords[0];
  const isOpen = collapsible ? expanded : true;

  const headerContent = (
    <div className="flex items-center justify-between gap-2.5 w-full min-w-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <PlayerTokenBadge
          mark={player.mark}
          color={player.color}
          size="md"
          label={`مهرهٔ ${player.name}`}
        />
        <div className="min-w-0 text-right">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-bold text-sm text-[#f7f3e9] truncate">{player.name}</h2>
            {isPresidente && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#e6c470] whitespace-nowrap">
                <PresidentePodiumIcon className="w-3.5 h-3.5" />
                <span>رئیس‌جمهور</span>
              </span>
            )}
            {isFirstPlayer && (
              <span className="text-[11px] font-medium text-[#b8c4bc] whitespace-nowrap">
                آغازگر
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#b8c4bc] truncate">
            {player.archetypeLabelFa}
            {isActive && <span className="text-[#e6c470] font-semibold"> · نوبت فعال</span>}
            {player.passed && <span className="text-[#d4a3a3] font-medium"> · کنارکشیده</span>}
            {player.eliminated && <span className="text-[#e07a7a] font-semibold"> · حذف‌شده</span>}
          </div>
          {collapsible && !isOpen && (
            <div className="text-[10.5px] text-[#d6ccb6] tabular-nums mt-0.5 truncate">
              محبوبیت {player.popTokens} · آزاد {player.unassignedTokens} · پایگاه {player.powerBase.length} · دست {player.hand.length}
            </div>
          )}
        </div>
      </div>

      {/* Hero VP Readout + Chevron on mobile accordion */}
      <div className="flex items-center gap-2.5 shrink-0 pl-0.5">
        <div className="text-left">
          <div className="text-[10px] text-[#b8c4bc] leading-none">امتیاز</div>
          <div className="text-xl font-bold tabular-nums text-[#f7f3e9] leading-tight">
            {player.vp}
          </div>
        </div>
        {collapsible && (
          <ChevronDown
            className={`w-5 h-5 text-[#e6c470] transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );

  return (
    <section
      aria-label={`پایگاه قدرت ${player.name}`}
      className={`rounded-xl xl:rounded-lg border transition-colors flex flex-col ${
        collapsible ? '' : 'p-3 gap-2.5'
      } ${
        isActive
          ? 'bg-[#21362f] border-[#c49a45] shadow-[0_0_0_1px_rgba(196,154,69,0.35)]'
          : 'bg-[#1a2b25]/95 border-[#e6dcc6]/15'
      } ${player.eliminated ? 'opacity-55' : ''}`}
    >
      {/* Header Row: clickable accordion toggle on mobile, static header on desktop */}
      {collapsible ? (
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={isOpen}
          className="w-full p-3 min-h-[60px] flex items-center text-right cursor-pointer active:bg-white/5 transition-colors rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c49a45]"
        >
          {headerContent}
        </button>
      ) : (
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PlayerTokenBadge
              mark={player.mark}
              color={player.color}
              size="md"
              label={`مهرهٔ ${player.name}`}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-bold text-sm text-[#f7f3e9] truncate">{player.name}</h2>
                {isPresidente && (
                  <button
                    type="button"
                    onClick={() =>
                      onInspectCard({
                        cardId: 'el-presidente',
                        exhausted: presidenteCardExhausted,
                        statusTextFa: `در اختیار ${player.name}`,
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#e6c470] hover:underline cursor-pointer whitespace-nowrap"
                    aria-label="مشاهده کارت رئیس‌جمهور"
                  >
                    <PresidentePodiumIcon className="w-3.5 h-3.5" />
                    <span>رئیس‌جمهور</span>
                  </button>
                )}
                {isFirstPlayer && (
                  <span className="text-[11px] font-medium text-[#b8c4bc] whitespace-nowrap">
                    آغازگر
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#b8c4bc] truncate">
                {player.archetypeLabelFa}
                {isActive && <span className="text-[#e6c470] font-semibold"> · نوبت فعال</span>}
                {player.passed && <span className="text-[#d4a3a3] font-medium"> · کنارکشیده</span>}
                {player.eliminated && <span className="text-[#e07a7a] font-semibold"> · حذف‌شده</span>}
              </div>
            </div>
          </div>

          <div className="text-left shrink-0 pl-1">
            <div className="text-[10px] text-[#b8c4bc] leading-none">امتیاز</div>
            <div className="text-xl font-bold tabular-nums text-[#f7f3e9] leading-tight">
              {player.vp}
            </div>
          </div>
        </div>
      )}

      {isOpen && (
        <div className={collapsible ? 'px-3 pb-3 pt-0 flex flex-col gap-3' : 'flex flex-col gap-2.5'}>
          {/* Resource Counters Row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] xl:text-[11px] text-[#d6ccb6] border-y border-[#e6dcc6]/10 py-2 xl:py-1.5 tabular-nums">
            <span>
              محبوبیت: <strong className="text-[#f7f3e9]">{player.popTokens}</strong>
            </span>
            <span aria-hidden="true" className="text-[#e6dcc6]/30">·</span>
            <span>
              آزاد: <strong className="text-[#f7f3e9]">{player.unassignedTokens}</strong>
            </span>
            <span aria-hidden="true" className="text-[#e6dcc6]/30">·</span>
            <span>
              روی کارت: <strong className="text-[#f7f3e9]">{player.powerBase.length}</strong>
            </span>
            <span aria-hidden="true" className="text-[#e6dcc6]/30">·</span>
            <span>
              در بانک: <strong className="text-[#f7f3e9]">{player.poolTokens}</strong>
            </span>
          </div>

          {/* Mobile Presidente card quick link (since header is accordion trigger) */}
          {collapsible && isPresidente && (
            <button
              type="button"
              onClick={() =>
                onInspectCard({
                  cardId: 'el-presidente',
                  exhausted: presidenteCardExhausted,
                  statusTextFa: `در اختیار ${player.name}`,
                })
              }
              className="w-full min-h-[44px] rounded-md border border-[#e6c470]/40 bg-[#c49a45]/12 hover:bg-[#c49a45]/20 px-3 py-2 flex items-center justify-between text-xs font-semibold text-[#e6c470] cursor-pointer active:scale-[0.99] transition-all"
            >
              <span className="inline-flex items-center gap-2">
                <PresidentePodiumIcon className="w-4 h-4" />
                مشاهدهٔ کارت رئیس‌جمهور
              </span>
              <span className="text-[11px] text-[#d6ccb6] font-normal">
                {presidenteCardExhausted ? 'ازکارافتاده' : 'آماده'}
              </span>
            </button>
          )}

          {/* Personality Card Line */}
          <button
            type="button"
            onClick={() =>
              onInspectCard({
                cardId: player.personalityId,
                statusTextFa: `شخصیت ${player.name}${player.personalityAbilityUsedThisTurn ? ' (توانایی این دور مصرف شد)' : ''}`,
              })
            }
            aria-label={`مشاهده کارت شخصیت ${persDef.nameFa}`}
            className="w-full min-h-[48px] xl:min-h-0 text-right rounded-md xl:rounded border border-[#c49a45]/35 bg-[#f7f3e9]/10 hover:bg-[#f7f3e9]/16 active:scale-[0.99] px-3 py-2 xl:px-2.5 xl:py-1.5 transition-all cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-xs xl:text-[11px] font-semibold text-[#f7f3e9] truncate">
                {persDef.nameFa}{' '}
                <span className="font-card-en font-normal text-[#c8bfab]" dir="ltr">
                  ({persDef.nameEn})
                </span>
              </div>
              {spectatorMode && persDef.agendaLabelFa && (
                <div className="text-[11px] xl:text-[10px] text-[#e6c470] truncate mt-0.5 xl:mt-0">
                  هدف: {persDef.agendaLabelFa}
                </div>
              )}
            </div>
            {persKw && (
              <span
                className="inline-flex items-center gap-1 text-[10.5px] xl:text-[10px] font-semibold shrink-0 px-2 py-1 xl:px-1.5 xl:py-0.5 rounded bg-[#f7f3e9]"
                style={{ color: KEYWORD_META[persKw].color }}
              >
                <KeywordIcon keyword={persKw} className="w-3 h-3" />
                {KEYWORD_META[persKw].fa}
              </span>
            )}
          </button>

          {/* Power Base Cards (Controlled Groups & Agents) */}
          <div>
            <div className="text-[11px] xl:text-[10px] text-[#b8c4bc] mb-1.5 flex items-center justify-between">
              <span>پایگاه قدرت (گروه‌ها و عامل‌ها)</span>
              <span className="tabular-nums">{player.powerBase.length} کارت</span>
            </div>
            {player.powerBase.length === 0 ? (
              <div className="text-[11px] text-[#b8c4bc]/70 py-3 xl:py-2 text-center border border-dashed border-[#e6dcc6]/15 rounded">
                هیچ گروه یا عاملی تحت کنترل نیست
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {player.powerBase.map((inst) => {
                  const d = getCardDef(inst.cardId);
                  return (
                    <CardChipButton
                      key={inst.uid}
                      cardId={inst.cardId}
                      exhausted={inst.exhausted}
                      affiliated={isAffiliated(player, d)}
                      ownerMark={player.mark}
                      ownerColor={player.color}
                      ownerName={player.name}
                      compact
                      onClick={() =>
                        onInspectCard({
                          cardId: inst.cardId,
                          exhausted: inst.exhausted,
                          statusTextFa: `تحت کنترل ${player.name}${isAffiliated(player, d) ? ' · عامل وابسته' : ''}`,
                        })
                      }
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Hand & Stash: single-column full-width on narrow phones, 2-col on sm+ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-2 pt-2 xl:pt-1 border-t border-[#e6dcc6]/10">
            <div>
              <div className="text-[11px] xl:text-[10px] text-[#b8c4bc] mb-1.5 xl:mb-1 tabular-nums">
                دست ({player.hand.length})
              </div>
              {player.hand.length === 0 ? (
                <div className="text-[11px] xl:text-[10px] text-[#b8c4bc]/60">خالی</div>
              ) : spectatorMode ? (
                <div className="flex flex-col gap-1.5 sm:gap-1">
                  {player.hand.map((c) => (
                    <CardChipButton
                      key={c.uid}
                      cardId={c.cardId}
                      compact
                      onClick={() =>
                        onInspectCard({
                          cardId: c.cardId,
                          statusTextFa: `در دست ${player.name}`,
                        })
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="text-[11px] xl:text-[10px] text-[#d6ccb6]/80 tabular-nums">
                  {player.hand.length} کارت پنهان
                </div>
              )}
            </div>

            <div>
              <div className="text-[11px] xl:text-[10px] text-[#b8c4bc] mb-1.5 xl:mb-1 tabular-nums">
                ذخیره / Stash ({player.stash.length})
              </div>
              {player.stash.length === 0 ? (
                <div className="text-[11px] xl:text-[10px] text-[#b8c4bc]/60">خالی</div>
              ) : spectatorMode ? (
                <div className="flex flex-col gap-1.5 sm:gap-1">
                  {player.stash.map((c) => (
                    <CardChipButton
                      key={c.uid}
                      cardId={c.cardId}
                      compact
                      onClick={() =>
                        onInspectCard({
                          cardId: c.cardId,
                          statusTextFa: `در ذخیرهٔ (Stash) ${player.name}`,
                        })
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="text-[11px] xl:text-[10px] text-[#d6ccb6]/80 tabular-nums">
                  {player.stash.length} کارت پشت‌رو
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
