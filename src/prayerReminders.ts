import { AppLanguage, PrayerKey, PrayersMap } from './types';

export type PrayerReminderTone = 'mixed' | 'reward' | 'motivational' | 'gentle';
export type PrayerReminderInterval = 15 | 30 | 45 | 60;

export interface PrayerReminderSettings {
  enabled: boolean;
  tone: PrayerReminderTone;
  intervalMinutes: PrayerReminderInterval;
  browserEnabled: boolean;
}

export const DEFAULT_PRAYER_REMINDER_SETTINGS: PrayerReminderSettings = {
  enabled: true,
  tone: 'mixed',
  intervalMinutes: 30,
  browserEnabled: false,
};

const SETTINGS_KEY_PREFIX = 'u_wallet_prayer_reminder_settings_v1:';
const STATE_KEY_PREFIX = 'u_wallet_prayer_reminder_state_v1:';

interface PrayerReminderRuntimeState {
  lastRemindedAt: number;
  snoozeUntil: number;
  dismissedDateKey: string;
  rotationIndex: number;
}

// Approximate local start times (minutes since midnight) to spot overdue/missed prayers
const PRAYER_SCHEDULE: { key: PrayerKey; startMinutes: number }[] = [
  { key: 'fajr', startMinutes: 4 * 60 + 30 }, // 04:30
  { key: 'dhuhr', startMinutes: 12 * 60 }, // 12:00
  { key: 'asr', startMinutes: 15 * 60 + 15 }, // 15:15
  { key: 'maghrib', startMinutes: 18 * 60 }, // 18:00
  { key: 'isha', startMinutes: 19 * 60 + 30 }, // 19:30
];

const PRAYER_NAMES_AR: Record<PrayerKey, string> = {
  fajr: 'صلاة الفجر',
  dhuhr: 'صلاة الظهر',
  asr: 'صلاة العصر',
  maghrib: 'صلاة المغرب',
  isha: 'صلاة العشاء',
};

const PRAYER_NAMES_EN: Record<PrayerKey, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export interface PrayerReminderEvaluation {
  allCompleted: boolean;
  completedCount: number;
  remainingPrayers: PrayerKey[];
  overduePrayers: PrayerKey[];
  targetPrayer: PrayerKey | null;
  targetIsOverdue: boolean;
  waitingReward: number;
}

export function getPrayerLabel(key: PrayerKey, lang: AppLanguage): string {
  return lang === 'en' ? PRAYER_NAMES_EN[key] : PRAYER_NAMES_AR[key];
}

export function evaluatePrayerStatus(
  prayers: PrayersMap,
  prayerReward: number,
  now: Date = new Date()
): PrayerReminderEvaluation {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const remainingPrayers: PrayerKey[] = [];
  const overduePrayers: PrayerKey[] = [];

  for (const item of PRAYER_SCHEDULE) {
    if (!prayers[item.key]) {
      remainingPrayers.push(item.key);
      if (nowMinutes >= item.startMinutes) {
        overduePrayers.push(item.key);
      }
    }
  }

  const completedCount = PRAYER_SCHEDULE.length - remainingPrayers.length;
  const allCompleted = remainingPrayers.length === 0;
  // Prioritize the earliest overdue prayer; if none are overdue yet, suggest the first remaining
  const targetPrayer = overduePrayers[0] ?? remainingPrayers[0] ?? null;
  const targetIsOverdue = overduePrayers.length > 0;
  const waitingReward = remainingPrayers.length * prayerReward;

  return {
    allCompleted,
    completedCount,
    remainingPrayers,
    overduePrayers,
    targetPrayer,
    targetIsOverdue,
    waitingReward,
  };
}

export interface PrayerReminderMessage {
  kind: 'reward' | 'motivational' | 'gentle';
  badge: string;
  title: string;
  body: string;
  actionLabel: string;
}

