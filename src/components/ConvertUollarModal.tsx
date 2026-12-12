import React, { useState } from 'react';
import { ArrowLeftRight, Coins, X } from 'lucide-react';
import {
  formatU,
  playSoundEffect,
  roundU,
  UOLLAR_EXCHANGE_RATE,
} from '../storage';
import { AppLanguage } from '../types';

interface ConvertUollarModalProps {
  isOpen: boolean;
  currentBalance: number;
  currentUollarBalance: number;
  isInfinite?: boolean;
  soundEnabled?: boolean;
  lang?: AppLanguage;
  onClose: () => void;
  onConvert: (uAmount: number) => string | null;
}

export function ConvertUollarModal({
  isOpen,
  currentBalance,
  currentUollarBalance,
  isInfinite = false,
  soundEnabled = true,
  lang = 'ar',
  onClose,
  onConvert,
}: ConvertUollarModalProps) {
  const isEn = lang === 'en';
  const [uInput, setUInput] = useState('1000');
  const [uollarInput, setUollarInput] = useState('10');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const parsedU = roundU(Number(uInput));
  const computedUollar = Number.isFinite(parsedU) && parsedU > 0
    ? roundU(parsedU / UOLLAR_EXCHANGE_RATE)
    : 0;

  const handleUChange = (val: string) => {
    setUInput(val);
    setError(null);
    const num = Number(val);
    if (Number.isFinite(num) && num >= 0) {
      setUollarInput(String(roundU(num / UOLLAR_EXCHANGE_RATE)));
    } else {
      setUollarInput('');
    }
  };

  const handleUollarChange = (val: string) => {
    setUollarInput(val);
    setError(null);
    const num = Number(val);
    if (Number.isFinite(num) && num >= 0) {
      setUInput(String(roundU(num * UOLLAR_EXCHANGE_RATE)));
    } else {
      setUInput('');
    }
  };

  const applyPreset = (amountU: number) => {
    playSoundEffect('tap', soundEnabled);
    const safeU = roundU(Math.max(0, amountU));
    setUInput(String(safeU));
    setUollarInput(String(roundU(safeU / UOLLAR_EXCHANGE_RATE)));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isFinite(parsedU) || parsedU < 1 || computedUollar < 0.01) {
      setError(
        isEn
          ? 'Enter at least 1 U (minimum 0.01 uollar). Rate: 100 U = 1 uollar.'
          : 'أدخل 1 U على الأقل (أقل تحويل 0.01 uollar). السعر: 100 U = 1 uollar.'
      );
      return;
    }

    if (!isInfinite && parsedU > currentBalance) {
      setError(
        isEn
          ? 'Insufficient U balance for this conversion.'
          : 'رصيد نقاط U المتاح غير كافٍ لإتمام هذا التحويل.'
      );
      return;
    }

    const err = onConvert(parsedU);
    if (err) {
      setError(err);
      return;
    }

    onClose();
  };

  const maxWholeUollarInU = Math.floor(currentBalance / UOLLAR_EXCHANGE_RATE) * UOLLAR_EXCHANGE_RATE;
  const maxPresetU = isInfinite
    ? 10000
    : maxWholeUollarInU >= 100
    ? maxWholeUollarInU
    : roundU(currentBalance);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 dark:bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="convert-uollar-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2d2d2d] rounded-2xl p-6 space-y-5 shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2
              id="convert-uollar-title"
              className="text-lg font-bold text-zinc-950 dark:text-white flex items-center gap-2"
            >
              <ArrowLeftRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{isEn ? 'Convert U to uollar' : 'تحويل نقاط U إلى uollar'}</span>
            </h2>
            <p dir="ltr" className="text-xs font-mono-num font-semibold text-zinc-500 dark:text-zinc-400">
              100 U = 1 uollar
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] hover:bg-zinc-200 dark:hover:bg-[#242424] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isEn ? 'Close Converter' : 'إغلاق نافذة التحويل'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Balance summary grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-200 dark:border-[#262626]">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Your U Points' : 'رصيدك من U'}
            </p>
            <p dir="ltr" className="font-mono-num text-sm sm:text-base font-bold text-zinc-950 dark:text-white mt-0.5">
              {isInfinite ? '∞ U' : `${formatU(currentBalance)} U`}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-[#101913] border border-emerald-200 dark:border-emerald-800/60">
            <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
              {isEn ? 'Your uollar Balance' : 'رصيدك من uollar'}
            </p>
            <p dir="ltr" className="font-mono-num text-sm sm:text-base font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
              {formatU(currentUollarBalance)} uollar
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="convert-u-input"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'Points to Convert (U)' : 'النقاط المراد تحويلها (U)'}
              </label>
              <input
                id="convert-u-input"
                type="number"
                step="any"
                min={1}
                max={isInfinite ? undefined : Math.max(1, currentBalance)}
                dir="ltr"
                required
                value={uInput}
                onChange={(e) => handleUChange(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-base font-mono-num font-bold text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="convert-uollar-input"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'You Receive (uollar)' : 'سوف تستلم (uollar)'}
              </label>
              <input
                id="convert-uollar-input"
                type="number"
                step="any"
                min={0.01}
                dir="ltr"
                required
                value={uollarInput}
                onChange={(e) => handleUollarChange(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-emerald-50/50 dark:bg-[#101813] border border-emerald-300 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-base font-mono-num font-bold text-left focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[1000, 2500, 10000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => applyPreset(preset)}
                className="min-h-[36px] px-3 rounded-xl bg-zinc-100 dark:bg-[#181818] border border-zinc-200 dark:border-[#282828] hover:border-zinc-500 text-xs font-mono-num font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer"
              >
                {preset.toLocaleString('en-US')} U → {preset / UOLLAR_EXCHANGE_RATE} uollar
              </button>
            ))}
            {maxPresetU >= 1 && (
              <button
                type="button"
                onClick={() => applyPreset(maxPresetU)}
                className="min-h-[36px] px-3 rounded-xl bg-zinc-100 dark:bg-[#181818] border border-zinc-200 dark:border-[#282828] hover:border-zinc-500 text-xs font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer"
              >
                {isEn ? 'Max' : 'الكل'}
              </button>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#151515] border border-zinc-200 dark:border-[#242424] flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-600 dark:text-zinc-400">
              {isEn ? 'Conversion Summary' : 'ملخص التحويل'}
            </span>
            <span dir="ltr" className="font-mono-num text-xs sm:text-sm font-bold text-zinc-950 dark:text-white">
              {Number.isFinite(parsedU) && parsedU > 0 ? formatU(parsedU) : '0'} U →{' '}
              <span className="text-emerald-600 dark:text-emerald-400">
                +{formatU(computedUollar)} uollar
              </span>
            </span>
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!isInfinite && currentBalance < 1}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Coins className="w-4 h-4" />
            <span>
              {isEn
                ? `Convert to ${formatU(computedUollar)} uollar`
                : `تحويل الآن إلى ${formatU(computedUollar)} uollar`}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
