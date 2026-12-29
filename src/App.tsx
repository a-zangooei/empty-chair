import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FastForward,
  GraduationCap,
  Home,
  LayoutGrid,
  Pause,
  Play,
  ScrollText,
  Trophy,
  Users,
} from 'lucide-react';
import { AgoraBoard } from './components/AgoraBoard';
import { CardModal } from './components/CardModal';
import { CatalogModal, CatalogTab } from './components/CatalogModal';
import { GameOverModal } from './components/GameOverModal';
import { PlayerTokenBadge, PresidentePodiumIcon } from './components/Icons';
import { LearningPanel } from './components/LearningPanel';
import { InspectPayload, PlayerZone } from './components/PlayerZone';
import { SetupScreen } from './components/SetupScreen';
import { runOneAITurnStep } from './game/ai';
import {
  advancePhaseStep,
  createGame,
  createSnapshot,
  DEFAULT_OPTIONAL_RULES,
  restoreFromSnapshot,
} from './game/engine';
import { GamePhase, GameSnapshot, GameState, OptionalRules } from './game/types';

const STORAGE_KEY = 'tcie_saved_match_v1';
const MAX_SNAPSHOTS = 180;

const PHASE_LABEL_FA: Record<GamePhase, string> = {
  SETUP: 'چیدمان اولیه',
  CARD_DRAW: 'کشیدن کارت',
  PLAYER_TURNS: 'نوبت بازیکنان',
  HOUSEKEEPING: 'خانه‌تکانی',
  CRISIS_RESOLUTION: 'حل بحران‌ها',
  SCORING_ROUND: 'امتیازشماری',
  GAME_OVER: 'پایان مسابقه',
};

interface SavedMatchPayload {
  state: GameState;
  snapshots: GameSnapshot[];
  seedInput: string;
  optionalRules: OptionalRules;
}

function loadSavedMatch(): SavedMatchPayload | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedMatchPayload;
    if (!parsed?.state?.players || parsed.state.players.length !== 4) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persistMatch(payload: SavedMatchPayload): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Fallback if storage quota is full: store without snapshots
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...payload, snapshots: [] }),
      );
    } catch {
      // Ignore quota errors in restricted browsing modes
    }
  }
}

function randomSeedString(): string {
  return `virt-${Math.floor(1000 + Math.random() * 8999)}`;
}

