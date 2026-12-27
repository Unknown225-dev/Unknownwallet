import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Gift, Share2, Users } from 'lucide-react';
import { copyShareLink } from '../shareLinks';
import { APP_SHARE_REWARD, formatU } from '../storage';
import { AppLanguage } from '../types';

interface AppShareCardProps {
  lang: AppLanguage;
  referralUrl: string;
  invitedCount: number;
  earnedTotal: number;
  isGoogleSignedIn: boolean;
  onNotify?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}

export function AppShareCard({
  lang,
  referralUrl,
  invitedCount,
  earnedTotal,
  isGoogleSignedIn,
  onNotify,
}: AppShareCardProps) {
  const isEn = lang === 'en';
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const flashCopied = () => {
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const handleCopy = async () => {
    const ok = await copyShareLink(referralUrl);
    if (ok) {
      flashCopied();
      onNotify?.(
        isEn
          ? 'Your permanent invite link is copied! Earn +100 U for every new signup.'
          : 'تم نسخ رابط دعوتك الثابت! تكسب +100 بوينتس على كل حساب جديد يسجّل عبره.',
        'positive'
      );
    } else {
      onNotify?.(
        isEn ? 'Could not copy the link.' : 'تعذّر نسخ الرابط، حاول مجدداً.',
        'negative'
      );
    }
  };

  const handleShare = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const shareText = isEn
        ? `Join uwallet using my link — tasks, quizzes, articles, and ustore! ${referralUrl}`
        : `انضم إلى تطبيق uwallet عبر رابطي — مهام، كويزات، مقالات، ومتجر ustore! ${referralUrl}`;

      let shared = false;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: 'uwallet',
            text: shareText,
            url: referralUrl,
          });
          shared = true;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return;
          }
        }
      }

      if (!shared) {
        await handleCopy();
      } else {
        onNotify?.(
          isEn
            ? 'Invite link shared! You earn +100 U automatically for every new signup.'
            : 'تمت مشاركة رابط دعوتك! تُضاف +100 بوينتس تلقائياً عن كل زائر يسجّل حساباً جديداً.',
          'positive'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-5 space-y-4 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
              {isEn
                ? `Invite Friends & Earn +${formatU(APP_SHARE_REWARD)} U per Signup`
                : `شارك رابطك واكسب +${formatU(APP_SHARE_REWARD)} بوينتس لكل تسجيل جديد`}
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {isGoogleSignedIn
                ? isEn
                  ? `Every visitor who opens your permanent link and registers a new account earns you +${formatU(APP_SHARE_REWARD)} U automatically.`
                  : `على كل زائر يفتح رابطك الثابت ويسجّل حساباً جديداً، تُضاف +${formatU(APP_SHARE_REWARD)} بوينتس إلى محفظتك تلقائياً.`
                : isEn
                ? `Sign in with Google to get your personal invite link and earn +${formatU(APP_SHARE_REWARD)} U for each new registered visitor.`
                : `سجّل الدخول بحساب Google للحصول على رابط دعوتك الشخصي وربح +${formatU(APP_SHARE_REWARD)} بوينتس عن كل حساب جديد.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            dir="ltr"
            className="px-3 py-1 rounded-lg bg-zinc-200/80 dark:bg-[#1a1a1a] text-zinc-800 dark:text-zinc-200 font-mono-num text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5" />
            <span>{invitedCount}</span>
          </span>
          <span
            dir="ltr"
            className="px-3 py-1 rounded-lg bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 font-mono-num text-xs font-bold"
          >
            +{formatU(earnedTotal)} U
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="flex-1 flex items-center gap-2 min-w-0">
          <input
            type="text"
            readOnly
            dir="ltr"
            value={referralUrl}
            aria-label={isEn ? 'Your permanent invite link' : 'رابط دعوتك الثابت'}
            className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a] text-xs sm:text-sm font-mono-num text-zinc-800 dark:text-zinc-200"
          />
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={isEn ? 'Copy invite link' : 'نسخ رابط الدعوة'}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
              copied
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                : 'border-zinc-300 dark:border-[#303030] bg-white dark:bg-[#141414] text-zinc-800 dark:text-zinc-200 hover:border-zinc-950 dark:hover:border-white'
            }`}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleShare()}
          className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0 transition-colors"
        >
          <Share2 className="w-4 h-4" />
          <span>
            {isEn
              ? `Share Link (+${formatU(APP_SHARE_REWARD)} U / signup)`
              : `مشاركة الرابط (+${formatU(APP_SHARE_REWARD)} U لكل زائر)`}
          </span>
        </button>
      </div>
    </section>
  );
}
