import { getCardDef } from './cards';
import { GLOSSARY, KEYWORD_META } from './glossary';
import { GameState, Keyword, PlayerAction, RuleLogEntry } from './types';

export function kwFa(kw?: Keyword): string {
  return kw ? KEYWORD_META[kw].fa : 'نامشخص';
}

export function detectNewGlossaryTerms(
  state: GameState,
  candidateKeys: string[],
): string[] {
  const seen = new Set(state.seenGlossaryTerms);
  const fresh: string[] = [];
  for (const key of candidateKeys) {
    if (!seen.has(key) && GLOSSARY.some((g) => g.key === key)) {
      fresh.push(key);
      state.seenGlossaryTerms.push(key);
      seen.add(key);
    }
  }
  return fresh;
}

export function buildActionPresentation(
  action: PlayerAction,
  actorName: string,
  stateBefore: GameState,
  resultSummaryFa: string,
  stateDiffFa: string[],
  costSummaryFa: string,
  diceRoll?: RuleLogEntry['diceRoll'],
): {
  actionLabelFa: string;
  ruleRef: string;
  narrativeFa: string;
  educationalFa: string;
  glossaryCandidates: string[];
} {
  const cardName = (uid?: string, defId?: string) => {
    if (defId) {
      const d = getCardDef(defId);
      return `«${d.nameFa}» (${d.nameEn})`;
    }
    if (!uid) return 'کارت نامشخص';
    const all = [
      ...stateBefore.agoraCards,
      ...stateBefore.discardPile,
      ...stateBefore.agoraCrises.map((c) => c.card),
      ...stateBefore.players.flatMap((p) => [...p.hand, ...p.powerBase, ...p.stash]),
    ];
    const found = all.find((c) => c.uid === uid);
    if (!found) return 'کارت';
    const d = getCardDef(found.cardId);
    return `«${d.nameFa}» (${d.nameEn})`;
  };

  switch (action.type) {
    case 'TAKE_CONTROL': {
      const srcFa = action.source === 'hand' ? 'دست خود' : 'میدان (Agora)';
      const cName = cardName(action.cardUid);
      return {
        actionLabelFa: 'در اختیار گرفتن گروه یا عامل',
        ruleRef: 'بند 5.11',
        narrativeFa: `${actorName} کارت ${cName} را از ${srcFa} وارد پایگاه قدرتش کرد و با گذاشتن یک مهرهٔ نفوذ، کنترل آن را در دست گرفت.`,
        educationalFa: `طبق بند 5.11، بازیکن در هر نوبت می‌تواند یک گروه یا عامل را از دست یا میدان به پایگاه قدرت خود اضافه کند، به شرط آنکه حداقل یک مهرهٔ نفوذ آزاد داشته باشد.`,
        glossaryCandidates: ['Power Base', 'Player Token', 'Agora'],
      };
    }

    case 'CONTRIBUTE_CRISIS': {
      const cName = cardName(action.crisisUid);
      const via = action.usePresidenteFree
        ? 'با استفاده از قدرت کارت رئیس‌جمهور'
        : action.usePersonalityFree
          ? 'با توانایی رایگان شخصیت خود'
          : action.useAgentFreeUid
            ? `با از کار انداختن عامل وابسته ${cardName(action.useAgentFreeUid)}`
            : `با از کار انداختن ${(action.exhaustCardUids ?? []).length} کارت هم‌ویژگی`;
      return {
        actionLabelFa: 'مشارکت در حل بحران',
        ruleRef: action.usePresidenteFree ? 'بند 7.1 / 5.12' : action.useAgentFreeUid ? 'بند 5.13 / 5.12' : 'بند 5.12',
        narrativeFa: `${actorName} ${via} یک مهرهٔ نفوذ روی بحران ${cName} قرار داد.`,
        educationalFa: `طبق بند 5.12، برای گذاشتن ۱ مهره روی بحران باید به اندازهٔ «عدد آستانه» کارت‌های هم‌ویژگی را از کار انداخت (مگر توانایی رایگان رئیس‌جمهور/شخصیت/عامل وابسته). سقف کل مهره‌ها روی هر بحران برابر تعداد بازیکنان است.`,
        glossaryCandidates: ['Key Number', 'Exhaust', 'Agora'],
      };
    }

    case 'IMMEDIATE_RESOLVE_CRISIS': {
      const cName = cardName(action.crisisUid);
      const freeNote = action.freeImmediateResolve
        ? ' (رایگان با توانایی شخصیت)'
        : ' (با خرج ۱ مهره به بانک)';
      return {
        actionLabelFa: 'دستور حل فوری بحران',
        ruleRef: 'بند 5.12 / 6.2',
        narrativeFa: `${actorName} دستور داد بحران ${cName} همین الان${freeNote} بررسی و حل‌وفصل شود. ${resultSummaryFa}`,
        educationalFa: `طبق بند 5.12، هر بازیکن حتی اگر روی بحرانی مهره نداشته باشد می‌تواند با دادن ۱ مهرهٔ نفوذ یا محبوبیت (یا رایگان با برخی شخصیت‌ها) آن را فوراً مطابق بند 6.2 حل یا جریمه کند.`,
        glossaryCandidates: ['Key Number', 'Chronic'],
      };
    }

    case 'USE_AGENT_AFFILIATED': {
      const aName = cardName(action.cardUid);
      return {
        actionLabelFa: 'استفاده از توانایی عامل وابسته',
        ruleRef: 'بند 5.13',
        narrativeFa: `${actorName} عامل وابستهٔ ${aName} را از کار انداخت تا توانایی ویژهٔ او اجرا شود. ${resultSummaryFa}`,
        educationalFa: `طبق بند 5.13، وقتی ویژگی عامل با ویژگی شخصیت بازیکن یکسان باشد، عامل «وابسته» (Affiliated) است و با از کار افتادن می‌تواند توانایی ویژهٔ خود را فعال کند.`,
        glossaryCandidates: ['Affiliated', 'Exhaust'],
      };
    }

    case 'USE_PERSONALITY_ABILITY': {
      const pName = cardName(undefined, stateBefore.players[action.playerId].personalityId);
      return {
        actionLabelFa: 'استفاده از توانایی شخصیت',
        ruleRef: 'بند 2.1 / 5.13',
        narrativeFa: `${actorName} از توانایی ویژهٔ شخصیت ${pName} در این دور بهره برد. ${resultSummaryFa}`,
        educationalFa: `هر کارت شخصیت دارای توانایی ویژهٔ مخصوص به خود است (اغلب یک بار در هر دور بازی).`,
        glossaryCandidates: ['Power Base'],
      };
    }

    case 'THREATEN': {
      const target = stateBefore.players[action.targetPlayerId ?? 0]?.name ?? 'رقیب';
      const rollText = diceRoll
        ? `مجموع حمله ${diceRoll.attackerTotal} (${diceRoll.attackerForce}+تاس ${diceRoll.attackerDie}) در برابر مجموع دفاع ${diceRoll.defenderTotal} (${diceRoll.defenderForce}+تاس ${diceRoll.defenderDie}).`
        : '';
      return {
        actionLabelFa: `تهدید ${target} (${kwFa(action.keyword)})`,
        ruleRef: 'بند 5.14',
        narrativeFa: `${actorName} پایگاه قدرت ${target} را با ویژگی «${kwFa(action.keyword)}» تهدید کرد. ${rollText} ${resultSummaryFa}`,
        educationalFa: `طبق بند 5.14، نیروی حمله/دفاع برابر تعداد کارت‌های هم‌ویژگی ازکارافتاده به‌علاوهٔ مهره‌های محبوبیت خرج‌شده است. اگر حمله اکیداً بزرگ‌تر باشد مدافع ۱ مهره از دست می‌دهد؛ در غیر این صورت مهاجم ۱ مهره می‌بازد و مدافع ۱ محبوبیت می‌گیرد.`,
        glossaryCandidates: ['Threaten', 'Popularity Token', 'Exhaust'],
      };
    }

    case 'COUP': {
      const target = stateBefore.players[action.targetPlayerId ?? 0]?.name ?? 'رئیس‌جمهور';
      const rollText = diceRoll
        ? `مجموع حمله ${diceRoll.attackerTotal} (${diceRoll.attackerForce}+تاس ${diceRoll.attackerDie}) در برابر مجموع دفاع رئیس‌جمهور ${diceRoll.defenderTotal} (${diceRoll.defenderForce}+تاس ${diceRoll.defenderDie}).`
        : '';
      return {
        actionLabelFa: `کودتا علیه ${target}`,
        ruleRef: 'بند 5.14 / 7.1',
        narrativeFa: `${actorName} دست به کودتا علیه رئیس‌جمهور ${target} زد! ${rollText} ${resultSummaryFa}`,
        educationalFa: `طبق بند 5.14، کودتا فقط علیه رئیس‌جمهور و از دور دوم به بعد مجاز است. تنها کارت‌های «پشتیبان کودتا» شرکت می‌کنند و کارت رئیس‌جمهور ۱+ دفاع خودکار می‌دهد. تساوی به نفع رئیس‌جمهور است.`,
        glossaryCandidates: ['Coup', 'El Presidente', 'Popularity Token'],
      };
    }

    case 'PLAY_SCORING_ROUND': {
      const cName = cardName(action.cardUid);
      const ign = action.ignoredKeyword ? ` و ویژگی «${kwFa(action.ignoredKeyword)}» را برای همه نادیده گرفت` : '';
      return {
        actionLabelFa: 'اجرای مرحلهٔ امتیازشماری',
        ruleRef: 'بند 5.15 / 8.2',
        narrativeFa: `${actorName} کارت ${cName} را از دست خود اجرا کرد${ign}. ${resultSummaryFa}`,
        educationalFa: `طبق بند 5.15 و بند 8.2، اجرای داوطلبانهٔ کارت امتیازشماری به اجراکننده اجازه می‌دهد ۱ ویژگی را برای تمام بازیکنان حذف کند تا رقبای قوی در آن بخش امتیاز نگیرند. با اجرای چهارمین کارت بازی تمام می‌شود.`,
        glossaryCandidates: ['Scoring Round'],
      };
    }

    case 'PLAY_STASH_CRISIS': {
      const cName = cardName(action.cardUid);
      return {
        actionLabelFa: 'بازی بحران از ذخیره برای جریمه',
        ruleRef: 'بند 5.15 / 6.2',
        narrativeFa: `${actorName} بحران ${cName} را از ذخیرهٔ خود رو کرد تا فقط جریمهٔ آن اجرا شود! ${resultSummaryFa}`,
        educationalFa: `طبق بند 5.15، بازیکن می‌تواند بحرانی که در ذخیره دارد را برای اجرای فوری جریمه‌اش رو کند. پس از اجرا، کارت به دستهٔ دورریخته‌ها می‌رود مگر اینکه مزمن (Chronic) باشد که به میدان برمی‌گردد.`,
        glossaryCandidates: ['Stash', 'Chronic'],
      };
    }

    case 'CONSOLIDATE': {
      return {
        actionLabelFa: 'تحکیم پایگاه قدرت',
        ruleRef: 'بند 5.16',
        narrativeFa: `${actorName} پایگاه قدرت خود را بازآرایی کرد. ${resultSummaryFa}`,
        educationalFa: `طبق بند 5.16، تحکیم قدرت می‌تواند ترکیبی از آزاد کردن مهره‌ها (رفتن کارت به میدان)، دور ریختن ۱ گروه برای گرفتن ۱ مهرهٔ اضافی از بانک، و گذاشتن ۱ دستورکار پنهان در ذخیره باشد. هزینه: ${costSummaryFa}.`,
        glossaryCandidates: ['Consolidate', 'Stash', 'Hidden Agenda'],
      };
    }

    case 'PASS': {
      return {
        actionLabelFa: 'کنار کشیدن از این دور',
        ruleRef: 'بند 5.17',
        narrativeFa: `${actorName} از ادامهٔ این دور کنار کشید${resultSummaryFa ? ` (${resultSummaryFa})` : ''}.`,
        educationalFa: `طبق بند 5.17، بازیکن کنارکشیده کارت‌های باقی‌ماندهٔ دستش را دور می‌ریزد و دیگر تا پایان این دور نوبت ندارد. بازیکنان دیگر (به‌جز رئیس‌جمهور) نمی‌توانند او را تهدید کنند.`,
        glossaryCandidates: ['Pass'],
      };
    }

    default:
      return {
        actionLabelFa: 'کنش',
        ruleRef: 'بند 5.1',
        narrativeFa: `${actorName}: ${resultSummaryFa}`,
        educationalFa: 'اقدام طبق قوانین پایهٔ بازی اجرا شد.',
        glossaryCandidates: [],
      };
  }
}
