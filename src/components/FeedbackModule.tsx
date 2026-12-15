import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import { OFFICIAL_CONTACT_EMAIL } from '../storage';
import { AppLanguage, FeedbackCategory, UserAccount } from '../types';

interface FeedbackModuleProps {
  user: UserAccount;
  lang?: AppLanguage;
  onEmailOpened?: () => void;
}

const CATEGORY_OPTIONS: {
  id: FeedbackCategory;
  labelAr: string;
  labelEn: string;
}[] = [
  { id: 'general', labelAr: 'ملاحظة عامة', labelEn: 'General' },
  { id: 'feature', labelAr: 'اقتراح ميزة', labelEn: 'Feature Idea' },
  { id: 'bug', labelAr: 'مشكلة / خطأ', labelEn: 'Bug Report' },
  { id: 'praise', labelAr: 'تقييم التجربة', labelEn: 'Review' },
];

export function FeedbackModule({
  user,
  lang = 'ar',
  onEmailOpened,
}: FeedbackModuleProps) {
  const isEn = lang === 'en';
  const [category, setCategory] = useState<FeedbackCategory>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [openedNotice, setOpenedNotice] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const selectedCategoryLabel = useMemo(() => {
    const found = CATEGORY_OPTIONS.find((c) => c.id === category);
    return found ? (isEn ? found.labelEn : found.labelAr) : '';
  }, [category, isEn]);

  const buildMailtoHref = (cleanSubject: string, cleanMessage: string) => {
    const mailSubject = `[unknown wallet · ${selectedCategoryLabel}] ${cleanSubject}`;
    const bodyLines = [
      cleanMessage,
      '',
      '---',
      `User: ${user.name} (@${user.username})`,
      ...(user.email ? [`Account Email: ${user.email}`] : []),
    ];
    return `mailto:${OFFICIAL_CONTACT_EMAIL}?subject=${encodeURIComponent(
      mailSubject
    )}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_CONTACT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard API failure on restricted browsers
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOpenedNotice(false);

    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanSubject.length < 2) {
      setError(
        isEn
          ? 'Please enter a short subject for your feedback.'
          : 'يرجى كتابة موضوع مختصر للملاحظة.'
      );
      return;
    }

    if (cleanMessage.length < 3) {
      setError(
        isEn
          ? 'Please write your feedback or suggestion details.'
          : 'يرجى كتابة نص الملاحظة أو الاقتراح.'
      );
      return;
    }

    const href = buildMailtoHref(cleanSubject, cleanMessage);
    const link = document.createElement('a');
    link.href = href;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setOpenedNotice(true);
    onEmailOpened?.();
    window.setTimeout(() => setOpenedNotice(false), 5000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Email-Only Feedback Form */}
      <section className="lg:col-span-7 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
            <MessageSquarePlus className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Send Feedback via Email' : 'إرسال ملاحظات عبر البريد الإلكتروني'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              {isEn
                ? `Write your note below and send it directly via email to ${OFFICIAL_CONTACT_EMAIL}.`
                : `اكتب ملاحظتك واقتراحك ليتم إرسالها مباشرة عبر البريد الإلكتروني إلى ${OFFICIAL_CONTACT_EMAIL}.`}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category Segmented Controls */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isEn ? 'Note Category' : 'نوع الملاحظة'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-zinc-200/70 dark:bg-[#171717] border border-zinc-200 dark:border-[#262626]">
              {CATEGORY_OPTIONS.map((opt) => {
                const active = category === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategory(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[40px] px-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-black shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    {isEn ? opt.labelEn : opt.labelAr}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="feedback-subject"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              {isEn ? 'Subject *' : 'موضوع الملاحظة *'}
            </label>
            <input
              id="feedback-subject"
              type="text"
              required
              maxLength={120}
              value={subject}
              onChange={(e) => {
                setError(null);
                setSubject(e.target.value);
              }}
              placeholder={
                isEn ? 'e.g., New game or UI idea' : 'مثال: اقتراح ميزة أو ملاحظة'
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 text-sm focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="feedback-message"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'Your Message *' : 'تفاصيل الملاحظة *'}
              </label>
              <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                {message.length}/1000
              </span>
            </div>
            <textarea
              id="feedback-message"
              required
              rows={5}
              maxLength={1000}
              value={message}
              onChange={(e) => {
                setError(null);
                setMessage(e.target.value);
              }}
              placeholder={
                isEn
                  ? 'Write your note, suggestion, or issue clearly...'
                  : 'اكتب ملاحظتك أو فكرتك أو المشكلة التي واجهتها بالتفصيل...'
              }
              className="w-full p-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 text-sm leading-relaxed focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors resize-y"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300 text-xs font-semibold"
            >
              {error}
            </div>
          )}

          {openedNotice && (
            <div
              role="status"
              className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {isEn
                  ? `Email draft prepared for ${OFFICIAL_CONTACT_EMAIL} in your mail app.`
                  : `تم تجهيز الرسالة في تطبيق البريد لإرسالها إلى ${OFFICIAL_CONTACT_EMAIL}.`}
              </span>
            </div>
          )}

          <button
            type="submit"
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-xs sm:text-sm hover:opacity-90 transition-opacity inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{isEn ? 'Send via Email' : 'إرسال عبر البريد الإلكتروني'}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </button>
        </form>
      </section>

      {/* Right Column: Official Linked Email */}
      <section className="lg:col-span-5 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
        <div className="flex items-center gap-2.5">
          <Mail className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
          <div>
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Official Site Email' : 'البريد الإلكتروني الرسمي للموقع'}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEn
                ? 'All feedback notes are sent directly to this inbox'
                : 'يتم إرسال جميع الملاحظات مباشرة إلى هذا البريد الإلكتروني'}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] flex items-center justify-between gap-2">
          <span
            dir="ltr"
            className="font-mono-num text-xs sm:text-sm font-bold text-zinc-950 dark:text-white truncate"
          >
            {OFFICIAL_CONTACT_EMAIL}
          </span>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="min-h-[36px] px-3 rounded-lg bg-zinc-100 dark:bg-[#1e1e1e] border border-zinc-200 dark:border-[#303030] hover:border-zinc-950 dark:hover:border-white text-xs font-bold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            {copiedEmail ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>
              {copiedEmail ? (isEn ? 'Copied' : 'تم النسخ') : isEn ? 'Copy' : 'نسخ'}
            </span>
          </button>
        </div>

        <a
          href={`mailto:${OFFICIAL_CONTACT_EMAIL}?subject=${encodeURIComponent(
            isEn ? 'unknown ·‿· Wallet Inquiry' : 'استفسار حول محفظة unknown ·‿·'
          )}`}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2"
        >
          <Mail className="w-4 h-4" />
          <span>{isEn ? 'Open Email App Directly' : 'فتح تطبيق البريد مباشرة'}</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-60" />
        </a>
      </section>
    </div>
  );
}
