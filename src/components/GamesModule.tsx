import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Code2,
  Crosshair,
  Flame,
  Gamepad2,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Terminal,
  Trophy,
} from 'lucide-react';
import { formatU, GAME_WIN_REWARD, playSoundEffect } from '../storage';
import { getStoreItemById, KILLERMAN_GAME_ID } from '../storeCatalog';
import { AppLanguage, DevGameLanguage } from '../types';
import {
  DevGamesMarketplace,
  DevGamesMarketplaceProps,
} from './DevGamesMarketplace';
import { GameCodeStudio, StudioPublishDraft } from './GameCodeStudio';
import { KillermanGame } from './KillermanGame';
import { StickmanFightGame } from './StickmanFightGame';

interface GamesModuleProps {
  lang?: AppLanguage;
  soundEnabled?: boolean;
  gameReward?: number;
  tierMultiplier?: number;
  ownedItems?: string[];
  onOpenStore?: () => void;
  onWinGame: (gameName: string) => void;
  devGamesProps?: Omit<DevGamesMarketplaceProps, 'lang'>;
}

type CellValue = 'X' | 'O' | null;
type RpsMove = 'rock' | 'paper' | 'scissors';
type RpsPhase = 'idle' | 'shaking' | 'revealed';

const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkXoWinner(board: CellValue[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] } {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: [] };
  }
  return { winner: null, line: [] };
}

function pickComputerXoMove(board: CellValue[]): number {
  const emptyIndices = board
    .map((v, idx) => (v === null ? idx : -1))
    .filter((idx) => idx !== -1);

  if (emptyIndices.length === 0) return -1;

  for (const idx of emptyIndices) {
    const next = [...board];
    next[idx] = 'O';
    if (checkXoWinner(next).winner === 'O') return idx;
  }

  if (Math.random() < 0.8) {
    for (const idx of emptyIndices) {
      const next = [...board];
      next[idx] = 'X';
      if (checkXoWinner(next).winner === 'X') return idx;
    }
  }

  if (board[4] === null && Math.random() < 0.6) return 4;
  return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
}

const RPS_META: { id: RpsMove; ar: string; en: string }[] = [
  { id: 'rock', ar: 'طوبة', en: 'Rock' },
  { id: 'paper', ar: 'ورقة', en: 'Paper' },
  { id: 'scissors', ar: 'مقص', en: 'Scissors' },
];

