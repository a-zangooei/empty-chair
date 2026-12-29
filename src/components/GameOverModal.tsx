import React from 'react';
import { Award, RotateCcw, Shuffle } from 'lucide-react';
import { getCardDef } from '../game/cards';
import { GameState } from '../game/types';
import { PlayerTokenBadge } from './Icons';

export function GameOverModal({
  state,
  onRestartSameSeed,
  onNewSeed,
  onCloseToInspect,
}: {
  state: GameState;
  onRestartSameSeed: () => void;
  onNewSeed: () => void;
  onCloseToInspect: () => void;
}) {
  if (state.phase !== 'GAME_OVER' || !state.finalScores) return null;

  const sorted = state.finalScores.slice().sort((a, b) => {
    if (a.isWinner) return -1;
    if (b.isWinner) return 1;
    return b.totalVp - a.totalVp;
  });
  const winner = sorted[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/78"
      role="dialog"
      aria-modal="true"
      aria-label="پایان مسابقه و امتیازشماری نهایی"
    >
      <div className="w-full max-w-3xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto scroll-thin bg-[#162621] border-t-2 sm:border-2 border-[#c49a45] rounded-t-2xl sm:rounded-lg shadow-2xl p-4 sm:p-5 pb-safe space-y-4 sm:space-y-5 animate-sheet-up">
        <div className="sm:hidden -mt-1 flex justify-center" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#e6dcc6]/35" />
        </div>
        <div className="text-center space-y-1.5 border-b border-[#e6dcc6]/15 pb-3.5 sm:pb-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#c49a45]/20 text-[#e6c470] mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div className="text-xs text-[#e6c470]">
            {state.endReason === 'player_eliminated' ? (
              <>پایان بازی به دلیل حذف بازیکن (بند 6.1)</>
            ) : (
              <>پایان بازی پس از اجرای چهارمین امتیازشماری (بند 8.0)</>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#f7f3e9]">
            برنده: {winner.playerName} با {winner.totalVp} امتیاز
          </h2>
          {sorted.filter((s) => s.totalVp === winner.totalVp).length > 1 && (
            <p className="text-xs text-[#e6c470]">
              تساوی امتیاز کل با حکم ریاست‌جمهوری (بند 8.0) به سود{' '}
              {winner.playerName} شکسته شد.
            </p>
          )}
        </div>

        {/* Player Final Score Breakdown */}
        <div className="space-y-3">
          {sorted.map((fs, rank) => {
            const p = state.players[fs.playerId];
            return (
              <article
                key={fs.playerId}
                className={`rounded-md border p-3 space-y-2 ${
                  fs.isWinner
                    ? 'border-[#c49a45] bg-[#213830]'
                    : 'border-[#e6dcc6]/15 bg-[#12201b]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-[#b8c4bc] tabular-nums w-5">
                      {rank + 1}.
                    </span>
                    <PlayerTokenBadge mark={p.mark} color={p.color} size="sm" label={p.name} />
                    <div>
                      <div className="font-bold text-sm text-[#f7f3e9]">
                        {fs.playerName}{' '}
                        {fs.isPresidente && (
                          <span className="text-[11px] font-medium text-[#e6c470]">
                            · رئیس‌جمهور
                          </span>
                        )}
                        {p.eliminated && (
                          <span className="text-[11px] font-medium text-[#e07a7a]">
                            · حذف‌شده
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#b8c4bc]">
                        {fs.agendaSource === 'hidden_agenda' ? 'دستورکار پنهان (ذخیره)' : 'دستورکار شخصیت'}:{' '}
                        <strong className="text-[#e6dcc6]">{fs.agendaNameFa}</strong>{' '}
                        <span className="font-card-en" dir="ltr">({fs.agendaNameEn})</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-left tabular-nums shrink-0">
                    <div className="text-xl font-bold text-[#f7f3e9] leading-none">
                      {fs.totalVp}
                    </div>
                    <div className="text-[10.5px] text-[#b8c4bc] mt-0.5">
                      مسیر {fs.baseVp} + هدف {fs.agendaVp}
                    </div>
                  </div>
                </div>

                {/* Sets / Flat details */}
                {fs.sets.length > 0 && (
                  <div className="text-[11px] text-[#d6ccb6] space-y-1 pt-1 border-t border-[#e6dcc6]/10">
                    {fs.sets.map((st, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          مجموعهٔ {idx + 1}: {st.labelFa}
                          {st.cardIds.length > 0 && (
                            <span className="text-[#b8c4bc]">
                              {' '}
                              [{st.cardIds.map((id) => getCardDef(id).nameFa).join('، ')}]
                            </span>
                          )}
                          {st.usedPopWildcard && (
                            <span className="text-[#e6c470]"> + ۱ محبوبیت جایگزین</span>
                          )}
                        </span>
                        <span className="font-semibold text-[#f7f3e9] tabular-nums">
                          +{st.vp} امتیاز
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {fs.flatDetailsFa.length > 0 && (
                  <div className="text-[11px] text-[#d6ccb6] pt-1 border-t border-[#e6dcc6]/10">
                    {fs.flatDetailsFa.join(' · ')}
                  </div>
                )}

                {fs.hiddenAgendaCandidates.length > 0 && (
                  <div className="text-[10.5px] text-[#b8c4bc]">
                    مقایسهٔ دستورکارها: شخصیت ({fs.personalityAgendaVp}) در برابر پنهان‌ها (
                    {fs.hiddenAgendaCandidates.map((h) => `${h.nameFa}: ${h.vp}`).join('، ')})
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2 sm:gap-2.5 pt-2 pb-1">
          <button
            type="button"
            data-start="true"
            onClick={onNewSeed}
            className="w-full sm:w-auto min-h-[48px] px-5 py-2.5 rounded-xl sm:rounded bg-[#c49a45] hover:bg-[#d4ab54] active:scale-[0.98] text-[#14211d] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <Shuffle className="w-4 h-4" />
            مسابقه با بذر جدید
          </button>
          <button
            type="button"
            onClick={onRestartSameSeed}
            className="w-full sm:w-auto min-h-[48px] px-4 py-2.5 rounded-xl sm:rounded border border-[#e6dcc6]/30 bg-[#1e332c] hover:bg-[#284239] active:scale-[0.98] text-[#f7f3e9] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            تکرار همین بذر (#{state.seed})
          </button>
          <button
            type="button"
            onClick={onCloseToInspect}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl sm:rounded text-[#d6ccb6] hover:text-[#f7f3e9] hover:bg-white/10 text-sm inline-flex items-center justify-center cursor-pointer transition-all"
          >
            بازبینی میز و گزارش
          </button>
        </div>
      </div>
    </div>
  );
}
