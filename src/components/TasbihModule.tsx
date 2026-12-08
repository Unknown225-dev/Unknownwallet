import { useState } from 'react';
import { TASBIH_REWARD, TASBIH_STEP } from '../storage';
import { AppLanguage } from '../types';

interface TasbihModuleProps {
  tasbihTotal: number;
  lang?: AppLanguage;
  onTapTasbih: () => void;
}

const DHIKR_OPTIONS: { ar: string; en: string }[] = [
  { ar: 'سبحان الله', en: 'SubhanAllah' },
  { ar: 'الحمد لله', en: 'Alhamdulillah' },
  { ar: 'الله أكبر', en: 'Allahu Akbar' },
  { ar: 'لا إله إلا الله', en: 'La ilaha illAllah' },
  { ar: 'أستغفر الله', en: 'Astaghfirullah' },
];

export function TasbihModule({ tasbihTotal, lang = 'ar', onTapTasbih }: TasbihModuleProps) {
  const isEn = lang === 'en';
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  const selectedDhikr = isEn
    ? DHIKR_OPTIONS[selectedIndex].en
    : DHIKR_OPTIONS[selectedIndex].ar;

  const currentStepProgress = tasbihTotal % TASBIH_STEP;
  const completedRounds = Math.floor(tasbihTotal / TASBIH_STEP);
  const totalEarnedFromTasbih = completedRounds * TASBIH_REWARD;
  const remainingForNext = TASBIH_STEP - currentStepProgress;

  const progressRatio = currentStepProgress / TASBIH_STEP;
  const circleRadius = 74;
  const circumference = 2 * Math.PI * circleRadius;
  const dashOffset = circumference * (1 - progressRatio);

  const handleTap = () => {
    setPulseKey((prev) => prev + 1);
    onTapTasbih();
  };

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-6 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
            {isEn ? 'Digital Tasbih' : 'السبحة الرقمية'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn ? (
              <>
                Every {TASBIH_STEP} taps automatically grants{' '}
                <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                  +{TASBIH_REWARD} U
                </span>{' '}
                endlessly
              </>
            ) : (
              <>
                كل {TASBIH_STEP} تسبيحات تمنحك تلقائياً{' '}
                <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                  +{TASBIH_REWARD} U
                </span>{' '}
                إلى ما لا نهاية
              </>
            )}
          </p>
        </div>

        <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
          {isEn
            ? `Total Earned: +${totalEarnedFromTasbih} U`
            : `المكسب الكلي: +${totalEarnedFromTasbih} U`}
        </div>
      </div>

      {/* Dhikr Selector Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {DHIKR_OPTIONS.map((dhikr, idx) => (
          <button
            key={dhikr.ar}
            type="button"
            onClick={() => setSelectedIndex(idx)}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              selectedIndex === idx
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'bg-white dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-[#262626] hover:border-zinc-500'
            }`}
          >
            {isEn ? dhikr.en : dhikr.ar}
          </button>
        ))}
      </div>

      {/* Interactive Counter Ring */}
      <div className="flex flex-col items-center justify-center py-4 gap-5">
        <div className="relative flex items-center justify-center">
          <svg
            className="w-48 h-48 -rotate-90 pointer-events-none"
            viewBox="0 0 180 180"
            aria-hidden="true"
          >
            <circle
              cx="90"
              cy="90"
              r={circleRadius}
              fill="none"
              className="stroke-zinc-200 dark:stroke-[#222222]"
              strokeWidth="8"
            />
            <circle
              cx="90"
              cy="90"
              r={circleRadius}
              fill="none"
              className="stroke-zinc-950 dark:stroke-white transition-all duration-150"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>

          <button
            key={pulseKey}
            type="button"
            onClick={handleTap}
            className="absolute w-36 h-36 rounded-full bg-white hover:bg-zinc-100 dark:bg-[#161616] dark:hover:bg-[#1f1f1f] active:scale-[0.95] border border-zinc-300 dark:border-[#363636] hover:border-zinc-950 dark:hover:border-white/70 transition-all flex flex-col items-center justify-center gap-1 shadow-xl cursor-pointer select-none"
            aria-label={isEn ? `Tasbih: ${selectedDhikr}` : `تسبيح: ${selectedDhikr}`}
          >
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-semibold">
              {selectedDhikr}
            </span>
            <span className="font-mono-num text-3xl font-bold text-zinc-950 dark:text-white leading-none">
              {currentStepProgress}/{TASBIH_STEP}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              {isEn ? 'Tap to count' : 'اضغط للتسبيح'}
            </span>
          </button>
        </div>

        {/* Summary Stats */}
        <div className="w-full grid grid-cols-3 divide-x rtl:divide-x-reverse divide-zinc-200 dark:divide-[#222222] border border-zinc-200 dark:border-[#222222] rounded-xl bg-white dark:bg-[#121212] text-center">
          <div className="p-3">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Total Taps' : 'إجمالي التسبيح'}
            </p>
            <p className="font-mono-num text-base sm:text-lg font-bold text-zinc-950 dark:text-white mt-0.5">
              {tasbihTotal}
            </p>
          </div>
          <div className="p-3">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Left for Reward' : 'المتبقي للمكافأة'}
            </p>
            <p className="font-mono-num text-base sm:text-lg font-bold text-zinc-950 dark:text-white mt-0.5">
              {remainingForNext}
            </p>
          </div>
          <div className="p-3">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Rounds Done' : 'الجولات المكتملة'}
            </p>
            <p className="font-mono-num text-base sm:text-lg font-bold text-zinc-950 dark:text-white mt-0.5">
              {completedRounds}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
