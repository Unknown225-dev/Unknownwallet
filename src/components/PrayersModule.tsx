import { Check, RotateCcw } from 'lucide-react';
import { PRAYER_META, PRAYER_REWARD } from '../storage';
import { PrayerKey, PrayersMap } from '../types';

interface PrayersModuleProps {
  prayers: PrayersMap;
  lastPrayerDate: string;
  onCompletePrayer: (key: PrayerKey, label: string) => void;
  onResetPrayersForTest: () => void;
}

export function PrayersModule({
  prayers,
  lastPrayerDate,
  onCompletePrayer,
  onResetPrayersForTest,
}: PrayersModuleProps) {
  const completedCount = PRAYER_META.filter((p) => prayers[p.key]).length;

  return (
    <section className="bg-[#0e0e0e] border border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-white">الصلوات اليومية</h2>
          <p className="text-xs text-zinc-400">
            {completedCount} من 5 مكتملة · +{PRAYER_REWARD} U لكل صلاة · تتجدد تلقائياً كل يوم ({lastPrayerDate})
          </p>
        </div>

        <button
          type="button"
          onClick={onResetPrayersForTest}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#161616] border border-[#2a2a2a] hover:border-zinc-500 text-xs font-semibold text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>إعادة تعيين اليوم</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-[#1c1c1c] rounded-full overflow-hidden">
        <div
          className="h-full bg-white transition-all duration-300"
          style={{ width: `${(completedCount / 5) * 100}%` }}
        />
      </div>

      {/* Prayers List */}
      <div className="divide-y divide-[#1f1f1f] border border-[#222222] rounded-xl bg-[#121212] overflow-hidden">
        {PRAYER_META.map((prayer) => {
          const isDone = prayers[prayer.key];
          return (
            <div
              key={prayer.key}
              className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-[#171717] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 transition-colors ${
                    isDone
                      ? 'bg-white text-black border-white'
                      : 'bg-[#1a1a1a] text-zinc-500 border-[#2c2c2c]'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  ) : (
                    <span className="font-mono-num text-xs">U</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-white truncate">
                    {prayer.label}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {prayer.timeHint} · <span className="font-mono-num">+{PRAYER_REWARD} U</span>
                  </p>
                </div>
              </div>

              {isDone ? (
                <span className="text-xs font-bold text-emerald-400 whitespace-nowrap shrink-0">
                  تم الإتمام (+{PRAYER_REWARD} U)
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onCompletePrayer(prayer.key, prayer.label)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-black text-xs sm:text-sm font-bold hover:bg-zinc-200 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  إتمام المهمة
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
