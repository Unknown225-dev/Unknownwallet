import { useEffect, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { GAME_WIN_REWARD } from '../storage';

interface GamesModuleProps {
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

  // 1. Win if possible
  for (const idx of emptyIndices) {
    const next = [...board];
    next[idx] = 'O';
    if (checkXoWinner(next).winner === 'O') return idx;
  }

  // 2. Block player occasionally (80% smart, 20% playful so user has fair winning odds)
  if (Math.random() < 0.8) {
    for (const idx of emptyIndices) {
      const next = [...board];
      next[idx] = 'X';
      if (checkXoWinner(next).winner === 'X') return idx;
    }
  }

  // 3. Center or random open cell
  if (board[4] === null && Math.random() < 0.6) return 4;
  return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
}

const RPS_META: { id: RpsMove; label: string; glyph: string }[] = [
  { id: 'rock', label: 'حجرة', glyph: '✊' },
  { id: 'paper', label: 'ورقة', glyph: '✋' },
  { id: 'scissors', label: 'مقص', glyph: '✌️' },
];

export function GamesModule({ onWinGame }: GamesModuleProps) {
  const [activeGame, setActiveGame] = useState<'xo' | 'rps'>('xo');

  // XO state
  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [isComputerTurn, setIsComputerTurn] = useState(false);
  const [xoStats, setXoStats] = useState({ wins: 0, draws: 0, losses: 0 });
  const xoResult = checkXoWinner(board);

  // RPS state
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
          setXoStats((s) => ({ ...s, losses: s.losses + 1 }));
        } else if (after.winner === 'draw') {
          setXoStats((s) => ({ ...s, draws: s.draws + 1 }));
        }
      }
      setIsComputerTurn(false);
    }, 260);

    return () => window.clearTimeout(timer);
  }, [isComputerTurn, board, xoResult.winner]);

  const handleXoCellClick = (index: number) => {
    if (board[index] !== null || xoResult.winner !== null || isComputerTurn) return;
    const nextBoard = [...board];
    nextBoard[index] = 'X';
    setBoard(nextBoard);

    const after = checkXoWinner(nextBoard);
    if (after.winner === 'X') {
      setXoStats((s) => ({ ...s, wins: s.wins + 1 }));
      onWinGame('لعبة إكس أو (XO)');
    } else if (after.winner === 'draw') {
      setXoStats((s) => ({ ...s, draws: s.draws + 1 }));
    } else {
      setIsComputerTurn(true);
    }
  };

  const resetXo = () => {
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
      onWinGame('لعبة حجرة ورق مقص');
    } else if (outcome === 'lose') {
      setRpsStats((s) => ({ ...s, losses: s.losses + 1 }));
    } else {
      setRpsStats((s) => ({ ...s, draws: s.draws + 1 }));
    }
  };

  return (
    <section className="bg-[#0e0e0e] border border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-white">الألعاب المصغّرة</h2>
          <p className="text-xs text-zinc-400">
            نافس الحاسوب واربح{' '}
            <span className="font-mono-num text-white font-semibold">+{GAME_WIN_REWARD} U</span>{' '}
            عند كل فوز
          </p>
        </div>

        {/* Game Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#171717] rounded-xl border border-[#262626]">
          <button
            type="button"
            onClick={() => setActiveGame('xo')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeGame === 'xo'
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            إكس أو (XO)
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('rps')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeGame === 'rps'
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            حجرة ورق مقص
          </button>
        </div>
      </div>

      {activeGame === 'xo' ? (
        <div className="space-y-5">
          {/* Status + Score */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#131313] border border-[#242424]">
            <div className="text-sm font-bold text-white">
              {xoResult.winner === 'X' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-400">
                  <Trophy className="w-4 h-4" />
                  <span>فزت! تم إضافة +{GAME_WIN_REWARD} U</span>
                </span>
              ) : xoResult.winner === 'O' ? (
                <span className="text-red-400">فاز الحاسوب هذه الجولة</span>
              ) : xoResult.winner === 'draw' ? (
                <span className="text-zinc-300">تعادل! جرب جولة جديدة</span>
              ) : isComputerTurn ? (
                <span className="text-zinc-400">دور الحاسوب (O)...</span>
              ) : (
                <span>دورك (X) — اختر خانة</span>
              )}
            </div>

            <div className="text-xs text-zinc-400 font-mono-num">
              فوز {xoStats.wins} · تعادل {xoStats.draws} · خسارة {xoStats.losses}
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
                      ? 'bg-white text-black border-white'
                      : cell === 'X'
                      ? 'bg-[#1a1a1a] text-white border-[#3a3a3a]'
                      : cell === 'O'
                      ? 'bg-[#141414] text-zinc-400 border-[#282828]'
                      : 'bg-[#121212] hover:bg-[#1b1b1b] border-[#262626] hover:border-zinc-500 active:scale-[0.96]'
                  }`}
                  aria-label={`خانة ${idx + 1}`}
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
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#181818] border border-[#2f2f2f] hover:border-white/60 text-xs sm:text-sm font-bold text-white transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>جولة جديدة</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* RPS Score */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#131313] border border-[#242424]">
            <span className="text-xs sm:text-sm font-semibold text-zinc-300">
              اختر حركتك لمواجهة الحاسوب فوراً
            </span>
            <span className="text-xs text-zinc-400 font-mono-num">
              فوز {rpsStats.wins} · تعادل {rpsStats.draws} · خسارة {rpsStats.losses}
            </span>
          </div>

          {/* Choice Buttons */}
          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            {RPS_META.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePlayRps(item.id)}
                className="min-h-[96px] p-4 rounded-xl bg-[#141414] hover:bg-[#1e1e1e] border border-[#282828] hover:border-white/70 active:scale-[0.97] transition-all flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <span className="text-3xl leading-none" aria-hidden="true">
                  {item.glyph}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white">{item.label}</span>
              </button>
            ))}
          </div>

          {/* Last Round Result */}
          {rpsLastRound ? (
            <div className="p-4 rounded-xl bg-[#121212] border border-[#262626] flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
              <div className="text-xs sm:text-sm text-zinc-300">
                اختيارك:{' '}
                <strong className="text-white">
                  {RPS_META.find((m) => m.id === rpsLastRound.player)?.label}
                </strong>{' '}
                · اختيار الحاسوب:{' '}
                <strong className="text-white">
                  {RPS_META.find((m) => m.id === rpsLastRound.computer)?.label}
                </strong>
              </div>

              <div className="text-sm font-bold shrink-0">
                {rpsLastRound.outcome === 'win' ? (
                  <span className="text-emerald-400">
                    فزت! +{GAME_WIN_REWARD} U
                  </span>
                ) : rpsLastRound.outcome === 'lose' ? (
                  <span className="text-red-400">خسرت الجولة</span>
                ) : (
                  <span className="text-zinc-300">تعادل</span>
                )}
              </div>
            </div>
          ) : (
            <p className="text-center text-xs text-zinc-500">
              اضغط على حجرة أو ورقة أو مقص لبدء اللعب
            </p>
          )}
        </div>
      )}
    </section>
  );
}
