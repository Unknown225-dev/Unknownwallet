import {
  AppFontSize,
  AppLanguage,
  AppTheme,
  CommunityState,
  HabitChallenge,
  MediaPlatform,
  PrayerKey,
  PrayersMap,
  TransactionRecord,
  TransactionType,
  UserAccount,
  UserCosmetics,
  UserPreferences,
  WalletStore,
} from './types';
import { DEFAULT_FACE } from './storeCatalog';

const STORAGE_KEY = 'unknown_u_wallet_v2';
export const UI_PREFS_STORAGE_KEY = 'unknown_ui_prefs_v1';
export const STARTING_BALANCE = 250;
export const PRAYER_REWARD = 55;
export const TASK_REWARD = 25;
export const TASKS_MILESTONE_STEP = 10;
export const TASKS_MILESTONE_REWARD = 0.3;
export const GAME_WIN_REWARD = 5;
export const OATH_PENALTY = 90;
export const TASBIH_STEP = 10;
export const TASBIH_REWARD = 10;
export const GROUP_INITIAL_TREASURY = 1000;
export const UOLLAR_EXCHANGE_RATE = 100; // 100 U = 1 uollar
export const EFB_DONATION_URL = 'https://www.efb.eg/ar/program/general-donation';
export const EFB_DONATION_REWARD = 10000;
export const GAZA_RELIEF_URL =
  'https://www.efb.eg/ar/program/urgent-relief-campaign-for-the-people-of-gaza';
export const GAZA_RELIEF_REWARD = 10000;
export const APP_PUBLIC_SHARE_URL = 'https://unknownwallet.ai.studio';
export const APP_SHARE_REWARD = 100;
export const HABIT_CHALLENGE_MIN_DAYS = 30;
export const HABIT_CHALLENGE_MAX_DAYS = 90;
export const HABIT_CHALLENGE_30_DAY_REWARD = 30;
export const HABIT_CHALLENGE_MAX_SAVED = 20;
export const OFFICIAL_CONTACT_EMAIL = 'ahmedsigma778@gmail.com';

