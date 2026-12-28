export type SurahRevelationType = 'مكية' | 'مدنية';
export type SurahMemorizationStatus = 'unstarted' | 'in_progress' | 'memorized';
export type QuranSyncStatus = 'pending_sync' | 'synced';
export type QuranRangePreset = 'all' | '1-10' | '11-29' | '30-58' | 'custom';
export type QuranRevelationFilter = 'all' | SurahRevelationType;

export interface QuranIndexSurah {
  number: number;
  arabicName: string;
  startPage: number;
  revelationType: SurahRevelationType;
}

export interface QuranSurahProgress {
  status: SurahMemorizationStatus;
  updatedAt: string;
  memorizedAt?: string;
  bonusAwarded?: boolean;
  syncStatus: QuranSyncStatus;
}

export interface QuranAssignedTarget {
  surahNumber: number;
  assignedAt: string;
  assignedDate: string;
  syncStatus: QuranSyncStatus;
}

export interface QuranPendingSyncItem {
  id: string;
  kind: 'target_accepted' | 'surah_memorized' | 'status_updated';
  surahNumber: number;
  arabicName: string;
  startPage: number;
  revelationType: SurahRevelationType;
  bonusU?: number;
  timestamp: string;
  syncStatus: 'pending_sync';
}

export interface QuranWheelState {
  progressBySurah: Record<number, QuranSurahProgress>;
  assignedTarget: QuranAssignedTarget | null;
  memorizedStreak: number;
  lastMemorizedDate: string | null;
  totalBonusEarnedU: number;
  pendingSyncQueue: QuranPendingSyncItem[];
  spinCount: number;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  lastUpdated: string;
}

export const QURAN_WHEEL_STORAGE_PREFIX = 'uollar_quran_wheel_v1:';
export const QURAN_INDEX_IMAGE_PATH = '/assets/aistudio/e8ee207fddea2487848c25fa1b9c8181_c1383c56.jpg';
/** Fixed reward: 100 U = 1 uollar (awarded strictly once when marking the assigned surah as memorized) */
export const QURAN_MEMORIZED_BONUS_U = 100;
export const MAX_QURAN_SYNC_QUEUE = 250;

/**
 * Complete index transcribed directly from the attached Mushaf index image
 * (Surahs 1 to 58: Al-Fatihah to Al-Mujadilah)
 */
