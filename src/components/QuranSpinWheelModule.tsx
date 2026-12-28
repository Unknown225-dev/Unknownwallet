import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Flame,
  Image as ImageIcon,
  List,
  RotateCw,
  Search,
  Sparkles,
  Target,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  acceptTargetSurah,
  buildWheelSegments,
  filterSurahsPool,
  getInProgressCount,
  getMemorizedCount,
  getRangeBounds,
  getSurahByNumber,
  getSurahStatus,
  loadQuranWheelState,
  markSurahMemorized,
  playWheelTickSound,
  QURAN_INDEX_IMAGE_PATH,
  QURAN_INDEX_SURAHS,
  QURAN_MEMORIZED_BONUS_U,
  QuranIndexSurah,
  QuranRangePreset,
  QuranRevelationFilter,
  QuranWheelState,
  saveQuranWheelState,
  SurahMemorizationStatus,
  triggerHaptic,
} from '../quranIndex';
import { AppLanguage } from '../types';
import { UOLLAR_EXCHANGE_RATE } from '../storage';

export interface QuranSpinWheelModuleProps {
  userId: string;
  lang?: AppLanguage;
  defaultSoundEnabled?: boolean;
  onAwardMemorizedBonus?: (surah: QuranIndexSurah, bonusU: number) => void;
  onNotify?: (message: string, tone: 'positive' | 'negative' | 'neutral') => void;
}

type ViewMode = 'wheel' | 'pool';

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.sin(rad),
    y: cy - r * Math.cos(rad),
  };
}

function describeSlicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const span = endAngle - startAngle;
  if (span >= 359.99) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  }
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = span > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

function getStatusLabel(status: SurahMemorizationStatus, isEn: boolean): string {
  switch (status) {
    case 'memorized':
      return isEn ? 'Memorized' : 'محفوظة';
    case 'in_progress':
      return isEn ? 'In Progress' : 'قيد الحفظ';
    default:
      return isEn ? 'Unstarted' : 'غير مبدوءة';
  }
}

