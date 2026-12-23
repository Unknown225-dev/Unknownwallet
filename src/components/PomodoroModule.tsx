import { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  FolderKanban,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { formatU, playSoundEffect } from '../storage';
import { AppLanguage, PomodoroSessionRecord } from '../types';

export const MIN_FOCUS_MINUTES = 30;
export const MAX_FOCUS_MINUTES = 240;
export const MIN_BREAK_MINUTES = 20;
export const MAX_BREAK_MINUTES = 90;

const FOCUS_PRESETS = [30, 45, 60, 90, 120, 180];
const BREAK_PRESETS = [20, 25, 30, 45];

const SUBJECT_SUGGESTIONS_AR: Record<'work' | 'study' | 'project', string[]> = {
  work: ['شغل عميق', 'برمجة', 'تصميم', 'كتابة محتوى', 'مهام يومية', 'إدارة وتخطيط'],
  study: ['مذاكرة عامة', 'رياضيات', 'قراءة', 'لغة إنجليزية', 'مراجعة', 'بحث علمي'],
  project: ['مشروع خاص', 'بناء موقع', 'تجهيز عرض', 'تطوير منتج', 'مونتاج', 'تحليل بيانات'],
};
const SUBJECT_SUGGESTIONS_EN: Record<'work' | 'study' | 'project', string[]> = {
  work: ['Deep Work', 'Coding', 'Design', 'Writing', 'Daily Tasks', 'Planning'],
  study: ['General Study', 'Math', 'Reading', 'English', 'Review', 'Research'],
  project: ['Side Project', 'Web Build', 'Presentation', 'Product Work', 'Editing', 'Analysis'],
};

/**
 * Computes strictly increasing study points reward:
 * - Minimum 30 minutes = 25 points
 * - Longer uninterrupted sessions earn proportionally more points per minute
 */
export function calculatePomodoroReward(minutes: number): number {
  const safeMinutes = Math.max(MIN_FOCUS_MINUTES, Math.min(MAX_FOCUS_MINUTES, Math.floor(minutes)));
  if (safeMinutes < MIN_FOCUS_MINUTES) return 0;
  const blocks = safeMinutes / 30;
  const base = 25 * blocks;
  const enduranceBonus = Math.pow(Math.max(0, blocks - 1), 1.35) * 10;
  return Math.max(25, Math.round(base + enduranceBonus));
}

type TimerMode = 'focus' | 'break';
type FocusKind = 'work' | 'study' | 'project';

interface PersistedTimerState {
  mode: TimerMode;
  focusKind?: FocusKind;
  focusMinutes: number;
  breakMinutes: number;
  subject: string;
  status: 'idle' | 'running' | 'paused';
  endTimeMs: number | null;
  remainingMs: number;
  autoStartBreak: boolean;
}

interface PomodoroModuleProps {
  userId: string;
  lang: AppLanguage;
  soundEnabled: boolean;
  history: PomodoroSessionRecord[];
  totalMinutes: number;
  completedCount: number;
  onCompleteFocus: (durationMinutes: number, subject: string) => void;
}

function getStorageKey(userId: string): string {
  return `unknown_pomodoro_v1_${userId}`;
}

function loadTimerState(userId: string): PersistedTimerState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
    if (!parsed || (parsed.mode !== 'focus' && parsed.mode !== 'break')) return null;
    const focusMinutes = Math.max(
      MIN_FOCUS_MINUTES,
      Math.min(MAX_FOCUS_MINUTES, Number(parsed.focusMinutes) || MIN_FOCUS_MINUTES)
    );
    const breakMinutes = Math.max(
      MIN_BREAK_MINUTES,
      Math.min(MAX_BREAK_MINUTES, Number(parsed.breakMinutes) || MIN_BREAK_MINUTES)
    );
    const totalMs = (parsed.mode === 'focus' ? focusMinutes : breakMinutes) * 60 * 1000;
    return {
      mode: parsed.mode,
      focusKind:
        parsed.focusKind === 'work' || parsed.focusKind === 'project' || parsed.focusKind === 'study'
          ? parsed.focusKind
          : 'work',
      focusMinutes,
      breakMinutes,
      subject: typeof parsed.subject === 'string' ? parsed.subject.slice(0, 60) : '',
      status:
        parsed.status === 'running' || parsed.status === 'paused' ? parsed.status : 'idle',
      endTimeMs: typeof parsed.endTimeMs === 'number' ? parsed.endTimeMs : null,
      remainingMs:
        typeof parsed.remainingMs === 'number' && parsed.remainingMs >= 0
          ? Math.min(totalMs, parsed.remainingMs)
          : totalMs,
      autoStartBreak: Boolean(parsed.autoStartBreak),
    };
  } catch {
    return null;
  }
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