export const QURAN_INDEX_SURAHS: ReadonlyArray<QuranIndexSurah> = [
  { number: 1, arabicName: 'الفاتحة', startPage: 1, revelationType: 'مكية' },
  { number: 2, arabicName: 'البقرة', startPage: 2, revelationType: 'مدنية' },
  { number: 3, arabicName: 'آل عمران', startPage: 50, revelationType: 'مدنية' },
  { number: 4, arabicName: 'النساء', startPage: 77, revelationType: 'مدنية' },
  { number: 5, arabicName: 'المائدة', startPage: 106, revelationType: 'مدنية' },
  { number: 6, arabicName: 'الأنعام', startPage: 128, revelationType: 'مكية' },
  { number: 7, arabicName: 'الأعراف', startPage: 151, revelationType: 'مكية' },
  { number: 8, arabicName: 'الأنفال', startPage: 177, revelationType: 'مدنية' },
  { number: 9, arabicName: 'التوبة', startPage: 187, revelationType: 'مدنية' },
  { number: 10, arabicName: 'يونس', startPage: 208, revelationType: 'مكية' },
  { number: 11, arabicName: 'هود', startPage: 221, revelationType: 'مكية' },
  { number: 12, arabicName: 'يوسف', startPage: 235, revelationType: 'مكية' },
  { number: 13, arabicName: 'الرعد', startPage: 249, revelationType: 'مدنية' },
  { number: 14, arabicName: 'إبراهيم', startPage: 255, revelationType: 'مكية' },
  { number: 15, arabicName: 'الحجر', startPage: 262, revelationType: 'مكية' },
  { number: 16, arabicName: 'النحل', startPage: 267, revelationType: 'مكية' },
  { number: 17, arabicName: 'الإسراء', startPage: 282, revelationType: 'مكية' },
  { number: 18, arabicName: 'الكهف', startPage: 293, revelationType: 'مكية' },
  { number: 19, arabicName: 'مريم', startPage: 305, revelationType: 'مكية' },
  { number: 20, arabicName: 'طه', startPage: 312, revelationType: 'مكية' },
  { number: 21, arabicName: 'الأنبياء', startPage: 322, revelationType: 'مكية' },
  { number: 22, arabicName: 'الحج', startPage: 332, revelationType: 'مدنية' },
  { number: 23, arabicName: 'المؤمنون', startPage: 342, revelationType: 'مكية' },
  { number: 24, arabicName: 'النور', startPage: 350, revelationType: 'مدنية' },
  { number: 25, arabicName: 'الفرقان', startPage: 359, revelationType: 'مكية' },
  { number: 26, arabicName: 'الشعراء', startPage: 367, revelationType: 'مكية' },
  { number: 27, arabicName: 'النمل', startPage: 377, revelationType: 'مكية' },
  { number: 28, arabicName: 'القصص', startPage: 385, revelationType: 'مكية' },
  { number: 29, arabicName: 'العنكبوت', startPage: 396, revelationType: 'مكية' },
  { number: 30, arabicName: 'الروم', startPage: 404, revelationType: 'مكية' },
  { number: 31, arabicName: 'لقمان', startPage: 411, revelationType: 'مكية' },
  { number: 32, arabicName: 'السجدة', startPage: 415, revelationType: 'مكية' },
  { number: 33, arabicName: 'الأحزاب', startPage: 418, revelationType: 'مدنية' },
  { number: 34, arabicName: 'سبأ', startPage: 428, revelationType: 'مكية' },
  { number: 35, arabicName: 'فاطر', startPage: 434, revelationType: 'مكية' },
  { number: 36, arabicName: 'يس', startPage: 440, revelationType: 'مكية' },
  { number: 37, arabicName: 'الصافات', startPage: 446, revelationType: 'مكية' },
  { number: 38, arabicName: 'ص', startPage: 453, revelationType: 'مكية' },
  { number: 39, arabicName: 'الزمر', startPage: 458, revelationType: 'مكية' },
  { number: 40, arabicName: 'غافر', startPage: 467, revelationType: 'مكية' },
  { number: 41, arabicName: 'فصلت', startPage: 477, revelationType: 'مكية' },
  { number: 42, arabicName: 'الشورى', startPage: 483, revelationType: 'مكية' },
  { number: 43, arabicName: 'الزخرف', startPage: 489, revelationType: 'مكية' },
  { number: 44, arabicName: 'الدخان', startPage: 496, revelationType: 'مكية' },
  { number: 45, arabicName: 'الجاثية', startPage: 499, revelationType: 'مكية' },
  { number: 46, arabicName: 'الأحقاف', startPage: 502, revelationType: 'مكية' },
  { number: 47, arabicName: 'محمد', startPage: 507, revelationType: 'مدنية' },
  { number: 48, arabicName: 'الفتح', startPage: 511, revelationType: 'مدنية' },
  { number: 49, arabicName: 'الحجرات', startPage: 515, revelationType: 'مدنية' },
  { number: 50, arabicName: 'ق', startPage: 518, revelationType: 'مكية' },
  { number: 51, arabicName: 'الذاريات', startPage: 520, revelationType: 'مكية' },
  { number: 52, arabicName: 'الطور', startPage: 523, revelationType: 'مكية' },
  { number: 53, arabicName: 'النجم', startPage: 526, revelationType: 'مكية' },
  { number: 54, arabicName: 'القمر', startPage: 528, revelationType: 'مكية' },
  { number: 55, arabicName: 'الرحمن', startPage: 531, revelationType: 'مدنية' },
  { number: 56, arabicName: 'الواقعة', startPage: 534, revelationType: 'مكية' },
  { number: 57, arabicName: 'الحديد', startPage: 537, revelationType: 'مدنية' },
  { number: 58, arabicName: 'المجادلة', startPage: 542, revelationType: 'مدنية' },
];

