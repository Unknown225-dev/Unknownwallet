import { useState } from 'react';
import { CheckCircle2, ExternalLink, HeartHandshake } from 'lucide-react';
import { EFB_DONATION_REWARD, EFB_DONATION_URL, formatU } from '../storage';
import { AppLanguage, TransactionRecord } from '../types';

interface EgyptianFoodBankCardProps {
  transactions: TransactionRecord[];
  lang?: AppLanguage;
  onClaimReward: () => void;
}

export function EgyptianFoodBankCard({
  transactions,
  lang = 'ar',
  onClaimReward,
}: EgyptianFoodBankCardProps) {
  const isEn = lang === 'en';
  const [hasOpenedDonationPage, setHasOpenedDonationPage] = useState(false);

  const donationCount = transactions.filter(
    (tx) =>
      tx.title.includes('بنك الطعام المصري') ||
      tx.title.includes('Egyptian Food Bank')
  ).length;

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/15 border border-emerald-600/25 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
            <HeartHandshake className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>{isEn ? 'Charity Partner' : 'مبادرة خيرية'}</span>
              <span aria-hidden="true">·</span>
              <span>{isEn ? 'Egyptian Food Bank' : 'بنك الطعام المصري'}</span>
              {donationCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-emerald-700 dark:text-emerald-400 font-semibold">
                    {isEn
                      ? `${donationCount} recorded`
                      : `${donationCount} تبرع مسجل`}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white leading-snug">
              {isEn
                ? 'Donate to Egyptian Food Bank'
                : 'تبرع لبنك الطعام المصري'}
            </h2>
          </div>
        </div>

        <div className={isEn ? 'text-right' : 'text-left'}>
          <span
            dir="ltr"
            className="font-mono-num text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-400"
          >
            +{formatU(EFB_DONATION_REWARD)} U
          </span>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Per verified donation' : 'مكافأة التبرع'}
          </p>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
        {isEn
          ? `Open the official Egyptian Food Bank General Donation page, complete your donation, and return here to confirm with the mandatory oath to receive +${formatU(EFB_DONATION_REWARD)} U.`
          : `افتح صفحة التبرع العام الرسمية لبنك الطعام المصري، وبعد إتمام تبرعك عُد هنا واضغط على تأكيد التبرع لاستلام +${formatU(EFB_DONATION_REWARD)} U بعد تأكيد القسم.`}
      </p>

      {hasOpenedDonationPage && (
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          {isEn
            ? 'Donation link opened — once you finish donating, click below to confirm and claim your reward.'
            : 'تم فتح صفحة بنك الطعام المصري — بعد إتمام التبرع اضغط الزر أدناه لتأكيد القسم واستلام المكافأة.'}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <a
          href={EFB_DONATION_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setHasOpenedDonationPage(true)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-xs sm:text-sm font-bold transition-opacity inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>
            {isEn ? 'Open Donation Page (efb.eg)' : 'تبرع الآن (بنك الطعام المصري)'}
          </span>
        </a>

        <button
          type="button"
          onClick={onClaimReward}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950 hover:bg-emerald-700 dark:hover:bg-emerald-400 text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {isEn
              ? `I Donated · Claim +${formatU(EFB_DONATION_REWARD)} U`
              : `أتممت التبرع · استلام +${formatU(EFB_DONATION_REWARD)} U`}
          </span>
        </button>
      </div>
    </section>
  );
}