export function buildPrayerReminderMessage(params: {
  evaluation: PrayerReminderEvaluation;
  prayerReward: number;
  tone: PrayerReminderTone;
  lang: AppLanguage;
  rotationIndex: number;
}): PrayerReminderMessage {
  const { evaluation, prayerReward, tone, lang, rotationIndex } = params;
  const isEn = lang === 'en';
  const targetKey = evaluation.targetPrayer ?? 'fajr';
  const prayerName = getPrayerLabel(targetKey, lang);
  const overdueCount = evaluation.overduePrayers.length;
  const remainingCount = evaluation.remainingPrayers.length;
  const waitingReward = evaluation.waitingReward;

  const effectiveKind: 'reward' | 'motivational' | 'gentle' =
    tone === 'mixed'
      ? (['reward', 'motivational', 'gentle'] as const)[
          Math.abs(rotationIndex) % 3
        ]
      : tone;

  const idx = Math.abs(rotationIndex);

  if (isEn) {
    if (effectiveKind === 'reward') {
      const variants = [
        {
          title: `${prayerName} is waiting — +${prayerReward} U ready!`,
          body:
            overdueCount > 0
              ? `You have ${overdueCount} overdue prayer${overdueCount > 1 ? 's' : ''}. Pray now and claim up to +${waitingReward} U waiting in your wallet.`
              : `Stay ahead today! Log ${prayerName} and collect +${prayerReward} U instantly.`,
        },
        {
          title: `Don’t leave +${waitingReward} U on the table`,
          body: `${remainingCount} prayer${remainingCount > 1 ? 's' : ''} left today. Complete ${prayerName} now to earn +${prayerReward} U and boost your discipline.`,
        },
      ];
      const chosen = variants[idx % variants.length];
      return {
        kind: 'reward',
        badge: `+${prayerReward} U Reward`,
        title: chosen.title,
        body: chosen.body,
        actionLabel: `Log ${prayerName}`,
      };
    }

    if (effectiveKind === 'motivational') {
      const variants = [
        {
          title: `5 minutes for ${prayerName} changes your whole day`,
          body:
            overdueCount > 0
              ? `Don’t let procrastination win — stand up, make wudu, and protect your streak (+${prayerReward} U).`
              : `Keep your character strong! Completing ${prayerName} keeps your daily momentum high.`,
        },
        {
          title: `Strong people don’t skip their prayers`,
          body: `You’ve done ${evaluation.completedCount}/5 today. Finish ${prayerName} and earn +${prayerReward} U toward your next goal.`,
        },
      ];
      const chosen = variants[idx % variants.length];
      return {
        kind: 'motivational',
        badge: 'Motivation',
        title: chosen.title,
        body: chosen.body,
        actionLabel: `Pray & Log ${prayerName}`,
      };
    }

    const variants = [
      {
        title: `Gentle reminder for ${prayerName}`,
        body: `Pause for a calm moment of peace and connection. ${remainingCount} prayer${remainingCount > 1 ? 's' : ''} left today (+${prayerReward} U each).`,
      },
      {
        title: `Time to reconnect — ${prayerName}`,
        body: `Your day feels lighter after prayer. Take a short break now and record it (+${prayerReward} U).`,
      },
    ];
    const chosen = variants[idx % variants.length];
    return {
      kind: 'gentle',
      badge: 'Prayer Alert',
      title: chosen.title,
      body: chosen.body,
      actionLabel: `Log ${prayerName}`,
    };
  }

  // Arabic (warm, motivating Egyptian-friendly tone)
  if (effectiveKind === 'reward') {
    const variants = [
      {
        title: `${prayerName} مستنياك.. ومكافأة +${prayerReward} U جاهزة!`,
        body:
          overdueCount > 0
            ? `عندك ${overdueCount === 1 ? 'صلاة متأخرة' : `${overdueCount} صلوات لسه ما اتصلتش`} النهاردة. قوم صلّي دلوقتي واكسب لحد +${waitingReward} U!`
            : `لسه باقي ${remainingCount} صلوات اليوم. صلّي ${prayerName} وسجّلها عشان تاخد +${prayerReward} U فوراً.`,
      },
      {
        title: `متسيبش +${waitingReward} U تضيع منك النهاردة`,
        body: `كل صلاة بتسجّلها بتزود رصيدك +${prayerReward} U وبترفع تقييم شخصيتك. ابدأ بـ ${prayerName} دلوقتي!`,
      },
    ];
    const chosen = variants[idx % variants.length];
    return {
      kind: 'reward',
      badge: `مكافأة +${prayerReward} U`,
      title: chosen.title,
      body: chosen.body,
      actionLabel: `سجّل ${prayerName}`,
    };
  }

  if (effectiveKind === 'motivational') {
    const variants = [
      {
        title: `٥ دقايق لـ ${prayerName} هتغيّر يومك كله`,
        body:
          overdueCount > 0
            ? `متخلّيش الكسل يغلبك! قوم اتوضأ وصلّي وحافظ على إن شخصيتك تفضل جامدة (+${prayerReward} U).`
            : `إنجازك النهاردة ${evaluation.completedCount} من 5 — كمّل طريقك وصلّي ${prayerName} (+${prayerReward} U).`,
      },
      {
        title: `الجامد مبيأجّلش صلاته!`,
        body: `لو سايب ${prayerName}، خد نفس وقوم صلّيها دلوقتي. الأجر عند ربنا كبير، وفي المحفظة +${prayerReward} U مستنيينك.`,
      },
    ];
    const chosen = variants[idx % variants.length];
    return {
      kind: 'motivational',
      badge: 'تحفيز',
      title: chosen.title,
      body: chosen.body,
      actionLabel: `صلّي وسجّل ${prayerName}`,
    };
  }

  const variants = [
    {
      title: `تذكير هادي بـ ${prayerName}`,
      body: `افصل عن دوشة اليوم لدقايق وارتاح بالصلاة. باقي ${remainingCount} صلوات اليوم (+${prayerReward} U لكل صلاة).`,
    },
    {
      title: `يا باغي الخير أقبل.. حان وقت ${prayerName}`,
      body: `الصلاة نور وبركة في وقتك ورزقك. قوم صلّيها وسجّلها بعد ما تخلّص (+${prayerReward} U).`,
    },
  ];
  const chosen = variants[idx % variants.length];
  return {
    kind: 'gentle',
    badge: 'تنبيه صلاة',
    title: chosen.title,
    body: chosen.body,
    actionLabel: `سجّل ${prayerName}`,
  };
}

