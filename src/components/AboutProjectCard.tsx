import { Info, Mail, MessageSquarePlus } from 'lucide-react';
import { OFFICIAL_CONTACT_EMAIL } from '../storage';
import { AppLanguage } from '../types';

export const PROJECT_CREATOR_AR = 'أحمد خالد محمود';
export const PROJECT_CREATOR_EN = 'Ahmed Khaled Mahmoud';
export const SOCIAL_X_URL = 'https://x.com/Unknown_78lm';
export const SOCIAL_YOUTUBE_URL =
  'https://youtube.com/@unknown7678-b4l?si=wr-yJv5CaIbvAti_';

function XLogoIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function YouTubeLogoIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export function AboutProjectSection({
  lang,
  onOpenFeedback,
}: {
  lang: AppLanguage;
  onOpenFeedback?: () => void;
}) {
  const isEn = lang === 'en';

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-200/80 dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
            <Info className="w-5 h-5 text-zinc-950 dark:text-white" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
              {isEn ? 'About the Project' : 'حول المشروع'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
              {isEn
                ? 'uwallet ·‿· is a virtual U currency rewards wallet built around daily habits, prayers, tasbih, member challenges, and collaborative study & task groups.'
                : 'منصة uwallet ·‿· هي محفظة رقمية افتراضية بنظام عملة U لتحفيز العادات اليومية، الصلوات، التسبيح، تحديات الأصدقاء، وجروبات المهام والطلاب.'}
            </p>
          </div>
        </div>

        {onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>{isEn ? 'Send Feedback' : 'إرسال ملاحظات'}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-4 p-4 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#222222] flex flex-col justify-center gap-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Project Idea & Creator' : 'صاحب الفكرة'}
          </span>
          <p className="text-base font-extrabold text-zinc-950 dark:text-white">
            {isEn ? PROJECT_CREATOR_EN : PROJECT_CREATOR_AR}
          </p>
        </div>

        <div className="md:col-span-8 p-4 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#222222] flex flex-col justify-between gap-3">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Official Email & Social Links' : 'البريد الإلكتروني وروابط التواصل'}
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`mailto:${OFFICIAL_CONTACT_EMAIL}`}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950 hover:bg-emerald-700 dark:hover:bg-emerald-400 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span dir="ltr" className="font-mono-num">
                {OFFICIAL_CONTACT_EMAIL}
              </span>
            </a>

            <a
              href={SOCIAL_X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <XLogoIcon className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'X (Twitter)' : 'منصة X'}</span>
              <span dir="ltr" className="font-mono-num opacity-75">
                @Unknown_78lm
              </span>
            </a>

            <a
              href={SOCIAL_YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] border border-zinc-300 dark:border-[#2e2e2e] hover:border-red-500 text-zinc-950 dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <YouTubeLogoIcon className="w-4 h-4 text-red-600 dark:text-red-500 shrink-0" />
              <span>{isEn ? 'YouTube' : 'يوتيوب'}</span>
              <span dir="ltr" className="font-mono-num text-zinc-500 dark:text-zinc-400">
                @unknown7678-b4l
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AboutProjectFooter({
  lang,
  className = '',
  onOpenFeedback,
}: {
  lang: AppLanguage;
  className?: string;
  onOpenFeedback?: () => void;
}) {
  const isEn = lang === 'en';

  return (
    <footer
      className={`text-xs text-zinc-500 dark:text-zinc-400 border-t border-zinc-200 dark:border-[#181818] ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">
            {isEn ? 'About the Project' : 'حول المشروع'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isEn
              ? `Idea by: ${PROJECT_CREATOR_EN}`
              : `صاحب الفكرة: ${PROJECT_CREATOR_AR}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="inline-flex items-center gap-1.5 text-zinc-900 dark:text-white hover:underline font-bold transition-colors whitespace-nowrap py-1 cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'Send Feedback' : 'إرسال ملاحظات'}</span>
            </button>
          )}

          <a
            href={`mailto:${OFFICIAL_CONTACT_EMAIL}`}
            className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold transition-colors whitespace-nowrap py-1"
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            <span dir="ltr" className="font-mono-num">
              {OFFICIAL_CONTACT_EMAIL}
            </span>
          </a>

          <a
            href={SOCIAL_X_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white font-semibold transition-colors whitespace-nowrap py-1"
          >
            <XLogoIcon className="w-3.5 h-3.5 shrink-0" />
            <span dir="ltr">@Unknown_78lm</span>
          </a>

          <a
            href={SOCIAL_YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 font-semibold transition-colors whitespace-nowrap py-1"
          >
            <YouTubeLogoIcon className="w-3.5 h-3.5 text-red-600 dark:text-red-500 shrink-0" />
            <span>{isEn ? 'YouTube' : 'يوتيوب'}</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