export function getSurahByNumber(num: number): QuranIndexSurah | undefined {
  return QURAN_INDEX_SURAHS.find((s) => s.number === num);
}

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(now = new Date()): string {
  const prev = new Date(now);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

function makeSyncId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function getSurahStatus(
  state: QuranWheelState,
  surahNumber: number
): SurahMemorizationStatus {
  return state.progressBySurah[surahNumber]?.status ?? 'unstarted';
}

export function createInitialQuranWheelState(defaultSound = true): QuranWheelState {
  return {
    progressBySurah: {},
    assignedTarget: null,
    memorizedStreak: 0,
    lastMemorizedDate: null,
    totalBonusEarnedU: 0,
    pendingSyncQueue: [],
    spinCount: 0,
    soundEnabled: defaultSound,
    hapticEnabled: true,
    lastUpdated: new Date().toISOString(),
  };
}

export function loadQuranWheelState(
  userKey: string,
  defaultSound = true
): QuranWheelState {
  const safeKey = userKey || 'local';
  try {
    const raw = localStorage.getItem(`${QURAN_WHEEL_STORAGE_PREFIX}${safeKey}`);
    if (!raw) return createInitialQuranWheelState(defaultSound);
    const parsed = JSON.parse(raw) as Partial<QuranWheelState>;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialQuranWheelState(defaultSound);
    }

    const progressBySurah: Record<number, QuranSurahProgress> = {};
    if (parsed.progressBySurah && typeof parsed.progressBySurah === 'object') {
      for (const [k, val] of Object.entries(parsed.progressBySurah)) {
        const num = Number(k);
        if (!Number.isInteger(num) || num < 1 || num > 58 || !val || typeof val !== 'object') {
          continue;
        }
        const entry = val as Partial<QuranSurahProgress>;
        const status: SurahMemorizationStatus =
          entry.status === 'memorized'
            ? 'memorized'
            : entry.status === 'in_progress'
            ? 'in_progress'
            : 'unstarted';
        progressBySurah[num] = {
          status,
          updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
          ...(typeof entry.memorizedAt === 'string' ? { memorizedAt: entry.memorizedAt } : {}),
          ...(entry.bonusAwarded === true ? { bonusAwarded: true } : {}),
          syncStatus: entry.syncStatus === 'synced' ? 'synced' : 'pending_sync',
        };
      }
    }

    let assignedTarget: QuranAssignedTarget | null = null;
    if (parsed.assignedTarget && typeof parsed.assignedTarget === 'object') {
      const t = parsed.assignedTarget as Partial<QuranAssignedTarget>;
      if (typeof t.surahNumber === 'number' && t.surahNumber >= 1 && t.surahNumber <= 58) {
        assignedTarget = {
          surahNumber: t.surahNumber,
          assignedAt: typeof t.assignedAt === 'string' ? t.assignedAt : new Date().toISOString(),
          assignedDate: typeof t.assignedDate === 'string' ? t.assignedDate : getLocalDateKey(),
          syncStatus: t.syncStatus === 'synced' ? 'synced' : 'pending_sync',
        };
      }
    }

    const pendingSyncQueue: QuranPendingSyncItem[] = Array.isArray(parsed.pendingSyncQueue)
      ? parsed.pendingSyncQueue
          .filter(
            (item): item is QuranPendingSyncItem =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.surahNumber === 'number' &&
              item.syncStatus === 'pending_sync'
          )
          .slice(0, MAX_QURAN_SYNC_QUEUE)
      : [];

    return {
      progressBySurah,
      assignedTarget,
      memorizedStreak: Math.max(0, Math.round(Number(parsed.memorizedStreak) || 0)),
      lastMemorizedDate:
        typeof parsed.lastMemorizedDate === 'string' ? parsed.lastMemorizedDate : null,
      totalBonusEarnedU: Math.max(0, Math.round(Number(parsed.totalBonusEarnedU) || 0)),
      pendingSyncQueue,
      spinCount: Math.max(0, Math.round(Number(parsed.spinCount) || 0)),
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : defaultSound,
      hapticEnabled: typeof parsed.hapticEnabled === 'boolean' ? parsed.hapticEnabled : true,
      lastUpdated:
        typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : new Date().toISOString(),
    };
  } catch {
    return createInitialQuranWheelState(defaultSound);
  }
}

export function saveQuranWheelState(userKey: string, state: QuranWheelState): void {
  const safeKey = userKey || 'local';
  try {
    localStorage.setItem(
      `${QURAN_WHEEL_STORAGE_PREFIX}${safeKey}`,
      JSON.stringify({
        ...state,
        pendingSyncQueue: state.pendingSyncQueue.slice(0, MAX_QURAN_SYNC_QUEUE),
      })
    );
  } catch {
    // Gracefully skip quota errors so UI remains responsive offline
  }
}

