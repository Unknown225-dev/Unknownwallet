import { BALANCE_TIERS, getBalanceTierInfo } from '../storage';

interface BalanceStatusBarProps {
  balance: number;
}

export function BalanceStatusBar({ balance }: BalanceStatusBarProps) {
  const info = getBalanceTierInfo(balance);

  return (
    <div className="p-4 rounded-xl bg-[#121212] border border-[#242424] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <span className="text-zinc-400">حالة الرصيد:</span>
          <strong className="text-white font-bold">{info.label}</strong>
          <span className="text-zinc-600" aria-hidden="true">·</span>
          <span dir="ltr" className="font-mono-num text-xs text-zinc-400">
            {info.rangeText}
          </span>
        </div>

        <span className="font-mono-num text-xs font-semibold text-zinc-300">
          {info.progressPercent}%
        </span>
      </div>

      {/* Progress Track */}
      <div className="w-full h-2 bg-[#1e1e1e] rounded-full overflow-hidden">
        <div
          className="h-full bg-white transition-all duration-300 rounded-full"
          style={{ width: `${Math.max(4, info.progressPercent)}%` }}
        />
      </div>

      {/* Tier Steps */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
        {BALANCE_TIERS.map((tier, idx) => {
          const isCurrent = idx === info.activeIndex;
          const isPassed = idx < info.activeIndex;
          return (
            <div
              key={tier.label}
              className={`text-[11px] leading-tight transition-colors ${
                isCurrent
                  ? 'text-white font-bold'
                  : isPassed
                  ? 'text-zinc-300'
                  : 'text-zinc-500'
              }`}
            >
              <div className="truncate">{tier.label}</div>
              <div dir="ltr" className="font-mono-num text-[10px] text-zinc-500 truncate text-right">
                {tier.rangeText}
              </div>
            </div>
          );
        })}
      </div>

      {info.nextLabel && (
        <p className="text-[11px] text-zinc-400">
          المتبقي للوصول إلى «{info.nextLabel}»:{' '}
          <span className="font-mono-num text-white font-semibold">
            {info.remainingToNext.toLocaleString('en-US')} U
          </span>
        </p>
      )}
    </div>
  );
}
