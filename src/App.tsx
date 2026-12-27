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
  Pause,
  Play,
  Trophy,
} from 'lucide-react';
import { AgoraBoard } from './components/AgoraBoard';
import { CardModal } from './components/CardModal';
import { CatalogModal, CatalogTab } from './components/CatalogModal';
import { GameOverModal } from './components/GameOverModal';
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

  return (
    <div className="min-h-screen felt-surface flex flex-col">
      {/* Compact Unified Control Bar (keeps mobile sticky <= 15%) */}
      <header className="sticky top-0 z-30 bg-[#101c18]/95 border-b border-[#c49a45]/30 px-3 py-2">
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
              <div className="text-xs sm:text-sm font-bold text-[#f7f3e9] truncate leading-tight">
                صندلی خالی است
              </div>
              <div className="text-[10.5px] sm:text-[11px] text-[#e6c470] tabular-nums truncate leading-tight">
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
              <span className="hidden sm:inline">گام قبل</span>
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
              <span className="hidden md:inline">{spectatorMode ? 'تماشاگر' : 'عمومی'}</span>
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
              <span className="hidden md:inline">آموزش</span>
            </button>

            <button
              type="button"
              onClick={() => setCatalogModal({ open: true, tab: 'guide' })}
              aria-label="راهنما، قوانین کامل و کارت‌ها"
              className="px-2.5 py-1.5 rounded text-xs bg-[#1d312b] hover:bg-[#274038] text-[#f7f3e9] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">راهنما و قوانین</span>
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
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 space-y-3">
        {/* Optional collapsible setup disclosure bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#b8c4bc]">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              آغازگر این دور: <strong className="text-[#f7f3e9]">{gameState.players[gameState.firstPlayerId].name}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              رئیس‌جمهور: <strong className="text-[#e6c470]">{gameState.players[gameState.presidenteId].name}</strong>
            </span>
            {gameState.gameTurn === 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#e6c470]">
                  دور اول: کودتا ممنوع (بند 3.0)
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowSetupNotes((v) => !v)}
            className="text-[#e6c470] hover:underline cursor-pointer"
          >
            {showSetupNotes ? 'بستن یادداشت‌های چیدمان' : 'روش چیدمان این مسابقه'}
          </button>
        </div>

        {showSetupNotes && (
          <div className="rounded border border-[#e6dcc6]/15 bg-[#12201b] p-3 text-xs text-[#d6ccb6] space-y-1">
            {gameState.setupNotesFa.map((note, idx) => (
              <div key={idx}>• {note}</div>
            ))}
          </div>
        )}

        {/* Tabletop Grid: Center/Right = Board + 4 Players, Left = Sticky LearningPanel */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
          {/* Play Table (8 cols on XL) */}
          <div className="xl:col-span-8 space-y-3.5">
            {/* Top Pair of Players */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
          <div className="xl:col-span-4 xl:sticky xl:top-[64px]">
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