export function QuranSpinWheelModule({
  userId,
  lang = 'ar',
  defaultSoundEnabled = true,
  onAwardMemorizedBonus,
  onNotify,
}: QuranSpinWheelModuleProps) {
  const isEn = lang === 'en';
  const cacheKey = userId || 'local';

  const [state, setState] = useState<QuranWheelState>(() =>
    loadQuranWheelState(cacheKey, defaultSoundEnabled)
  );
  const [hydratedKey, setHydratedKey] = useState<string>(cacheKey);
  const prevKeyRef = useRef<string>(cacheKey);

  // Filters / scope before spinning
  const [viewMode, setViewMode] = useState<ViewMode>('wheel');
  const [rangePreset, setRangePreset] = useState<QuranRangePreset>('all');
  const [customStart, setCustomStart] = useState<number>(1);
  const [customEnd, setCustomEnd] = useState<number>(58);
  const [excludeMemorized, setExcludeMemorized] = useState<boolean>(true);
  const [revelationFilter, setRevelationFilter] = useState<QuranRevelationFilter>('all');
  const [poolSearch, setPoolSearch] = useState<string>('');

  // Spin mechanics
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [resultSurah, setResultSurah] = useState<QuranIndexSurah | null>(null);
  const [activeSegmentLabel, setActiveSegmentLabel] = useState<string | null>(null);

  // In-app confirmation & preview modals
  const [confirmMemorizeSurah, setConfirmMemorizeSurah] = useState<QuranIndexSurah | null>(null);
  const [showIndexModal, setShowIndexModal] = useState<boolean>(false);

  const spinTimerRef = useRef<number | null>(null);
  const tickTimersRef = useRef<number[]>([]);

  const clearSpinTimers = () => {
    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }
    for (const id of tickTimersRef.current) {
      window.clearTimeout(id);
    }
    tickTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearSpinTimers();
  }, []);

  // Reload per-user storage cleanly when switching accounts
  useEffect(() => {
    if (prevKeyRef.current !== cacheKey) {
      prevKeyRef.current = cacheKey;
      clearSpinTimers();
      setIsSpinning(false);
      setResultSurah(null);
      setConfirmMemorizeSurah(null);
      setState(loadQuranWheelState(cacheKey, defaultSoundEnabled));
      setHydratedKey(cacheKey);
    }
  }, [cacheKey, defaultSoundEnabled]);

  // Persist locally (pending_sync queue stays ready for later cloud sync)
  useEffect(() => {
    if (hydratedKey !== cacheKey) return;
    saveQuranWheelState(cacheKey, state);
  }, [cacheKey, hydratedKey, state]);

  const filteredPool = useMemo(
    () =>
      filterSurahsPool(state.progressBySurah, {
        preset: rangePreset,
        customStart,
        customEnd,
        excludeMemorized,
        revelationFilter,
      }),
    [state.progressBySurah, rangePreset, customStart, customEnd, excludeMemorized, revelationFilter]
  );

  const searchedPool = useMemo(() => {
    const q = poolSearch.trim();
    if (!q) return filteredPool;
    return filteredPool.filter(
      (s) =>
        s.arabicName.includes(q) ||
        String(s.number).includes(q) ||
        String(s.startPage).includes(q) ||
        s.revelationType.includes(q)
    );
  }, [filteredPool, poolSearch]);

  const segments = useMemo(() => buildWheelSegments(filteredPool, 12), [filteredPool]);

  const memorizedCount = useMemo(
    () => getMemorizedCount(state.progressBySurah),
    [state.progressBySurah]
  );
  const inProgressCount = useMemo(
    () => getInProgressCount(state.progressBySurah),
    [state.progressBySurah]
  );
  const assignedSurah = useMemo(
    () => (state.assignedTarget ? getSurahByNumber(state.assignedTarget.surahNumber) ?? null : null),
    [state.assignedTarget]
  );
  const pendingCount = state.pendingSyncQueue.length;
  const activeBounds = getRangeBounds(rangePreset, customStart, customEnd);
  const bonusUollar = QURAN_MEMORIZED_BONUS_U / UOLLAR_EXCHANGE_RATE;

  const scheduleTickEffects = (durationMs: number) => {
    // Decelerating click schedule matching the cubic-bezier wheel slow-down
    const steps = 16;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const easedMs = Math.round(durationMs * (1 - Math.pow(1 - t, 2.35)));
      const id = window.setTimeout(() => {
        playWheelTickSound(state.soundEnabled, false);
        triggerHaptic(state.hapticEnabled, 6);
      }, easedMs);
      tickTimersRef.current.push(id);
    }
  };

  const handleSpin = () => {
    if (isSpinning) return;
    if (filteredPool.length === 0) {
      onNotify?.(
        isEn
          ? 'No surahs match the current filter. Adjust your scope or uncheck Exclude memorized.'
          : 'لا توجد سور مطابقة للنطاق الحالي. غيّر النطاق أو أوقف استبعاد السور المحفوظة.',
        'neutral'
      );
      return;
    }

    clearSpinTimers();
    setResultSurah(null);
    setActiveSegmentLabel(null);
    setIsSpinning(true);

    // Pick exact surah uniformly from filtered pool, then resolve its visual wheel segment
    const chosenIndex = Math.floor(Math.random() * filteredPool.length);
    const chosenSurah = filteredPool[chosenIndex];
    const targetSeg =
      segments.find((seg) => seg.surahs.some((s) => s.number === chosenSurah.number)) ||
      segments[0];

    const sliceWidth = targetSeg ? targetSeg.endAngle - targetSeg.startAngle : 360;
    const jitter = sliceWidth > 8 ? (Math.random() - 0.5) * (sliceWidth * 0.48) : 0;
    const targetSliceCenter = targetSeg
      ? (targetSeg.startAngle + targetSeg.endAngle) / 2 + jitter
      : 0;

    // 0° is at 12 o'clock directly under the red pointer
    const targetMod = (360 - ((targetSliceCenter % 360) + 360) % 360) % 360;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const forwardDelta = (targetMod - currentMod + 360) % 360;
    const extraTurns = (5 + Math.floor(Math.random() * 2)) * 360;
    const nextRotation = rotationDeg + extraTurns + forwardDelta;

    const durationMs = viewMode === 'wheel' ? 4000 : 850;
    setRotationDeg(nextRotation);
    scheduleTickEffects(durationMs);

    spinTimerRef.current = window.setTimeout(() => {
      spinTimerRef.current = null;
      setIsSpinning(false);
      setActiveSegmentLabel(targetSeg?.label ?? null);
      setResultSurah(chosenSurah);
      setState((prev) => ({
        ...prev,
        spinCount: prev.spinCount + 1,
        lastUpdated: new Date().toISOString(),
      }));
      playWheelTickSound(state.soundEnabled, true);
      triggerHaptic(state.hapticEnabled, [22, 40, 22]);
    }, durationMs + 40);
  };

  const handleAcceptTarget = (surah: QuranIndexSurah) => {
    const next = acceptTargetSurah(state, surah);
    setState(next);
    triggerHaptic(state.hapticEnabled, 18);
    onNotify?.(
      isEn
        ? `Surah ${surah.arabicName} (#${surah.number}) saved as today's target.`
        : `تم اعتماد سورة ${surah.arabicName} (${surah.number}) كهدف الحفظ لليوم.`,
      'positive'
    );
  };

  const handleRequestMemorized = (surah: QuranIndexSurah) => {
    setConfirmMemorizeSurah(surah);
  };

  const handleConfirmMemorized = () => {
    if (!confirmMemorizeSurah) return;
    const target = confirmMemorizeSurah;
    const { nextState, bonusAwardedU } = markSurahMemorized(state, target);
    setState(nextState);
    setConfirmMemorizeSurah(null);

    if (bonusAwardedU > 0) {
      onAwardMemorizedBonus?.(target, bonusAwardedU);
      playWheelTickSound(state.soundEnabled, true);
      triggerHaptic(state.hapticEnabled, [30, 50, 30]);
      onNotify?.(
        isEn
          ? `Memorized ${target.arabicName}! +${bonusAwardedU} U bonus awarded.`
          : `ما شاء الله! تم حفظ سورة ${target.arabicName} واستحقاق +${bonusAwardedU} U (${bonusUollar} uollar).`,
        'positive'
      );
    } else {
      triggerHaptic(state.hapticEnabled, 16);
      onNotify?.(
        isEn
          ? `Surah ${target.arabicName} marked memorized locally.`
          : `تم تسجيل سورة ${target.arabicName} كمحفوظة محلياً.`,
        'neutral'
      );
    }

    if (resultSurah?.number === target.number && excludeMemorized) {
      setResultSurah(null);
    }
  };

  const toggleSound = () => {
    setState((prev) => ({
      ...prev,
      soundEnabled: !prev.soundEnabled,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const toggleHaptic = () => {
    setState((prev) => ({
      ...prev,
      hapticEnabled: !prev.hapticEnabled,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const totalProgressPct = Math.round((memorizedCount / QURAN_INDEX_SURAHS.length) * 100);

  return (
    <section
      dir={isEn ? 'ltr' : 'rtl'}
      aria-label={isEn ? 'Quran Memorization Spin Wheel' : 'عجلة حفظ القرآن'}
      className="bg-black text-white border border-zinc-800 rounded-3xl p-4 sm:p-6 space-y-5"
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#16A34A] shrink-0" />
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {isEn ? 'Quran Memorization Wheel' : 'عجلة حفظ القرآن الكريم'}
            </h2>
          </div>
          <p className="text-xs text-zinc-400">
            {isEn
              ? 'Mushaf index (1–58: Al-Fatihah to Al-Mujadilah) · Local sync queue'
              : 'فهرس المصحف (١–٥٨: الفاتحة إلى المجادلة) · حفظ محلي جاهز للمزامنة'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowIndexModal(true)}
            className="min-h-[40px] px-3 rounded-xl border border-zinc-800 hover:border-white text-xs font-bold text-zinc-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            aria-label={isEn ? 'View index image' : 'معاينة صورة الفهرس'}
          >
            <ImageIcon className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{isEn ? 'Index Image' : 'الفهرس'}</span>
          </button>
          <button
            type="button"
            onClick={toggleSound}
            className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              state.soundEnabled
                ? 'border-white bg-white text-black'
                : 'border-zinc-800 text-zinc-500 hover:text-white'
            }`}
            aria-label={isEn ? 'Toggle wheel sound' : 'تشغيل/إيقاف الصوت'}
            aria-pressed={state.soundEnabled}
          >
            {state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleHaptic}
            className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              state.hapticEnabled
                ? 'border-white bg-white text-black'
                : 'border-zinc-800 text-zinc-500 hover:text-white'
            }`}
            aria-label={isEn ? 'Toggle haptic feedback' : 'تشغيل/إيقاف الاهتزاز'}
            aria-pressed={state.hapticEnabled}
          >
            <Vibrate className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unboxed Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 pb-3 border-t border-b border-zinc-800">
        <div>
          <p className="text-[11px] text-zinc-400">{isEn ? 'Memorized' : 'المحفوظ'}</p>
          <p dir="ltr" className="font-mono-num tabular-nums text-lg font-bold text-white mt-0.5">
            {memorizedCount} / 58
            <span className="text-xs font-normal text-zinc-500 ms-1.5">{totalProgressPct}%</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-400">{isEn ? 'Points Earned' : 'النقاط المكتسبة'}</p>
          <p dir="ltr" className="font-mono-num tabular-nums text-lg font-bold text-white mt-0.5">
            {state.totalBonusEarnedU.toLocaleString('en-US')}
            <span className="text-[11px] font-normal text-zinc-500 ms-1">
              / {(QURAN_INDEX_SURAHS.length * QURAN_MEMORIZED_BONUS_U).toLocaleString('en-US')} U
            </span>
          </p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-400">{isEn ? 'Streak' : 'السلسلة اليومية'}</p>
          <p dir="ltr" className="font-mono-num tabular-nums text-lg font-bold text-[#F97316] mt-0.5 inline-flex items-center gap-1">
            <Flame className="w-4 h-4 text-[#F97316] shrink-0" />
            <span>{state.memorizedStreak}</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-400">{isEn ? 'Sync Queue' : 'حالة المزامنة'}</p>
          <p dir="ltr" className="font-mono-num tabular-nums text-xs sm:text-sm font-bold text-zinc-300 mt-1.5">
            {pendingCount} pending_sync
            {inProgressCount > 0 ? ` · ${inProgressCount} ${isEn ? 'active' : 'جارية'}` : ''}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden" aria-hidden="true">
        <div
          className="h-full bg-[#F97316] transition-all duration-500"
          style={{ width: `${totalProgressPct}%` }}
        />
      </div>

      {/* Today's Assigned Target Card (Crisp White — the ONLY place bonus is claimed) */}
      {assignedSurah && (
        <div className="bg-white text-black rounded-2xl p-4 sm:p-5 space-y-3 border border-zinc-200">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-red-600">
                <Target className="w-4 h-4 shrink-0" />
                <span>{isEn ? "Today's Assigned Target" : 'هدف الحفظ المعتمد لليوم'}</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-black">
                {isEn ? `Surah ${assignedSurah.arabicName}` : `سورة ${assignedSurah.arabicName}`}
              </h3>
              <p className="text-xs text-zinc-600 font-mono-num tabular-nums">
                {isEn ? `No. ${assignedSurah.number}` : `رقم ${assignedSurah.number}`}
                <span className="mx-2 text-zinc-300" aria-hidden="true">·</span>
                {isEn ? `Page ${assignedSurah.startPage}` : `صفحة ${assignedSurah.startPage}`}
                <span className="mx-2 text-zinc-300" aria-hidden="true">·</span>
                <span className="font-sans font-bold text-black">{assignedSurah.revelationType}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleRequestMemorized(assignedSurah)}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap w-full sm:w-auto"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>
                {state.progressBySurah[assignedSurah.number]?.bonusAwarded
                  ? isEn
                    ? 'Mark Memorized'
                    : 'تأكيد الحفظ'
                  : isEn
                  ? `Mark Memorized (+${QURAN_MEMORIZED_BONUS_U} U)`
                  : `تم الحفظ (+${QURAN_MEMORIZED_BONUS_U} U)`}
              </span>
            </button>
          </div>
          <p className="text-[11px] text-zinc-500">
            {isEn
              ? `Earn +${QURAN_MEMORIZED_BONUS_U} points (${bonusUollar} uollar) once for every memorized surah until all 58 surahs are completed.`
              : `تكسب +${QURAN_MEMORIZED_BONUS_U} بوينت (${bonusUollar} uollar) مرة واحدة عن كل سورة تحفظها لغاية ما تخلص الـ 58 سورة.`}
          </p>
        </div>
      )}

      {/* Scope & Filters */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-white">
            {isEn ? 'Selection Scope' : 'نطاق الاختيار قبل التدوير'}
          </span>
          <span className="text-xs text-zinc-400 font-mono-num tabular-nums">
            {isEn
              ? `${filteredPool.length} surahs ready (${activeBounds.start}–${activeBounds.end})`
              : `${filteredPool.length} سورة جاهزة (${activeBounds.start}–${activeBounds.end})`}
          </span>
        </div>

        {/* Range Presets */}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
          {(
            [
              { id: 'all', label: isEn ? 'All 1–58' : 'الكل 1–58' },
              { id: '1-10', label: '1–10' },
              { id: '11-29', label: '11–29' },
              { id: '30-58', label: '30–58' },
              { id: 'custom', label: isEn ? 'Custom' : 'مخصص' },
            ] as const
          ).map((preset) => {
            const active = rangePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setRangePreset(preset.id);
                  setResultSurah(null);
                }}
                className={`min-h-[40px] px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-black'
                    : 'bg-black text-zinc-300 border border-zinc-800 hover:border-zinc-500'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {rangePreset === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{isEn ? 'From Surah' : 'من سورة رقم'}</span>
              <input
                type="number"
                min={1}
                max={58}
                dir="ltr"
                value={customStart}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(58, Number(e.target.value) || 1));
                  setCustomStart(val);
                  setResultSurah(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-zinc-700 text-white font-mono-num font-bold text-left"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{isEn ? 'To Surah' : 'إلى سورة رقم'}</span>
              <input
                type="number"
                min={1}
                max={58}
                dir="ltr"
                value={customEnd}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(58, Number(e.target.value) || 58));
                  setCustomEnd(val);
                  setResultSurah(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-zinc-700 text-white font-mono-num font-bold text-left"
              />
            </label>
          </div>
        )}

        {/* Makki / Madani + Exclude Memorized */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black border border-zinc-800">
            {(
              [
                { id: 'all', label: isEn ? 'All' : 'الكل' },
                { id: 'مكية', label: 'مكية' },
                { id: 'مدنية', label: 'مدنية' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setRevelationFilter(opt.id);
                  setResultSurah(null);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  revelationFilter === opt.id ? 'bg-[#16A34A] text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-zinc-200 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={excludeMemorized}
              onChange={(e) => {
                setExcludeMemorized(e.target.checked);
                setResultSurah(null);
              }}
              className="w-4 h-4 accent-[#16A34A] rounded cursor-pointer"
            />
            <span>{isEn ? 'Exclude memorized' : 'استبعاد السور المحفوظة'}</span>
          </label>
        </div>
      </div>

      {/* Mode Switcher: Wheel Mode vs Pool Picker + Spin */}
      <div
        role="tablist"
        aria-label={isEn ? 'Picker display mode' : 'طريقة العرض'}
        className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-zinc-950 border border-zinc-800"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'wheel'}
          onClick={() => setViewMode('wheel')}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            viewMode === 'wheel' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Wheel Mode' : 'وضع العجلة'}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'pool'}
          onClick={() => setViewMode('pool')}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            viewMode === 'pool' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <List className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Pool Picker + Spin' : 'قائمة الاختيار + سحب'}</span>
        </button>
      </div>

      {/* WHEEL MODE */}
      {viewMode === 'wheel' && (
        <div className="space-y-5 flex flex-col items-center">
          {filteredPool.length === 0 ? (
            <div className="w-full py-12 px-4 text-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-950 space-y-2">
              <p className="text-sm font-bold text-white">
                {isEn ? 'No surahs left in this scope' : 'لا توجد سور متبقية في هذا النطاق'}
              </p>
              <p className="text-xs text-zinc-400">
                {isEn
                  ? 'Try expanding the range or turning off "Exclude memorized".'
                  : 'جرّب توسيع النطاق أو إلغاء تفعيل «استبعاد السور المحفوظة».'}
              </p>
            </div>
          ) : (
            <>
              <div className="relative w-full max-w-[320px] aspect-square flex items-center justify-center pt-4">
                {/* Clear Red Pointer at 12 o'clock */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[13px] border-l-transparent border-r-[13px] border-r-transparent border-t-[26px] border-t-[#16A34A] drop-shadow-md"
                />

                {/* Outer Rim */}
                <div className="relative w-full h-full rounded-full p-2 bg-zinc-900 border-2 border-white shadow-2xl">
                  <svg
                    viewBox="0 0 300 300"
                    className="w-full h-full rounded-full"
                    style={{
                      transform: `rotate(${rotationDeg}deg)`,
                      transition: isSpinning
                        ? 'transform 4s cubic-bezier(0.12, 0.82, 0.14, 1)'
                        : 'none',
                    }}
                    aria-label={isEn ? 'Quran surah spin wheel' : 'عجلة سور القرآن'}
                  >
                    {segments.map((seg) => {
                      const midAngle = (seg.startAngle + seg.endAngle) / 2;
                      const labelPos = polarToCartesian(150, 150, 102, midAngle);
                      const rot = midAngle;
                      return (
                        <g key={seg.id}>
                          <path
                            d={describeSlicePath(150, 150, 148, seg.startAngle, seg.endAngle)}
                            fill={seg.fill}
                            stroke="#09090B"
                            strokeWidth="2"
                          />
                          <text
                            x={labelPos.x}
                            y={labelPos.y}
                            fill={seg.textColor}
                            fontSize={segments.length > 8 ? '12' : '14'}
                            fontWeight="800"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${rot}, ${labelPos.x}, ${labelPos.y})`}
                            style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
                          >
                            {seg.label}
                          </text>
                        </g>
                      );
                    })}
                    <circle cx="150" cy="150" r="38" fill="#000000" stroke="#FFFFFF" strokeWidth="3" />
                  </svg>

                  {/* Center Hub Button */}
                  <button
                    type="button"
                    onClick={handleSpin}
                    disabled={isSpinning}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[72px] h-[72px] rounded-full bg-black text-white border-2 border-white hover:bg-[#16A34A] disabled:opacity-80 transition-colors flex flex-col items-center justify-center cursor-pointer z-10"
                  >
                    <span className="text-xs font-extrabold leading-tight">
                      {isSpinning ? '...' : isEn ? 'SPIN' : 'دَوِّر'}
                    </span>
                    <span className="text-[10px] font-mono-num text-zinc-300 mt-0.5">
                      {filteredPool.length}
                    </span>
                  </button>
                </div>
              </div>

              {filteredPool.length > 12 && (
                <p className="text-[11px] text-zinc-400 text-center">
                  {isEn
                    ? 'Grouped into clean numbered segments for mobile readability — each spin resolves to one exact surah.'
                    : 'تم تجميع السور في شرائح مرقّمة واضحة للهاتف، وعند التوقف يُختار اسم سورة محددة بدقة.'}
                </p>
              )}
            </>
          )}

          {/* Spin + Re-spin Controls */}
          <div className="grid grid-cols-2 gap-2.5 w-full max-w-sm">
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning || filteredPool.length === 0}
              className="min-h-[48px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-40 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{isSpinning ? (isEn ? 'Spinning...' : 'جارٍ السحب...') : isEn ? 'Spin' : 'تدوير العجلة'}</span>
            </button>
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning || filteredPool.length === 0}
              className="min-h-[48px] px-4 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-white disabled:opacity-40 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCw className={`w-4 h-4 shrink-0 ${isSpinning ? 'animate-spin' : ''}`} />
              <span>{isEn ? 'Re-spin' : 'إعادة التدوير'}</span>
            </button>
          </div>
        </div>
      )}

      {/* POOL PICKER + SPIN MODE */}
      {viewMode === 'pool' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="text"
                value={poolSearch}
                onChange={(e) => setPoolSearch(e.target.value)}
                placeholder={
                  isEn ? 'Search surah name, number, or page...' : 'ابحث باسم السورة أو رقمها أو الصفحة...'
                }
                className="w-full min-h-[44px] ps-10 pe-3.5 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-white focus:outline-none text-sm text-white placeholder:text-zinc-500"
              />
            </div>
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning || filteredPool.length === 0}
              className="min-h-[44px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-40 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCw className={`w-4 h-4 shrink-0 ${isSpinning ? 'animate-spin' : ''}`} />
              <span>
                {isSpinning
                  ? isEn
                    ? 'Picking...'
                    : 'جارٍ السحب...'
                  : isEn
                  ? 'Random Spin'
                  : 'سحب عشوائي'}
              </span>
            </button>
          </div>

          {searchedPool.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-950 text-xs text-zinc-400">
              {isEn ? 'No matching surahs.' : 'لا توجد سور مطابقة للبحث أو النطاق.'}
            </div>
          ) : (
            <div className="max-h-[340px] overflow-y-auto divide-y divide-zinc-800 border border-zinc-800 rounded-2xl bg-zinc-950">
              {searchedPool.map((surah) => {
                const st = getSurahStatus(state, surah.number);
                const isTarget = state.assignedTarget?.surahNumber === surah.number;
                return (
                  <button
                    key={surah.number}
                    type="button"
                    onClick={() => setResultSurah(surah)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-900 transition-colors text-start cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num tabular-nums text-xs font-bold text-zinc-400 w-7 shrink-0">
                        {surah.number}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {surah.arabicName}
                          {isTarget && (
                            <span className="ms-2 text-[11px] font-bold text-red-500">
                              {isEn ? '· Target' : '· هدف اليوم'}
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-zinc-400 font-mono-num">
                          {isEn ? `Page ${surah.startPage}` : `صفحة ${surah.startPage}`}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-sans">{surah.revelationType}</span>
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold shrink-0 ${
                        st === 'memorized'
                          ? 'text-white'
                          : st === 'in_progress'
                          ? 'text-red-500'
                          : 'text-zinc-500'
                      }`}
                    >
                      {getStatusLabel(st, isEn)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* RESULT CARD (when wheel stops or user selects a surah) */}
      {resultSurah && (
        <div
          role="region"
          aria-live="polite"
          className="bg-white text-black rounded-2xl p-5 sm:p-6 space-y-4 border-2 border-red-600 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-red-600">
                {activeSegmentLabel
                  ? isEn
                    ? `Selected from slice ${activeSegmentLabel}`
                    : `النتيجة من الشريحة ${activeSegmentLabel}`
                  : isEn
                  ? 'Selected Surah'
                  : 'السورة المختارة'}
              </p>
              <h3 className="text-2xl sm:text-3xl font-bold text-black">
                {isEn ? `Surah ${resultSurah.arabicName}` : `سورة ${resultSurah.arabicName}`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setResultSurah(null)}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-black flex items-center justify-center cursor-pointer"
              aria-label={isEn ? 'Close result' : 'إغلاق النتيجة'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 py-3 border-t border-b border-zinc-200 text-center">
            <div>
              <p className="text-[11px] text-zinc-500">{isEn ? 'Number' : 'رقم السورة'}</p>
              <p dir="ltr" className="font-mono-num text-lg font-bold text-black">
                {resultSurah.number}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">{isEn ? 'Start Page' : 'بداية الصفحة'}</p>
              <p dir="ltr" className="font-mono-num text-lg font-bold text-black">
                {resultSurah.startPage}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">{isEn ? 'Type' : 'النوع'}</p>
              <p className="text-base font-bold text-[#16A34A]">
                {resultSurah.revelationType}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleAcceptTarget(resultSurah)}
              className="min-h-[46px] px-4 rounded-xl bg-black hover:bg-zinc-900 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Target className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Accept Target' : 'اعتماد كهدف اليوم'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleRequestMemorized(resultSurah)}
              className="min-h-[46px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>
                {!state.progressBySurah[resultSurah.number]?.bonusAwarded
                  ? isEn
                    ? `Mark Memorized (+${QURAN_MEMORIZED_BONUS_U} U)`
                    : `تم الحفظ (+${QURAN_MEMORIZED_BONUS_U} U)`
                  : isEn
                  ? 'Already Memorized'
                  : 'تم حفظها مسبقاً'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSpin}
              className="min-h-[46px] px-4 rounded-xl bg-white border border-zinc-300 hover:border-black text-black text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCw className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Skip / Spin Again' : 'تخطي / تدوير مرة أخرى'}</span>
            </button>
          </div>

          {!state.progressBySurah[resultSurah.number]?.bonusAwarded && (
            <p className="text-[11px] text-zinc-500">
              {isEn
                ? `Mark this surah as memorized whenever you finish it to earn +${QURAN_MEMORIZED_BONUS_U} points (once per surah, until all 58 are done).`
                : `اضغط «تم الحفظ» عند الانتهاء من حفظ السورة لتكسب +${QURAN_MEMORIZED_BONUS_U} بوينت (مرة واحدة لكل سورة لغاية ما تخلص كل السور).`}
            </p>
          )}
        </div>
      )}

      {/* CONFIRM MEMORIZATION MODAL (Anti-cheat / Anti-accidental tap) */}
      {confirmMemorizeSurah && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-quran-mem-title"
        >
          <div className="w-full sm:max-w-md bg-white text-black rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xl border border-zinc-200">
            <div className="w-10 h-1.5 bg-zinc-300 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between gap-3">
              <h3 id="confirm-quran-mem-title" className="text-lg font-bold text-black">
                {isEn ? 'Confirm Memorization' : 'تأكيد إتمام الحفظ'}
              </h3>
              <button
                type="button"
                onClick={() => setConfirmMemorizeSurah(null)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-zinc-100 text-black flex items-center justify-center cursor-pointer"
                aria-label={isEn ? 'Close' : 'إغلاق'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-zinc-700 leading-relaxed">
              {isEn
                ? `Have you finished memorizing Surah ${confirmMemorizeSurah.arabicName} (page ${confirmMemorizeSurah.startPage})?`
                : `هل أتممت حفظ سورة ${confirmMemorizeSurah.arabicName} (صفحة ${confirmMemorizeSurah.startPage})؟`}
            </p>

            {!state.progressBySurah[confirmMemorizeSurah.number]?.bonusAwarded ? (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                {isEn
                  ? `Confirming marks this surah memorized locally (pending_sync) and adds +${QURAN_MEMORIZED_BONUS_U} points (${bonusUollar} uollar) to your balance (once per surah).`
                  : `سيتم تسجيل السورة كمحفوظة محلياً (pending_sync) وإضافة +${QURAN_MEMORIZED_BONUS_U} بوينت (${bonusUollar} uollar) لرصيدك (مرة واحدة لكل سورة).`}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-600">
                {isEn
                  ? 'You already claimed the +100 points bonus for this surah.'
                  : 'سبق أن حصلت على مكافأة الـ 100 بوينت لهذه السورة.'}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmMemorizeSurah(null)}
                className="min-h-[46px] rounded-xl border border-zinc-300 text-black text-sm font-bold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={handleConfirmMemorized}
                className="min-h-[46px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
              >
                {isEn ? 'Yes, Confirm' : 'نعم، تم الحفظ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MUSHAF INDEX IMAGE VIEWER MODAL */}
      {showIndexModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quran-index-modal-title"
          onClick={() => setShowIndexModal(false)}
        >
          <div
            className="w-full max-w-lg bg-white text-black rounded-2xl overflow-hidden shadow-2xl border border-zinc-200 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-zinc-200">
              <h3 id="quran-index-modal-title" className="text-sm font-bold text-black">
                {isEn ? 'Mushaf Index (Surahs 1–58)' : 'فهرس المصحف (السور ١–٥٨)'}
              </h3>
              <button
                type="button"
                onClick={() => setShowIndexModal(false)}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-black flex items-center justify-center cursor-pointer"
                aria-label={isEn ? 'Close' : 'إغلاق'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-2 bg-zinc-100">
              <img
                src={QURAN_INDEX_IMAGE_PATH}
                alt={isEn ? 'Mushaf Index Surahs 1 to 58' : 'صورة فهرس سور القرآن من ١ إلى ٥٨'}
                className="w-full h-auto rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
