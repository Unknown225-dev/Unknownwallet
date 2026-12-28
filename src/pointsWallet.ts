import {
  PendingPointsMutation,
  PointsLedgerEntry,
  PointsLedgerType,
  UollarWalletState,
} from './types';

export const POINTS_WALLET_STORAGE_PREFIX = 'uollar_points_wallet_v1:';
export const POINTS_LEDGER_STORAGE_PREFIX = 'uollar_points_ledger_v1:';
export const POINTS_QUEUE_STORAGE_PREFIX = 'uollar_points_queue_v1:';
export const MAX_POINTS_TX_AMOUNT = 1_000_000;
export const MAX_LEDGER_CACHE_ITEMS = 120;

export interface CachedPointsSnapshot {
  wallet: UollarWalletState;
  ledger: PointsLedgerEntry[];
  pendingQueue: PendingPointsMutation[];
}

export function createInitialPointsWallet(seedBalance = 0): UollarWalletState {
  const safeBalance = Math.max(0, Math.round(Number(seedBalance) || 0));
  return {
    currentBalance: safeBalance,
    pendingBalance: 0,
    totalEarned: safeBalance,
    totalSpent: 0,
    lastUpdated: new Date().toISOString(),
  };
}

export function makeLedgerEntryId(prefix = 'pt'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

/** Strict positive-integer amount validator shared by UI, local reducer, and sync layer */
export function validatePositiveIntegerAmount(
  raw: string | number,
  options?: {
    max?: number;
    availableBalance?: number;
    checkBalance?: boolean;
    isEn?: boolean;
  }
): { ok: true; value: number } | { ok: false; error: string } {
  const isEn = Boolean(options?.isEn);
  const str = typeof raw === 'number' ? String(raw) : raw.trim();
  if (!str) {
    return {
      ok: false,
      error: isEn ? 'Enter an amount.' : 'أدخل قيمة النقاط.',
    };
  }
  if (!/^\d+$/.test(str)) {
    return {
      ok: false,
      error: isEn
        ? 'Enter a whole positive integer (no decimals or signs).'
        : 'أدخل رقماً صحيحاً موجباً بدون كسور أو علامات.',
    };
  }
  const value = Number(str);
  const max = options?.max ?? MAX_POINTS_TX_AMOUNT;
  if (!Number.isSafeInteger(value) || value <= 0) {
    return {
      ok: false,
      error: isEn
        ? 'Amount must be greater than 0.'
        : 'يجب أن تكون القيمة أكبر من صفر.',
    };
  }
  if (value > max) {
    return {
      ok: false,
      error: isEn
        ? `Amount cannot exceed ${max.toLocaleString('en-US')} U.`
        : `لا يمكن أن تتجاوز القيمة ${max.toLocaleString('en-US')} U.`,
    };
  }
  if (
    options?.checkBalance &&
    typeof options.availableBalance === 'number' &&
    value > options.availableBalance
  ) {
    return {
      ok: false,
      error: isEn
        ? `Insufficient balance. Available: ${options.availableBalance.toLocaleString('en-US')} U.`
        : `الرصيد غير كافٍ. المتاح حالياً: ${options.availableBalance.toLocaleString('en-US')} U.`,
    };
  }
  return { ok: true, value };
}

export function loadCachedPointsData(
  userKey: string,
  fallbackBalance = 0
): CachedPointsSnapshot {
  const safeKey = userKey || 'local';
  try {
    const rawWallet = localStorage.getItem(`${POINTS_WALLET_STORAGE_PREFIX}${safeKey}`);
    const rawLedger = localStorage.getItem(`${POINTS_LEDGER_STORAGE_PREFIX}${safeKey}`);
    const rawQueue = localStorage.getItem(`${POINTS_QUEUE_STORAGE_PREFIX}${safeKey}`);

    let wallet = createInitialPointsWallet(fallbackBalance);
    if (rawWallet) {
      const parsed = JSON.parse(rawWallet) as Partial<UollarWalletState>;
      if (parsed && typeof parsed.currentBalance === 'number' && Number.isFinite(parsed.currentBalance)) {
        wallet = {
          currentBalance: Math.round(parsed.currentBalance),
          pendingBalance: Math.max(0, Math.round(Number(parsed.pendingBalance ?? 0))),
          totalEarned: Math.max(0, Math.round(Number(parsed.totalEarned ?? 0))),
          totalSpent: Math.max(0, Math.round(Number(parsed.totalSpent ?? 0))),
          lastUpdated:
            typeof parsed.lastUpdated === 'string' && parsed.lastUpdated
              ? parsed.lastUpdated
              : new Date().toISOString(),
        };
      }
    }

    const ledger: PointsLedgerEntry[] = Array.isArray(rawLedger ? JSON.parse(rawLedger) : null)
      ? (JSON.parse(rawLedger!) as PointsLedgerEntry[])
          .filter(
            (row) =>
              row &&
              typeof row.id === 'string' &&
              typeof row.amount === 'number' &&
              Number.isFinite(row.amount) &&
              typeof row.title === 'string'
          )
          .slice(0, MAX_LEDGER_CACHE_ITEMS)
      : [];

    const pendingQueue: PendingPointsMutation[] = Array.isArray(rawQueue ? JSON.parse(rawQueue) : null)
      ? (JSON.parse(rawQueue!) as PendingPointsMutation[]).filter(
          (item) => item && item.entry && typeof item.entry.id === 'string'
        )
      : [];

    return { wallet, ledger, pendingQueue };
  } catch {
    return {
      wallet: createInitialPointsWallet(fallbackBalance),
      ledger: [],
      pendingQueue: [],
    };
  }
}

export function saveCachedPointsData(
  userKey: string,
  snapshot: CachedPointsSnapshot
): void {
  const safeKey = userKey || 'local';
  try {
    localStorage.setItem(
      `${POINTS_WALLET_STORAGE_PREFIX}${safeKey}`,
      JSON.stringify(snapshot.wallet)
    );
    localStorage.setItem(
      `${POINTS_LEDGER_STORAGE_PREFIX}${safeKey}`,
      JSON.stringify(snapshot.ledger.slice(0, MAX_LEDGER_CACHE_ITEMS))
    );
    localStorage.setItem(
      `${POINTS_QUEUE_STORAGE_PREFIX}${safeKey}`,
      JSON.stringify(snapshot.pendingQueue.slice(0, 50))
    );
  } catch {
    // Gracefully ignore storage quota issues
  }
}

export function applyAtomicWalletDelta(params: {
  wallet: UollarWalletState;
  delta: number;
  allowNegative?: boolean;
  isAdmin?: boolean;
}): { ok: true; nextWallet: UollarWalletState } | { ok: false; reason: 'invalid_amount' | 'insufficient_balance' } {
  const delta = Math.trunc(params.delta);
  if (!Number.isSafeInteger(delta) || delta === 0) {
    return { ok: false, reason: 'invalid_amount' };
  }

  const nextBalance = params.wallet.currentBalance + delta;
  const canGoNegative = Boolean(params.allowNegative && params.isAdmin);
  if (nextBalance < 0 && !canGoNegative) {
    return { ok: false, reason: 'insufficient_balance' };
  }

  const nextWallet: UollarWalletState = {
    currentBalance: nextBalance,
    pendingBalance: Math.max(0, params.wallet.pendingBalance),
    totalEarned: delta > 0 ? params.wallet.totalEarned + delta : params.wallet.totalEarned,
    totalSpent:
      delta < 0 ? params.wallet.totalSpent + Math.abs(delta) : params.wallet.totalSpent,
    lastUpdated: new Date().toISOString(),
  };

  return { ok: true, nextWallet };
}

export function mergeLedgerEntries(
  remote: PointsLedgerEntry[],
  localPending: PointsLedgerEntry[]
): PointsLedgerEntry[] {
  const map = new Map<string, PointsLedgerEntry>();
  for (const row of remote) {
    map.set(row.id, row);
  }
  for (const pending of localPending) {
    if (!map.has(pending.id)) {
      map.set(pending.id, pending);
    }
  }
  return Array.from(map.values())
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, MAX_LEDGER_CACHE_ITEMS);
}

export function getLedgerTypeLabel(
  type: PointsLedgerType,
  isEn: boolean
): string {
  if (isEn) {
    switch (type) {
      case 'earn':
        return 'Earn';
      case 'spend':
        return 'Spend';
      case 'bonus':
        return 'Bonus';
      case 'adjustment':
        return 'Adjustment';
      case 'refund':
        return 'Refund';
    }
  }
  switch (type) {
    case 'earn':
      return 'إضافة / كسب';
    case 'spend':
      return 'صرف / استبدال';
    case 'bonus':
      return 'مكافأة';
    case 'adjustment':
      return 'تعديل يدوي';
    case 'refund':
      return 'استرداد';
  }
}

export function formatLedgerTimestamp(iso: string, isEn: boolean): string {
  try {
    return new Intl.DateTimeFormat(isEn ? 'en-US' : 'ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
