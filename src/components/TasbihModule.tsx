import { useState } from 'react';
import { TASBIH_REWARD, TASBIH_STEP } from '../storage';

interface TasbihModuleProps {
  tasbihTotal: number;
  onTapTasbih: () => void;
}

const DHIKR_OPTIONS = [
  'سبحان الله',
  'الحمد لله',
  'الله أكبر',
  'لا إله إلا الله',
  'أستغفر الله',
];

export function TasbihModule({ tasbihTotal, onTapTasbih }: TasbihModuleProps) {
  const [selectedDhikr, setSelectedDhikr] = useState(DHIKR_OPTIONS[0]);
  const [pulseKey, setPulseKey] = useState(0);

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
    <section className="bg-[#0e0e0e] border border-[#242424] rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-white">السبحة الرقمية</h2>
          <p className="text-xs text-zinc-400">
            كل {TASBIH_STEP} تسبيحات تمنحك تلقائياً{' '}
            <span className="font-mono-num text-white font-semibold">+{TASBIH_REWARD} U</span>{' '}
            إلى ما لا نهاية
          </p>
        </div>

        <div className="text-xs text-zinc-400 font-mono-num">
          المكسب الكلي: +{totalEarnedFromTasbih} U
        </div>
      </div>

      {/* Dhikr Selector Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {DHIKR_OPTIONS.map((dhikr) => (
          <button
            key={dhikr}
            type="button"
            onClick={() => setSelectedDhikr(dhikr)}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              selectedDhikr === dhikr
                ? 'bg-white text-black'
                : 'bg-[#171717] text-zinc-300 border border-[#262626] hover:border-zinc-500'
            }`}
          >
            {dhikr}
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
              stroke="#222222"
              strokeWidth="8"
            />
            <circle
              cx="90"
              cy="90"
              r={circleRadius}
              fill="none"
              stroke="#ffffff"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-150"
            />
          </svg>

          <button
            key={pulseKey}
            type="button"
            onClick={handleTap}
            className="absolute w-36 h-36 rounded-full bg-[#161616] hover:bg-[#1f1f1f] active:scale-[0.95] border border-[#363636] hover:border-white/70 transition-all flex flex-col items-center justify-center gap-1 shadow-xl cursor-pointer select-none"
            aria-label={`تسبيح: ${selectedDhikr}`}
          >
            <span className="text-xs text-zinc-400 font-semibold">{selectedDhikr}</span>
            <span className="font-mono-num text-3xl font-bold text-white leading-none">
              {currentStepProgress}/{TASBIH_STEP}
            </span>
            <span className="text-[11px] text-zinc-400 mt-1">اضغط للتسبيح</span>
          </button>
        </div>

        {/* Summary Stats */}
        <div className="w-full grid grid-cols-3 divide-x divide-x-reverse divide-[#222222] border border-[#222222] rounded-xl bg-[#121212] text-center">
          <div className="p-3">
            <p className="text-[11px] text-zinc-400">إجمالي التسبيح</p>
            <p className="font-mono-num text-base sm:text-lg font-bold text-white mt-0.5">
              {tasbihTotal}
            </p>
          </div>
          <div className="p-3">
            <p className="text-[11px] text-zinc-400">المتبقي للمكافأة</p>
            <p className="font-mono-num text-base sm:text-lg font-bold text-white mt-0.5">
              {remainingForNext}
            </p>
          </div>
          <div className="p-3">
            <p className="text-[11px] text-zinc-400">الجولات المكتملة</p>
            <p className="font-mono-num text-base sm:text-lg font-bold text-white mt-0.5">
              {completedRounds}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