export function isValidEmailAddress(email: string): boolean {
  const clean = email.trim();
  if (!clean || clean.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

export function normalizeHabitChallenges(raw: unknown): HabitChallenge[] {
  if (!Array.isArray(raw)) return [];
  const result: HabitChallenge[] = [];
  for (const item of raw.slice(0, HABIT_CHALLENGE_MAX_SAVED)) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Partial<HabitChallenge>;
    const id = typeof row.id === 'string' ? row.id.trim().slice(0, 128) : '';
    const title = typeof row.title === 'string' ? row.title.trim().slice(0, 120) : '';
    if (!id || !title) continue;
    const rawDays = Number(row.targetDays ?? HABIT_CHALLENGE_MIN_DAYS);
    const targetDays = Math.max(
      HABIT_CHALLENGE_MIN_DAYS,
      Math.min(
        HABIT_CHALLENGE_MAX_DAYS,
        Number.isFinite(rawDays) ? Math.floor(rawDays) : HABIT_CHALLENGE_MIN_DAYS
      )
    );
    const goodHabits = Array.isArray(row.goodHabits)
      ? row.goodHabits
          .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
          .map((h) => h.trim().slice(0, 120))
          .slice(0, 8)
      : [];
    const badHabits = Array.isArray(row.badHabits)
      ? row.badHabits
          .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
          .map((h) => h.trim().slice(0, 120))
          .slice(0, 8)
      : [];
    const uniqueDayKeys = Array.isArray(row.completedDayKeys)
      ? Array.from(
          new Set(
            row.completedDayKeys
              .filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
              .map((d) => d.trim().slice(0, 20))
          )
        ).slice(0, targetDays)
      : [];
    const relapseRaw = Number(row.relapseCount ?? 0);
    const relapseCount =
      Number.isFinite(relapseRaw) && relapseRaw > 0 ? Math.min(999, Math.floor(relapseRaw)) : 0;
    const normalized: HabitChallenge = {
      id,
      title,
      targetDays,
      goodHabits,
      badHabits,
      completedDayKeys: uniqueDayKeys,
      rewardAmount: targetDays,
      rewardClaimed: Boolean(row.rewardClaimed),
      createdAt:
        typeof row.createdAt === 'string' && row.createdAt
          ? row.createdAt
          : new Date().toISOString(),
    };
    if (relapseCount > 0) {
      normalized.relapseCount = relapseCount;
    }
    if (typeof row.lastResetAt === 'string' && row.lastResetAt) {
      normalized.lastResetAt = row.lastResetAt;
    }
    if (typeof row.claimedAt === 'string' && row.claimedAt) {
      normalized.claimedAt = row.claimedAt;
    }
    result.push(normalized);
  }
  return result;
}

export function roundU(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatU(value: number): string {
  return roundU(value).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function toMemberUid(userId: string): string {
  return userId.startsWith('google-') ? userId.slice('google-'.length) : userId;
}

export function isFirebaseMemberUid(uid: string): boolean {
  return Boolean(uid) && !uid.startsWith('user-') && uid !== 'admin-unknown';
}

export function buildCanonicalFriendshipId(uidA: string, uidB: string): string {
  const pair = [uidA, uidB].sort();
  return `${pair[0]}__${pair[1]}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export const DEFAULT_PASSCODE_EXAMPLE = '1234';
const PASSCODE_SALT = 'unknown-wallet-passcode-v1';

function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function hashWalletPasscode(passcode: string): string {
  const normalized = passcode.trim();
  if (!normalized) return '';
  return sha256Hex(`${PASSCODE_SALT}:${normalized}`);
}

export function verifyWalletPasscode(candidate: string, expectedHash?: string): boolean {
  if (!expectedHash) return false;
  const candidateHex = hashWalletPasscode(candidate);
  if (!candidateHex || candidateHex.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidateHex.length; i++) {
    diff |= candidateHex.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  soundEnabled: true,
  notificationsEnabled: true,
  coinAutoSpin: true,
  showStatusBar: true,
  language: 'ar',
  theme: 'dark',
  fontSize: 'normal',
  buttonShape: 'rounded',
  cardShape: 'rounded',
  accentColor: 'default',
  fontFamily: 'cairo',
  bgStyle: 'solid',
  reduceMotion: false,
  passcodeEnabled: false,
  passcodeHash: '',
};

export interface UiPrefs {
  language: AppLanguage;
  theme: AppTheme;
  fontSize: AppFontSize;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  buttonShape: import('./appAppearance').AppButtonShape;
  cardShape: import('./appAppearance').AppCardShape;
  accentColor: import('./appAppearance').AppAccentColor;
  fontFamily: import('./appAppearance').AppFontFamily;
  bgStyle: import('./appAppearance').AppBgStyle;
  reduceMotion: boolean;
}

export const DEFAULT_UI_PREFS: UiPrefs = {
  language: 'ar',
  theme: 'dark',
  fontSize: 'normal',
  notificationsEnabled: true,
  soundEnabled: true,
  buttonShape: 'rounded',
  cardShape: 'rounded',
  accentColor: 'default',
  fontFamily: 'cairo',
  bgStyle: 'solid',
  reduceMotion: false,
};

function sanitizeFontSize(value: unknown): AppFontSize {
  if (value === 'small' || value === 'large') return value;
  return 'normal';
}

export function loadUiPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_UI_PREFS };
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    const appearance = {
      buttonShape:
        parsed.buttonShape === 'pill' ||
        parsed.buttonShape === 'soft' ||
        parsed.buttonShape === 'sharp'
          ? parsed.buttonShape
          : 'rounded',
      cardShape:
        parsed.cardShape === 'extra_round' ||
        parsed.cardShape === 'soft' ||
        parsed.cardShape === 'sharp'
          ? parsed.cardShape
          : 'rounded',
      accentColor:
        parsed.accentColor === 'crimson' ||
        parsed.accentColor === 'emerald' ||
        parsed.accentColor === 'blue' ||
        parsed.accentColor === 'amber' ||
        parsed.accentColor === 'violet' ||
        parsed.accentColor === 'cyan'
          ? parsed.accentColor
          : 'default',
      fontFamily:
        parsed.fontFamily === 'tajawal' ||
        parsed.fontFamily === 'changa' ||
        parsed.fontFamily === 'kufi' ||
        parsed.fontFamily === 'amiri' ||
        parsed.fontFamily === 'ruqaa'
          ? parsed.fontFamily
          : 'cairo',
      bgStyle:
        parsed.bgStyle === 'dotted' ||
        parsed.bgStyle === 'grid' ||
        parsed.bgStyle === 'glow'
          ? parsed.bgStyle
          : 'solid',
      reduceMotion: Boolean(parsed.reduceMotion),
    } as const;
    return {
      language: parsed.language === 'en' ? 'en' : 'ar',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      fontSize: sanitizeFontSize(parsed.fontSize),
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean'
          ? parsed.notificationsEnabled
          : true,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      ...appearance,
    };
  } catch {
    return { ...DEFAULT_UI_PREFS };
  }
}

export function saveUiPrefs(prefs: UiPrefs): void {
  try {
    localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function clearLocalAppData(preserveWalletStore: boolean): number {
  let removedCount = 0;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      // Preserve Firebase auth/internal keys so cloud sessions stay intact
      if (key.startsWith('firebase:') || key.startsWith('firebaseLocalStorage')) {
        continue;
      }
      // Preserve admin security config so admin login is not unexpectedly reset
      if (key.includes('admin_security')) {
        continue;
      }
      // Optionally keep local wallet store if signed in with a local-only account
      if (preserveWalletStore && key === STORAGE_KEY) {
        continue;
      }
      keysToRemove.push(key);
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
      removedCount += 1;
    }
  } catch {
    // Ignore storage access errors
  }
  return removedCount;
}

export const DEFAULT_COSMETICS: UserCosmetics = {
  ownedItems: [],
  equippedBadges: [],
  equippedTitleId: null,
  equippedFrame: 'none',
  pixelNameEnabled: false,
  equippedAccent: 'mono',
  equippedFace: DEFAULT_FACE,
  highlightTransferPasses: 0,
  pinnedNotePasses: 0,
  suggestionPasses: 0,
  hasVoteBoost2x: false,
  backstageUnlocked: false,
  show67Companion: false,
  redeemedPerks: [],
};

export function normalizeCosmetics(raw?: Partial<UserCosmetics>): UserCosmetics {
  const ownedItems = Array.isArray(raw?.ownedItems) ? raw.ownedItems : [];
  return {
    ownedItems,
    equippedBadges: Array.isArray(raw?.equippedBadges) ? raw.equippedBadges : [],
    equippedTitleId: raw?.equippedTitleId ?? null,
    equippedFrame: raw?.equippedFrame === 'dashed_white' ? 'dashed_white' : 'none',
    pixelNameEnabled: Boolean(raw?.pixelNameEnabled),
    equippedAccent: raw?.equippedAccent === 'crimson' ? 'crimson' : 'mono',
    equippedFace: raw?.equippedFace || DEFAULT_FACE,
    highlightTransferPasses: Number(raw?.highlightTransferPasses ?? 0),
    pinnedNotePasses: Number(raw?.pinnedNotePasses ?? 0),
    suggestionPasses: Number(raw?.suggestionPasses ?? 0),
    hasVoteBoost2x: Boolean(raw?.hasVoteBoost2x),
    backstageUnlocked: Boolean(raw?.backstageUnlocked),
    show67Companion:
      typeof raw?.show67Companion === 'boolean'
        ? raw.show67Companion
        : ownedItems.includes('collectible_67_3d'),
    redeemedPerks: Array.isArray(raw?.redeemedPerks) ? raw.redeemedPerks : [],
  };
}

export const DEFAULT_COMMUNITY_STATE: CommunityState = {
  posts: [],
  pollVotes: [],
  dropClaims: {},
  upvotedPostIds: [],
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
  store_purchase: 'شراء من المتجر',
  convert_uollar: 'تحويل إلى uollar',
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

export function getTierMultiplierForBalance(balance: number): number {
  const { activeIndex } = getBalanceTierInfo(balance);
  return Math.pow(2, activeIndex); // 1x -> 2x -> 4x -> 8x
}

export function getPrayerRewardForBalance(balance: number): number {
  return PRAYER_REWARD * getTierMultiplierForBalance(balance);
}

export function getTaskRewardForBalance(balance: number): number {
  return TASK_REWARD * getTierMultiplierForBalance(balance);
}

export function getGameRewardForBalance(balance: number): number {
  return GAME_WIN_REWARD * getTierMultiplierForBalance(balance);
}

export type SoundEffectKind =
  | 'tap'
  | 'task'
  | 'transfer'
  | 'purchase'
  | 'reward'
  | 'notify'
  | 'penalty';

let sharedAudioContext: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === 'suspended') {
    void sharedAudioContext.resume().catch(() => undefined);
  }
  return sharedAudioContext;
}

function scheduleTone(
  ctx: AudioContext,
  opts: {
    type: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    startOffset: number;
    duration: number;
    peakGain: number;
  }
): void {
  const start = ctx.currentTime + opts.startOffset;
  const end = start + opts.duration;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.freqStart, start);
  if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, end);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(opts.peakGain, start + Math.min(0.015, opts.duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(end + 0.01);
}

const MONEY_SOUND_URL = '/assets/money-soundfx.mp3';
let cachedMoneyAudio: HTMLAudioElement | null = null;

function playMoneySoundFx(): boolean {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;
  try {
    if (!cachedMoneyAudio) {
      cachedMoneyAudio = new Audio(MONEY_SOUND_URL);
      cachedMoneyAudio.preload = 'auto';
      cachedMoneyAudio.volume = 0.75;
    }
    cachedMoneyAudio.currentTime = 0;
    const playPromise = cachedMoneyAudio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Ignore browser autoplay restrictions until user interacts
      });
    }
    return true;
  } catch {
    return false;
  }
}

export function playSoundEffect(
  kind: SoundEffectKind,
  enabled: boolean
): void {
  if (!enabled) return;
  if (kind === 'reward' || kind === 'transfer') {
    if (playMoneySoundFx()) return;
  }
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;

    if (kind === 'tap') {
      scheduleTone(ctx, {
        type: 'sine',
        freqStart: 540,
        freqEnd: 640,
        startOffset: 0,
        duration: 0.055,
        peakGain: 0.075,
      });
    } else if (kind === 'task') {
      scheduleTone(ctx, {
        type: 'triangle',
        freqStart: 523.25, // C5
        startOffset: 0,
        duration: 0.09,
        peakGain: 0.11,
      });
      scheduleTone(ctx, {
        type: 'triangle',
        freqStart: 783.99, // G5
        startOffset: 0.075,
        duration: 0.16,
        peakGain: 0.12,
      });
    } else if (kind === 'transfer') {
      scheduleTone(ctx, {
        type: 'sine',
        freqStart: 659.25, // E5
        freqEnd: 987.77, // B5
        startOffset: 0,
        duration: 0.1,
        peakGain: 0.11,
      });
      scheduleTone(ctx, {
        type: 'triangle',
        freqStart: 1318.51, // E6
        startOffset: 0.09,
        duration: 0.17,
        peakGain: 0.11,
      });
    } else if (kind === 'purchase') {
      scheduleTone(ctx, {
        type: 'sine',
        freqStart: 987.77, // B5
        startOffset: 0,
        duration: 0.07,
        peakGain: 0.1,
      });
      scheduleTone(ctx, {
        type: 'sine',
        freqStart: 1318.51, // E6
        startOffset: 0.065,
        duration: 0.14,
        peakGain: 0.11,
      });
    } else if (kind === 'reward') {
      scheduleTone(ctx, {
        type: 'triangle',
        freqStart: 587.33, // D5
        startOffset: 0,
        duration: 0.09,
        peakGain: 0.11,
      });
      scheduleTone(ctx, {
        type: 'triangle',
        freqStart: 739.99, // F#5
        startOffset: 0.07,
        duration: 0.09,
        peakGain: 0.11,
      });
      scheduleTone(ctx, {
        type: 'triangle',
        freqStart: 880, // A5
        startOffset: 0.14,
        duration: 0.18,
        peakGain: 0.12,
      });
    } else if (kind === 'notify') {
      scheduleTone(ctx, {
        type: 'sine',
        freqStart: 740,
        startOffset: 0,
        duration: 0.075,
        peakGain: 0.085,
      });
      scheduleTone(ctx, {
        type: 'sine',
        freqStart: 987.77,
        startOffset: 0.08,
        duration: 0.12,
        peakGain: 0.09,
      });
    } else {
      scheduleTone(ctx, {
        type: 'triangle',
        freqStart: 250,
        freqEnd: 170,
        startOffset: 0,
        duration: 0.14,
        peakGain: 0.1,
      });
      scheduleTone(ctx, {
        type: 'sine',
        freqStart: 165,
        freqEnd: 120,
        startOffset: 0.12,
        duration: 0.16,
        peakGain: 0.09,
      });
    }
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
  email?: string;
}): UserAccount {
  const now = new Date().toISOString();
  const today = getTodayDateKey();
  const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const cleanEmail =
    params.email && isValidEmailAddress(params.email)
      ? params.email.trim().slice(0, 160)
      : undefined;

  return {
    id,
    name: params.name.trim(),
    username: params.username.trim().toLowerCase(),
    password: params.password,
    ...(cleanEmail ? { email: cleanEmail } : {}),
    balance: STARTING_BALANCE,
    uollarBalance: 0,
    tasbihTotal: 0,
    completedTasksTotal: 0,
    lastPrayerDate: today,
    prayers: createEmptyPrayers(),
    tasks: [],
    preferences: { ...DEFAULT_PREFERENCES, ...loadUiPrefs() },
    cosmetics: { ...DEFAULT_COSMETICS },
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
        adminChallenges: [],
        community: { ...DEFAULT_COMMUNITY_STATE },
      };
    }
    const parsed = JSON.parse(raw) as WalletStore;
    if (!parsed || typeof parsed.users !== 'object') {
      return {
        users: {},
        activeUserId: null,
        conditionalTransfers: [],
        pendingDirectTransfers: [],
        adminChallenges: [],
        community: { ...DEFAULT_COMMUNITY_STATE },
      };
    }
    const today = getTodayDateKey();
    const syncedUsers: Record<string, UserAccount> = {};
    for (const [uid, user] of Object.entries(parsed.users)) {
      if (
        uid.startsWith('demo-') ||
        uid.startsWith('guest-') ||
        uid === 'admin-unknown' ||
        user.isAdmin
      ) {
        continue;
      }
      const cleanTasks = Array.isArray(user.tasks)
        ? user.tasks.filter(
            (t) => !t.id.startsWith('sample-') && !t.id.startsWith('starter-')
          )
        : [];
      const baseUser: UserAccount = {
        ...user,
        uollarBalance: roundU(Math.max(0, Number(user.uollarBalance ?? 0))),
        completedTasksTotal:
          typeof user.completedTasksTotal === 'number'
            ? user.completedTasksTotal
            : cleanTasks.filter((t) => t.completed).length,
        tasks: cleanTasks,
        habitChallenges: normalizeHabitChallenges(user.habitChallenges),
        preferences: { ...DEFAULT_PREFERENCES, ...user.preferences },
        cosmetics: normalizeCosmetics(user.cosmetics),
      };
      syncedUsers[uid] =
        user.lastPrayerDate !== today
          ? {
              ...baseUser,
              lastPrayerDate: today,
              prayers: createEmptyPrayers(),
            }
          : baseUser;
    }

    const rawCommunity = parsed.community;
    const community: CommunityState = {
      posts: Array.isArray(rawCommunity?.posts) ? rawCommunity.posts : [],
      pollVotes: Array.isArray(rawCommunity?.pollVotes) ? rawCommunity.pollVotes : [],
      dropClaims:
        rawCommunity?.dropClaims && typeof rawCommunity.dropClaims === 'object'
          ? rawCommunity.dropClaims
          : {},
      upvotedPostIds: Array.isArray(rawCommunity?.upvotedPostIds)
        ? rawCommunity.upvotedPostIds
        : [],
    };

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
      adminChallenges: Array.isArray(parsed.adminChallenges)
        ? parsed.adminChallenges
        : [],
      community,
      friendships: Array.isArray(parsed.friendships) ? parsed.friendships : [],
      friendMessages: Array.isArray(parsed.friendMessages) ? parsed.friendMessages : [],
      friendChallenges: Array.isArray(parsed.friendChallenges)
        ? parsed.friendChallenges
        : [],
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      groupMembers: Array.isArray(parsed.groupMembers) ? parsed.groupMembers : [],
      groupTasks: Array.isArray(parsed.groupTasks) ? parsed.groupTasks : [],
      feedbackNotes: Array.isArray(parsed.feedbackNotes) ? parsed.feedbackNotes : [],
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : [],
      articles: Array.isArray(parsed.articles) ? parsed.articles : [],
      freelanceServices: Array.isArray(parsed.freelanceServices)
        ? parsed.freelanceServices
        : [],
      freelanceRequests: Array.isArray(parsed.freelanceRequests)
        ? parsed.freelanceRequests
        : [],
      freelanceBids: Array.isArray(parsed.freelanceBids) ? parsed.freelanceBids : [],
      freelanceOrders: Array.isArray(parsed.freelanceOrders)
        ? parsed.freelanceOrders
        : [],
    };
  } catch {
    return {
      users: {},
      activeUserId: null,
      conditionalTransfers: [],
      pendingDirectTransfers: [],
      adminChallenges: [],
      community: { ...DEFAULT_COMMUNITY_STATE },
      friendships: [],
      friendMessages: [],
      friendChallenges: [],
      groups: [],
      groupMembers: [],
      groupTasks: [],
      feedbackNotes: [],
      quizzes: [],
      articles: [],
      freelanceServices: [],
      freelanceRequests: [],
      freelanceBids: [],
      freelanceOrders: [],
    };
  }
}

export function saveStore(store: WalletStore): void {
  try {
    const sanitizedUsers: Record<string, UserAccount> = {};
    for (const [uid, user] of Object.entries(store.users)) {
      if (uid === 'admin-unknown' || user.isAdmin) continue;
      sanitizedUsers[uid] = {
        ...user,
        tasks: user.tasks.map((t) =>
          t.mediaUrl?.startsWith('blob:') ? { ...t, mediaUrl: undefined } : t
        ),
      };
    }
    const safeActiveId =
      store.activeUserId && sanitizedUsers[store.activeUserId]
        ? store.activeUserId
        : null;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        users: sanitizedUsers,
        activeUserId: safeActiveId,
        conditionalTransfers: store.conditionalTransfers,
        pendingDirectTransfers: store.pendingDirectTransfers,
        adminChallenges: store.adminChallenges ?? [],
        community: store.community ?? DEFAULT_COMMUNITY_STATE,
        friendships: store.friendships ?? [],
        friendMessages: (store.friendMessages ?? []).slice(-250),
        friendChallenges: store.friendChallenges ?? [],
        groups: store.groups ?? [],
        groupMembers: store.groupMembers ?? [],
        groupTasks: store.groupTasks ?? [],
        feedbackNotes: (store.feedbackNotes ?? []).slice(0, 100),
        quizzes: (store.quizzes ?? []).slice(0, 100),
        articles: (store.articles ?? []).slice(0, 100),
        freelanceServices: (store.freelanceServices ?? []).slice(0, 100),
        freelanceRequests: (store.freelanceRequests ?? []).slice(0, 100),
        freelanceBids: (store.freelanceBids ?? []).slice(0, 200),
        freelanceOrders: (store.freelanceOrders ?? []).slice(0, 100),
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
