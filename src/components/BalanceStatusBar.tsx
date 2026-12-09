import { getBalanceTierInfoLocalized, getBalanceTiersLocalized } from '../i18n';
import {
  getPrayerRewardForBalance,
  getTierMultiplierForBalance,
  PRAYER_REWARD,
} from '../storage';
import { AppLanguage } from '../types';

interface BalanceStatusBarProps {
  balance: number;
  isInfinite?: boolean;
  lang?: AppLanguage;
}

export function BalanceStatusBar({
  balance,
  isInfinite = false,
  lang = 'ar',
}: BalanceStatusBarProps) {
  const effectiveBalance = isInfinite ? 1000000 : balance;
  const info = getBalanceTierInfoLocalized(effectiveBalance, lang);
  const tiers = getBalanceTiersLocalized(lang);
  const multiplier = getTierMultiplierForBalance(effectiveBalance);
  const currentRate = getPrayerRewardForBalance(effectiveBalance);
  const isEn = lang === 'en';

  return (
    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-3 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <span className="text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Balance Tier:' : 'حالة الرصيد:'}
          </span>
          <strong className="text-zinc-950 dark:text-white font-bold">
            {isInfinite ? (isEn ? 'Admin · Infinite ∞' : 'الأدمن · رصيد لا نهائي ∞') : info.label}
          </strong>
          <span className="text-zinc-400 dark:text-zinc-600" aria-hidden="true">·</span>
          <span dir="ltr" className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
            {isInfinite ? '∞ U' : info.rangeText}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            dir="ltr"
            className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-zinc-200/80 dark:bg-[#1e1e1e] text-zinc-900 dark:text-zinc-100"
          >
            ×{multiplier} · {currentRate} U
          </span>
          <span className="font-mono-num text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            {info.progressPercent}%
          </span>
        </div>
      </div>

      {/* Progress Track */}
      <div className="w-full h-2 bg-zinc-200 dark:bg-[#1e1e1e] rounded-full overflow-hidden">
        <div
          className="h-full bg-zinc-950 dark:bg-white transition-all duration-300 rounded-full"
          style={{ width: `${Math.max(4, info.progressPercent)}%` }}
        />
      </div>

      {/* Tier Steps */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
        {tiers.map((tier, idx) => {
          const isCurrent = idx === info.activeIndex;
          const isPassed = idx < info.activeIndex;
          const stepMult = Math.pow(2, idx);
          const stepReward = PRAYER_REWARD * stepMult;
          return (
            <div
              key={tier.label}
              className={`text-[11px] leading-tight transition-colors ${
                isCurrent
                  ? 'text-zinc-950 dark:text-white font-bold'
                  : isPassed
                  ? 'text-zinc-700 dark:text-zinc-300'
                  : 'text-zinc-400 dark:text-zinc-500'
              }`}
            >
              <div className="truncate">{tier.label}</div>
              <div
                dir="ltr"
                className={`font-mono-num text-[10px] text-zinc-500 truncate ${
                  isEn ? 'text-left' : 'text-right'
                }`}
              >
                {tier.rangeText} · ×{stepMult} ({stepReward} U)
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
        {info.nextLabel ? (
          <p>
            {isEn
              ? `Remaining to reach "${info.nextLabel}" (doubles to ${currentRate * 2} U): `
              : `المتبقي للوصول إلى «${info.nextLabel}» (مضاعفة إلى ${currentRate * 2} U): `}
            <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
              {info.remainingToNext.toLocaleString('en-US')} U
            </span>
          </p>
        ) : (
          <p>
            {isEn
              ? `Max tier reached · Prayer & Task rate: ${currentRate} U (×${multiplier})`
              : `تم الوصول لأعلى شريط · معدل الصلاة والمهمة: ${currentRate} U (×${multiplier})`}
          </p>
        )}
      </div>
    </div>
  );
}
