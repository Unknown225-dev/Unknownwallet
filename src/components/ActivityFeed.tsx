import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Film,
  Gamepad2,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { formatTimestampLocalized, getTransactionLabel } from '../i18n';
import { formatU } from '../storage';
import { AppLanguage, TransactionRecord, TransactionType } from '../types';

interface ActivityFeedProps {
  transactions: TransactionRecord[];
  limit?: number;
  lang?: AppLanguage;
  onViewAll?: () => void;
}

type FilterKind = 'all' | 'credits' | 'debits' | 'prayers' | 'games';

function getTypeIcon(type: TransactionType) {
  switch (type) {
    case 'prayer':
      return <CheckCircle2 className="w-4 h-4 text-zinc-950 dark:text-white" />;
    case 'game':
      return <Gamepad2 className="w-4 h-4 text-zinc-950 dark:text-white" />;
    case 'penalty':
      return <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400" />;
    case 'transfer_out':
      return <ArrowUpRight className="w-4 h-4 text-red-600 dark:text-red-400" />;
    case 'conditional_out':
      return <Film className="w-4 h-4 text-red-600 dark:text-red-400" />;
    case 'conditional_in':
      return <Film className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case 'store_purchase':
      return <ShoppingBag className="w-4 h-4 text-zinc-700 dark:text-zinc-200" />;
    case 'convert_uollar':
      return <ArrowLeftRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case 'transfer_in':
    case 'welcome':
      return <ArrowDownLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    default:
      return <Sparkles className="w-4 h-4 text-zinc-950 dark:text-white" />;
  }
}

export function ActivityFeed({
  transactions,
  limit,
  lang = 'ar',
  onViewAll,
}: ActivityFeedProps) {
  const [filter, setFilter] = useState<FilterKind>('all');
  const isEn = lang === 'en';

  const filtered = transactions.filter((tx) => {
    if (filter === 'credits') return tx.amount > 0;
    if (filter === 'debits') return tx.amount < 0;
    if (filter === 'prayers') return tx.type === 'prayer';
    if (filter === 'games') return tx.type === 'game';
    return true;
  });

  const visibleRows = limit ? filtered.slice(0, limit) : filtered;

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
            {isEn ? 'Activity & Transactions' : 'سجل المعاملات والنشاط'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn
              ? 'Track deposits, rewards, direct & conditional transfers, and penalties'
              : 'متابعة كل الإيداعات، المكافآت، التحويلات العادية والمشروطة، والخصومات'}
          </p>
        </div>

        {onViewAll && transactions.length > (limit ?? 0) && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-bold text-zinc-950 dark:text-white hover:underline cursor-pointer whitespace-nowrap"
          >
            {isEn ? `View All (${transactions.length})` : `عرض السجل الكامل (${transactions.length})`}
          </button>
        )}
      </div>

      {!limit && (
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: isEn ? 'All' : 'الكل' },
            { id: 'credits', label: isEn ? 'Credits (+U)' : 'الإيداعات (+U)' },
            { id: 'debits', label: isEn ? 'Debits (-U)' : 'الخصم والتحويلات (-U)' },
            { id: 'prayers', label: isEn ? 'Prayers' : 'الصلوات' },
            { id: 'games', label: isEn ? 'Games' : 'الألعاب' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as FilterKind)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                  : 'bg-white dark:bg-[#151515] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-zinc-200 dark:border-[#262626]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {visibleRows.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-zinc-300 dark:border-[#262626] rounded-xl space-y-1.5">
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            {isEn ? 'No matching transactions' : 'لا توجد معاملات مطابقة'}
          </p>
          <p className="text-xs text-zinc-500">
            {isEn
              ? 'New balance activity will appear here right away'
              : 'ستظهر كل حركة رصيد جديدة هنا فور تنفيذها'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200 dark:divide-[#1f1f1f] border border-zinc-200 dark:border-[#222222] rounded-xl bg-white dark:bg-[#121212] overflow-hidden">
          {visibleRows.map((tx) => {
            const isPositive = tx.amount >= 0;
            const unitLabel = tx.type === 'store_purchase' ? 'uollar' : 'U';
            const formattedAmount = `${isPositive ? '+' : '-'}${formatU(Math.abs(tx.amount))} ${unitLabel}`;
            return (
              <div
                key={tx.id}
                className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-[#171717] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
                    {getTypeIcon(tx.type)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                      {tx.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                      <span>{getTransactionLabel(tx.type, lang)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {formatTimestampLocalized(tx.timestamp, lang)}
                      </span>
                      {tx.counterparty && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span dir="ltr" className="font-mono-num">
                            @{tx.counterparty}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className={`shrink-0 ${isEn ? 'text-right' : 'text-left'}`}>
                  <span
                    dir="ltr"
                    className={`font-mono-num text-sm sm:text-base font-bold inline-block ${
                      isPositive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formattedAmount}
                  </span>
                  <p className="text-[11px] text-zinc-500">
                    {isPositive ? (isEn ? 'Credit' : 'إيداع') : isEn ? 'Debit' : 'خصم'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