export function getRangeBounds(
  preset: QuranRangePreset,
  customStart: number,
  customEnd: number
): { start: number; end: number } {
  switch (preset) {
    case '1-10':
      return { start: 1, end: 10 };
    case '11-29':
      return { start: 11, end: 29 };
    case '30-58':
      return { start: 30, end: 58 };
    case 'custom': {
      const a = Math.max(1, Math.min(58, Math.round(customStart) || 1));
      const b = Math.max(1, Math.min(58, Math.round(customEnd) || 58));
      return { start: Math.min(a, b), end: Math.max(a, b) };
    }
    case 'all':
    default:
      return { start: 1, end: 58 };
  }
}

export function filterSurahsPool(
  progressBySurah: Record<number, QuranSurahProgress>,
  options: {
    preset: QuranRangePreset;
    customStart: number;
    customEnd: number;
    excludeMemorized: boolean;
    revelationFilter: QuranRevelationFilter;
  }
): QuranIndexSurah[] {
  const { start, end } = getRangeBounds(options.preset, options.customStart, options.customEnd);
  return QURAN_INDEX_SURAHS.filter((surah) => {
    if (surah.number < start || surah.number > end) return false;
    if (options.revelationFilter !== 'all' && surah.revelationType !== options.revelationFilter) {
      return false;
    }
    if (options.excludeMemorized && progressBySurah[surah.number]?.status === 'memorized') {
      return false;
    }
    return true;
  });
}

export interface WheelSegment {
  id: string;
  label: string;
  surahs: QuranIndexSurah[];
  startAngle: number;
  endAngle: number;
  fill: string;
  textColor: string;
}

const WHEEL_PALETTE: ReadonlyArray<{ fill: string; textColor: string }> = [
  { fill: '#14532D', textColor: '#FFFFFF' },
  { fill: '#22C55E', textColor: '#052E16' },
  { fill: '#15803D', textColor: '#FFFFFF' },
  { fill: '#16A34A', textColor: '#FFFFFF' },
];

/**
 * Groups surahs cleanly into at most `maxSegments` wheel slices so mobile display
 * stays readable while every spin still resolves to an exact surah inside the slice.
 */
export function buildWheelSegments(
  pool: QuranIndexSurah[],
  maxSegments = 12
): WheelSegment[] {
  if (pool.length === 0) return [];
  const count = Math.min(pool.length, Math.max(2, maxSegments));
  const groups: QuranIndexSurah[][] = [];

  if (pool.length <= maxSegments) {
    for (const s of pool) {
      groups.push([s]);
    }
  } else {
    const baseSize = Math.floor(pool.length / count);
    const remainder = pool.length % count;
    let cursor = 0;
    for (let i = 0; i < count; i++) {
      const size = baseSize + (i < remainder ? 1 : 0);
      groups.push(pool.slice(cursor, cursor + size));
      cursor += size;
    }
  }

  const sliceAngle = 360 / groups.length;
  return groups.map((surahs, index) => {
    const first = surahs[0];
    const last = surahs[surahs.length - 1];
    const label =
      surahs.length === 1
        ? `${first.number}`
        : `${first.number}–${last.number}`;
    const style = WHEEL_PALETTE[index % WHEEL_PALETTE.length];
    return {
      id: `seg-${index}-${first.number}-${last.number}`,
      label,
      surahs,
      startAngle: index * sliceAngle,
      endAngle: (index + 1) * sliceAngle,
      fill: style.fill,
      textColor: style.textColor,
    };
  });
}

function appendSyncItem(
  queue: QuranPendingSyncItem[],
  item: QuranPendingSyncItem
): QuranPendingSyncItem[] {
  return [item, ...queue].slice(0, MAX_QURAN_SYNC_QUEUE);
}

export function acceptTargetSurah(
  state: QuranWheelState,
  surah: QuranIndexSurah
): QuranWheelState {
  const now = new Date();
  const nowIso = now.toISOString();
  const existing = state.progressBySurah[surah.number];
  const nextStatus: SurahMemorizationStatus =
    existing?.status === 'memorized' ? 'memorized' : 'in_progress';

  const syncItem: QuranPendingSyncItem = {
    id: makeSyncId('q-target'),
    kind: 'target_accepted',
    surahNumber: surah.number,
    arabicName: surah.arabicName,
    startPage: surah.startPage,
    revelationType: surah.revelationType,
    timestamp: nowIso,
    syncStatus: 'pending_sync',
  };

  return {
    ...state,
    assignedTarget: {
      surahNumber: surah.number,
      assignedAt: nowIso,
      assignedDate: getLocalDateKey(now),
      syncStatus: 'pending_sync',
    },
    progressBySurah: {
      ...state.progressBySurah,
      [surah.number]: {
        ...existing,
        status: nextStatus,
        updatedAt: nowIso,
        syncStatus: 'pending_sync',
      },
    },
    pendingSyncQueue: appendSyncItem(state.pendingSyncQueue, syncItem),
    lastUpdated: nowIso,
  };
}

