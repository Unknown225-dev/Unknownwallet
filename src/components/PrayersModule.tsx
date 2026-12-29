import React from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { getPrayerMetaLocalized } from '../i18n';
import { PRAYER_REWARD } from '../storage';
import { AppLanguage, PrayerKey, PrayersMap } from '../types';

interface PrayersModuleProps {
  prayers: PrayersMap;
  lastPrayerDate: string;
  prayerReward: number;
  tierMultiplier: number;
  lang?: AppLanguage;
  onCompletePrayer: (key: PrayerKey, label: string) => void;
  onResetPrayersForTest: () => void;
  reminderControlsSlot?: React.ReactNode;
}

export function PrayersModule({
  prayers,
  lastPrayerDate,
  prayerReward,
  tierMultiplier,
  lang = 'ar',
  onCompletePrayer,
  onResetPrayersForTest,
  reminderControlsSlot,
}: PrayersModuleProps) {
  const isEn = lang === 'en';
  const prayerMeta = getPrayerMetaLocalized(lang);
  const completedCount = prayerMeta.filter((p) => prayers[p.key]).length;

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Daily Prayers' : 'الصلوات اليومية'}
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
            {isEn
              ? `${completedCount} of 5 completed · +${prayerReward} U per prayer (base ${PRAYER_REWARD} U, doubles per tier) · Resets daily (${lastPrayerDate})`
              : `${completedCount} من 5 مكتملة · +${prayerReward} U لكل صلاة (تبدأ من ${PRAYER_REWARD} U وتتضاعف مع الشريط) · تتجدد يومياً (${lastPrayerDate})`}
          </p>
        </div>

        <button
          type="button"
          onClick={onResetPrayersForTest}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] hover:border-zinc-500 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isEn ? 'Reset Today' : 'إعادة تعيين اليوم'}</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-zinc-200 dark:bg-[#1c1c1c] rounded-full overflow-hidden">
        <div
          className="h-full bg-zinc-950 dark:bg-white transition-all duration-300"
          style={{ width: `${(completedCount / 5) * 100}%` }}
        />
      </div>

      {/* Prayers List */}
      <div className="divide-y divide-zinc-200 dark:divide-[#1f1f1f] border border-zinc-200 dark:border-[#222222] rounded-xl bg-white dark:bg-[#121212] overflow-hidden">
        {prayerMeta.map((prayer) => {
          const isDone = prayers[prayer.key];
          return (
            <div
              key={prayer.key}
              className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-[#171717] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 transition-colors ${
                    isDone
                      ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-zinc-100 text-zinc-500 border-zinc-300 dark:bg-[#1a1a1a] dark:text-zinc-500 dark:border-[#2c2c2c]'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  ) : (
                    <span className="font-mono-num text-xs">U</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white truncate">
                    {prayer.label}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {prayer.timeHint} · <span className="font-mono-num">+{prayerReward} U</span>
                  </p>
                </div>
              </div>

              {isDone ? (
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
                  {isEn ? `Completed (+${prayerReward} U)` : `تم الإتمام (+${prayerReward} U)`}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onCompletePrayer(prayer.key, prayer.label)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isEn ? 'Complete Task' : 'إتمام المهمة'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {reminderControlsSlot}
    </section>
  );
}
