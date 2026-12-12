import React, { useEffect, useState } from 'react';
import {
  Ban,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  formatU,
  getTodayDateKey,
  HABIT_CHALLENGE_MAX_DAYS,
  HABIT_CHALLENGE_MAX_SAVED,
  HABIT_CHALLENGE_MIN_DAYS,
} from '../storage';
import { AppLanguage, HabitChallenge } from '../types';

interface HabitChallengesModuleProps {
  challenges: HabitChallenge[];
  lang?: AppLanguage;
  onCreateChallenge: (input: {
    title: string;
    targetDays: number;
    goodHabits: string[];
    badHabits: string[];
  }) => void;
  onCheckInToday: (challengeId: string) => void;
  onClaimReward: (challenge: HabitChallenge) => void;
  onResetChallenge: (challengeId: string) => void;
  onDeleteChallenge: (challengeId: string) => void;
}

const PRESET_DAYS = [30, 45, 60, 90];

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * Math.max(0, Math.min(1, t));
}

function formatTimeUntilMidnight(nowMs: number): string {
  const now = new Date(nowMs);
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getMuscleStageInfo(
  ratio: number,
  isEn: boolean
): { level: number; label: string } {
  if (ratio >= 1) {
    return {
      level: 6,
      label: isEn ? 'Level 6 · Iron Champion' : 'المستوى 6 · البطل المكتمل',
    };
  }
  if (ratio >= 0.75) {
    return {
      level: 5,
      label: isEn ? 'Level 5 · Peak Physique' : 'المستوى 5 · وحش الالتزام',
    };
  }
  if (ratio >= 0.5) {
    return {
      level: 4,
      label: isEn ? 'Level 4 · Heavy Muscle' : 'المستوى 4 · عضلات بارزة وقوة',
    };
  }
  if (ratio >= 0.25) {
    return {
      level: 3,
      label: isEn ? 'Level 3 · Athletic Build' : 'المستوى 3 · جسم رياضي مشدود',
    };
  }
  if (ratio > 0) {
    return {
      level: 2,
      label: isEn ? 'Level 2 · Warming Up' : 'المستوى 2 · بداية ضخامة العضلات',
    };
  }
  return {
    level: 1,
    label: isEn ? 'Level 1 · Day Zero' : 'المستوى 1 · نقطة البداية',
  };
}

function MuscleGrowthCharacter({
  doneCount,
  targetDays,
  isEn,
}: {
  doneCount: number;
  targetDays: number;
  isEn: boolean;
}) {
  const ratio = Math.max(0, Math.min(1, targetDays > 0 ? doneCount / targetDays : 0));
  const stage = getMuscleStageInfo(ratio, isEn);

  // Continuous anatomical scaling every completed day
  const shoulderHalf = lerp(17, 36, ratio);
  const waistHalf = lerp(11.5, 16.5, ratio);
  const chestTopY = 55;
  const waistY = 104;
  const trapLift = lerp(0, 7, ratio);
  const trapHalf = lerp(8, 21, ratio);
  const deltoidR = lerp(4.5, 12.2, ratio);
  const bicepStroke = lerp(6.2, 13.8, ratio);
  const forearmStroke = lerp(5.2, 11.2, ratio);
  const bicepPeakR = lerp(0, 7.6, ratio);
  const legStroke = lerp(7.8, 15.2, ratio);
  const headR = lerp(14.5, 15.5, ratio);

  // Progressive flex pose: arms open & lift upward smoothly as muscles grow
  const flexT = Math.max(0, Math.min(1, (ratio - 0.08) / 0.72));
  const leftShoulderX = 80 - shoulderHalf;
  const rightShoulderX = 80 + shoulderHalf;
  const leftElbowX = lerp(80 - shoulderHalf - 7, 80 - shoulderHalf - 19, flexT);
  const rightElbowX = lerp(80 + shoulderHalf + 7, 80 + shoulderHalf + 19, flexT);
  const elbowY = lerp(84, 62, flexT);
  const leftHandX = lerp(leftElbowX - 2, leftElbowX + 4, flexT);
  const rightHandX = lerp(rightElbowX + 2, rightElbowX - 4, flexT);
  const handY = lerp(112, 34, flexT);

  const isChampion = ratio >= 1;
  const isStrong = ratio >= 0.45;
  const accentColor = isChampion
    ? '#10b981'
    : isStrong
    ? '#34d399'
    : '#71717a';

  return (
    <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-200 dark:border-[#252525] space-y-2.5">
      <svg
        viewBox="0 0 160 172"
        className="w-36 h-40 sm:w-40 sm:h-44 overflow-visible"
        role="img"
        aria-label={
          isEn
            ? `Muscle growth progress: ${Math.round(ratio * 100)}%`
            : `نمو العضلات: ${Math.round(ratio * 100)}%`
        }
      >
        {/* Subtle Power Aura at >= 50% */}
        {ratio >= 0.5 && (
          <circle
            cx="80"
            cy="82"
            r={lerp(56, 70, ratio)}
            fill="none"
            stroke={accentColor}
            strokeWidth={isChampion ? 2 : 1.25}
            strokeDasharray="5 5"
            opacity={lerp(0.25, 0.7, ratio)}
          />
        )}

        {/* Ground Shadow */}
        <ellipse
          cx="80"
          cy="160"
          rx={lerp(24, 44, ratio)}
          ry="5.5"
          className="fill-zinc-300/70 dark:fill-black/50"
        />

        {/* Champion Crown Mark */}
        {isChampion && (
          <path
            d="M66 17 L71 8 L80 15 L89 8 L94 17 Z"
            fill="#10b981"
            stroke="#059669"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        )}

        {/* Legs / Quads */}
        <path
          d={`M ${80 - waistHalf * 0.52} ${waistY - 2} L ${80 - waistHalf * 0.72 - lerp(1, 5, ratio)} 132 L ${80 - waistHalf * 0.65 - lerp(2, 6, ratio)} 157`}
          fill="none"
          strokeWidth={legStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-zinc-800 dark:stroke-zinc-200 transition-all duration-500"
        />
        <path
          d={`M ${80 + waistHalf * 0.52} ${waistY - 2} L ${80 + waistHalf * 0.72 + lerp(1, 5, ratio)} 132 L ${80 + waistHalf * 0.65 + lerp(2, 6, ratio)} 157`}
          fill="none"
          strokeWidth={legStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-zinc-800 dark:stroke-zinc-200 transition-all duration-500"
        />

        {/* Shorts / Waistband */}
        <path
          d={`M ${80 - waistHalf - 1} ${waistY - 4} L ${80 + waistHalf + 1} ${waistY - 4} L ${80 + waistHalf + 3} ${waistY + 13} L ${80 + 2} ${waistY + 13} L 80 ${waistY + 6} L ${80 - 2} ${waistY + 13} L ${80 - waistHalf - 3} ${waistY + 13} Z`}
          className="fill-zinc-950 dark:fill-white transition-all duration-500"
        />

        {/* Trapezius & Neck Mass */}
        <path
          d={`M ${80 - trapHalf} ${chestTopY + 4} L ${80 - 6} ${45 - trapLift} L ${80 + 6} ${45 - trapLift} L ${80 + trapHalf} ${chestTopY + 4} Z`}
          className="fill-zinc-800 dark:fill-zinc-200 transition-all duration-500"
        />
        <rect
          x={80 - lerp(4.5, 7.5, ratio)}
          y="40"
          width={lerp(9, 15, ratio)}
          height="16"
          rx="3"
          className="fill-zinc-700 dark:fill-zinc-300 transition-all duration-500"
        />

        {/* Muscular V-Taper Torso */}
        <path
          d={`M ${leftShoulderX} ${chestTopY} Q 80 ${chestTopY - lerp(2, 7, ratio)} ${rightShoulderX} ${chestTopY} L ${80 + waistHalf} ${waistY} L ${80 - waistHalf} ${waistY} Z`}
          className="fill-zinc-900 dark:fill-zinc-100 transition-all duration-500"
        />

        {/* Pectoral Definition Lines (appear progressively as muscles build) */}
        {ratio >= 0.15 && (
          <path
            d={`M ${80 - shoulderHalf * 0.65} ${chestTopY + 15} Q ${80 - shoulderHalf * 0.25} ${chestTopY + 19} 80 ${chestTopY + 15} Q ${80 + shoulderHalf * 0.25} ${chestTopY + 19} ${80 + shoulderHalf * 0.65} ${chestTopY + 15}`}
            fill="none"
            strokeWidth={lerp(1.2, 2.4, ratio)}
            strokeLinecap="round"
            className="stroke-zinc-200 dark:stroke-zinc-800 transition-all duration-500"
          />
        )}

        {/* Six-Pack Core Lines */}
        {ratio >= 0.3 && (
          <g
            className="stroke-zinc-300 dark:stroke-zinc-700 transition-all duration-500"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity={lerp(0.35, 0.95, (ratio - 0.3) / 0.7)}
          >
            <line x1="80" y1={chestTopY + 21} x2="80" y2={waistY - 9} />
            <line
              x1={80 - waistHalf * 0.45}
              y1={chestTopY + 26}
              x2={80 + waistHalf * 0.45}
              y2={chestTopY + 26}
            />
            <line
              x1={80 - waistHalf * 0.42}
              y1={chestTopY + 34}
              x2={80 + waistHalf * 0.42}
              y2={chestTopY + 34}
            />
          </g>
        )}

        {/* Upper Arms (Biceps) */}
        <line
          x1={leftShoulderX}
          y1={chestTopY + 3}
          x2={leftElbowX}
          y2={elbowY}
          strokeWidth={bicepStroke}
          strokeLinecap="round"
          className="stroke-zinc-900 dark:stroke-zinc-100 transition-all duration-500"
        />
        <line
          x1={rightShoulderX}
          y1={chestTopY + 3}
          x2={rightElbowX}
          y2={elbowY}
          strokeWidth={bicepStroke}
          strokeLinecap="round"
          className="stroke-zinc-900 dark:stroke-zinc-100 transition-all duration-500"
        />

        {/* Bicep Peaks */}
        {bicepPeakR > 0.6 && (
          <>
            <circle
              cx={(leftShoulderX + leftElbowX) / 2}
              cy={(chestTopY + 3 + elbowY) / 2 - lerp(1, 4, flexT)}
              r={bicepPeakR}
              className="fill-zinc-900 dark:fill-zinc-100 transition-all duration-500"
            />
            <circle
              cx={(rightShoulderX + rightElbowX) / 2}
              cy={(chestTopY + 3 + elbowY) / 2 - lerp(1, 4, flexT)}
              r={bicepPeakR}
              className="fill-zinc-900 dark:fill-zinc-100 transition-all duration-500"
            />
          </>
        )}

        {/* Forearms */}
        <line
          x1={leftElbowX}
          y1={elbowY}
          x2={leftHandX}
          y2={handY}
          strokeWidth={forearmStroke}
          strokeLinecap="round"
          className="stroke-zinc-800 dark:stroke-zinc-200 transition-all duration-500"
        />
        <line
          x1={rightElbowX}
          y1={elbowY}
          x2={rightHandX}
          y2={handY}
          strokeWidth={forearmStroke}
          strokeLinecap="round"
          className="stroke-zinc-800 dark:stroke-zinc-200 transition-all duration-500"
        />

        {/* Deltoid Shoulder Caps */}
        <circle
          cx={leftShoulderX}
          cy={chestTopY + 3}
          r={deltoidR}
          className="fill-zinc-950 dark:fill-white transition-all duration-500"
        />
        <circle
          cx={rightShoulderX}
          cy={chestTopY + 3}
          r={deltoidR}
          className="fill-zinc-950 dark:fill-white transition-all duration-500"
        />

        {/* Fists */}
        <circle
          cx={leftHandX}
          cy={handY}
          r={lerp(4.2, 6.8, ratio)}
          fill={isStrong ? accentColor : undefined}
          className={
            isStrong
              ? 'transition-all duration-500'
              : 'fill-zinc-700 dark:fill-zinc-300 transition-all duration-500'
          }
        />
        <circle
          cx={rightHandX}
          cy={handY}
          r={lerp(4.2, 6.8, ratio)}
          fill={isStrong ? accentColor : undefined}
          className={
            isStrong
              ? 'transition-all duration-500'
              : 'fill-zinc-700 dark:fill-zinc-300 transition-all duration-500'
          }
        />

        {/* Head & Unknown Iconic Face */}
        <circle
          cx="80"
          cy="31"
          r={headR}
          className="fill-zinc-950 dark:fill-white stroke-zinc-300 dark:stroke-zinc-700 transition-all duration-500"
          strokeWidth="1.5"
        />

        {/* Athletic Headband once disciplined (>= 35%) */}
        {ratio >= 0.35 && (
          <rect
            x={80 - headR + 1}
            y="22"
            width={(headR - 1) * 2}
            height="4"
            rx="2"
            fill={accentColor}
          />
        )}

        {/* Face Expression */}
        <text
          x="80"
          y="34.5"
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="700"
          className="fill-white dark:fill-zinc-950 select-none"
        >
          {isChampion ? '★‿★' : ratio >= 0.5 ? '•ᴗ•' : ratio > 0 ? '•‿•' : '·‿·'}
        </text>
      </svg>

      <div className="text-center space-y-1 w-full">
        <p className="text-xs font-bold text-zinc-950 dark:text-white truncate">
          {stage.label}
        </p>
        <p className="text-[11px] font-mono-num text-emerald-700 dark:text-emerald-400 font-semibold">
          {isEn
            ? `Muscle Power: ${Math.round(ratio * 100)}%`
            : `نمو العضلات: ${Math.round(ratio * 100)}%`}
        </p>
      </div>
    </div>
  );
}

export function HabitChallengesModule({
  challenges,
  lang = 'ar',
  onCreateChallenge,
  onCheckInToday,
  onClaimReward,
  onResetChallenge,
  onDeleteChallenge,
}: HabitChallengesModuleProps) {
  const isEn = lang === 'en';
  const todayKey = getTodayDateKey();

  const [showCreator, setShowCreator] = useState(challenges.length === 0);
  const [titleInput, setTitleInput] = useState('');
  const [targetDaysInput, setTargetDaysInput] = useState<string>(
    String(HABIT_CHALLENGE_MIN_DAYS)
  );
  const [includeGood, setIncludeGood] = useState(true);
  const [includeBad, setIncludeBad] = useState(true);
  const [goodDraft, setGoodDraft] = useState('');
  const [badDraft, setBadDraft] = useState('');
  const [goodHabits, setGoodHabits] = useState<string[]>([]);
  const [badHabits, setBadHabits] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const hasUnclaimed = challenges.some((c) => !c.rewardClaimed);

  useEffect(() => {
    if (!hasUnclaimed) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasUnclaimed]);

  const parsedDraftDays = parseInt(targetDaysInput, 10);
  const clampedDays = Math.max(
    HABIT_CHALLENGE_MIN_DAYS,
    Math.min(
      HABIT_CHALLENGE_MAX_DAYS,
      Number.isFinite(parsedDraftDays) ? parsedDraftDays : HABIT_CHALLENGE_MIN_DAYS
    )
  );

  const handleToggleOption = (kind: 'good' | 'bad') => {
    setFormError(null);
    if (kind === 'good') {
      if (includeGood && !includeBad) return;
      setIncludeGood((prev) => !prev);
    } else {
      if (includeBad && !includeGood) return;
      setIncludeBad((prev) => !prev);
    }
  };

  const handleAddGoodHabit = () => {
    const clean = goodDraft.trim().slice(0, 120);
    if (!clean) return;
    if (goodHabits.length >= 8) {
      setFormError(
        isEn
          ? 'Maximum 8 good habits per challenge.'
          : 'الحد الأقصى 8 عادات مفيدة في التحدي الواحد.'
      );
      return;
    }
    setGoodHabits((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setGoodDraft('');
    setFormError(null);
  };

  const handleAddBadHabit = () => {
    const clean = badDraft.trim().slice(0, 120);
    if (!clean) return;
    if (badHabits.length >= 8) {
      setFormError(
        isEn
          ? 'Maximum 8 bad habits per challenge.'
          : 'الحد الأقصى 8 عادات سيئة في التحدي الواحد.'
      );
      return;
    }
    setBadHabits((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setBadDraft('');
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (challenges.length >= HABIT_CHALLENGE_MAX_SAVED) {
      setFormError(
        isEn
          ? `You can save up to ${HABIT_CHALLENGE_MAX_SAVED} habit challenges. Delete an old one first.`
          : `الحد الأقصى هو ${HABIT_CHALLENGE_MAX_SAVED} تحدي. احذف تحدياً قديماً أولاً.`
      );
      return;
    }

    const finalGood = includeGood
      ? Array.from(
          new Set([
            ...goodHabits,
            ...(goodDraft.trim() ? [goodDraft.trim().slice(0, 120)] : []),
          ])
        ).slice(0, 8)
      : [];

    const finalBad = includeBad
      ? Array.from(
          new Set([
            ...badHabits,
            ...(badDraft.trim() ? [badDraft.trim().slice(0, 120)] : []),
          ])
        ).slice(0, 8)
      : [];

    if (finalGood.length === 0 && finalBad.length === 0) {
      setFormError(
        isEn
          ? 'Please enter at least one good habit to build or bad habit to quit.'
          : 'يرجى كتابة عادة مفيدة واحدة على الأقل أو عادة سيئة تريد التوقف عنها.'
      );
      return;
    }

    const finalTitle =
      titleInput.trim().slice(0, 120) ||
      (isEn ? `${clampedDays}-Day Habit Challenge` : `تحدي ${clampedDays} يوم`);

    onCreateChallenge({
      title: finalTitle,
      targetDays: clampedDays,
      goodHabits: finalGood,
      badHabits: finalBad,
    });

    setTitleInput('');
    setTargetDaysInput(String(HABIT_CHALLENGE_MIN_DAYS));
    setGoodDraft('');
    setBadDraft('');
    setGoodHabits([]);
    setBadHabits([]);
    setIncludeGood(true);
    setIncludeBad(true);
    setShowCreator(false);
  };

  const activeCount = challenges.filter((c) => !c.rewardClaimed).length;
  const completedCount = challenges.filter((c) => c.rewardClaimed).length;
  const liveClock = formatTimeUntilMidnight(nowMs);

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
            <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
              {isEn
                ? 'Habits Challenge (30 to 90 Days)'
                : 'تحدي العادات (من 30 إلى 90 يوماً)'}
            </h2>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn
              ? 'Live countdown every day · Every completed day grows your character muscles · Reset if you relapse'
              : 'عد تنازلي يومي · كل يوم تنجزه تكبر عضلات شخصيتك · وإذا انتكست يمكنك إعادة التحدي من البداية'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreator((prev) => !prev);
            setFormError(null);
          }}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-xs sm:text-sm font-bold transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          {showCreator ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>
            {showCreator
              ? isEn
                ? 'Close Builder'
                : 'إغلاق الإنشاء'
              : isEn
              ? 'New Habit Challenge'
              : 'تحدي عادات جديد'}
          </span>
        </button>
      </div>

      {/* Quiet Summary Metadata */}
      {challenges.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span>{isEn ? `${activeCount} active` : `${activeCount} تحدي نشط`}</span>
          <span aria-hidden="true">·</span>
          <span>
            {isEn ? `${completedCount} completed` : `${completedCount} مكتمل`}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">
            {isEn ? '30–90 days = +30–90 U' : '30–90 يوم = +30–90 U'}
          </span>
        </div>
      )}

      {/* Create Habit Challenge Form */}
      {showCreator && (
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#262626] space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Title */}
            <div className="md:col-span-7 space-y-1.5">
              <label
                htmlFor="habit-challenge-title"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'Challenge Title (Optional)' : 'اسم التحدي (اختياري)'}
              </label>
              <input
                id="habit-challenge-title"
                type="text"
                maxLength={120}
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={
                  isEn
                    ? `e.g. ${clampedDays}-Day Self-Discipline`
                    : `مثال: تحدي الـ ${clampedDays} يوم للالتزام`
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
              />
            </div>

            {/* Duration (30 to 90 Days) */}
            <div className="md:col-span-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="habit-challenge-days"
                  className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn
                    ? 'Challenge Days (30–90)'
                    : 'عدد أيام التحدي (من 30 إلى 90)'}
                </label>
                <span
                  dir="ltr"
                  className="text-xs font-mono-num font-bold text-emerald-700 dark:text-emerald-400"
                >
                  +{formatU(clampedDays)} U
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="habit-challenge-days"
                  type="number"
                  min={HABIT_CHALLENGE_MIN_DAYS}
                  max={HABIT_CHALLENGE_MAX_DAYS}
                  value={targetDaysInput}
                  onChange={(e) => setTargetDaysInput(e.target.value)}
                  onBlur={() => setTargetDaysInput(String(clampedDays))}
                  dir="ltr"
                  className="w-24 min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] text-sm font-mono-num font-bold text-center text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {PRESET_DAYS.map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setTargetDaysInput(String(days))}
                      className={`min-h-[38px] px-2.5 rounded-lg text-xs font-mono-num font-bold transition-colors cursor-pointer ${
                        clampedDays === days
                          ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                          : 'bg-zinc-100 dark:bg-[#1b1b1b] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-950 dark:hover:border-white/60'
                      }`}
                    >
                      {days}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Two Habit Category Options */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              {isEn
                ? 'Choose Habit Types for This Challenge:'
                : 'اختر نوع العادات في التحدي (يمكنك اختيار الاثنين معاً):'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleToggleOption('good')}
                aria-pressed={includeGood}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-start transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  includeGood
                    ? 'bg-emerald-500/10 border-emerald-600 dark:border-emerald-400 text-zinc-950 dark:text-white'
                    : 'bg-zinc-50 dark:bg-[#161616] border-zinc-200 dark:border-[#2a2a2a] text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      includeGood
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold truncate">
                      {isEn ? 'Good Habits (To Build)' : 'عادات مفيدة (هتعملها)'}
                    </p>
                    <p className="text-[11px] opacity-75 truncate">
                      {isEn ? 'Daily positive routines' : 'عادات إيجابية تلتزم بها'}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold shrink-0">
                  {includeGood
                    ? isEn
                      ? 'Selected'
                      : 'مفعّل'
                    : isEn
                    ? 'Off'
                    : 'معطّل'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleOption('bad')}
                aria-pressed={includeBad}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-start transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  includeBad
                    ? 'bg-red-500/10 border-red-600 dark:border-red-400 text-zinc-950 dark:text-white'
                    : 'bg-zinc-50 dark:bg-[#161616] border-zinc-200 dark:border-[#2a2a2a] text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Ban
                    className={`w-4 h-4 shrink-0 ${
                      includeBad ? 'text-red-600 dark:text-red-400' : 'text-zinc-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold truncate">
                      {isEn ? 'Bad Habits (To Quit)' : 'عادات سيئة (هتبطلها)'}
                    </p>
                    <p className="text-[11px] opacity-75 truncate">
                      {isEn ? 'Habits you commit to stop' : 'عادات سلبية تتوقف عنها'}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold shrink-0">
                  {includeBad
                    ? isEn
                      ? 'Selected'
                      : 'مفعّل'
                    : isEn
                    ? 'Off'
                    : 'معطّل'}
                </span>
              </button>
            </div>
          </div>

          {/* Inputs for Selected Habit Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {includeGood && (
              <div className="space-y-2.5">
                <label
                  htmlFor="good-habit-input"
                  className="block text-xs font-bold text-emerald-700 dark:text-emerald-400"
                >
                  {isEn ? 'Good Habits You Will Do' : 'العادات المفيدة اللي هتعملها'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="good-habit-input"
                    type="text"
                    maxLength={120}
                    value={goodDraft}
                    onChange={(e) => setGoodDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddGoodHabit();
                      }
                    }}
                    placeholder={
                      isEn
                        ? 'e.g. Read 10 pages, workout 20 min'
                        : 'مثال: قراءة 10 صفحات، تمرين، شرب ماء'
                    }
                    className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] text-xs sm:text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={handleAddGoodHabit}
                    className="min-h-[42px] px-3 rounded-xl bg-zinc-200 dark:bg-[#1e1e1e] hover:bg-zinc-300 dark:hover:bg-[#282828] text-xs font-bold text-zinc-950 dark:text-white shrink-0 cursor-pointer"
                  >
                    {isEn ? 'Add' : 'إضافة'}
                  </button>
                </div>

                {goodHabits.length > 0 && (
                  <ul className="space-y-1.5">
                    {goodHabits.map((habit, idx) => (
                      <li
                        key={`${habit}-${idx}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-zinc-900 dark:text-zinc-100"
                      >
                        <span className="truncate">{habit}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setGoodHabits((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={isEn ? 'Remove habit' : 'حذف العادة'}
                          className="text-zinc-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {includeBad && (
              <div className="space-y-2.5">
                <label
                  htmlFor="bad-habit-input"
                  className="block text-xs font-bold text-red-700 dark:text-red-400"
                >
                  {isEn ? 'Bad Habits You Will Quit' : 'العادات السيئة اللي هتبطلها'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="bad-habit-input"
                    type="text"
                    maxLength={120}
                    value={badDraft}
                    onChange={(e) => setBadDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddBadHabit();
                      }
                    }}
                    placeholder={
                      isEn
                        ? 'e.g. Staying up late, junk food'
                        : 'مثال: السهر، الأكل السريع، تضييع الوقت'
                    }
                    className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] text-xs sm:text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-red-600 dark:focus:border-red-400"
                  />
                  <button
                    type="button"
                    onClick={handleAddBadHabit}
                    className="min-h-[42px] px-3 rounded-xl bg-zinc-200 dark:bg-[#1e1e1e] hover:bg-zinc-300 dark:hover:bg-[#282828] text-xs font-bold text-zinc-950 dark:text-white shrink-0 cursor-pointer"
                  >
                    {isEn ? 'Add' : 'إضافة'}
                  </button>
                </div>

                {badHabits.length > 0 && (
                  <ul className="space-y-1.5">
                    {badHabits.map((habit, idx) => (
                      <li
                        key={`${habit}-${idx}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-zinc-900 dark:text-zinc-100"
                      >
                        <span className="truncate">{habit}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setBadHabits((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={isEn ? 'Remove habit' : 'حذف العادة'}
                          className="text-zinc-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {formError && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEn
                ? `Finish all ${clampedDays} days to earn +${formatU(clampedDays)} U`
                : `عند إتمام ${clampedDays} يوماً تحصل على +${formatU(clampedDays)} عملة U`}
            </span>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-xs sm:text-sm font-bold transition-opacity inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isEn
                  ? `Start ${clampedDays}-Day Challenge`
                  : `ابدأ تحدي ${clampedDays} يوم`}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Habit Challenges List */}
      {challenges.length === 0 ? (
        !showCreator && (
          <div className="py-8 text-center border border-dashed border-zinc-300 dark:border-[#262626] rounded-xl space-y-2">
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              {isEn ? 'No habit challenges started yet' : 'لم تبدأ أي تحدي عادات بعد'}
            </p>
            <p className="text-xs text-zinc-500">
              {isEn
                ? 'Set a 30 to 90 day goal with good habits to build and bad habits to quit.'
                : 'أنشئ تحدياً من 30 إلى 90 يوماً بعادات مفيدة وأخرى سيئة تريد التوقف عنها.'}
            </p>
          </div>
        )
      ) : (
        <div className="space-y-4">
          {challenges.map((challenge) => {
            const doneCount = challenge.completedDayKeys.length;
            const target = challenge.targetDays;
            const remainingDays = Math.max(0, target - doneCount);
            const progressPct = Math.min(100, Math.round((doneCount / target) * 100));
            const isReadyToClaim = doneCount >= target && !challenge.rewardClaimed;
            const checkedInToday = challenge.completedDayKeys.includes(todayKey);
            const relapseCount = challenge.relapseCount ?? 0;

            return (
              <div
                key={challenge.id}
                className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#262626] space-y-4"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                      <span className="font-mono-num font-semibold">
                        {doneCount} / {target} {isEn ? 'days' : 'يوم'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                        +{formatU(challenge.rewardAmount)} U
                      </span>
                      {relapseCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {isEn ? `Resets: ${relapseCount}` : `إعادة تعيين: ${relapseCount}`}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>
                        {challenge.rewardClaimed
                          ? isEn
                            ? 'Reward claimed'
                            : 'مكتمل ومستلم'
                          : isReadyToClaim
                          ? isEn
                            ? 'Ready to claim'
                            : 'جاهز لاستلام المكافأة'
                          : isEn
                          ? 'In progress'
                          : 'جاري الالتزام'}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white truncate">
                      {challenge.title}
                    </h3>
                  </div>

                  {confirmDeleteId === challenge.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteChallenge(challenge.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                      >
                        {isEn ? 'Delete' : 'حذف'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-zinc-200 dark:bg-[#222222] text-zinc-800 dark:text-zinc-200 text-xs font-semibold cursor-pointer"
                      >
                        {isEn ? 'Cancel' : 'إلغاء'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(challenge.id);
                        setConfirmResetId(null);
                      }}
                      aria-label={isEn ? 'Delete challenge' : 'حذف التحدي'}
                      className="min-h-[36px] min-w-[36px] rounded-lg text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Muscle Growth Avatar + Countdown Hero Row */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                  <div className="md:col-span-4">
                    <MuscleGrowthCharacter
                      doneCount={doneCount}
                      targetDays={target}
                      isEn={isEn}
                    />
                  </div>

                  <div className="md:col-span-8 flex flex-col justify-between gap-4">
                    {/* Countdown Readout */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-[#232323]">
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                          {isEn ? 'Remaining Countdown' : 'العد التنازلي المتبقي'}
                        </p>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl sm:text-3xl font-mono-num font-bold text-zinc-950 dark:text-white">
                            {remainingDays}
                          </span>
                          <span className="text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300">
                            {isEn
                              ? `days left of ${target}`
                              : `يوم متبقي من ${target}`}
                          </span>
                        </div>
                      </div>

                      {!challenge.rewardClaimed && remainingDays > 0 && (
                        <div className="text-start md:text-end space-y-0.5">
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 md:justify-end">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>
                              {checkedInToday
                                ? isEn
                                  ? 'Next day unlocks in'
                                  : 'العد التنازلي لليوم التالي'
                                : isEn
                                ? 'Today ends in'
                                : 'متبقي على انتهاء اليوم'}
                            </span>
                          </p>
                          <p
                            dir="ltr"
                            className="text-base sm:text-lg font-mono-num font-bold text-emerald-700 dark:text-emerald-400"
                          >
                            {liveClock}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Progress Bar & Day Grid */}
                    <div className="space-y-2.5">
                      <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-[#1f1f1f] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            challenge.rewardClaimed || isReadyToClaim
                              ? 'bg-emerald-600 dark:bg-emerald-400'
                              : 'bg-zinc-950 dark:bg-white'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      <div dir="ltr" className="flex flex-wrap gap-1 pt-0.5">
                        {Array.from({ length: target }, (_, i) => {
                          const dayNum = i + 1;
                          const isDone = i < doneCount;
                          return (
                            <span
                              key={dayNum}
                              className={`w-6 h-6 rounded-md font-mono-num text-[10px] font-bold flex items-center justify-center border transition-colors ${
                                isDone
                                  ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-emerald-500 dark:border-emerald-500 dark:text-zinc-950'
                                  : 'bg-zinc-50 dark:bg-[#161616] border-zinc-200 dark:border-[#262626] text-zinc-500 dark:text-zinc-400'
                              }`}
                            >
                              {dayNum}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Good & Bad Habits Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {challenge.goodHabits.length > 0 && (
                    <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1.5">
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isEn ? 'Good Habits to Do' : 'عادات مفيدة هتعملها'}
                        </span>
                      </p>
                      <ul className="space-y-1">
                        {challenge.goodHabits.map((h, i) => (
                          <li
                            key={`${h}-${i}`}
                            className="text-xs text-zinc-800 dark:text-zinc-200 flex items-start gap-1.5"
                          >
                            <span aria-hidden="true">·</span>
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {challenge.badHabits.length > 0 && (
                    <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/20 space-y-1.5">
                      <p className="text-xs font-bold text-red-700 dark:text-red-400 flex items-center gap-1.5">
                        <Ban className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isEn ? 'Bad Habits to Quit' : 'عادات سيئة هتبطلها'}
                        </span>
                      </p>
                      <ul className="space-y-1">
                        {challenge.badHabits.map((h, i) => (
                          <li
                            key={`${h}-${i}`}
                            className="text-xs text-zinc-800 dark:text-zinc-200 flex items-start gap-1.5"
                          >
                            <span aria-hidden="true">·</span>
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Relapse Inline Confirmation Box */}
                {confirmResetId === challenge.id && !challenge.rewardClaimed && (
                  <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-medium text-red-700 dark:text-red-300 leading-relaxed max-w-xl">
                      {isEn
                        ? `If you slipped back into a bad habit, resetting clears your ${doneCount} completed days, restarts the ${target}-day countdown, and resets your muscle progress to Day 0.`
                        : `لو نكست وعدت لعادتك السلبية، سيتم تصفير الأيام المسجلة (${doneCount}/${target}) وإعادة العد التنازلي وحجم العضلات إلى نقطة البداية لتبدأ من جديد.`}
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onResetChallenge(challenge.id);
                          setConfirmResetId(null);
                        }}
                        className="min-h-[38px] px-3.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'Confirm Reset' : 'تأكيد إعادة التعيين'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetId(null)}
                        className="min-h-[38px] px-3 rounded-lg bg-zinc-200 dark:bg-[#222222] text-zinc-800 dark:text-zinc-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'Cancel' : 'تراجع'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {challenge.rewardClaimed ? (
                    <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <Trophy className="w-4 h-4 shrink-0" />
                      <span>
                        {isEn
                          ? `Completed! You earned +${formatU(challenge.rewardAmount)} U`
                          : `أتممت التحدي بنجاح وحصلت على +${formatU(challenge.rewardAmount)} U`}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {isReadyToClaim ? (
                          <button
                            type="button"
                            onClick={() => onClaimReward(challenge)}
                            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950 hover:bg-emerald-700 dark:hover:bg-emerald-400 text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <Trophy className="w-4 h-4 shrink-0" />
                            <span>
                              {isEn
                                ? `Claim +${formatU(challenge.rewardAmount)} U Reward`
                                : `استلام مكافأة التحدي (+${formatU(challenge.rewardAmount)} U)`}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={checkedInToday}
                            onClick={() => onCheckInToday(challenge.id)}
                            className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
                              checkedInToday
                                ? 'bg-zinc-200 dark:bg-[#1e1e1e] text-zinc-600 dark:text-zinc-400 cursor-not-allowed'
                                : 'bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 cursor-pointer'
                            }`}
                          >
                            <Check className="w-4 h-4 shrink-0" />
                            <span>
                              {checkedInToday
                                ? isEn
                                  ? `Checked In Today (${doneCount}/${target})`
                                  : `تم تسجيل اليوم (${doneCount}/${target})`
                                : isEn
                                ? `Complete Day ${doneCount + 1} of ${target}`
                                : `تسجيل التزام اليوم (${doneCount + 1}/${target})`}
                            </span>
                          </button>
                        )}

                        {doneCount > 0 && confirmResetId !== challenge.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmResetId(challenge.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-red-500/35 text-red-700 dark:text-red-400 hover:bg-red-500/10 text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isEn ? 'Relapsed · Reset' : 'انتكست · إعادة تعيين'}
                            </span>
                          </button>
                        )}
                      </div>

                      {!isReadyToClaim && (
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {checkedInToday
                            ? isEn
                              ? 'Your muscles grew today! Come back tomorrow.'
                              : 'عضلاتك كبرت اليوم! عُد غداً لتكمل التحدي.'
                            : isEn
                            ? 'One check-in per day grows your muscles'
                            : 'تسجيل يومي واحد يكبّر عضلاتك'}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