function formatDurationLabel(minutes: number, isEn: boolean): string {
  if (minutes < 60) {
    return isEn ? `${minutes}m` : `${minutes} د`;
  }
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) {
    return isEn ? `${hrs}h` : hrs === 1 ? 'ساعة' : hrs === 2 ? 'ساعتين' : `${hrs} ساعات`;
  }
  return isEn ? `${hrs}h ${rem}m` : `${hrs} س ${rem} د`;
}

export function PomodoroModule({
  userId,
  lang,
  soundEnabled,
  history,
  totalMinutes,
  completedCount,
  onCompleteFocus,
}: PomodoroModuleProps) {
  const isEn = lang === 'en';
  const initial = loadTimerState(userId);
  const [focusKind, setFocusKind] = useState<FocusKind>(initial?.focusKind ?? 'work');
  const defaultSubject =
    focusKind === 'work'
      ? isEn
        ? 'Deep Work'
        : 'شغل عميق'
      : focusKind === 'project'
      ? isEn
        ? 'Side Project'
        : 'مشروع خاص'
      : isEn
      ? 'General Study'
      : 'مذاكرة عامة';

  const [mode, setMode] = useState<TimerMode>(initial?.mode ?? 'focus');
  const [focusMinutes, setFocusMinutes] = useState<number>(
    initial?.focusMinutes ?? MIN_FOCUS_MINUTES
  );
  const [breakMinutes, setBreakMinutes] = useState<number>(
    initial?.breakMinutes ?? MIN_BREAK_MINUTES
  );
  const [subject, setSubject] = useState<string>(initial?.subject || defaultSubject);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>(
    initial?.status ?? 'idle'
  );
  const [endTimeMs, setEndTimeMs] = useState<number | null>(initial?.endTimeMs ?? null);
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (initial?.status === 'running' && initial.endTimeMs) {
      return Math.max(0, initial.endTimeMs - Date.now());
    }
    return initial?.remainingMs ?? MIN_FOCUS_MINUTES * 60 * 1000;
  });
  const [autoStartBreak, setAutoStartBreak] = useState<boolean>(
    initial?.autoStartBreak ?? true
  );
  const [justCompletedMessage, setJustCompletedMessage] = useState<string | null>(null);

  const completedGuardRef = useRef<boolean>(false);

  const activeDurationMinutes = mode === 'focus' ? focusMinutes : breakMinutes;
  const activeTotalMs = activeDurationMinutes * 60 * 1000;
  const currentReward = calculatePomodoroReward(focusMinutes);
  const ratePerMinute = (currentReward / focusMinutes).toFixed(2);
  const totalPointsEarned = history.reduce((sum, s) => sum + s.reward, 0);

  // Persist timer state in localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload: PersistedTimerState = {
      mode,
      focusKind,
      focusMinutes,
      breakMinutes,
      subject,
      status,
      endTimeMs,
      remainingMs,
      autoStartBreak,
    };
    try {
      window.localStorage.setItem(getStorageKey(userId), JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [userId, mode, focusKind, focusMinutes, breakMinutes, subject, status, endTimeMs, remainingMs, autoStartBreak]);

  // Wall-clock tick handler
  useEffect(() => {
    if (status !== 'running' || !endTimeMs) return;

    const tick = () => {
      const left = Math.max(0, endTimeMs - Date.now());
      setRemainingMs(left);

      if (left <= 0 && !completedGuardRef.current) {
        completedGuardRef.current = true;
        if (mode === 'focus') {
          const earned = calculatePomodoroReward(focusMinutes);
          const cleanSubject = subject.trim() || defaultSubject;
          onCompleteFocus(focusMinutes, cleanSubject);
          setJustCompletedMessage(
            isEn
              ? `Focus session done! Earned +${earned} U. Time for a ${breakMinutes}-minute short break.`
              : `أحسنت! أنهيت ${formatDurationLabel(focusMinutes, false)} تركيز وكسبت +${earned} بوينت. حان وقت البريك (${breakMinutes} دقيقة).`
          );
          // Switch to break mode
          const nextBreakMs = breakMinutes * 60 * 1000;
          setMode('break');
          if (autoStartBreak) {
            setEndTimeMs(Date.now() + nextBreakMs);
            setRemainingMs(nextBreakMs);
            setStatus('running');
          } else {
            setEndTimeMs(null);
            setRemainingMs(nextBreakMs);
            setStatus('idle');
          }
        } else {
          playSoundEffect('notify', soundEnabled);
          setJustCompletedMessage(
            isEn
              ? 'Short break finished! Ready for your next work or study session.'
              : 'انتهى البريك! جاهز لجلسة عمل أو مذاكرة جديدة؟'
          );
          const nextFocusMs = focusMinutes * 60 * 1000;
          setMode('focus');
          setEndTimeMs(null);
          setRemainingMs(nextFocusMs);
          setStatus('idle');
        }
        window.setTimeout(() => {
          completedGuardRef.current = false;
        }, 400);
      }
    };

    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [
    status,
    endTimeMs,
    mode,
    focusMinutes,
    breakMinutes,
    subject,
    defaultSubject,
    autoStartBreak,
    soundEnabled,
    isEn,
    onCompleteFocus,
  ]);

  const handleSelectMode = (nextMode: TimerMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setStatus('idle');
    setEndTimeMs(null);
    setJustCompletedMessage(null);
    setRemainingMs((nextMode === 'focus' ? focusMinutes : breakMinutes) * 60 * 1000);
  };

  const handleChangeFocusMinutes = (mins: number) => {
    const clamped = Math.max(MIN_FOCUS_MINUTES, Math.min(MAX_FOCUS_MINUTES, Math.floor(mins)));
    setFocusMinutes(clamped);
    if (mode === 'focus' && status === 'idle') {
      setRemainingMs(clamped * 60 * 1000);
    }
  };

  const handleChangeBreakMinutes = (mins: number) => {
    const clamped = Math.max(MIN_BREAK_MINUTES, Math.min(MAX_BREAK_MINUTES, Math.floor(mins)));
    setBreakMinutes(clamped);
    if (mode === 'break' && status === 'idle') {
      setRemainingMs(clamped * 60 * 1000);
    }
  };

  const handleStartOrResume = () => {
    setJustCompletedMessage(null);
    completedGuardRef.current = false;
    const baseMs = remainingMs > 0 ? remainingMs : activeTotalMs;
    setEndTimeMs(Date.now() + baseMs);
    setRemainingMs(baseMs);
    setStatus('running');
    playSoundEffect('tap', soundEnabled);
  };

  const handlePause = () => {
    if (endTimeMs) {
      setRemainingMs(Math.max(0, endTimeMs - Date.now()));
    }
    setEndTimeMs(null);
    setStatus('paused');
    playSoundEffect('tap', soundEnabled);
  };

  const handleReset = () => {
    setEndTimeMs(null);
    setStatus('idle');
    setRemainingMs(activeTotalMs);
    setJustCompletedMessage(null);
    completedGuardRef.current = false;
    playSoundEffect('tap', soundEnabled);
  };

  // Progress ring calculations
  const progress = Math.max(0, Math.min(1, 1 - remainingMs / Math.max(1, activeTotalMs)));
  const ringRadius = 104;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference * (1 - progress);
  const suggestions = (isEn ? SUBJECT_SUGGESTIONS_EN : SUBJECT_SUGGESTIONS_AR)[focusKind];
  const focusKindLabel =
    focusKind === 'work'
      ? isEn
        ? 'Work'
        : 'عمل / شغل'
      : focusKind === 'project'
      ? isEn
        ? 'Project'
        : 'مشروع'
      : isEn
      ? 'Study'
      : 'مذاكرة';

  return (
    <div className="space-y-6">
      {/* Header Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Total Focus Time' : 'إجمالي وقت التركيز'}
            </p>
            <p className="text-lg font-extrabold font-mono-num text-zinc-950 dark:text-white truncate">
              {formatDurationLabel(totalMinutes, isEn)}
            </p>
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Completed Sessions' : 'الجلسات المكتملة'}
            </p>
            <p className="text-lg font-extrabold font-mono-num text-zinc-950 dark:text-white">
              {completedCount}
            </p>
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Focus Points Earned' : 'بوينتس التركيز'}
            </p>
            <p className="text-lg font-extrabold font-mono-num text-emerald-600 dark:text-emerald-400">
              +{formatU(totalPointsEarned)} U
            </p>
          </div>
        </div>
      </div>

      {/* Main Timer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Center Timer Card */}
        <section className="lg:col-span-7 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-7 flex flex-col items-center gap-6 transition-colors">
          {/* Mode Switch */}
          <div className="w-full max-w-sm grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-200/80 dark:bg-[#161616] border border-zinc-300 dark:border-[#262626]">
            <button
              type="button"
              onClick={() => handleSelectMode('focus')}
              className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'focus'
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              <Timer className="w-4 h-4" />
              <span>{isEn ? 'Work & Study' : 'عمل ومذاكرة'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode('break')}
              className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'break'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              <Coffee className="w-4 h-4" />
              <span>{isEn ? 'Short Break' : 'بريك صغير'}</span>
            </button>
          </div>

          {justCompletedMessage && (
            <div
              role="status"
              className="w-full rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{justCompletedMessage}</span>
            </div>
          )}

          {/* Circular Countdown Ring */}
          <div className="relative w-60 h-60 sm:w-64 sm:h-64 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r={ringRadius}
                fill="none"
                strokeWidth="12"
                className="stroke-zinc-200 dark:stroke-[#222222]"
              />
              <circle
                cx="120"
                cy="120"
                r={ringRadius}
                fill="none"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className={`transition-all duration-300 ${
                  mode === 'focus'
                    ? 'stroke-zinc-950 dark:stroke-white'
                    : 'stroke-emerald-500'
                }`}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {mode === 'focus'
                  ? isEn
                    ? `${focusKindLabel} Session`
                    : `جلسة ${focusKindLabel}`
                  : isEn
                  ? 'Short Break'
                  : 'استراحة قصيرة'}
              </span>
              <span
                dir="ltr"
                className="text-4xl sm:text-5xl font-black font-mono-num text-zinc-950 dark:text-white tracking-tight mt-1"
              >
                {formatCountdown(remainingMs)}
              </span>
              {mode === 'focus' ? (
                <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold font-mono-num">
                  <Sparkles className="w-3 h-3" />
                  +{currentReward} U
                </span>
              ) : (
                <span className="mt-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  {isEn ? `Min break: ${MIN_BREAK_MINUTES} min` : `أقل مدة للبريك: ${MIN_BREAK_MINUTES} دقيقة`}
                </span>
              )}
            </div>
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            {status === 'running' ? (
              <button
                type="button"
                onClick={handlePause}
                className="min-h-[48px] px-7 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-sm font-extrabold inline-flex items-center gap-2 transition-opacity cursor-pointer"
              >
                <Pause className="w-4 h-4" />
                <span>{isEn ? 'Pause' : 'إيقاف مؤقت'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartOrResume}
                className={`min-h-[48px] px-7 rounded-xl hover:opacity-90 text-sm font-extrabold inline-flex items-center gap-2 transition-opacity cursor-pointer ${
                  mode === 'focus'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-black'
                }`}
              >
                <Play className="w-4 h-4" />
                <span>
                  {status === 'paused'
                    ? isEn
                      ? 'Resume'
                      : 'استكمال'
                    : mode === 'focus'
                    ? isEn
                      ? `Start ${focusKindLabel}`
                      : `ابدأ ${focusKindLabel}`
                    : isEn
                    ? 'Start Break'
                    : 'ابدأ البريك'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white text-zinc-800 dark:text-zinc-200 text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEn ? 'Reset' : 'إعادة ضبط'}</span>
            </button>
          </div>

          <p className="text-[11px] text-center text-zinc-500 dark:text-zinc-400 max-w-md leading-relaxed">
            {mode === 'focus'
              ? isEn
                ? 'Timer stays accurate even if you switch tabs. Points are awarded only when you complete the full session.'
                : 'المؤقت يعمل بدقة حتى لو تنقّلت بين الأقسام أو أغلقت الشاشة، وتُضاف البوينتس عند إكمال المدة بالكامل.'
              : isEn
              ? 'Take a real rest from work & study! Breaks must be at least 20 minutes.'
              : 'خذ استراحة حقيقية لتجديد تركيزك قبل الجلسة القادمة. أقل مدة للبريك 20 دقيقة.'}
          </p>
        </section>

        {/* Right Controls Card */}
        <section className="lg:col-span-5 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
          {/* Session Type Toggle: Work / Study / Project */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block">
              {isEn ? 'Session Type' : 'نوع الجلسة'}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'work', ar: 'عمل / شغل', en: 'Work', Icon: Briefcase },
                  { id: 'study', ar: 'مذاكرة', en: 'Study', Icon: BookOpen },
                  { id: 'project', ar: 'مشروع', en: 'Project', Icon: FolderKanban },
                ] as const
              ).map(({ id, ar, en, Icon }) => {
                const selected = focusKind === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setFocusKind(id);
                      const list = isEn ? SUBJECT_SUGGESTIONS_EN[id] : SUBJECT_SUGGESTIONS_AR[id];
                      const prevDefaults = [
                        ...SUBJECT_SUGGESTIONS_AR.work,
                        ...SUBJECT_SUGGESTIONS_AR.study,
                        ...SUBJECT_SUGGESTIONS_AR.project,
                        ...SUBJECT_SUGGESTIONS_EN.work,
                        ...SUBJECT_SUGGESTIONS_EN.study,
                        ...SUBJECT_SUGGESTIONS_EN.project,
                      ];
                      if (!subject.trim() || prevDefaults.includes(subject)) {
                        setSubject(list[0]);
                      }
                    }}
                    className={`min-h-[38px] px-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#141414] border-zinc-200 dark:border-[#262626] text-zinc-700 dark:text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{isEn ? en : ar}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject Input */}
          <div className="space-y-2">
            <label
              htmlFor="pomodoro-subject"
              className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5"
            >
              {focusKind === 'work' ? (
                <Briefcase className="w-4 h-4" />
              ) : focusKind === 'project' ? (
                <FolderKanban className="w-4 h-4" />
              ) : (
                <BookOpen className="w-4 h-4" />
              )}
              <span>
                {focusKind === 'work'
                  ? isEn
                    ? 'What work task are you focusing on?'
                    : 'على أي مهمة شغل تعمل الآن؟'
                  : focusKind === 'project'
                  ? isEn
                    ? 'Which project are you building?'
                    : 'على أي مشروع تعمل الآن؟'
                  : isEn
                  ? 'What are you studying?'
                  : 'ما هي المادة أو الدرس؟'}
              </span>
            </label>
            <input
              id="pomodoro-subject"
              type="text"
              maxLength={60}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={defaultSubject}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
            />
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSubject(tag)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    subject === tag
                      ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-white dark:bg-[#161616] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-[#262626] hover:border-zinc-500'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Focus Duration Picker */}
          <div className="space-y-2.5 pt-3 border-t border-zinc-200 dark:border-[#222222]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                {isEn ? 'Focus Duration (Min 30m)' : 'مدة التركيز (الأقل نصف ساعة)'}
              </span>
              <span className="text-xs font-extrabold font-mono-num text-emerald-600 dark:text-emerald-400">
                +{currentReward} U ({ratePerMinute} / {isEn ? 'min' : 'د'})
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {FOCUS_PRESETS.map((mins) => {
                const selected = focusMinutes === mins;
                const reward = calculatePomodoroReward(mins);
                return (
                  <button
                    key={mins}
                    type="button"
                    disabled={status === 'running' && mode === 'focus'}
                    onClick={() => handleChangeFocusMinutes(mins)}
                    className={`p-2 rounded-xl border text-center transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      selected
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#141414] border-zinc-200 dark:border-[#262626] text-zinc-900 dark:text-zinc-100 hover:border-zinc-500'
                    }`}
                  >
                    <div className="text-xs font-extrabold">
                      {formatDurationLabel(mins, isEn)}
                    </div>
                    <div
                      className={`text-[10px] font-bold font-mono-num mt-0.5 ${
                        selected
                          ? 'text-emerald-300 dark:text-emerald-700'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      +{reward} U
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>{isEn ? 'Custom duration' : 'مدة مخصصة'}</span>
                <span className="font-mono-num font-bold text-zinc-900 dark:text-white">
                  {focusMinutes} {isEn ? 'min' : 'دقيقة'}
                </span>
              </div>
              <input
                type="range"
                min={MIN_FOCUS_MINUTES}
                max={MAX_FOCUS_MINUTES}
                step={5}
                disabled={status === 'running' && mode === 'focus'}
                value={focusMinutes}
                onChange={(e) => handleChangeFocusMinutes(Number(e.target.value))}
                className="w-full accent-zinc-950 dark:accent-white cursor-pointer disabled:opacity-50"
              />
            </div>
          </div>

          {/* Break Duration Picker */}
          <div className="space-y-2.5 pt-3 border-t border-zinc-200 dark:border-[#222222]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                {isEn ? 'Short Break (Min 20m)' : 'البريك الصغير (الأقل 20 دقيقة)'}
              </span>
              <span className="text-xs font-bold font-mono-num text-zinc-500 dark:text-zinc-400">
                {breakMinutes} {isEn ? 'min' : 'دقيقة'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {BREAK_PRESETS.map((mins) => {
                const selected = breakMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    disabled={status === 'running' && mode === 'break'}
                    onClick={() => handleChangeBreakMinutes(mins)}
                    className={`min-h-[38px] rounded-xl border text-xs font-bold font-mono-num transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      selected
                        ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-black dark:border-emerald-500'
                        : 'bg-white dark:bg-[#141414] border-zinc-200 dark:border-[#262626] text-zinc-800 dark:text-zinc-200 hover:border-emerald-500/60'
                    }`}
                  >
                    {mins} {isEn ? 'm' : 'د'}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer select-none">
              <span className="text-xs text-zinc-600 dark:text-zinc-400">
                {isEn
                  ? 'Auto-start break when focus finishes'
                  : 'تشغيل البريك تلقائياً بعد انتهاء الجلسة'}
              </span>
              <input
                type="checkbox"
                checked={autoStartBreak}
                onChange={(e) => setAutoStartBreak(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 cursor-pointer"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Recent Focus History */}
      <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-zinc-950 dark:text-white">
            {isEn ? 'Recent Work & Study Sessions' : 'سجل جلسات العمل والمذاكرة الأخيرة'}
          </h3>
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {history.length} {isEn ? 'recorded' : 'جلسة'}
          </span>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400 py-4 text-center">
            {isEn
              ? 'No completed sessions yet. Finish your first 30-minute work or study session to earn +25 U!'
              : 'لم تُكمل أي جلسة بعد. ابدأ أول نصف ساعة عمل أو مذاكرة واحصل على +25 بوينت!'}
          </p>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-[#202020]">
            {history.slice(0, 12).map((item) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                    {item.subject}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {formatDurationLabel(item.durationMinutes, isEn)} •{' '}
                    {formatTimestampLocalized(item.completedAt, lang)}
                  </p>
                </div>
                <span className="text-xs font-extrabold font-mono-num text-emerald-600 dark:text-emerald-400 shrink-0 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                  +{formatU(item.reward)} U
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
