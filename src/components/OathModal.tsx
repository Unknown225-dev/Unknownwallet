import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { formatU, OATH_PENALTY } from '../storage';
import { AppLanguage, PendingOathAction } from '../types';

interface OathModalProps {
  action: PendingOathAction | null;
  lang?: AppLanguage;
  onConfirmOath: () => void;
  onUncertainPenalty: () => void;
}

export function OathModal({
  action,
  lang = 'ar',
  onConfirmOath,
  onUncertainPenalty,
}: OathModalProps) {
  if (!action) return null;
  const isEn = lang === 'en';
  const rewardText = formatU(action.reward);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 dark:bg-black/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="oath-modal-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#333333] rounded-2xl p-6 sm:p-7 space-y-6 shadow-2xl">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-200 dark:border-[#2f2f2f] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-zinc-950 dark:text-white" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Mandatory Oath · Two Required Choices' : 'تأكيد إلزامي · خياران إجباريان'}
            </p>
            <h2
              id="oath-modal-title"
              className="text-xl font-bold text-zinc-950 dark:text-white leading-snug"
            >
              {action.kind === 'efb_donation'
                ? isEn
                  ? 'Did you donate to the Egyptian Food Bank?'
                  : 'هل تبرعت لبنك الطعام المصري بالفعل؟'
                : action.kind === 'habit_challenge'
                ? isEn
                  ? 'Did you complete all days of this habit challenge?'
                  : 'هل التزمت وأتممت كل أيام تحدي العادات بالفعل؟'
                : isEn
                ? 'Did you truly complete this task?'
                : 'هل أتممت المهمة بالفعل؟'}
            </h2>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-200 dark:border-[#262626] space-y-1.5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Selected Task' : 'المهمة المحددة'}
          </p>
          <p className="text-sm font-semibold text-zinc-950 dark:text-white">{action.label}</p>
          <p className="text-xs font-mono-num text-zinc-700 dark:text-zinc-300 pt-1">
            {isEn
              ? `Reward on confirmation: +${rewardText} U`
              : `المكافأة عند التأكيد: +${rewardText} U`}
          </p>
        </div>

        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {isEn ? (
            <>
              You cannot close this window without selecting one of the two options. Choosing
              &ldquo;Not Sure&rdquo; deducts{' '}
              <span className="font-mono-num text-red-600 dark:text-red-400 font-semibold">
                -{OATH_PENALTY} U
              </span>{' '}
              from your balance to preserve trust.
            </>
          ) : (
            <>
              لا يمكن إغلاق هذه النافذة دون اختيار أحد الخيارين. اختيار «مش متأكد» يؤدي إلى خصم{' '}
              <span className="font-mono-num text-red-600 dark:text-red-400 font-semibold">
                -{OATH_PENALTY} U
              </span>{' '}
              من رصيدك حفاظاً على المصداقية.
            </>
          )}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onConfirmOath}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'I Swear by Allah' : 'أقسم بالله'}</span>
          </button>

          <button
            type="button"
            onClick={onUncertainPenalty}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-red-50 dark:bg-[#1a1111] border border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60 hover:border-red-500 active:scale-[0.99] font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {isEn ? `Not Sure (-${OATH_PENALTY} U)` : `مش متأكد (-${OATH_PENALTY} U)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