export default function App() {
  const [savedInitial] = useState<SavedMatchPayload | null>(() => loadSavedMatch());
  const [seedInput, setSeedInput] = useState<string>(
    () => savedInitial?.seedInput || 'virt-1925',
  );
  const [optionalRules, setOptionalRules] = useState<OptionalRules>(
    () => savedInitial?.optionalRules || DEFAULT_OPTIONAL_RULES,
  );

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [snapshots, setSnapshots] = useState<GameSnapshot[]>([]);
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState<'normal' | 'fast'>('normal');
  const [spectatorMode, setSpectatorMode] = useState(true);
  const [learningMode, setLearningMode] = useState(true);
  const [showGameOverModal, setShowGameOverModal] = useState(true);
  const [showSetupNotes, setShowSetupNotes] = useState(false);
  const [mobileTab, setMobileTab] = useState<'board' | 'players' | 'report'>('board');
  const [manualExpandedPlayerId, setManualExpandedPlayerId] = useState<number | null>(null);

  const [inspectCard, setInspectCard] = useState<InspectPayload | null>(null);
  const [catalogModal, setCatalogModal] = useState<{
    open: boolean;
    tab: CatalogTab;
  }>({ open: false, tab: 'guide' });

  const stateRef = useRef<GameState | null>(null);
  stateRef.current = gameState;

  const startNewGame = useCallback(
    (seedOverride?: string, rulesOverride?: OptionalRules) => {
      const targetSeed = (seedOverride ?? seedInput).trim() || 'virt-1925';
      const targetRules = rulesOverride ?? optionalRules;
      const fresh = createGame(targetSeed, targetRules);
      const firstSnap = createSnapshot(fresh, `دور ۱ · شروع`);
      setGameState(fresh);
      setSnapshots([firstSnap]);
      setScreen('playing');
      setAutoPlay(false);
      setShowGameOverModal(true);
      persistMatch({
        state: fresh,
        snapshots: [firstSnap],
        seedInput: targetSeed,
        optionalRules: targetRules,
      });
    },
    [seedInput, optionalRules],
  );

  const resumeSavedGame = useCallback(() => {
    const saved = loadSavedMatch();
    if (!saved) return;
    setGameState(saved.state);
    setSnapshots(
      saved.snapshots.length > 0
        ? saved.snapshots
        : [createSnapshot(saved.state, `دور ${saved.state.gameTurn}`)],
    );
    setSeedInput(saved.seedInput);
    setOptionalRules(saved.optionalRules);
    setScreen('playing');
    setAutoPlay(false);
    setShowGameOverModal(saved.state.phase === 'GAME_OVER');
  }, []);

  // Honor ?autostart=1 for fast automated verification and bookmarking
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startNewGame();
    }
  }, [startNewGame]);

  // Keep document.body.dataset.state in sync
  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (gameState?.phase === 'GAME_OVER') {
      document.body.dataset.state = 'gameover';
    } else if (autoPlay) {
      document.body.dataset.state = 'playing';
    } else {
      document.body.dataset.state = 'paused';
    }
  }, [screen, gameState?.phase, autoPlay]);

  // Follow the active player on mobile accordion whenever the step changes
  useEffect(() => {
    setManualExpandedPlayerId(null);
  }, [gameState?.step]);

  const stepForward = useCallback(() => {
    const curr = stateRef.current;
    if (!curr || curr.phase === 'GAME_OVER') {
      setAutoPlay(false);
      return;
    }

    const next =
      curr.phase === 'PLAYER_TURNS'
        ? runOneAITurnStep(curr)
        : advancePhaseStep(curr);

    const snap = createSnapshot(
      next,
      `دور ${next.gameTurn} · ${PHASE_LABEL_FA[next.phase]}`,
    );

    setSnapshots((prev) => {
      const updated = [...prev, snap].slice(-MAX_SNAPSHOTS);
      persistMatch({
        state: next,
        snapshots: updated,
        seedInput,
        optionalRules,
      });
      return updated;
    });
    setGameState(next);

    if (next.phase === 'GAME_OVER') {
      setAutoPlay(false);
      setShowGameOverModal(true);
    }
  }, [seedInput, optionalRules]);

  const stepBack = useCallback(() => {
    if (!gameState || snapshots.length <= 1) return;
    setAutoPlay(false);
    const prevSnaps = snapshots.slice(0, -1);
    const targetSnap = prevSnaps[prevSnaps.length - 1];
    const restored = restoreFromSnapshot(gameState.logs, targetSnap);
    setGameState(restored);
    setSnapshots(prevSnaps);
    persistMatch({
      state: restored,
      snapshots: prevSnaps,
      seedInput,
      optionalRules,
    });
  }, [gameState, snapshots, seedInput, optionalRules]);

  const jumpToSnapshot = useCallback(
    (snap: GameSnapshot) => {
      if (!gameState) return;
      setAutoPlay(false);
      const idx = snapshots.findIndex((s) => s.step === snap.step);
      const restored = restoreFromSnapshot(gameState.logs, snap);
      const trimmed = idx >= 0 ? snapshots.slice(0, idx + 1) : [snap];
      setGameState(restored);
      setSnapshots(trimmed);
      persistMatch({
        state: restored,
        snapshots: trimmed,
        seedInput,
        optionalRules,
      });
    },
    [gameState, snapshots, seedInput, optionalRules],
  );

  // Auto-play timer loop
  useEffect(() => {
    if (screen !== 'playing' || !autoPlay || !gameState || gameState.phase === 'GAME_OVER') {
      return;
    }
    const delayMs = speed === 'fast' ? 240 : 1150;
    const id = window.setTimeout(stepForward, delayMs);
    return () => window.clearTimeout(id);
  }, [screen, autoPlay, speed, gameState, stepForward]);

  // Keyboard shortcuts during play
  useEffect(() => {
    if (screen !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (inspectCard || catalogModal.open) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'p' || e.key === 'P') {
        setAutoPlay((v) => !v);
      } else if (e.key === ' ' || e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        stepForward();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, inspectCard, catalogModal.open, stepForward]);

  const toggleOptionalRule = (key: keyof OptionalRules) => {
    setOptionalRules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (screen === 'title' || !gameState) {
    const saved = loadSavedMatch();
    return (
      <>
        <SetupScreen
          seedInput={seedInput}
          onSeedChange={setSeedInput}
          onRandomSeed={() => setSeedInput(randomSeedString())}
          optionalRules={optionalRules}
          onToggleOptionalRule={toggleOptionalRule}
          onStart={() => startNewGame()}
          hasSavedGame={Boolean(saved)}
          savedSummaryFa={
            saved ? `دور ${saved.state.gameTurn} · گام ${saved.state.step}` : undefined
          }
          onResumeSaved={resumeSavedGame}
          onOpenCatalog={(tab) => setCatalogModal({ open: true, tab })}
        />
        <CatalogModal
          open={catalogModal.open}
          initialTab={catalogModal.tab}
          escapeDisabled={Boolean(inspectCard)}
          onClose={() => setCatalogModal((prev) => ({ ...prev, open: false }))}
          onInspectCard={setInspectCard}
        />
        <CardModal
          cardId={inspectCard?.cardId ?? null}
          exhausted={inspectCard?.exhausted}
          statusTextFa={inspectCard?.statusTextFa}
          onClose={() => setInspectCard(null)}
        />
      </>
    );
  }

  const latestLog = gameState.logs[gameState.logs.length - 1];
  const defaultExpandedPlayerId =
    gameState.phase === 'PLAYER_TURNS' ? gameState.activePlayerId : gameState.presidenteId;
  const effectiveExpandedPlayerId =
    manualExpandedPlayerId !== null ? manualExpandedPlayerId : defaultExpandedPlayerId;

  const openPlayerOnMobile = (playerId: number) => {
    setManualExpandedPlayerId(playerId);
    setMobileTab('players');
  };

  return (
    <div className="min-h-dvh felt-surface flex flex-col">
      {/* Mobile Compact Single-Row Top Bar (< xl) */}
      <header className="xl:hidden sticky top-0 z-30 bg-[#101c18]/95 backdrop-blur-md border-b border-[#c49a45]/30 pt-safe px-2">
        <div className="h-[50px] flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setScreen('title');
              }}
              aria-label="بازگشت به صفحهٔ شروع و تنظیمات"
              className="w-10 h-10 rounded-lg bg-white/6 hover:bg-white/14 active:scale-95 text-[#f7f3e9] flex items-center justify-center cursor-pointer shrink-0 transition-transform"
            >
              <Home className="w-[18px] h-[18px]" />
            </button>
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-[#f7f3e9] truncate leading-tight">
                صندلی خالی است
              </div>
              <div className="text-[10.5px] text-[#e6c470] tabular-nums truncate leading-tight mt-0.5">
                دور {gameState.gameTurn} · {PHASE_LABEL_FA[gameState.phase]} · گام {gameState.step}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setSpectatorMode((v) => !v)}
              aria-label={spectatorMode ? 'مخفی کردن اطلاعات پنهان (نمای عمومی)' : 'نمایش اطلاعات پنهان (نمای تماشاگر)'}
              aria-pressed={spectatorMode}
              className={`w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
                spectatorMode
                  ? 'bg-[#2a4a3f] text-[#f7f3e9]'
                  : 'text-[#b8c4bc] hover:bg-white/8'
              }`}
            >
              {spectatorMode ? <Eye className="w-[18px] h-[18px]" /> : <EyeOff className="w-[18px] h-[18px]" />}
            </button>

            <button
              type="button"
              onClick={() => setLearningMode((v) => !v)}
              aria-label={learningMode ? 'خاموش کردن حالت آموزشی' : 'روشن کردن حالت آموزشی'}
              aria-pressed={learningMode}
              className={`w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
                learningMode
                  ? 'bg-[#2a4a3f] text-[#e6c470]'
                  : 'text-[#b8c4bc] hover:bg-white/8'
              }`}
            >
              <GraduationCap className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setCatalogModal({ open: true, tab: 'guide' })}
              aria-label="راهنما، قوانین کامل و کارت‌ها"
              className="w-10 h-10 rounded-lg text-[#f7f3e9] hover:bg-white/10 active:scale-95 flex items-center justify-center cursor-pointer transition-all"
            >
              <BookOpen className="w-[18px] h-[18px]" />
            </button>

            {gameState.phase === 'GAME_OVER' && (
              <button
                type="button"
                onClick={() => setShowGameOverModal(true)}
                aria-label="مشاهده نتایج نهایی"
                className="w-10 h-10 rounded-lg bg-[#c49a45] text-[#14211d] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              >
                <Trophy className="w-[18px] h-[18px]" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Desktop Unified Control Bar (xl+) */}
      <header className="hidden xl:block sticky top-0 z-30 bg-[#101c18]/95 border-b border-[#c49a45]/30 px-3 py-2">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
          {/* Left/Start Zone: Title + Turn/Phase */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setScreen('title');
              }}
              aria-label="بازگشت به صفحهٔ شروع و تنظیمات"
              className="p-1.5 rounded bg-white/8 hover:bg-white/15 text-[#f7f3e9] cursor-pointer shrink-0"
            >
              <Home className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#f7f3e9] truncate leading-tight">
                صندلی خالی است
              </div>
              <div className="text-[11px] text-[#e6c470] tabular-nums truncate leading-tight">
                دور {gameState.gameTurn} · {PHASE_LABEL_FA[gameState.phase]} · گام {gameState.step}
                {gameState.seed ? ` · #${gameState.seed}` : ''}
              </div>
            </div>
          </div>

          {/* Center Zone: Playback Controls */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={stepBack}
              disabled={snapshots.length <= 1}
              aria-label="بازگشت یک گام به عقب"
              className="px-2.5 py-1.5 rounded text-xs font-medium bg-[#1d312b] hover:bg-[#274038] disabled:opacity-40 disabled:cursor-not-allowed text-[#f7f3e9] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>گام قبل</span>
            </button>

            <button
              type="button"
              onClick={stepForward}
              disabled={gameState.phase === 'GAME_OVER'}
              aria-label="اجرای گام بعدی"
              className="px-3 py-1.5 rounded text-xs font-bold bg-[#c49a45] hover:bg-[#d4ab54] disabled:opacity-40 disabled:cursor-not-allowed text-[#14211d] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>گام بعدی</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              disabled={gameState.phase === 'GAME_OVER'}
              aria-label={autoPlay ? 'توقف اجرای خودکار' : 'شروع اجرای خودکار'}
              className={`px-2.5 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-40 ${
                autoPlay
                  ? 'bg-[#a63d40] hover:bg-[#ba494c] text-white'
                  : 'bg-[#1d312b] hover:bg-[#274038] text-[#f7f3e9]'
              }`}
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{autoPlay ? 'توقف' : 'خودکار'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 'normal' ? 'fast' : 'normal'))}
              aria-label={`تغییر سرعت پخش (فعلی: ${speed === 'fast' ? 'سریع' : 'عادی'})`}
              className="px-2 py-1.5 rounded text-xs bg-[#1d312b] hover:bg-[#274038] text-[#d6ccb6] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>{speed === 'fast' ? 'سریع' : 'عادی'}</span>
            </button>
          </div>

          {/* Right/End Zone: View Toggles & Reference */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpectatorMode((v) => !v)}
              aria-label={spectatorMode ? 'مخفی کردن اطلاعات پنهان (نمای عمومی)' : 'نمایش اطلاعات پنهان (نمای تماشاگر)'}
              className={`px-2.5 py-1.5 rounded text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                spectatorMode
                  ? 'bg-[#2a4a3f] text-[#f7f3e9]'
                  : 'bg-[#1d312b] text-[#b8c4bc]'
              }`}
            >
              {spectatorMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{spectatorMode ? 'تماشاگر' : 'عمومی'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLearningMode((v) => !v)}
              aria-label={learningMode ? 'خاموش کردن حالت آموزشی' : 'روشن کردن حالت آموزشی'}
              className={`px-2.5 py-1.5 rounded text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                learningMode
                  ? 'bg-[#2a4a3f] text-[#e6c470]'
                  : 'bg-[#1d312b] text-[#b8c4bc]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>آموزش</span>
            </button>

            <button
              type="button"
              onClick={() => setCatalogModal({ open: true, tab: 'guide' })}
              aria-label="راهنما، قوانین کامل و کارت‌ها"
              className="px-2.5 py-1.5 rounded text-xs bg-[#1d312b] hover:bg-[#274038] text-[#f7f3e9] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>راهنما و قوانین</span>
            </button>

            {gameState.phase === 'GAME_OVER' && (
              <button
                type="button"
                onClick={() => setShowGameOverModal(true)}
                className="px-2.5 py-1.5 rounded text-xs font-bold bg-[#c49a45] text-[#14211d] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-3.5 h-3.5" />
                نتایج
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Tabletop Area */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 pb-[118px] xl:pb-4 space-y-3">
        {/* Optional collapsible setup disclosure bar */}
        <div className="space-y-1 text-[11px] text-[#b8c4bc]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-x-2 min-w-0 truncate">
              <span className="truncate">
                آغازگر: <strong className="text-[#f7f3e9]">{gameState.players[gameState.firstPlayerId].name}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                رئیس‌جمهور: <strong className="text-[#e6c470]">{gameState.players[gameState.presidenteId].name}</strong>
              </span>
              {gameState.gameTurn === 1 && (
                <>
                  <span aria-hidden="true" className="hidden xl:inline">·</span>
                  <span className="hidden xl:inline text-[#e6c470]">
                    دور اول: کودتا ممنوع (بند 3.0)
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowSetupNotes((v) => !v)}
              className="text-[#e6c470] hover:underline cursor-pointer whitespace-nowrap shrink-0 min-h-[32px] xl:min-h-0 inline-flex items-center"
            >
              {showSetupNotes ? 'بستن چیدمان' : 'روش چیدمان'}
            </button>
          </div>
          {gameState.gameTurn === 1 && (
            <div className="xl:hidden text-[10.5px] text-[#e6c470]">
              دور اول: کودتا ممنوع (بند 3.0)
            </div>
          )}
        </div>

        {showSetupNotes && (
          <div className="rounded-lg border border-[#e6dcc6]/15 bg-[#12201b] p-3 text-xs text-[#d6ccb6] space-y-1">
            {gameState.setupNotesFa.map((note, idx) => (
              <div key={idx}>• {note}</div>
            ))}
          </div>
        )}

        {/* MOBILE / TABLET TABBED EXPERIENCE (< xl) */}
        <div className="xl:hidden space-y-3">
          {mobileTab === 'board' && (
            <>
              {/* Compact 4-Player Scoreboard Strip (tap any player to inspect accordion) */}
              <div
                className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                aria-label="خلاصهٔ امتیاز چهار بازیکن"
              >
                {gameState.players.map((p) => {
                  const isTurn =
                    gameState.phase === 'PLAYER_TURNS' && gameState.activePlayerId === p.id;
                  const isPres = gameState.presidenteId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => openPlayerOnMobile(p.id)}
                      className={`rounded-xl border p-2.5 min-h-[56px] text-right flex items-center justify-between gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                        isTurn
                          ? 'bg-[#21362f] border-[#c49a45]'
                          : 'bg-[#1a2b25]/95 border-[#e6dcc6]/15 hover:border-[#e6dcc6]/30'
                      } ${p.eliminated ? 'opacity-55' : ''}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PlayerTokenBadge mark={p.mark} color={p.color} size="sm" label={p.name} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#f7f3e9] truncate flex items-center gap-1">
                            <span className="truncate">{p.name}</span>
                            {isPres && (
                              <PresidentePodiumIcon className="w-3 h-3 text-[#e6c470] shrink-0" />
                            )}
                          </div>
                          <div className="text-[10.5px] text-[#b8c4bc] tabular-nums truncate">
                            {isTurn
                              ? 'نوبت فعال'
                              : p.eliminated
                                ? 'حذف‌شده'
                                : p.passed
                                  ? 'کنارکشیده'
                                  : `محبوبیت ${p.popTokens}`}
                          </div>
                        </div>
                      </div>
                      <div className="text-lg font-bold tabular-nums text-[#f7f3e9] shrink-0">
                        {p.vp}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Central Agora Board */}
              <AgoraBoard
                state={gameState}
                onInspectCard={setInspectCard}
                onOpenDiscard={() => setCatalogModal({ open: true, tab: 'discard' })}
              />

              {/* Compact Latest Move Teaser (1 tap to jump to Report tab) */}
              {latestLog && (
                <button
                  type="button"
                  onClick={() => setMobileTab('report')}
                  className="w-full rounded-xl border border-[#e6dcc6]/18 bg-[#182924] hover:bg-[#1f342d] active:scale-[0.99] p-3 text-right flex items-center justify-between gap-2.5 cursor-pointer transition-all"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[10.5px] text-[#e6c470] tabular-nums font-medium">
                      آخرین حرکت · گام {latestLog.step} · {latestLog.ruleRef}
                    </div>
                    <div className="text-xs font-bold text-[#f7f3e9] truncate mt-0.5">
                      {latestLog.actorName} — {latestLog.actionLabelFa}
                    </div>
                    <p className="text-[11px] text-[#d6ccb6] line-clamp-2 leading-snug mt-0.5">
                      {latestLog.narrativeFa}
                    </p>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-[#e6c470] shrink-0" aria-hidden="true" />
                </button>
              )}
            </>
          )}

          {mobileTab === 'players' && (
            <div className="space-y-2.5">
              {gameState.players.map((p) => (
                <PlayerZone
                  key={p.id}
                  player={p}
                  isActive={
                    gameState.phase === 'PLAYER_TURNS' && gameState.activePlayerId === p.id
                  }
                  isPresidente={gameState.presidenteId === p.id}
                  isFirstPlayer={gameState.firstPlayerId === p.id}
                  presidenteCardExhausted={gameState.presidenteCardExhausted}
                  spectatorMode={spectatorMode}
                  onInspectCard={setInspectCard}
                  collapsible
                  expanded={effectiveExpandedPlayerId === p.id}
                  onToggleExpand={() =>
                    setManualExpandedPlayerId((curr) => {
                      const openId = curr !== null ? curr : defaultExpandedPlayerId;
                      return openId === p.id ? -1 : p.id;
                    })
                  }
                />
              ))}
            </div>
          )}

          {mobileTab === 'report' && (
            <LearningPanel
              logs={gameState.logs}
              snapshots={snapshots}
              currentStep={gameState.step}
              learningMode={learningMode}
              onJumpToSnapshot={jumpToSnapshot}
              onInspectCard={setInspectCard}
              mobileFullPage
            />
          )}
        </div>

        {/* DESKTOP 12-COLUMN TABLETOP (xl+) */}
        <div className="hidden xl:grid grid-cols-12 gap-3.5 items-start">
          {/* Play Table (8 cols on XL) */}
          <div className="col-span-8 space-y-3.5">
            {/* Top Pair of Players */}
            <div className="grid grid-cols-2 gap-3">
              {[gameState.players[0], gameState.players[1]].map((p) => (
                <PlayerZone
                  key={p.id}
                  player={p}
                  isActive={
                    gameState.phase === 'PLAYER_TURNS' && gameState.activePlayerId === p.id
                  }
                  isPresidente={gameState.presidenteId === p.id}
                  isFirstPlayer={gameState.firstPlayerId === p.id}
                  presidenteCardExhausted={gameState.presidenteCardExhausted}
                  spectatorMode={spectatorMode}
                  onInspectCard={setInspectCard}
                />
              ))}
            </div>

            {/* Central Agora Board */}
            <AgoraBoard
              state={gameState}
              onInspectCard={setInspectCard}
              onOpenDiscard={() => setCatalogModal({ open: true, tab: 'discard' })}
            />

            {/* Bottom Pair of Players */}
            <div className="grid grid-cols-2 gap-3">
              {[gameState.players[2], gameState.players[3]].map((p) => (
                <PlayerZone
                  key={p.id}
                  player={p}
                  isActive={
                    gameState.phase === 'PLAYER_TURNS' && gameState.activePlayerId === p.id
                  }
                  isPresidente={gameState.presidenteId === p.id}
                  isFirstPlayer={gameState.firstPlayerId === p.id}
                  presidenteCardExhausted={gameState.presidenteCardExhausted}
                  spectatorMode={spectatorMode}
                  onInspectCard={setInspectCard}
                />
              ))}
            </div>
          </div>

          {/* Learning / Narrative / Log Sidebar (4 cols on XL, sticky) */}
          <div className="col-span-4 sticky top-[64px]">
            <LearningPanel
              logs={gameState.logs}
              snapshots={snapshots}
              currentStep={gameState.step}
              learningMode={learningMode}
              onJumpToSnapshot={jumpToSnapshot}
              onInspectCard={setInspectCard}
            />
          </div>
        </div>
      </main>

      {/* Mobile Fixed Bottom Thumb Dock: Slim Playback Row + 3 Main Tabs (< xl) */}
      <div className="xl:hidden fixed bottom-0 inset-x-0 z-30 bg-[#101c18]/96 backdrop-blur-md border-t border-[#c49a45]/35 pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.4)]">
        {/* Row 1: Thumb-zone Playback Controls */}
        <div className="flex items-center gap-1.5 px-2.5 py-1.5">
          <button
            type="button"
            onClick={stepBack}
            disabled={snapshots.length <= 1}
            aria-label="بازگشت یک گام به عقب"
            className="h-10 min-w-[44px] px-2 rounded-lg text-xs font-medium bg-[#1d312b] hover:bg-[#274038] active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed text-[#f7f3e9] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-all shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
            <span className="hidden min-[380px]:inline">قبل</span>
          </button>

          <button
            type="button"
            onClick={stepForward}
            disabled={gameState.phase === 'GAME_OVER'}
            aria-label="اجرای گام بعدی"
            className="flex-1 h-10 px-3 rounded-lg text-[13px] font-bold bg-[#c49a45] hover:bg-[#d4ab54] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed text-[#14211d] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-all shadow-sm"
          >
            <span>{gameState.phase === 'GAME_OVER' ? 'مسابقه تمام شد' : 'گام بعدی'}</span>
            {gameState.phase !== 'GAME_OVER' && <ChevronLeft className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            disabled={gameState.phase === 'GAME_OVER'}
            aria-label={autoPlay ? 'توقف اجرای خودکار' : 'شروع اجرای خودکار'}
            className={`h-10 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-35 active:scale-95 transition-all shrink-0 ${
              autoPlay
                ? 'bg-[#a63d40] hover:bg-[#ba494c] text-white'
                : 'bg-[#1d312b] hover:bg-[#274038] text-[#f7f3e9]'
            }`}
          >
            {autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{autoPlay ? 'توقف' : 'خودکار'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 'normal' ? 'fast' : 'normal'))}
            aria-label={`تغییر سرعت پخش (فعلی: ${speed === 'fast' ? 'سریع' : 'عادی'})`}
            className="h-10 min-w-[44px] px-2 rounded-lg text-[11px] bg-[#1d312b] hover:bg-[#274038] active:scale-95 text-[#d6ccb6] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-all shrink-0"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span className="hidden min-[400px]:inline">{speed === 'fast' ? 'سریع' : 'عادی'}</span>
          </button>
        </div>

        {/* Row 2: 3-Tab Mobile Navigation */}
        <nav
          aria-label="بخش‌های میز بازی"
          className="grid grid-cols-3 border-t border-[#e6dcc6]/12"
        >
          {(
            [
              { id: 'board', label: 'میز', Icon: LayoutGrid },
              { id: 'players', label: 'بازیکنان', Icon: Users },
              { id: 'report', label: 'گزارش', Icon: ScrollText },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = mobileTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMobileTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium cursor-pointer transition-colors ${
                  active ? 'text-[#e6c470] bg-[#182924]/70' : 'text-[#b8c4bc] hover:text-[#f7f3e9]'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 inset-x-4 h-[2px] bg-[#c49a45] rounded-b"
                    aria-hidden="true"
                  />
                )}
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="leading-none">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Modals */}
      <CardModal
        cardId={inspectCard?.cardId ?? null}
        exhausted={inspectCard?.exhausted}
        statusTextFa={inspectCard?.statusTextFa}
        onClose={() => setInspectCard(null)}
      />

      <CatalogModal
        open={catalogModal.open}
        initialTab={catalogModal.tab}
        discardPile={gameState.discardPile}
        escapeDisabled={Boolean(inspectCard)}
        onClose={() => setCatalogModal((prev) => ({ ...prev, open: false }))}
        onInspectCard={setInspectCard}
      />

      {showGameOverModal && (
        <GameOverModal
          state={gameState}
          onRestartSameSeed={() => startNewGame(String(gameState.seed), gameState.optionalRules)}
          onNewSeed={() => {
            const s = randomSeedString();
            setSeedInput(s);
            startNewGame(s, optionalRules);
          }}
          onCloseToInspect={() => setShowGameOverModal(false)}
        />
      )}
    </div>
  );
}
