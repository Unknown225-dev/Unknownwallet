import { useEffect, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { GAME_WIN_REWARD, playSoundEffect } from '../storage';
import { AppLanguage } from '../types';

interface GamesModuleProps {
  lang?: AppLanguage;
  soundEnabled?: boolean;
  onWinGame: (gameName: string) => void;
}

type CellValue = 'X' | 'O' | null;
type RpsMove = 'rock' | 'paper' | 'scissors';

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

const RPS_META: { id: RpsMove; ar: string; en: string; glyph: string }[] = [
  { id: 'rock', ar: 'حجرة', en: 'Rock', glyph: '✊' },
  { id: 'paper', ar: 'ورقة', en: 'Paper', glyph: '✋' },
  { id: 'scissors', ar: 'مقص', en: 'Scissors', glyph: '✌️' },
];

export function GamesModule({ lang = 'ar', soundEnabled = true, onWinGame }: GamesModuleProps) {
  const isEn = lang === 'en';
  const [activeGame, setActiveGame] = useState<'xo' | 'rps'>('xo');

  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [isComputerTurn, setIsComputerTurn] = useState(false);
  const [xoStats, setXoStats] = useState({ wins: 0, draws: 0, losses: 0 });
  const xoResult = checkXoWinner(board);

  const [rpsLastRound, setRpsLastRound] = useState<{
    player: RpsMove;
    computer: RpsMove;
    outcome: 'win' | 'lose' | 'draw';
  } | null>(null);
  const [rpsStats, setRpsStats] = useState({ wins: 0, draws: 0, losses: 0 });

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

    setRpsLastRound({ player: playerMove, computer: computerMove, outcome });
    if (outcome === 'win') {
      setRpsStats((s) => ({ ...s, wins: s.wins + 1 }));
      onWinGame(isEn ? 'Rock Paper Scissors' : 'لعبة حجرة ورق مقص');
    } else if (outcome === 'lose') {
      playSoundEffect('penalty', soundEnabled);
      setRpsStats((s) => ({ ...s, losses: s.losses + 1 }));
    } else {
      playSoundEffect('tap', soundEnabled);
      setRpsStats((s) => ({ ...s, draws: s.draws + 1 }));
    }
  };

  const getRpsLabel = (move: RpsMove) => {
    const found = RPS_META.find((m) => m.id === move);
    return found ? (isEn ? found.en : found.ar) : move;
  };

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
            {isEn ? 'Mini-Games' : 'الألعاب المصغّرة'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn ? (
              <>
                Play against the CPU and win{' '}
                <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                  +{GAME_WIN_REWARD} U
                </span>{' '}
                every victory
              </>
            ) : (
              <>
                نافس الحاسوب واربح{' '}
                <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                  +{GAME_WIN_REWARD} U
                </span>{' '}
                عند كل فوز
              </>
            )}
          </p>
        </div>

        {/* Game Switcher */}
        <div className="flex items-center gap-1 p-1 bg-zinc-200/80 dark:bg-[#171717] rounded-xl border border-zinc-200 dark:border-[#262626]">
          <button
            type="button"
            onClick={() => setActiveGame('xo')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeGame === 'xo'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            {isEn ? 'Tic-Tac-Toe (XO)' : 'إكس أو (XO)'}
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('rps')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeGame === 'rps'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            {isEn ? 'Rock Paper Scissors' : 'حجرة ورق مقص'}
          </button>
        </div>
      </div>

      {activeGame === 'xo' ? (
        <div className="space-y-5">
          {/* Status + Score */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#242424]">
            <div className="text-sm font-bold text-zinc-950 dark:text-white">
              {xoResult.winner === 'X' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <Trophy className="w-4 h-4" />
                  <span>
                    {isEn
                      ? `You won! +${GAME_WIN_REWARD} U added`
                      : `فزت! تم إضافة +${GAME_WIN_REWARD} U`}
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
          <div dir="ltr" className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
            {board.map((cell, idx) => {
              const isWinCell = xoResult.line.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleXoCellClick(idx)}
                  disabled={cell !== null || xoResult.winner !== null || isComputerTurn}
                  className={`aspect-square rounded-xl border text-3xl font-mono-num font-bold flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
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
      ) : (
        <div className="space-y-5">
          {/* RPS Score */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#242424]">
            <span className="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              {isEn ? 'Choose your move to challenge CPU' : 'اختر حركتك لمواجهة الحاسوب فوراً'}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
              {isEn
                ? `W ${rpsStats.wins} · D ${rpsStats.draws} · L ${rpsStats.losses}`
                : `فوز ${rpsStats.wins} · تعادل ${rpsStats.draws} · خسارة ${rpsStats.losses}`}
            </span>
          </div>

          {/* Choice Buttons */}
          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            {RPS_META.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePlayRps(item.id)}
                className="min-h-[96px] p-4 rounded-xl bg-white hover:bg-zinc-100 dark:bg-[#141414] dark:hover:bg-[#1e1e1e] border border-zinc-200 dark:border-[#282828] hover:border-zinc-950 dark:hover:border-white/70 active:scale-[0.97] transition-all flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <span className="text-3xl leading-none" aria-hidden="true">
                  {item.glyph}
                </span>
                <span className="text-xs sm:text-sm font-bold text-zinc-950 dark:text-white">
                  {isEn ? item.en : item.ar}
                </span>
              </button>
            ))}
          </div>

          {/* Last Round Result */}
          {rpsLastRound ? (
            <div className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#262626] flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-start">
              <div className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
                {isEn ? 'You picked: ' : 'اختيارك: '}
                <strong className="text-zinc-950 dark:text-white">
                  {getRpsLabel(rpsLastRound.player)}
                </strong>{' '}
                · {isEn ? 'CPU picked: ' : 'اختيار الحاسوب: '}
                <strong className="text-zinc-950 dark:text-white">
                  {getRpsLabel(rpsLastRound.computer)}
                </strong>
              </div>

              <div className="text-sm font-bold shrink-0">
                {rpsLastRound.outcome === 'win' ? (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {isEn ? `You Won! +${GAME_WIN_REWARD} U` : `فزت! +${GAME_WIN_REWARD} U`}
                  </span>
                ) : rpsLastRound.outcome === 'lose' ? (
                  <span className="text-red-600 dark:text-red-400">
                    {isEn ? 'You Lost' : 'خسرت الجولة'}
                  </span>
                ) : (
                  <span className="text-zinc-600 dark:text-zinc-300">
                    {isEn ? 'Draw' : 'تعادل'}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="text-center text-xs text-zinc-500">
              {isEn
                ? 'Tap Rock, Paper, or Scissors to start'
                : 'اضغط على حجرة أو ورقة أو مقص لبدء اللعب'}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