export function loadPrayerReminderSettings(userId: string): PrayerReminderSettings {
  try {
    const raw = localStorage.getItem(`${SETTINGS_KEY_PREFIX}${userId}`);
    if (!raw) return { ...DEFAULT_PRAYER_REMINDER_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<PrayerReminderSettings>;
    const tone: PrayerReminderTone =
      parsed.tone === 'reward' ||
      parsed.tone === 'motivational' ||
      parsed.tone === 'gentle'
        ? parsed.tone
        : 'mixed';
    const intervalMinutes: PrayerReminderInterval =
      parsed.intervalMinutes === 15 ||
      parsed.intervalMinutes === 45 ||
      parsed.intervalMinutes === 60
        ? parsed.intervalMinutes
        : 30;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      tone,
      intervalMinutes,
      browserEnabled: Boolean(parsed.browserEnabled),
    };
  } catch {
    return { ...DEFAULT_PRAYER_REMINDER_SETTINGS };
  }
}

export function savePrayerReminderSettings(
  userId: string,
  settings: PrayerReminderSettings
): void {
  try {
    localStorage.setItem(`${SETTINGS_KEY_PREFIX}${userId}`, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadPrayerReminderRuntimeState(
  userId: string
): PrayerReminderRuntimeState {
  try {
    const raw = localStorage.getItem(`${STATE_KEY_PREFIX}${userId}`);
    if (!raw) {
      return {
        lastRemindedAt: 0,
        snoozeUntil: 0,
        dismissedDateKey: '',
        rotationIndex: 0,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PrayerReminderRuntimeState>;
    return {
      lastRemindedAt: Number(parsed.lastRemindedAt) || 0,
      snoozeUntil: Number(parsed.snoozeUntil) || 0,
      dismissedDateKey:
        typeof parsed.dismissedDateKey === 'string' ? parsed.dismissedDateKey : '',
      rotationIndex: Number(parsed.rotationIndex) || 0,
    };
  } catch {
    return {
      lastRemindedAt: 0,
      snoozeUntil: 0,
      dismissedDateKey: '',
      rotationIndex: 0,
    };
  }
}

export function savePrayerReminderRuntimeState(
  userId: string,
  state: PrayerReminderRuntimeState
): void {
  try {
    localStorage.setItem(`${STATE_KEY_PREFIX}${userId}`, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function getBrowserNotificationPermission():
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserPrayerNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    new Notification(title, {
      body,
      tag: 'u-wallet-prayer-reminder',
    });
    return true;
  } catch {
    return false;
  }
}
