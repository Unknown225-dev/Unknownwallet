import React, { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { copyShareLink } from '../shareLinks';

interface ShareLinkButtonProps {
  url: string;
  isEn: boolean;
  label?: string;
  copiedLabel?: string;
  iconOnly?: boolean;
  compact?: boolean;
  className?: string;
  onCopied?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}

export function ShareLinkButton({
  url,
  isEn,
  label,
  copiedLabel,
  iconOnly = false,
  compact = false,
  className = '',
  onCopied,
}: ShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!url) {
      onCopied?.(
        isEn ? 'Could not build share link right now.' : 'تعذّر إنشاء رابط المشاركة الآن.',
        'negative'
      );
      return;
    }
    const ok = await copyShareLink(url);
    if (ok) {
      setCopied(true);
      onCopied?.(
        isEn ? 'Permanent link copied.' : 'تم نسخ الرابط الثابت بنجاح.',
        'positive'
      );
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } else {
      onCopied?.(
        isEn ? 'Copy failed. Please try again.' : 'تعذّر نسخ الرابط. حاول مرة أخرى.',
        'negative'
      );
    }
  };

  const defaultLabel = isEn ? 'Share' : 'مشاركة';
  const defaultCopied = isEn ? 'Copied' : 'تم النسخ';
  const aria = copied ? copiedLabel ?? defaultCopied : label ?? defaultLabel;

  const sizeClass = compact
    ? iconOnly
      ? 'min-h-[36px] min-w-[36px] px-2'
      : 'min-h-[36px] px-2.5'
    : iconOnly
    ? 'min-h-[40px] min-w-[40px] px-2.5'
    : 'min-h-[40px] px-3';

  return (
    <button
      type="button"
      onClick={(e) => void handleClick(e)}
      aria-label={aria}
      title={aria}
      className={`${sizeClass} rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 whitespace-nowrap cursor-pointer ${
        copied
          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
          : 'border-zinc-300 dark:border-[#2e2e2e] bg-white dark:bg-[#141414] text-zinc-700 dark:text-zinc-200 hover:border-zinc-950 dark:hover:border-white'
      } ${className}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Share2 className="w-3.5 h-3.5 shrink-0" />
      )}
      {!iconOnly && <span>{copied ? copiedLabel ?? defaultCopied : label ?? defaultLabel}</span>}
    </button>
  );
}
