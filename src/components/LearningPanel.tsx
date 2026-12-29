import React, { useState } from 'react';
import { BookOpen, History, RotateCcw, Sparkles } from 'lucide-react';
import { getCardDef } from '../game/cards';
import { GLOSSARY } from '../game/glossary';
import { GameSnapshot, RuleLogEntry } from '../game/types';
import { InspectPayload } from './PlayerZone';

export function LearningPanel({
  logs,
  snapshots,
  currentStep,
  learningMode,
  onJumpToSnapshot,
  onInspectCard,
  mobileFullPage = false,
}: {
  logs: RuleLogEntry[];
  snapshots: GameSnapshot[];
  currentStep: number;
  learningMode: boolean;
  onJumpToSnapshot: (snap: GameSnapshot) => void;
  onInspectCard: (payload: InspectPayload) => void;
  mobileFullPage?: boolean;
}) {
  const [tab, setTab] = useState<'latest' | 'log' | 'glossary'>('latest');
  const latest = logs[logs.length - 1];

  return (
    <aside
      aria-label="پنل روایت، آموزش و گزارش رویدادها"
      className="rounded-xl xl:rounded-lg border border-[#e6dcc6]/18 bg-[#182924] flex flex-col overflow-hidden"
    >
      {/* Segmented Tabs */}
      <div className="flex items-center border-b border-[#e6dcc6]/15 bg-[#12201b] p-1 gap-1">
        <button
          type="button"
          onClick={() => setTab('latest')}
          className={`flex-1 min-h-[44px] xl:min-h-0 py-2 xl:py-1.5 px-2 text-xs font-medium rounded-lg xl:rounded flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
            tab === 'latest'
              ? 'bg-[#264038] text-[#f7f3e9]'
              : 'text-[#b8c4bc] hover:text-[#f7f3e9]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          گام جاری
        </button>
        <button
          type="button"
          onClick={() => setTab('log')}
          className={`flex-1 min-h-[44px] xl:min-h-0 py-2 xl:py-1.5 px-2 text-xs font-medium rounded-lg xl:rounded flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
            tab === 'log'
              ? 'bg-[#264038] text-[#f7f3e9]'
              : 'text-[#b8c4bc] hover:text-[#f7f3e9]'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          رویدادها ({logs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('glossary')}
          className={`flex-1 min-h-[44px] xl:min-h-0 py-2 xl:py-1.5 px-2 text-xs font-medium rounded-lg xl:rounded flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
            tab === 'glossary'
              ? 'bg-[#264038] text-[#f7f3e9]'
              : 'text-[#b8c4bc] hover:text-[#f7f3e9]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          واژه‌نامه
        </button>
      </div>

      {/* Body */}
      <div
        className={`p-3.5 xl:p-3 flex-1 ${
          mobileFullPage
            ? ''
            : 'overflow-y-auto scroll-thin max-h-[calc(100vh-140px)] lg:max-h-[calc(100vh-120px)]'
        }`}
      >
        {tab === 'latest' && latest && (
          <div className="space-y-3 animate-pop" key={latest.step}>
            {/* Header */}
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#e6dcc6]/12">
              <div>
                <div className="text-[11px] text-[#e6c470] font-medium tabular-nums">
                  دور {latest.gameTurn} · گام {latest.step} · {latest.ruleRef}
                </div>
                <h3 className="text-sm font-bold text-[#f7f3e9] mt-0.5">
                  {latest.actorName} — {latest.actionLabelFa}
                </h3>
              </div>
            </div>

            {/* 1. Narrative */}
            <div>
              <div className="text-[10.5px] font-semibold text-[#b8c4bc] mb-1">روایت داستانی</div>
              <p className="text-xs leading-relaxed text-[#f3efe4]">{latest.narrativeFa}</p>
            </div>

            {/* Dice Roll readout if Threaten/Coup */}
            {latest.diceRoll && (
              <div className="rounded bg-[#111e1a] border border-[#c49a45]/35 p-2.5 text-xs tabular-nums">
                <div className="font-semibold text-[#e6c470] mb-1">
                  محاسبهٔ تاس و نیرو (بند 5.14)
                </div>
                <div className="grid grid-cols-2 gap-2 text-[#f3efe4]">
                  <div>
                    حمله: نیرو {latest.diceRoll.attackerForce} + تاس {latest.diceRoll.attackerDie} ={' '}
                    <strong className="text-sm">{latest.diceRoll.attackerTotal}</strong>
                  </div>
                  <div>
                    دفاع: نیرو {latest.diceRoll.defenderForce} + تاس {latest.diceRoll.defenderDie} ={' '}
                    <strong className="text-sm">{latest.diceRoll.defenderTotal}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Educational Breakdown (expanded in Learning Mode) */}
            {learningMode && (
              <div className="space-y-2.5 pt-2 border-t border-[#e6dcc6]/12">
                <div>
                  <div className="text-[10.5px] font-semibold text-[#e6c470] mb-1">
                    توضیح آموزشی قانون ({latest.ruleRef})
                  </div>
                  <p className="text-xs leading-relaxed text-[#e6dcc6]">{latest.educationalFa}</p>
                </div>

                {latest.aiReasonFa && (
                  <div>
                    <div className="text-[10.5px] font-semibold text-[#b8c4bc] mb-0.5">
                      دلیل استراتژیک تصمیم هوش مصنوعی
                    </div>
                    <p className="text-xs leading-relaxed text-[#f3efe4]">{latest.aiReasonFa}</p>
                  </div>
                )}

                <div className="text-[11px] text-[#d6ccb6]">
                  <span className="font-semibold text-[#b8c4bc]">هزینه: </span>
                  {latest.costSummaryFa}
                </div>

                {latest.alternatives && latest.alternatives.length > 1 && (
                  <div>
                    <div className="text-[10.5px] font-semibold text-[#b8c4bc] mb-1">
                      سایر گزینه‌های بررسی‌شده در این نوبت
                    </div>
                    <ul className="space-y-1 text-[11px] text-[#d6ccb6]">
                      {latest.alternatives.map((alt, i) => (
                        <li
                          key={i}
                          className={`flex items-start justify-between gap-2 py-1 px-2 rounded ${
                            i === 0 ? 'bg-[#264038] text-[#f7f3e9]' : 'bg-[#12201b]/70'
                          }`}
                        >
                          <span className="truncate">{alt.labelFa}</span>
                          <span className="tabular-nums shrink-0 opacity-80">
                            امتیاز {alt.score}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* State Diffs */}
            {latest.stateDiffFa.length > 0 && (
              <div className="pt-2 border-t border-[#e6dcc6]/12">
                <div className="text-[10.5px] font-semibold text-[#b8c4bc] mb-1">
                  تغییرات وضعیت بازی
                </div>
                <ul className="space-y-1 text-[11px] text-[#e6dcc6] list-disc list-inside">
                  {latest.stateDiffFa.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Involved Cards quick links */}
            {latest.involvedCardIds.length > 0 && (
              <div className="pt-2 border-t border-[#e6dcc6]/12">
                <div className="text-[10.5px] font-semibold text-[#b8c4bc] mb-1.5">
                  کارت‌های درگیر (برای مشاهده کلیک کنید)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set(latest.involvedCardIds)).map((cid) => {
                    const d = getCardDef(cid);
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => onInspectCard({ cardId: cid })}
                        className="text-xs xl:text-[11px] min-h-[40px] xl:min-h-0 px-3 py-1.5 xl:px-2 xl:py-1 rounded-md xl:rounded bg-[#f7f3e9]/12 hover:bg-[#f7f3e9]/22 active:scale-[0.98] text-[#f7f3e9] cursor-pointer transition-all"
                      >
                        {d.nameFa}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Newly introduced Glossary terms */}
            {learningMode && latest.newGlossaryTerms && latest.newGlossaryTerms.length > 0 && (
              <div className="pt-2 border-t border-[#c49a45]/30 space-y-1.5">
                <div className="text-[10.5px] font-semibold text-[#e6c470]">
                  آشنایی با اصطلاحات جدید
                </div>
                {latest.newGlossaryTerms.map((key) => {
                  const g = GLOSSARY.find((item) => item.key === key);
                  if (!g) return null;
                  return (
                    <div key={key} className="text-[11px] text-[#e6dcc6] bg-[#12201b] rounded p-2">
                      <strong className="text-[#f7f3e9]">
                        {g.termFa}{' '}
                        <span className="font-card-en font-normal text-[#b8c4bc]" dir="ltr">
                          ({g.termEn})
                        </span>
                      </strong>{' '}
                      <span className="text-[#e6c470] inline-block">
                        {g.ruleRef}
                      </span>
                      <p className="mt-0.5 text-[#d6ccb6] leading-relaxed">{g.definitionFa}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'log' && (
          <div className="space-y-2">
            {logs
              .slice()
              .reverse()
              .map((entry) => {
                const snap = snapshots.find((s) => s.step === entry.step);
                const isCurrent = entry.step === currentStep;
                return (
                  <div
                    key={`${entry.step}-${entry.actionType}`}
                    className={`rounded border p-2 text-xs ${
                      isCurrent
                        ? 'border-[#c49a45] bg-[#264038]'
                        : 'border-[#e6dcc6]/12 bg-[#12201b]/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] text-[#b8c4bc] tabular-nums">
                          دور {entry.gameTurn} · گام {entry.step} · {entry.ruleRef}
                        </div>
                        <div className="font-semibold text-[#f7f3e9] truncate">
                          {entry.actorName}: {entry.actionLabelFa}
                        </div>
                      </div>
                      {snap && !isCurrent && (
                        <button
                          type="button"
                          onClick={() => onJumpToSnapshot(snap)}
                          className="text-[11px] xl:text-[10px] min-h-[38px] xl:min-h-0 px-3 py-1.5 xl:px-1.5 xl:py-0.5 rounded-md xl:rounded bg-[#f7f3e9]/12 hover:bg-[#c49a45]/35 active:scale-[0.98] text-[#f7f3e9] inline-flex items-center gap-1.5 xl:gap-1 cursor-pointer shrink-0 transition-all"
                          title="پرش به وضعیت بازی در این لحظه"
                        >
                          <RotateCcw className="w-3 h-3" />
                          بازبینی
                        </button>
                      )}
                    </div>
                    {entry.resultSummaryFa && (
                      <p className="text-[11px] text-[#d6ccb6] mt-1 leading-snug">
                        {entry.resultSummaryFa}
                      </p>
                    )}
                  </div>
                );
              })}
          </div>
        )}

        {tab === 'glossary' && (
          <div className="space-y-2">
            {GLOSSARY.map((g) => (
              <div
                key={g.key}
                className="rounded border border-[#e6dcc6]/12 bg-[#12201b]/70 p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#f7f3e9]">{g.termFa}</strong>
                  <span className="text-[10px] text-[#e6c470] tabular-nums inline-block">
                    {g.ruleRef}
                  </span>
                </div>
                <div className="font-card-en text-[10px] text-[#b8c4bc]" dir="ltr">
                  {g.termEn}
                </div>
                <p className="text-[11px] text-[#d6ccb6] mt-1 leading-relaxed">
                  {g.definitionFa}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