function RpsHandIllustration({
  move,
  animated = false,
  sizeClass = 'w-24 h-24 sm:w-28 sm:h-28',
}: {
  move: RpsMove;
  animated?: boolean;
  sizeClass?: string;
}) {
  if (move === 'rock') {
    return (
      <svg
        viewBox="0 0 120 120"
        className={sizeClass}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {animated && (
          <circle
            cx="60"
            cy="58"
            r="46"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            className="animate-rps-rock-ring opacity-60"
          />
        )}
        {/* Wrist */}
        <rect
          x="38"
          y="82"
          width="42"
          height="22"
          rx="10"
          className="fill-zinc-200 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        {/* Main Fist Palm */}
        <rect
          x="26"
          y="36"
          width="66"
          height="54"
          rx="22"
          className="fill-white dark:fill-zinc-900 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        {/* 4 Curled Fingers */}
        <rect
          x="26"
          y="28"
          width="17"
          height="26"
          rx="8.5"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        <rect
          x="42"
          y="24"
          width="17"
          height="29"
          rx="8.5"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        <rect
          x="58"
          y="26"
          width="17"
          height="27"
          rx="8.5"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        <rect
          x="74"
          y="32"
          width="16"
          height="23"
          rx="8"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        {/* Thumb tucked across front */}
        <rect
          x="35"
          y="49"
          width="42"
          height="16"
          rx="8"
          className="fill-white dark:fill-zinc-900 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
      </svg>
    );
  }

  if (move === 'paper') {
    return (
      <svg
        viewBox="0 0 120 120"
        className={`${sizeClass} ${animated ? 'animate-rps-paper-float' : ''}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Wrist */}
        <rect
          x="40"
          y="86"
          width="38"
          height="22"
          rx="10"
          className="fill-zinc-200 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        {/* Four Extended Fingers */}
        <rect
          x="29"
          y="22"
          width="14"
          height="46"
          rx="7"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        <rect
          x="45"
          y="14"
          width="14"
          height="52"
          rx="7"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        <rect
          x="61"
          y="17"
          width="14"
          height="49"
          rx="7"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        <rect
          x="77"
          y="27"
          width="13"
          height="42"
          rx="6.5"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        {/* Thumb */}
        <rect
          x="16"
          y="50"
          width="24"
          height="14"
          rx="7"
          transform="rotate(-24 16 50)"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        {/* Palm */}
        <rect
          x="29"
          y="48"
          width="61"
          height="46"
          rx="20"
          className="fill-white dark:fill-zinc-900 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
        {/* Palm Line */}
        <path
          d="M42 68C51 64 66 65 76 72"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="stroke-zinc-400 dark:stroke-zinc-500 opacity-70"
        />
      </svg>
    );
  }

  // Scissors Pose with Scissor-Snipping Finger Animation
  return (
    <svg
      viewBox="0 0 120 120"
      className={sizeClass}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Wrist */}
      <rect
        x="40"
        y="86"
        width="38"
        height="22"
        rx="10"
        className="fill-zinc-200 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
        strokeWidth="3.5"
      />
      {/* Left Blade Finger (Index) */}
      <g className={animated ? 'animate-rps-scissor-top' : ''}>
        <rect
          x="39"
          y="16"
          width="15"
          height="48"
          rx="7.5"
          transform="rotate(-14 46 58)"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
      </g>
      {/* Right Blade Finger (Middle) */}
      <g className={animated ? 'animate-rps-scissor-bottom' : ''}>
        <rect
          x="61"
          y="16"
          width="15"
          height="48"
          rx="7.5"
          transform="rotate(14 68 58)"
          className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
          strokeWidth="3.5"
        />
      </g>
      {/* Palm */}
      <rect
        x="30"
        y="48"
        width="60"
        height="45"
        rx="20"
        className="fill-white dark:fill-zinc-900 stroke-zinc-900 dark:stroke-white"
        strokeWidth="3.5"
      />
      {/* Tucked Ring & Pinky */}
      <rect
        x="58"
        y="50"
        width="15"
        height="22"
        rx="7.5"
        className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
        strokeWidth="3.5"
      />
      <rect
        x="73"
        y="53"
        width="14"
        height="20"
        rx="7"
        className="fill-zinc-100 dark:fill-zinc-800 stroke-zinc-900 dark:stroke-white"
        strokeWidth="3.5"
      />
      {/* Thumb across */}
      <rect
        x="33"
        y="58"
        width="32"
        height="15"
        rx="7.5"
        className="fill-white dark:fill-zinc-900 stroke-zinc-900 dark:stroke-white"
        strokeWidth="3.5"
      />
    </svg>
  );
}

export function GamesModule({
  lang = 'ar',
  soundEnabled = true,
  gameReward = GAME_WIN_REWARD,
  tierMultiplier = 1,
  ownedItems = [],
  onOpenStore,
  onWinGame,
  devGamesProps,
}: GamesModuleProps) {
  const isEn = lang === 'en';
  const [sectionMode, setSectionMode] = useState<'mini' | 'studio' | 'store'>('mini');
  const [studioDraft, setStudioDraft] = useState<{
    nonce: number;
    title: string;
    language: DevGameLanguage;
    sourceCode: string;
  } | null>(null);
  const [activeGame, setActiveGame] = useState<'xo' | 'rps' | 'stickman' | 'killerman'>('rps');
  const hasKillerman = ownedItems.includes(KILLERMAN_GAME_ID);
  const killermanItem = getStoreItemById(KILLERMAN_GAME_ID);
  const killermanPrice = killermanItem?.price ?? 30;

  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [isComputerTurn, setIsComputerTurn] = useState(false);
  const [xoStats, setXoStats] = useState({ wins: 0, draws: 0, losses: 0 });
  const xoResult = checkXoWinner(board);

  const [rpsPhase, setRpsPhase] = useState<RpsPhase>('idle');
  const [rpsBeat, setRpsBeat] = useState<1 | 2 | 3>(1);
  const [rpsRoundKey, setRpsRoundKey] = useState(0);
  const [rpsLastRound, setRpsLastRound] = useState<{
    player: RpsMove;
    computer: RpsMove;
    outcome: 'win' | 'lose' | 'draw';
  } | null>(null);
  const [rpsStats, setRpsStats] = useState({ wins: 0, draws: 0, losses: 0 });
  const [rpsStreak, setRpsStreak] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hostSize, setHostSize] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 390, h: 844 }
  );
  const containerRef = useRef<HTMLElement | null>(null);
  const rpsTimersRef = useRef<number[]>([]);

  const clearRpsTimers = () => {
    for (const id of rpsTimersRef.current) {
      window.clearTimeout(id);
    }
    rpsTimersRef.current = [];
  };

  const lockLandscapeOrientation = useCallback(() => {
    try {
      const orientationApi = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
        | undefined;
      if (orientationApi && typeof orientationApi.lock === 'function') {
        void orientationApi.lock('landscape').catch(() => undefined);
      }
    } catch {
      // Fallback CSS landscape rotation handles browsers/webviews where lock is unsupported
    }
  }, []);

  const unlockOrientation = useCallback(() => {
    try {
      const orientationApi = window.screen?.orientation as
        | (ScreenOrientation & { unlock?: () => void })
        | undefined;
      if (orientationApi && typeof orientationApi.unlock === 'function') {
        orientationApi.unlock();
      }
    } catch {
      // Ignore unlock errors
    }
  }, []);

  const exitFullscreenMode = useCallback(() => {
    setIsFullscreen(false);
    unlockOrientation();
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => undefined);
      }
    } catch {
      // Ignore if Fullscreen API is unavailable
    }
  }, [unlockOrientation]);

  const toggleFullscreen = () => {
    playSoundEffect('tap', soundEnabled);

    if (isFullscreen) {
      exitFullscreenMode();
      return;
    }

    // Use pure in-app full-viewport overlay instead of browser requestFullscreen()
    // so Android Chrome does not show its bottom system "exit fullscreen" banner over game controls.
    setIsFullscreen(true);
    if (activeGame === 'stickman' || (activeGame === 'killerman' && hasKillerman)) {
      lockLandscapeOrientation();
    }
  };

  useEffect(() => {
    const updateViewportDimensions = () => {
      const el = containerRef.current;
      if (isFullscreen && el && el.clientWidth > 0 && el.clientHeight > 0) {
        setHostSize({ w: el.clientWidth, h: el.clientHeight });
      } else {
        setHostSize({ w: window.innerWidth, h: window.innerHeight });
      }
    };

    updateViewportDimensions();
    window.addEventListener('resize', updateViewportDimensions);
    window.addEventListener('orientationchange', updateViewportDimensions);

    const vv = window.visualViewport;
    vv?.addEventListener('resize', updateViewportDimensions);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current && isFullscreen) {
      ro = new ResizeObserver(updateViewportDimensions);
      ro.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateViewportDimensions);
      window.removeEventListener('orientationchange', updateViewportDimensions);
      vv?.removeEventListener('resize', updateViewportDimensions);
      ro?.disconnect();
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (isFullscreen && (activeGame === 'stickman' || (activeGame === 'killerman' && hasKillerman))) {
      lockLandscapeOrientation();
    } else {
      unlockOrientation();
    }
  }, [isFullscreen, activeGame, hasKillerman, lockLandscapeOrientation, unlockOrientation]);

  useEffect(() => {
    if (!isFullscreen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        exitFullscreenMode();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen, exitFullscreenMode]);

  useEffect(() => {
    return () => {
      clearRpsTimers();
      unlockOrientation();
    };
  }, [unlockOrientation]);

  useEffect(() => {
    if (!isComputerTurn || xoResult.winner !== null) return;
    const timer = window.setTimeout(() => {
      const move = pickComputerXoMove(board);
      if (move !== -1) {
        const nextBoard = [...board];
        nextBoard[move] = 'O';
        setBoard(nextBoard);
        const after = checkXoWinner(nextBoard);
        if (after.winner === 'O') {
          playSoundEffect('penalty', soundEnabled);
          setXoStats((s) => ({ ...s, losses: s.losses + 1 }));
        } else if (after.winner === 'draw') {
          playSoundEffect('tap', soundEnabled);
          setXoStats((s) => ({ ...s, draws: s.draws + 1 }));
        }
      }
      setIsComputerTurn(false);
    }, 260);

    return () => window.clearTimeout(timer);
  }, [isComputerTurn, board, xoResult.winner, soundEnabled]);

  const handleXoCellClick = (index: number) => {
    if (board[index] !== null || xoResult.winner !== null || isComputerTurn) return;
    const nextBoard = [...board];
    nextBoard[index] = 'X';
    setBoard(nextBoard);

    const after = checkXoWinner(nextBoard);
    if (after.winner === 'X') {
      setXoStats((s) => ({ ...s, wins: s.wins + 1 }));
      onWinGame(isEn ? 'Tic-Tac-Toe (XO)' : 'لعبة إكس أو (XO)');
    } else if (after.winner === 'draw') {
      playSoundEffect('tap', soundEnabled);
      setXoStats((s) => ({ ...s, draws: s.draws + 1 }));
    } else {
      playSoundEffect('tap', soundEnabled);
      setIsComputerTurn(true);
    }
  };

  const resetXo = () => {
    playSoundEffect('tap', soundEnabled);
    setBoard(Array(9).fill(null));
    setIsComputerTurn(false);
  };

  const handlePlayRps = (playerMove: RpsMove) => {
    if (rpsPhase === 'shaking') return;
    clearRpsTimers();

    const moves: RpsMove[] = ['rock', 'paper', 'scissors'];
    const computerMove = moves[Math.floor(Math.random() * moves.length)];

    let outcome: 'win' | 'lose' | 'draw' = 'draw';
    if (playerMove !== computerMove) {
      const playerWins =
        (playerMove === 'rock' && computerMove === 'scissors') ||
        (playerMove === 'paper' && computerMove === 'rock') ||
        (playerMove === 'scissors' && computerMove === 'paper');
      outcome = playerWins ? 'win' : 'lose';
    }

    setRpsRoundKey((k) => k + 1);
    setRpsPhase('shaking');
    setRpsBeat(1);
    playSoundEffect('tap', soundEnabled);

    const t1 = window.setTimeout(() => {
      setRpsBeat(2);
      playSoundEffect('tap', soundEnabled);
    }, 280);

    const t2 = window.setTimeout(() => {
      setRpsBeat(3);
      playSoundEffect('tap', soundEnabled);
    }, 560);

    const t3 = window.setTimeout(() => {
      setRpsLastRound({ player: playerMove, computer: computerMove, outcome });
      setRpsPhase('revealed');

      if (outcome === 'win') {
        setRpsStats((s) => ({ ...s, wins: s.wins + 1 }));
        setRpsStreak((st) => st + 1);
        onWinGame(isEn ? 'Rock Paper Scissors' : 'لعبة طوبة ورقة مقص');
      } else if (outcome === 'lose') {
        playSoundEffect('penalty', soundEnabled);
        setRpsStats((s) => ({ ...s, losses: s.losses + 1 }));
        setRpsStreak(0);
      } else {
        playSoundEffect('tap', soundEnabled);
        setRpsStats((s) => ({ ...s, draws: s.draws + 1 }));
      }
    }, 860);

    rpsTimersRef.current = [t1, t2, t3];
  };

  const getRpsLabel = (move: RpsMove) => {
    const found = RPS_META.find((m) => m.id === move);
    return found ? (isEn ? found.en : found.ar) : move;
  };

  const getBeatLabel = () => {
    if (isEn) {
      return rpsBeat === 1 ? 'Rock...' : rpsBeat === 2 ? 'Paper...' : 'Scissors!';
    }
    return rpsBeat === 1 ? 'طوبة...' : rpsBeat === 2 ? 'ورقة...' : 'مقص!';
  };

  const isActionFullscreen =
    sectionMode === 'mini' &&
    isFullscreen &&
    (activeGame === 'stickman' || (activeGame === 'killerman' && hasKillerman));
  const isPortraitViewport = hostSize.h > hostSize.w;
  const isActionLandscapeRotated = isActionFullscreen && isPortraitViewport;

  const modeSwitcher = devGamesProps ? (
    <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-zinc-200/80 dark:bg-[#171717] border border-zinc-200 dark:border-[#262626] w-fit">
      <button
        type="button"
        onClick={() => setSectionMode('mini')}
        className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
          sectionMode === 'mini'
            ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
        }`}
      >
        <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
        <span>{isEn ? 'Mini-Games' : 'الألعاب المصغّرة'}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          if (isFullscreen) exitFullscreenMode();
          setSectionMode('studio');
        }}
        className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
          sectionMode === 'studio'
            ? 'bg-[#0e639c] text-white'
            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
        }`}
      >
        <Terminal className="w-3.5 h-3.5 shrink-0" />
        <span>{isEn ? 'Code Studio' : 'محرر الأكواد'}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          if (isFullscreen) exitFullscreenMode();
          setSectionMode('store');
        }}
        className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
          sectionMode === 'store'
            ? 'bg-emerald-600 text-white'
            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
        }`}
      >
        <Code2 className="w-3.5 h-3.5 shrink-0" />
        <span>{isEn ? 'Dev Games Store' : 'سوق ألعاب المبرمجين'}</span>
        {devGamesProps.games.filter((g) => g.active).length > 0 && (
          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/15 dark:bg-white/15">
            {devGamesProps.games.filter((g) => g.active).length}
          </span>
        )}
      </button>
    </div>
  ) : null;

  const handlePublishFromStudio = (draft: StudioPublishDraft) => {
    setStudioDraft({
      nonce: Date.now(),
      title: draft.title,
      language: draft.language,
      sourceCode: draft.sourceCode,
    });
    setSectionMode('store');
  };

  if (sectionMode === 'studio' && devGamesProps) {
    return (
      <section className="w-full min-w-0 overflow-hidden bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-3 sm:p-5 space-y-4 transition-colors">
        {modeSwitcher}
        <GameCodeStudio
          currentMemberUid={devGamesProps.currentMemberUid}
          lang={lang}
          onPublishToStore={handlePublishFromStudio}
        />
      </section>
    );
  }

  if (sectionMode === 'store' && devGamesProps) {
    return (
      <section className="w-full min-w-0 overflow-hidden bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-5 transition-colors">
        {modeSwitcher}
        <DevGamesMarketplace
          lang={lang}
          {...devGamesProps}
          draftToOpen={studioDraft}
          onConsumeDraft={() => setStudioDraft(null)}
          onOpenCodeStudio={() => setSectionMode('studio')}
        />
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      className={
        isActionFullscreen
          ? 'fixed inset-0 w-screen h-[100dvh] z-50 bg-[#fafafa] dark:bg-[#0f0f10] overflow-hidden flex items-center justify-center'
          : isFullscreen
          ? 'fixed inset-0 w-screen h-[100dvh] z-50 bg-zinc-50 dark:bg-[#0b0b0b] px-4 sm:px-8 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto flex flex-col justify-between gap-6 transition-colors'
          : 'w-full min-w-0 overflow-hidden bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-5 transition-colors'
      }
    >
      <div
        style={
          isActionLandscapeRotated
            ? { width: `${hostSize.h}px`, height: `${hostSize.w}px` }
            : undefined
        }
        className={
          isActionLandscapeRotated
            ? 'shrink-0 rotate-90 flex flex-col overflow-hidden min-h-0'
            : isActionFullscreen
            ? 'w-full h-full flex-1 flex flex-col min-h-0 overflow-hidden'
            : isFullscreen
            ? 'w-full max-w-4xl mx-auto flex-1 flex flex-col justify-between gap-6'
            : 'w-full min-w-0 space-y-5'
        }
      >
        {!isActionFullscreen && !isFullscreen && modeSwitcher}
        {!isActionFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Mini-Games' : 'الألعاب المصغّرة'}
              </h2>
              {tierMultiplier > 1 && (
                <span
                  dir="ltr"
                  className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-zinc-200 dark:bg-[#1e1e1e] text-zinc-950 dark:text-white"
                >
                  ×{tierMultiplier}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEn ? (
                <>
                  Play against the CPU and win{' '}
                  <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                    +{gameReward} U
                  </span>{' '}
                  every victory (base {GAME_WIN_REWARD} U, doubles per tier)
                </>
              ) : (
                <>
                  نافس الحاسوب واربح{' '}
                  <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                    +{gameReward} U
                  </span>{' '}
                  عند كل فوز (تبدأ من {GAME_WIN_REWARD} U وتتضاعف مع الشريط)
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            {/* Game Switcher */}
            <div className="max-w-full flex flex-wrap items-center gap-1 p-1 bg-zinc-200/80 dark:bg-[#171717] rounded-xl border border-zinc-200 dark:border-[#262626]">
              <button
                type="button"
                onClick={() => setActiveGame('rps')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  activeGame === 'rps'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Rock Paper Scissors' : 'طوبة ورقة مقص'}
              </button>
              <button
                type="button"
                onClick={() => setActiveGame('xo')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  activeGame === 'xo'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Tic-Tac-Toe (XO)' : 'إكس أو (XO)'}
              </button>
              <button
                type="button"
                onClick={() => setActiveGame('stickman')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  activeGame === 'stickman'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Fight Stickman' : 'قتال ستيك مان'}
              </button>
              <button
                type="button"
                onClick={() => setActiveGame('killerman')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                  activeGame === 'killerman'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {!hasKillerman && <Lock className="w-3 h-3 shrink-0" />}
                <span>Killerman 3D</span>
              </button>
            </div>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-bold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                isFullscreen
                  ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                  : 'bg-white dark:bg-[#171717] text-zinc-900 dark:text-white border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/60'
              }`}
              aria-pressed={isFullscreen}
              aria-label={
                isFullscreen
                  ? isEn
                    ? 'Exit fullscreen'
                    : 'إنهاء ملء الشاشة'
                  : isEn
                  ? 'Fullscreen'
                  : 'ملء الشاشة'
              }
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-4 h-4" />
                  <span>{isEn ? 'Exit Fullscreen' : 'خروج من ملء الشاشة'}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" />
                  <span>{isEn ? 'Fullscreen' : 'ملء الشاشة'}</span>
                </>
              )}
            </button>
          </div>
        </div>
        )}

      {activeGame === 'xo' && (
        <div className={isFullscreen ? 'flex-1 flex flex-col justify-center space-y-6' : 'space-y-5'}>
          {/* Status + Score */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#242424]">
            <div className="text-sm font-bold text-zinc-950 dark:text-white">
              {xoResult.winner === 'X' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <Trophy className="w-4 h-4" />
                  <span>
                    {isEn
                      ? `You won! +${gameReward} U added`
                      : `فزت! تم إضافة +${gameReward} U`}
                  </span>
                </span>
              ) : xoResult.winner === 'O' ? (
                <span className="text-red-600 dark:text-red-400">
                  {isEn ? 'CPU won this round' : 'فاز الحاسوب هذه الجولة'}
                </span>
              ) : xoResult.winner === 'draw' ? (
                <span className="text-zinc-600 dark:text-zinc-300">
                  {isEn ? 'Draw! Play another round' : 'تعادل! جرب جولة جديدة'}
                </span>
              ) : isComputerTurn ? (
                <span className="text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'CPU turn (O)...' : 'دور الحاسوب (O)...'}
                </span>
              ) : (
                <span>{isEn ? 'Your turn (X) — Pick a cell' : 'دورك (X) — اختر خانة'}</span>
              )}
            </div>

            <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
              {isEn
                ? `W ${xoStats.wins} · D ${xoStats.draws} · L ${xoStats.losses}`
                : `فوز ${xoStats.wins} · تعادل ${xoStats.draws} · خسارة ${xoStats.losses}`}
            </div>
          </div>

          {/* 3x3 Board */}
          <div
            dir="ltr"
            className={`grid grid-cols-3 mx-auto w-full ${
              isFullscreen ? 'gap-3.5 max-w-[340px] sm:max-w-[390px]' : 'gap-2.5 max-w-[280px]'
            }`}
          >
            {board.map((cell, idx) => {
              const isWinCell = xoResult.line.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleXoCellClick(idx)}
                  disabled={cell !== null || xoResult.winner !== null || isComputerTurn}
                  className={`aspect-square rounded-xl border font-mono-num font-bold flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                    isFullscreen ? 'text-4xl sm:text-5xl' : 'text-3xl'
                  } ${
                    isWinCell
                      ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                      : cell === 'X'
                      ? 'bg-zinc-100 text-zinc-950 border-zinc-400 dark:bg-[#1a1a1a] dark:text-white dark:border-[#3a3a3a]'
                      : cell === 'O'
                      ? 'bg-zinc-50 text-zinc-500 border-zinc-300 dark:bg-[#141414] dark:text-zinc-400 dark:border-[#282828]'
                      : 'bg-white hover:bg-zinc-100 border-zinc-200 hover:border-zinc-500 dark:bg-[#121212] dark:hover:bg-[#1b1b1b] dark:border-[#262626] dark:hover:border-zinc-500 active:scale-[0.96]'
                  }`}
                  aria-label={isEn ? `Cell ${idx + 1}` : `خانة ${idx + 1}`}
                >
                  {cell}
                </button>
              );
            })}
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={resetXo}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#181818] border border-zinc-300 dark:border-[#2f2f2f] hover:border-zinc-950 dark:hover:border-white/60 text-xs sm:text-sm font-bold text-zinc-950 dark:text-white transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEn ? 'New Round' : 'جولة جديدة'}</span>
            </button>
          </div>
        </div>
      )}

      {activeGame === 'rps' && (
        <div className={isFullscreen ? 'flex-1 flex flex-col justify-center space-y-6' : 'space-y-5'}>
          {/* RPS Score + Win Streak */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#242424]">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                {rpsPhase === 'shaking'
                  ? getBeatLabel()
                  : isEn
                  ? 'Pick Rock, Paper, or Scissors to duel'
                  : 'اختر حركتك وشاهد اليدين تتنافسان'}
              </span>
              {rpsStreak >= 2 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold font-mono-num">
                  <Flame className="w-3 h-3" />
                  {rpsStreak}x
                </span>
              )}
            </div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
              {isEn
                ? `W ${rpsStats.wins} · D ${rpsStats.draws} · L ${rpsStats.losses}`
                : `فوز ${rpsStats.wins} · تعادل ${rpsStats.draws} · خسارة ${rpsStats.losses}`}
            </span>
          </div>

          {/* Animated Hands Duel Arena */}
          <div
            dir="ltr"
            className={`rounded-2xl bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#262626] bg-dotted-grid overflow-hidden ${
              isFullscreen ? 'p-6 sm:p-10' : 'p-5 sm:p-7'
            }`}
          >
            <div className="grid grid-cols-3 items-center gap-2 sm:gap-4 max-w-2xl mx-auto">
              {/* Player Hand (Left) */}
              <div className="flex flex-col items-center gap-2.5">
                <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'You' : 'أنت'}
                </span>
                <div
                  key={`p-${rpsRoundKey}-${rpsPhase}`}
                  className={`p-3 rounded-2xl border transition-colors ${
                    rpsPhase === 'revealed' && rpsLastRound?.outcome === 'win'
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : rpsPhase === 'revealed' && rpsLastRound?.outcome === 'lose'
                      ? 'border-zinc-200 dark:border-[#262626] opacity-70 text-zinc-600 dark:text-zinc-400'
                      : 'border-zinc-200 dark:border-[#262626] bg-zinc-50/70 dark:bg-[#171717] text-zinc-950 dark:text-white'
                  }`}
                >
                  <div
                    className={
                      rpsPhase === 'shaking'
                        ? 'animate-rps-shake-left'
                        : rpsPhase === 'revealed'
                        ? 'animate-rps-reveal'
                        : ''
                    }
                  >
                    <RpsHandIllustration
                      move={
                        rpsPhase === 'revealed' && rpsLastRound
                          ? rpsLastRound.player
                          : 'rock'
                      }
                      animated={rpsPhase === 'revealed'}
                      sizeClass={
                        isFullscreen
                          ? 'w-28 h-28 sm:w-36 sm:h-36'
                          : 'w-24 h-24 sm:w-28 sm:h-28'
                      }
                    />
                  </div>
                </div>
                <span className="text-xs font-bold text-zinc-950 dark:text-white min-h-[18px]">
                  {rpsPhase === 'revealed' && rpsLastRound
                    ? getRpsLabel(rpsLastRound.player)
                    : rpsPhase === 'shaking'
                    ? '...'
                    : isEn
                    ? 'Ready'
                    : 'مستعد'}
                </span>
              </div>

              {/* Center Versus / Outcome Callout */}
              <div className="flex flex-col items-center justify-center text-center gap-2 px-1">
                {rpsPhase === 'shaking' ? (
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black font-mono-num text-xl font-extrabold animate-pulse">
                      {rpsBeat}
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-zinc-950 dark:text-white">
                      {getBeatLabel()}
                    </p>
                  </div>
                ) : rpsPhase === 'revealed' && rpsLastRound ? (
                  <div className="space-y-1.5">
                    {rpsLastRound.outcome === 'win' ? (
                      <>
                        <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <Trophy className="w-5 h-5" />
                        </div>
                        <p className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                          {isEn ? 'You Won!' : 'فزت!'}
                        </p>
                        <p className="text-xs font-mono-num font-bold text-emerald-700 dark:text-emerald-300">
                          +{gameReward} U
                        </p>
                      </>
                    ) : rpsLastRound.outcome === 'lose' ? (
                      <>
                        <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400 font-extrabold text-sm">
                          CPU
                        </div>
                        <p className="text-sm sm:text-base font-extrabold text-red-600 dark:text-red-400">
                          {isEn ? 'You Lost' : 'خسرت'}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-zinc-200 dark:bg-[#222222] text-zinc-700 dark:text-zinc-200">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <p className="text-sm sm:text-base font-extrabold text-zinc-700 dark:text-zinc-200">
                          {isEn ? 'Draw' : 'تعادل'}
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <span className="text-lg sm:text-2xl font-mono-num font-extrabold text-zinc-400 dark:text-zinc-500">
                      VS
                    </span>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {isEn ? 'Choose below' : 'اختر بالأسفل'}
                    </p>
                  </div>
                )}
              </div>

              {/* CPU Hand (Right, Mirrored) */}
              <div className="flex flex-col items-center gap-2.5">
                <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'CPU' : 'الحاسوب'}
                </span>
                <div
                  key={`c-${rpsRoundKey}-${rpsPhase}`}
                  className={`p-3 rounded-2xl border transition-colors ${
                    rpsPhase === 'revealed' && rpsLastRound?.outcome === 'lose'
                      ? 'border-red-500/60 bg-red-500/10 text-red-700 dark:text-red-300'
                      : rpsPhase === 'revealed' && rpsLastRound?.outcome === 'win'
                      ? 'border-zinc-200 dark:border-[#262626] opacity-70 text-zinc-600 dark:text-zinc-400'
                      : 'border-zinc-200 dark:border-[#262626] bg-zinc-50/70 dark:bg-[#171717] text-zinc-950 dark:text-white'
                  }`}
                >
                  <div
                    className={
                      rpsPhase === 'shaking'
                        ? 'animate-rps-shake-right'
                        : rpsPhase === 'revealed'
                        ? 'animate-rps-reveal-mirror'
                        : '-scale-x-100'
                    }
                  >
                    <RpsHandIllustration
                      move={
                        rpsPhase === 'revealed' && rpsLastRound
                          ? rpsLastRound.computer
                          : 'rock'
                      }
                      animated={rpsPhase === 'revealed'}
                      sizeClass={
                        isFullscreen
                          ? 'w-28 h-28 sm:w-36 sm:h-36'
                          : 'w-24 h-24 sm:w-28 sm:h-28'
                      }
                    />
                  </div>
                </div>
                <span className="text-xs font-bold text-zinc-950 dark:text-white min-h-[18px]">
                  {rpsPhase === 'revealed' && rpsLastRound
                    ? getRpsLabel(rpsLastRound.computer)
                    : rpsPhase === 'shaking'
                    ? '...'
                    : isEn
                    ? 'Ready'
                    : 'مستعد'}
                </span>
              </div>
            </div>
          </div>

          {/* Choice Buttons with Animated Hand Icons */}
          <div className={`grid grid-cols-3 gap-3 mx-auto w-full ${isFullscreen ? 'max-w-xl' : 'max-w-lg'}`}>
            {RPS_META.map((item) => {
              const isSelected =
                rpsPhase === 'revealed' && rpsLastRound?.player === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={rpsPhase === 'shaking'}
                  onClick={() => handlePlayRps(item.id)}
                  className={`group p-3.5 rounded-xl border transition-all flex flex-col items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.97] ${
                    isFullscreen ? 'min-h-[124px] sm:min-h-[136px]' : 'min-h-[112px]'
                  } ${
                    isSelected
                      ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-white hover:bg-zinc-100 dark:bg-[#141414] dark:hover:bg-[#1e1e1e] border-zinc-200 dark:border-[#282828] hover:border-zinc-950 dark:hover:border-white/70 text-zinc-950 dark:text-white'
                  }`}
                >
                  <div className="transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-105">
                    <RpsHandIllustration
                      move={item.id}
                      sizeClass={
                        isFullscreen
                          ? 'w-14 h-14 sm:w-16 sm:h-16'
                          : 'w-12 h-12 sm:w-14 sm:h-14'
                      }
                    />
                  </div>
                  <span className="text-xs sm:text-sm font-bold">
                    {isEn ? item.en : item.ar}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeGame === 'stickman' && (
        <StickmanFightGame
          lang={lang}
          soundEnabled={soundEnabled}
          gameReward={gameReward}
          isFullscreen={isFullscreen}
          onExitFullscreen={exitFullscreenMode}
          onWinGame={onWinGame}
        />
      )}

      {activeGame === 'killerman' && (
        hasKillerman ? (
          <KillermanGame
            lang={lang}
            soundEnabled={soundEnabled}
            gameReward={gameReward}
            isFullscreen={isFullscreen}
            isLandscapeRotated={isActionLandscapeRotated}
            onExitFullscreen={exitFullscreenMode}
            onWinGame={onWinGame}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-300 dark:border-[#2e2e2e] bg-white dark:bg-[#131313] p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black mx-auto flex items-center justify-center">
              <Crosshair className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Killerman 3D FPS — Locked' : 'لعبة Killerman 3D — مقفولة'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {isEn
                  ? `A 3D first-person tactical shooter inspired by Counter-Strike. Buy it from the Store for ${formatU(killermanPrice)} uollar to unlock it permanently in your Games Box.`
                  : `لعبة تصويب ثلاثية الأبعاد منظور أول بأسلوب Counter-Strike. اشترِها من المتجر مقابل ${formatU(killermanPrice)} uollar لتُضاف وتُفتح لك داخل صندوق الألعاب.`}
              </p>
            </div>
            {onOpenStore && (
              <button
                type="button"
                onClick={() => {
                  if (isFullscreen) exitFullscreenMode();
                  onOpenStore();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-xs sm:text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {isEn
                    ? `Buy in Store (${formatU(killermanPrice)} uollar)`
                    : `شراء من المتجر (${formatU(killermanPrice)} uollar)`}
                </span>
              </button>
            )}
          </div>
        )
      )}
      </div>
    </section>
  );
}