export function markSurahMemorized(
  state: QuranWheelState,
  surah: QuranIndexSurah
): { nextState: QuranWheelState; bonusAwardedU: number; streakUpdated: boolean } {
  const now = new Date();
  const nowIso = now.toISOString();
  const today = getLocalDateKey(now);
  const yesterday = getYesterdayDateKey(now);
  const existing = state.progressBySurah[surah.number];

  // Award fixed 100 U bonus strictly once per surah when marked memorized, until all 58 surahs are finished.
  const isAssignedTarget = state.assignedTarget?.surahNumber === surah.number;
  const alreadyAwarded = existing?.bonusAwarded === true;
  const shouldAwardBonus = !alreadyAwarded;
  const bonusAwardedU = shouldAwardBonus ? QURAN_MEMORIZED_BONUS_U : 0;

  let nextStreak = state.memorizedStreak;
  let nextLastDate = state.lastMemorizedDate;
  let streakUpdated = false;

  if (existing?.status !== 'memorized') {
    if (state.lastMemorizedDate === today) {
      nextStreak = Math.max(1, state.memorizedStreak);
    } else if (state.lastMemorizedDate === yesterday) {
      nextStreak = state.memorizedStreak + 1;
      streakUpdated = true;
    } else {
      nextStreak = 1;
      streakUpdated = true;
    }
    nextLastDate = today;
  }

  const syncItem: QuranPendingSyncItem = {
    id: makeSyncId('q-mem'),
    kind: 'surah_memorized',
    surahNumber: surah.number,
    arabicName: surah.arabicName,
    startPage: surah.startPage,
    revelationType: surah.revelationType,
    ...(bonusAwardedU > 0 ? { bonusU: bonusAwardedU } : {}),
    timestamp: nowIso,
    syncStatus: 'pending_sync',
  };

  return {
    bonusAwardedU,
    streakUpdated,
    nextState: {
      ...state,
      assignedTarget: isAssignedTarget ? null : state.assignedTarget,
      memorizedStreak: nextStreak,
      lastMemorizedDate: nextLastDate,
      totalBonusEarnedU: state.totalBonusEarnedU + bonusAwardedU,
      progressBySurah: {
        ...state.progressBySurah,
        [surah.number]: {
          ...existing,
          status: 'memorized',
          updatedAt: nowIso,
          memorizedAt: existing?.memorizedAt ?? nowIso,
          bonusAwarded: alreadyAwarded || shouldAwardBonus,
          syncStatus: 'pending_sync',
        },
      },
      pendingSyncQueue: appendSyncItem(state.pendingSyncQueue, syncItem),
      lastUpdated: nowIso,
    },
  };
}

export function getMemorizedCount(progressBySurah: Record<number, QuranSurahProgress>): number {
  let count = 0;
  for (const val of Object.values(progressBySurah)) {
    if (val?.status === 'memorized') count += 1;
  }
  return count;
}

export function getInProgressCount(progressBySurah: Record<number, QuranSurahProgress>): number {
  let count = 0;
  for (const val of Object.values(progressBySurah)) {
    if (val?.status === 'in_progress') count += 1;
  }
  return count;
}

let sharedTickAudioCtx: AudioContext | null = null;

export function playWheelTickSound(enabled: boolean, isFinish = false): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedTickAudioCtx) {
      sharedTickAudioCtx = new AudioCtx();
    }
    const ctx = sharedTickAudioCtx;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isFinish ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(isFinish ? 660 : 520, ctx.currentTime);
    if (isFinish) {
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    }
    gain.gain.setValueAtTime(isFinish ? 0.08 : 0.03, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isFinish ? 0.28 : 0.04));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (isFinish ? 0.3 : 0.05));
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function triggerHaptic(enabled: boolean, pattern: number | number[] = 12): void {
  if (!enabled || typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported vibration API
  }
}
