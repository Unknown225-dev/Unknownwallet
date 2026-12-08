import {
  MediaPlatform,
  PrayerKey,
  PrayersMap,
  TransactionRecord,
  TransactionType,
  UserAccount,
  UserPreferences,
  WalletStore,
} from './types';

const STORAGE_KEY = 'unknown_u_wallet_v2';
export const STARTING_BALANCE = 250;
export const PRAYER_REWARD = 100;
export const GAME_WIN_REWARD = 50;
export const OATH_PENALTY = 90;
export const TASBIH_STEP = 10;
export const TASBIH_REWARD = 10;

export const DEFAULT_PREFERENCES: UserPreferences = {
  soundEnabled: true,
  coinAutoSpin: true,
  showStatusBar: true,
};

export const PRAYER_META: { key: PrayerKey; label: string; timeHint: string }[] = [
  { key: 'fajr', label: 'صلاة الفجر', timeHint: 'الفجر' },
  { key: 'dhuhr', label: 'صلاة الظهر', timeHint: 'منتصف اليوم' },
  { key: 'asr', label: 'صلاة العصر', timeHint: 'بعد الظهر' },
  { key: 'maghrib', label: 'صلاة المغرب', timeHint: 'الغروب' },
  { key: 'isha', label: 'صلاة العشاء', timeHint: 'المساء' },
];

export const TRANSACTION_LABELS: Record<TransactionType, string> = {
  prayer: 'صلاة',
  game: 'لعبة',
  task: 'مهمة',
  tasbih: 'سبحة',
  penalty: 'خصم',
  transfer_out: 'تحويل صادر',
  transfer_in: 'تحويل وارد',
  conditional_out: 'تحويل مشروط صادر',
  conditional_in: 'استلام تحويل مشروط',
  welcome: 'رصيد ترحيبي',
};

export interface BalanceTierInfo {
  label: string;
  rangeText: string;
  progressPercent: number;
  nextLabel: string | null;
  remainingToNext: number;
  activeIndex: number;
}

export const BALANCE_TIERS = [
  { min: 0, max: 100, label: 'الحمدلله', rangeText: '0 - 100 U' },
  { min: 1000, max: 10000, label: 'ما شاء الله', rangeText: '1,000 - 10,000 U' },
  { min: 10000, max: 100000, label: 'بلاش حسد بقى', rangeText: '10,000 - 100,000 U' },
  { min: 1000000, max: Infinity, label: 'تبارك الله · أسطورة U', rangeText: '1,000,000+ U' },
];

export function getBalanceTierInfo(balance: number): BalanceTierInfo {
  const safe = Math.max(0, balance);

  if (safe < 1000) {
    const percent =
      safe <= 100
        ? Math.min(25, (safe / 100) * 25)
        : 25 + ((safe - 100) / 900) * 10;
    return {
      label: 'الحمدلله',
      rangeText: safe <= 100 ? '0 - 100 U' : '0 - 1,000 U',
      progressPercent: Math.round(percent),
      nextLabel: 'ما شاء الله',
      remainingToNext: 1000 - safe,
      activeIndex: 0,
    };
  }

  if (safe < 10000) {
    const seg = (safe - 1000) / 9000;
    return {
      label: 'ما شاء الله',
      rangeText: '1,000 - 10,000 U',
      progressPercent: Math.round(35 + seg * 25),
      nextLabel: 'بلاش حسد بقى',
      remainingToNext: 10000 - safe,
      activeIndex: 1,
    };
  }

  if (safe < 1000000) {
    const seg =
      safe <= 100000
        ? ((safe - 10000) / 90000) * 20
        : 20 + ((safe - 100000) / 900000) * 10;
    return {
      label: 'بلاش حسد بقى',
      rangeText: safe <= 100000 ? '10,000 - 100,000 U' : '10,000 - 1,000,000 U',
      progressPercent: Math.round(60 + seg),
      nextLabel: 'تبارك الله · أسطورة U',
      remainingToNext: 1000000 - safe,
      activeIndex: 2,
    };
  }

  return {
    label: 'تبارك الله · أسطورة U',
    rangeText: '1,000,000 - بلا حدود',
    progressPercent: 100,
    nextLabel: null,
    remainingToNext: 0,
    activeIndex: 3,
  };
}

export function playSoundEffect(
  kind: 'tap' | 'reward' | 'penalty',
  enabled: boolean
): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (kind === 'tap') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (kind === 'reward') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(140, now + 0.12);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    osc.onended = () => {
      ctx.close().catch(() => undefined);
    };
  } catch {
    // Ignore audio context restriction errors
  }
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyPrayers(): PrayersMap {
  return {
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  };
}

