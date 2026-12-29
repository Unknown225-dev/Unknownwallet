import React from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildPrayerReminderMessage,
  evaluatePrayerStatus,
  getBrowserNotificationPermission,
  PrayerReminderInterval,
  PrayerReminderSettings,
  PrayerReminderTone,
} from '../prayerReminders';
import { AppLanguage, PrayerKey, PrayersMap } from '../types';

interface PrayerReminderBannerProps {
  prayers: PrayersMap;
  prayerReward: number;
  settings: PrayerReminderSettings;
  rotationIndex: number;
  lang: AppLanguage;
  onLogPrayer: (key: PrayerKey, label: string) => void;
  onOpenDeeni: () => void;
  onSnooze: (minutes: number) => void;
  onNextMessage: () => void;
  onDismissToday: () => void;
}

export function PrayerReminderBanner({
  prayers,
  prayerReward,
  settings,
  rotationIndex,
  lang,
  onLogPrayer,
  onOpenDeeni,
  onSnooze,
  onNextMessage,
  onDismissToday,
}: PrayerReminderBannerProps) {
  const isEn = lang === 'en';
  const evaluation = evaluatePrayerStatus(prayers, prayerReward);

  if (!settings.enabled || evaluation.allCompleted || !evaluation.targetPrayer) {
    return null;
  }

  const message = buildPrayerReminderMessage({
    evaluation,
    prayerReward,
    tone: settings.tone,
    lang,
    rotationIndex,
  });

  const accentClasses =
    message.kind === 'reward'
      ? 'border-amber-500/35 bg-amber-500/[0.06] dark:bg-amber-500/[0.07]'
      : message.kind === 'motivational'
        ? 'border-orange-500/35 bg-orange-500/[0.06] dark:bg-orange-500/[0.07]'
        : 'border-emerald-500/35 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.07]';

  const iconBoxClasses =
    message.kind === 'reward'
      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
      : message.kind === 'motivational'
        ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30'
        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';

  const badgeClasses =
    message.kind === 'reward'
      ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/30'
      : message.kind === 'motivational'
        ? 'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/30'
        : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/30';

  const actionBtnClasses =
    message.kind === 'reward'
      ? 'bg-amber-600 hover:bg-amber-700 text-white'
      : message.kind === 'motivational'
        ? 'bg-orange-600 hover:bg-orange-700 text-white'
        : 'bg-emerald-600 hover:bg-emerald-700 text-white';

  const prayerLabel =
    evaluation.targetPrayer === 'fajr'
      ? isEn
        ? 'Fajr Prayer'
        : 'صلاة الفجر'
      : evaluation.targetPrayer === 'dhuhr'
        ? isEn
          ? 'Dhuhr Prayer'
          : 'صلاة الظهر'
        : evaluation.targetPrayer === 'asr'
          ? isEn
            ? 'Asr Prayer'
            : 'صلاة العصر'
          : evaluation.targetPrayer === 'maghrib'
            ? isEn
              ? 'Maghrib Prayer'
              : 'صلاة المغرب'
            : isEn
              ? 'Isha Prayer'
              : 'صلاة العشاء';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border p-4 sm:p-5 transition-colors ${accentClasses}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClasses}`}
        >
          {message.kind === 'reward' ? (
            <Sparkles className="w-5 h-5" />
          ) : (
            <BellRing className="w-5 h-5" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${badgeClasses}`}
                >
                  {message.badge}
                </span>
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  {evaluation.completedCount}/5 {isEn ? 'done today' : 'مكتملة اليوم'}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-zinc-950 dark:text-white leading-snug">
                {message.title}
              </h3>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onNextMessage}
                aria-label={isEn ? 'Next motivational message' : 'رسالة تحفيزية أخرى'}
                title={isEn ? 'Another reminder' : 'رسالة أخرى'}
                className="w-8 h-8 rounded-lg bg-white/80 dark:bg-black/30 border border-zinc-200 dark:border-white/10 hover:border-zinc-500 text-zinc-600 dark:text-zinc-300 flex items-center justify-center cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onDismissToday}
                aria-label={isEn ? 'Dismiss for today' : 'إخفاء التنبيه اليوم'}
                title={isEn ? 'Dismiss for today' : 'إخفاء اليوم'}
                className="w-8 h-8 rounded-lg bg-white/80 dark:bg-black/30 border border-zinc-200 dark:border-white/10 hover:border-zinc-500 text-zinc-600 dark:text-zinc-300 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {message.body}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onLogPrayer(evaluation.targetPrayer!, prayerLabel)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${actionBtnClasses}`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{message.actionLabel}</span>
            </button>

            <button
              type="button"
              onClick={onOpenDeeni}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-white/15 hover:border-zinc-950 dark:hover:border-white/50 text-xs font-bold text-zinc-900 dark:text-zinc-100 transition-colors cursor-pointer"
            >
              {isEn ? 'All Prayers' : 'كل الصلوات'}
            </button>

            <button
              type="button"
              onClick={() => onSnooze(15)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-transparent border border-zinc-300/80 dark:border-white/15 hover:border-zinc-500 text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{isEn ? 'Remind in 15m' : 'فكّرني بعد 15 د'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PrayerReminderControlsProps {
  settings: PrayerReminderSettings;
  lang: AppLanguage;
  onChange: (next: PrayerReminderSettings) => void;
  onEnableBrowser: () => void;
  onTestReminder: () => void;
}

export function PrayerReminderControls({
  settings,
  lang,
  onChange,
  onEnableBrowser,
  onTestReminder,
}: PrayerReminderControlsProps) {
  const isEn = lang === 'en';
  const permission = getBrowserNotificationPermission();

  const toneOptions: { id: PrayerReminderTone; label: string }[] = isEn
    ? [
        { id: 'mixed', label: 'Mixed' },
        { id: 'reward', label: 'Rewards' },
        { id: 'motivational', label: 'Motivation' },
        { id: 'gentle', label: 'Gentle' },
      ]
    : [
        { id: 'mixed', label: 'متنوع' },
        { id: 'reward', label: 'مكافآت U' },
        { id: 'motivational', label: 'تحفيزي' },
        { id: 'gentle', label: 'تنبيه لطيف' },
      ];

  const intervalOptions: { value: PrayerReminderInterval; label: string }[] = isEn
    ? [
        { value: 15, label: '15m' },
        { value: 30, label: '30m' },
        { value: 45, label: '45m' },
        { value: 60, label: '1h' },
      ]
    : [
        { value: 15, label: '15 د' },
        { value: 30, label: '30 د' },
        { value: 45, label: '45 د' },
        { value: 60, label: 'ساعة' },
      ];

  return (
    <div className="rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] p-4 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <p className="text-sm font-bold text-zinc-950 dark:text-white inline-flex items-center gap-1.5">
            {settings.enabled ? (
              <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <BellOff className="w-4 h-4 text-zinc-400" />
            )}
            <span>
              {isEn ? 'Prayer Reminders & Motivation' : 'إشعارات وتذكير الصلاة'}
            </span>
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {isEn
              ? 'Get alerts, motivation, and reward reminders whenever a prayer is still unlogged today.'
              : 'تنبيهات وتحفيز وتذكير بالمكافأة لما يكون في صلاة لسه ما صلّيتهاش اليوم.'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label={isEn ? 'Prayer Reminders' : 'إشعارات الصلاة'}
          onClick={() => onChange({ ...settings, enabled: !settings.enabled })}
          className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer flex items-center ${
            settings.enabled
              ? 'bg-emerald-600 justify-end'
              : 'bg-zinc-300 dark:bg-zinc-700 justify-start'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
        </button>
      </div>

      {settings.enabled && (
        <div className="space-y-3.5 pt-2 border-t border-zinc-200 dark:border-[#202020]">
          {/* Tone Selector */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              {isEn ? 'Reminder Style' : 'نوع رسائل التنبيه'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {toneOptions.map((opt) => {
                const active = settings.tone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...settings, tone: opt.id })}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-zinc-50 dark:bg-[#191919] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2b2b2b] hover:border-zinc-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interval Selector */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              {isEn ? 'Remind Every' : 'تكرار التنبيه كل'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {intervalOptions.map((opt) => {
                const active = settings.intervalMinutes === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      onChange({ ...settings, intervalMinutes: opt.value })
                    }
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-zinc-50 dark:bg-[#191919] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2b2b2b] hover:border-zinc-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Browser / Device Notifications */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                {isEn ? 'Device / Browser Alerts' : 'إشعارات المتصفح والجهاز'}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {permission === 'unsupported'
                  ? isEn
                    ? 'Not supported in this browser (in-app alerts still work).'
                    : 'غير مدعوم في هذا المتصفح (التنبيهات داخل التطبيق تعمل دائماً).'
                  : permission === 'denied'
                    ? isEn
                      ? 'Blocked in browser settings. In-app alerts still work.'
                      : 'مرفوض من إعدادات المتصفح. التنبيهات داخل التطبيق مستمرة.'
                    : permission === 'granted' && settings.browserEnabled
                      ? isEn
                        ? 'Enabled for missed-prayer notifications.'
                        : 'مفعّل لإرسال تنبيهات الصلاة على جهازك.'
                      : isEn
                        ? 'Optional system alert even if you switch tabs.'
                        : 'تنبيه خارجي على الجهاز حتى لو فتحت تبويب تاني.'}
              </p>
            </div>

            {permission !== 'unsupported' && permission !== 'denied' && (
              <button
                type="button"
                onClick={onEnableBrowser}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  settings.browserEnabled && permission === 'granted'
                    ? 'bg-emerald-600/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-zinc-100 dark:bg-[#1a1a1a] border-zinc-300 dark:border-[#2e2e2e] text-zinc-900 dark:text-white hover:border-zinc-500'
                }`}
              >
                {settings.browserEnabled && permission === 'granted'
                  ? isEn
                    ? 'Disable Alerts'
                    : 'إيقاف إشعارات الجهاز'
                  : isEn
                    ? 'Enable Alerts'
                    : 'تفعيل إشعارات الجهاز'}
              </button>
            )}
          </div>

          {/* Test Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={onTestReminder}
              className="min-h-[38px] px-3.5 rounded-lg bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>{isEn ? 'Send Test Reminder' : 'جرّب إشعار صلاة الآن'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
