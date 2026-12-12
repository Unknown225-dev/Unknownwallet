import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { isNativeApp } from '../firebase';
import { AppLanguage } from '../types';

export const LATEST_RELEASE_TAG = 'build-10-1';
export const APK_RELEASE_URL =
  'https://github.com/Unknown225-dev/Unknownwallet/releases/download/build-10-1/app-debug.apk';
export const APK_RELEASES_PAGE_URL =
  'https://github.com/Unknown225-dev/Unknownwallet/releases/tag/build-10-1';
const DISMISS_STORAGE_KEY = 'unknown_wallet_apk_notice_dismissed_build_10_1';

function readDismissedState(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

interface AppDownloadNoticeProps {
  lang: AppLanguage;
  className?: string;
}

export function AppDownloadNotice({ lang, className = '' }: AppDownloadNoticeProps) {
  const [dismissed, setDismissed] = useState<boolean>(() => readDismissedState());

  if (isNativeApp() || dismissed) {
    return null;
  }

  const isEn = lang === 'en';

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <aside
      role="region"
      aria-label={isEn ? 'Android App Notice' : 'إشعار تطبيق الأندرويد'}
      className={`bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#2e2e2e] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors ${className}`}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
        <div className="w-9 h-9 rounded-lg bg-zinc-200/80 dark:bg-[#1a1a1a] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white flex items-center justify-center shrink-0">
          <Smartphone className="w-4 h-4" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs sm:text-sm font-extrabold text-zinc-950 dark:text-white leading-snug">
            {isEn
              ? 'Get a faster, smoother experience on the Android app'
              : 'استمتع بتجربة أفضل وأسرع عبر تطبيق الأندرويد'}
          </p>
          <p className="text-[11px] sm:text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {isEn
              ? `Using the unknown Android APK (${LATEST_RELEASE_TAG}) gives you smoother performance and instant access compared to the web browser.`
              : `استخدام تطبيق unknown على أندرويد (${LATEST_RELEASE_TAG}) يمنحك تجربة استخدام أفضل وأكثر سلاسة من المتصفح.`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <a
          href={APK_RELEASE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isEn ? 'Download App (APK)' : 'تحميل التطبيق (APK)'}</span>
        </a>
        <a
          href={APK_RELEASES_PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-bold text-zinc-800 dark:text-zinc-200 transition-colors inline-flex items-center whitespace-nowrap"
        >
          {isEn ? 'Release' : 'الإصدار'}
        </a>
        <button
          type="button"
          onClick={handleDismiss}
          className="min-h-[38px] min-w-[38px] rounded-lg text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-[#1c1c1c] inline-flex items-center justify-center transition-colors cursor-pointer"
          aria-label={isEn ? 'Dismiss notice' : 'إخفاء الإشعار'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