export function buildNewUser(params: {
  name: string;
  username: string;
  password: string;
}): UserAccount {
  const now = new Date().toISOString();
  const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    id,
    name: params.name.trim(),
    username: params.username.trim().toLowerCase(),
    password: params.password,
    balance: STARTING_BALANCE,
    tasbihTotal: 0,
    lastPrayerDate: getTodayDateKey(),
    prayers: createEmptyPrayers(),
    tasks: [],
    preferences: { ...DEFAULT_PREFERENCES },
    transactions: [
      {
        id: `tx-welcome-${Date.now()}`,
        title: 'رصيد البداية عند التسجيل',
        type: 'welcome',
        amount: STARTING_BALANCE,
        timestamp: now,
      },
    ],
    createdAt: now,
  };
}

export function loadStore(): WalletStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        users: {},
        activeUserId: null,
        conditionalTransfers: [],
        pendingDirectTransfers: [],
      };
    }
    const parsed = JSON.parse(raw) as WalletStore;
    if (!parsed || typeof parsed.users !== 'object') {
      return {
        users: {},
        activeUserId: null,
        conditionalTransfers: [],
        pendingDirectTransfers: [],
      };
    }
    const today = getTodayDateKey();
    const syncedUsers: Record<string, UserAccount> = {};
    for (const [uid, user] of Object.entries(parsed.users)) {
      if (uid.startsWith('demo-') || uid.startsWith('guest-')) continue;
      const cleanTasks = Array.isArray(user.tasks)
        ? user.tasks.filter(
            (t) => !t.id.startsWith('sample-') && !t.id.startsWith('starter-')
          )
        : [];
      syncedUsers[uid] =
        user.lastPrayerDate !== today
          ? {
              ...user,
              tasks: cleanTasks,
              preferences: { ...DEFAULT_PREFERENCES, ...user.preferences },
              lastPrayerDate: today,
              prayers: createEmptyPrayers(),
            }
          : {
              ...user,
              tasks: cleanTasks,
              preferences: { ...DEFAULT_PREFERENCES, ...user.preferences },
            };
    }

    return {
      users: syncedUsers,
      activeUserId:
        parsed.activeUserId && syncedUsers[parsed.activeUserId]
          ? parsed.activeUserId
          : null,
      conditionalTransfers: Array.isArray(parsed.conditionalTransfers)
        ? parsed.conditionalTransfers
        : [],
      pendingDirectTransfers: Array.isArray(parsed.pendingDirectTransfers)
        ? parsed.pendingDirectTransfers
        : [],
    };
  } catch {
    return {
      users: {},
      activeUserId: null,
      conditionalTransfers: [],
      pendingDirectTransfers: [],
    };
  }
}

export function saveStore(store: WalletStore): void {
  try {
    const sanitizedUsers: Record<string, UserAccount> = {};
    for (const [uid, user] of Object.entries(store.users)) {
      sanitizedUsers[uid] = {
        ...user,
        tasks: user.tasks.map((t) =>
          t.mediaUrl?.startsWith('blob:') ? { ...t, mediaUrl: undefined } : t
        ),
      };
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        users: sanitizedUsers,
        activeUserId: store.activeUserId,
        conditionalTransfers: store.conditionalTransfers,
        pendingDirectTransfers: store.pendingDirectTransfers,
      })
    );
  } catch {
    // Ignore quota errors gracefully
  }
}

export function detectMediaPlatform(url?: string): MediaPlatform {
  if (!url) return 'none';
  const clean = url.trim().toLowerCase();
  if (!clean) return 'none';
  if (clean.startsWith('blob:') || clean.endsWith('.mp4') || clean.includes('.mp4?')) {
    return 'mp4';
  }
  if (clean.includes('youtube.com') || clean.includes('youtu.be')) {
    return 'youtube';
  }
  if (clean.includes('tiktok.com')) {
    return 'tiktok';
  }
  if (clean.includes('twitter.com') || clean.includes('x.com')) {
    return 'x';
  }
  return 'link';
}

export function extractYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return url;
      }
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function formatTimestampArabic(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return '';
  }
}

export function makeTransaction(params: {
  title: string;
  type: TransactionType;
  amount: number;
  note?: string;
  counterparty?: string;
}): TransactionRecord {
  return {
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: params.title,
    type: params.type,
    amount: params.amount,
    timestamp: new Date().toISOString(),
    note: params.note,
    counterparty: params.counterparty,
  };
}
