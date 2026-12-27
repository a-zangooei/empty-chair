/**
 * Generates GitHub Wiki markdown reference pages for ALL 108 cards directly
 * from the authoritative src/game/cards.ts dataset (bilingual Persian & English).
 *
 * Run with: npm run docs:wiki
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  AGENTS,
  ALL_CARDS,
  CRISES,
  GROUPS,
  HIDDEN_AGENDAS,
  PERSONALITIES,
  POWER_SHIFTS,
  SCORING_ROUNDS,
  TOTAL_PHYSICAL_CARDS,
} from '../src/game/cards';
import { KEYWORD_META } from '../src/game/glossary';
import type { CardDef } from '../src/game/types';

const PRESIDENTE_CARD = ALL_CARDS.find((c) => c.type === 'Presidente')!;
const REMINDER_CARD = ALL_CARDS.find((c) => c.type === 'Reminder')!;

const WIKI_DIR = path.resolve(process.cwd(), 'wiki');
fs.mkdirSync(WIKI_DIR, { recursive: true });

function fmtKeywords(card: CardDef): string {
  if (card.keywords.length === 0) return '—';
  return card.keywords.map((kw) => `${KEYWORD_META[kw].fa} (\`${kw}\`)`).join(', ');
}

function fmtCardSection(card: CardDef): string {
  const lines: string[] = [];
  lines.push(`### ${card.nameFa} — ${card.nameEn}`);
  lines.push('');
  lines.push(`| فیلد / Field | مقدار / Value |`);
  lines.push(`| --- | --- |`);
  lines.push(`| شناسه / ID | \`${card.id}\` |`);
  lines.push(`| نوع / Type | \`${card.type}\` |`);
  lines.push(`| تعداد در بازی / Quantity | ${card.quantity} |`);
  lines.push(`| ویژگی‌ها / Keywords | ${fmtKeywords(card)} |`);
  if (card.keyNumber !== undefined) {
    lines.push(`| عدد کلیدی / Key Number | **${card.keyNumber}** |`);
  }
  if (card.chronic) {
    lines.push(`| مزمن / Chronic | ✅ Yes |`);
  }
  if (card.assistsCoup) {
    lines.push(`| پشتیبان کودتا / Assists Coup | 🗡️ Yes |`);
  }
  if (card.personalityNoCoup) {
    lines.push(`| محدودیت کودتا / No Coup | ⛔ May not attempt Coups |`);
  }
  if (card.personalityNoPopInSets) {
    lines.push(`| محبوبیت در پایان بازی / End-game Pop Wildcard | ⛔ Cannot use Pop Tokens for sets |`);
  }
  if (card.powerShiftId) {
    lines.push(`| شناسه تغییر موازنه / Power Shift ID | \`${card.powerShiftId}\` |`);
  }
  lines.push(`| مرجع PDF / PDF Ref | ${card.pdfRef} |`);
  lines.push(`| ردیف مرجع CSV / CSV Row | ${card.csvRow} |`);
  lines.push('');

  const faLines = card.rulesFa ? card.rulesFa.split('\n').map((s) => s.trim()).filter(Boolean) : [];
  const enLines = card.rulesEn ? card.rulesEn.split('\n').map((s) => s.trim()).filter(Boolean) : [];
  const pairCount = Math.max(faLines.length, enLines.length);

  if (pairCount > 0) {
    lines.push(`**قانون:**`);
    lines.push('');
    for (let i = 0; i < pairCount; i++) {
      if (faLines[i]) lines.push(`> ${faLines[i]}`);
      if (enLines[i]) lines.push(`> *${enLines[i]}*`);
      if (i < pairCount - 1) lines.push('>');
    }
    lines.push('');
  }

  if (card.flavorFa || card.flavorEn) {
    lines.push(`**متن داستانی / Flavor:**`);
    lines.push('');
    if (card.flavorFa) lines.push(`> ${card.flavorFa}`);
    if (card.flavorEn) lines.push(`> *${card.flavorEn}*`);
    lines.push('');
  }

  lines.push('---');
  lines.push('');
  return lines.join('\n');
}

// 1. Cards-Reference.md (Master index & inventory reconciliation)
const refLines: string[] = [
  '# مرجع کامل کارت‌ها / Complete Cards Reference (108 Cards)',
  '',
  '> این صفحه به‌صورت خودکار با دستور `npm run docs:wiki` از فایل مرجع `src/game/cards.ts` تولید می‌شود.',
  '> *This page is auto-generated from `src/game/cards.ts` via `npm run docs:wiki`.*',
  '',
  '## آمار و تطبیق موجودی کارت‌ها (بند 2.0) / Deck Inventory Reconciliation',
  '',
  '| دسته / Category | نوع کد / Type | تعداد فیزیکی / Count | صفحه مرجع / Wiki Page |',
  '| --- | --- | :---: | --- |',
  `| رئیس‌جمهور / El Presidente | \`Presidente\` | ${PRESIDENTE_CARD.quantity} | [[Cards-Groups]] |`,
  `| گروه‌ها / Groups | \`Group\` | ${GROUPS.length} | [[Cards-Groups]] |`,
  `| یادآور ترتیب بازی / Sequence Reminder | \`Reminder\` | ${REMINDER_CARD.quantity} | [[Cards-Groups]] |`,
  `| شخصیت‌ها / Personalities | \`Personality\` | ${PERSONALITIES.length} | [[Cards-Characters]] |`,
  `| عامل‌ها / Agents | \`Agent\` | ${AGENTS.length} | [[Cards-Characters]] |`,
  `| بحران‌ها / Crises | \`Crisis\` | ${CRISES.length} | [[Cards-Events-and-Scoring]] |`,
  `| تغییر موازنه / Power Shifts (Optional بند 9.3) | \`PowerShift\` | ${POWER_SHIFTS.length} | [[Cards-Events-and-Scoring]] |`,
  `| مراحل امتیازشماری / Scoring Rounds | \`ScoringRound\` | ${SCORING_ROUNDS.length} | [[Cards-Events-and-Scoring]] |`,
  `| دستورکارهای پنهان / Hidden Agendas | \`HiddenAgenda\` | ${HIDDEN_AGENDAS.length} | [[Cards-Events-and-Scoring]] |`,
  `| **مجموع کل / Total** | — | **${TOTAL_PHYSICAL_CARDS}** | — |`,
  '',
  '## راهنمای ویژگی‌ها (Keywords)',
  '',
  '| انگلیسی / English | فارسی / Persian | توضیح / Description |',
  '| --- | --- | --- |',
  ...Object.entries(KEYWORD_META).map(([k, m]) => `| \`${k}\` | ${m.fa} | ${m.en} |`),
  '',
  '## فهرست سریع همهٔ کارت‌ها / Quick Table of All Cards',
  '',
  '| # | ID | نام فارسی | English Name | Type | Qty | Key | Keywords |',
  '| :---: | --- | --- | --- | --- | :---: | :---: | --- |',
  ...ALL_CARDS.map(
    (c, idx) =>
      `| ${idx + 1} | \`${c.id}\` | ${c.nameFa} | ${c.nameEn} | \`${c.type}\` | ${c.quantity} | ${c.keyNumber ?? '—'} | ${c.keywords.join(', ') || '—'} |`,
  ),
  '',
];
fs.writeFileSync(path.join(WIKI_DIR, 'Cards-Reference.md'), refLines.join('\n'), 'utf8');

// 2. Cards-Groups.md
const groupsLines: string[] = [
  '# کارت‌های رئیس‌جمهور، گروه‌ها و یادآور / El Presidente, Groups & Reminders',
  '',
  '> بازگشت به [[Cards-Reference]] · Back to [[Cards-Reference]]',
  '',
  `## ۱. کارت رئیس‌جمهور / El Presidente (1 card)`,
  '',
  fmtCardSection(PRESIDENTE_CARD),
  `## ۲. گروه‌ها / Groups (${GROUPS.length} cards)`,
  '',
  ...GROUPS.map(fmtCardSection),
  `## ۳. کارت‌های یادآور ترتیب بازی / Sequence of Play Reminders (${REMINDER_CARD.quantity} copies)`,
  '',
  fmtCardSection(REMINDER_CARD),
];
fs.writeFileSync(path.join(WIKI_DIR, 'Cards-Groups.md'), groupsLines.join('\n'), 'utf8');

// 3. Cards-Characters.md
const charLines: string[] = [
  '# شخصیت‌ها و عامل‌ها / Personalities & Agents (30 Cards)',
  '',
  '> بازگشت به [[Cards-Reference]] · Back to [[Cards-Reference]]',
  '',
  `## ۱. شخصیت‌ها / Personalities (${PERSONALITIES.length} cards)`,
  '',
  ...PERSONALITIES.map(fmtCardSection),
  `## ۲. عامل‌ها / Agents (${AGENTS.length} cards)`,
  '',
  ...AGENTS.map(fmtCardSection),
];
fs.writeFileSync(path.join(WIKI_DIR, 'Cards-Characters.md'), charLines.join('\n'), 'utf8');

// 4. Cards-Events-and-Scoring.md
const evLines: string[] = [
  '# بحران‌ها، تغییر موازنه‌ها، امتیازشماری و دستورکارهای پنهان / Crises, Power Shifts, Scoring & Hidden Agendas (42 Cards)',
  '',
  '> بازگشت به [[Cards-Reference]] · Back to [[Cards-Reference]]',
  '',
  `## ۱. بحران‌ها / Crises (${CRISES.length} cards)`,
  '',
  ...CRISES.map(fmtCardSection),
  `## ۲. تغییر موازنه‌ها / Power Shifts — Optional بند 9.3 (${POWER_SHIFTS.length} cards)`,
  '',
  ...POWER_SHIFTS.map(fmtCardSection),
  `## ۳. مراحل امتیازشماری / Scoring Rounds (${SCORING_ROUNDS.length} cards)`,
  '',
  ...SCORING_ROUNDS.map(fmtCardSection),
  `## ۴. دستورکارهای پنهان / Hidden Agendas (${HIDDEN_AGENDAS.length} cards)`,
  '',
  ...HIDDEN_AGENDAS.map(fmtCardSection),
];
fs.writeFileSync(path.join(WIKI_DIR, 'Cards-Events-and-Scoring.md'), evLines.join('\n'), 'utf8');

console.log(`Generated 4 GitHub Wiki card pages in ${WIKI_DIR} covering ${TOTAL_PHYSICAL_CARDS} physical cards.`);
