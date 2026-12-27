import {
  AdminSecurityConfig,
  AdminSecurityEvent,
  AdminSecurityEventKind,
  UserAccount,
  UserPreferences,
} from './types';
import {
  createEmptyPrayers,
  DEFAULT_COSMETICS,
  DEFAULT_PASSCODE_EXAMPLE,
  getTodayDateKey,
  hashWalletPasscode,
} from './storage';
import {
  ADMIN_ELGAMED_TITLE_ID,
  ADMIN_ROYAL_AVATAR_PRESET,
  VERIFIED_GOLD_BADGE_ID,
} from './storeCatalog';

export const ADMIN_USER_ID = 'admin-unknown';
export const ADMIN_USERNAME = 'AdminUnknown';
const ADMIN_SECURITY_STORAGE_KEY = 'unknown_admin_security_v1';

const ADMIN_SALT = 'unknown-wallet-admin-salt-v1';
const ADMIN_DIGEST_HEX =
  'eaa0c5d91467931a5af555983f2833c0396f5967455d1ac449fac52aa499ccef';

const ALLOWED_AUTO_LOCK_MINUTES = new Set([0, 2, 5, 15, 30]);
const ALLOWED_MAX_ATTEMPTS = new Set([3, 5, 10]);
const ALLOWED_LOCKOUT_MINUTES = new Set([1, 5, 15]);

export const DEFAULT_ADMIN_SECURITY_CONFIG: AdminSecurityConfig = {
  passcodeEnabled: false,
  requireActionPinForGrants: false,
  autoLockMinutes: 5,
  maxFailedAttempts: 5,
  lockoutMinutes: 5,
  failedLoginAttempts: 0,
  hideAdminFromPublicFeed: false,
  securityLog: [],
};

// Pure TypeScript SHA-256 (works reliably in all browsers & Android WebViews)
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

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateRandomSaltHex(): string {
  try {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    return Array.from(buf)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return sha256Hex(`${Date.now()}-${Math.random()}`).slice(0, 32);
  }
}

export function normalizeAdminSecurityConfig(
  raw?: Partial<AdminSecurityConfig> | null
): AdminSecurityConfig {
  const autoLockMinutes = ALLOWED_AUTO_LOCK_MINUTES.has(Number(raw?.autoLockMinutes))
    ? (Number(raw?.autoLockMinutes) as AdminSecurityConfig['autoLockMinutes'])
    : DEFAULT_ADMIN_SECURITY_CONFIG.autoLockMinutes;
  const maxFailedAttempts = ALLOWED_MAX_ATTEMPTS.has(Number(raw?.maxFailedAttempts))
    ? (Number(raw?.maxFailedAttempts) as AdminSecurityConfig['maxFailedAttempts'])
    : DEFAULT_ADMIN_SECURITY_CONFIG.maxFailedAttempts;
  const lockoutMinutes = ALLOWED_LOCKOUT_MINUTES.has(Number(raw?.lockoutMinutes))
    ? (Number(raw?.lockoutMinutes) as AdminSecurityConfig['lockoutMinutes'])
    : DEFAULT_ADMIN_SECURITY_CONFIG.lockoutMinutes;

  const securityLog: AdminSecurityEvent[] = Array.isArray(raw?.securityLog)
    ? raw.securityLog
        .filter(
          (ev): ev is AdminSecurityEvent =>
            Boolean(ev) &&
            typeof ev.id === 'string' &&
            typeof ev.kind === 'string' &&
            typeof ev.detail === 'string' &&
            typeof ev.timestamp === 'string'
        )
        .slice(0, 25)
    : [];

  return {
    customPasswordSalt:
      typeof raw?.customPasswordSalt === 'string' && raw.customPasswordSalt
        ? raw.customPasswordSalt
        : undefined,
    customPasswordHash:
      typeof raw?.customPasswordHash === 'string' && raw.customPasswordHash
        ? raw.customPasswordHash
        : undefined,
    passcodeEnabled: Boolean(raw?.passcodeEnabled && raw?.passcodeHash),
    passcodeHash:
      typeof raw?.passcodeHash === 'string' && raw.passcodeHash
        ? raw.passcodeHash
        : undefined,
    requireActionPinForGrants: Boolean(
      raw?.requireActionPinForGrants && raw?.actionPinHash && raw?.actionPinSalt
    ),
    actionPinSalt:
      typeof raw?.actionPinSalt === 'string' && raw.actionPinSalt
        ? raw.actionPinSalt
        : undefined,
    actionPinHash:
      typeof raw?.actionPinHash === 'string' && raw.actionPinHash
        ? raw.actionPinHash
        : undefined,
    autoLockMinutes,
    maxFailedAttempts,
    lockoutMinutes,
    failedLoginAttempts: Math.max(0, Math.floor(Number(raw?.failedLoginAttempts ?? 0))),
    lockedUntilMs:
      typeof raw?.lockedUntilMs === 'number' && Number.isFinite(raw.lockedUntilMs)
        ? raw.lockedUntilMs
        : undefined,
    hideAdminFromPublicFeed: Boolean(raw?.hideAdminFromPublicFeed),
    securityLog,
  };
}

export function loadAdminSecurityConfig(): AdminSecurityConfig {
  try {
    const raw = localStorage.getItem(ADMIN_SECURITY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ADMIN_SECURITY_CONFIG };
    const parsed = JSON.parse(raw) as Partial<AdminSecurityConfig>;
    return normalizeAdminSecurityConfig(parsed);
  } catch {
    return { ...DEFAULT_ADMIN_SECURITY_CONFIG };
  }
}

export function saveAdminSecurityConfig(config: AdminSecurityConfig): AdminSecurityConfig {
  const normalized = normalizeAdminSecurityConfig(config);
  try {
    localStorage.setItem(ADMIN_SECURITY_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

function appendSecurityEvent(
  config: AdminSecurityConfig,
  kind: AdminSecurityEventKind,
  detail: string
): AdminSecurityConfig {
  const event: AdminSecurityEvent = {
    id: `adm-sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    detail: detail.slice(0, 180),
    timestamp: new Date().toISOString(),
  };
  return {
    ...config,
    securityLog: [event, ...config.securityLog].slice(0, 25),
  };
}

export function recordAdminSecurityEvent(
  kind: AdminSecurityEventKind,
  detail: string
): AdminSecurityConfig {
  const current = loadAdminSecurityConfig();
  return saveAdminSecurityConfig(appendSecurityEvent(current, kind, detail));
}

export function isAdminUsername(username: string): boolean {
  return username.trim().replace(/^@/, '').toLowerCase() === ADMIN_USERNAME.toLowerCase();
}

export function verifyAdminPasswordOnly(
  password: string,
  config: AdminSecurityConfig = loadAdminSecurityConfig()
): boolean {
  if (!password) return false;
  if (config.customPasswordHash && config.customPasswordSalt) {
    const candidate = sha256Hex(`${config.customPasswordSalt}:${password}`);
    return timingSafeEqualHex(candidate, config.customPasswordHash);
  }
  const candidate = sha256Hex(`${ADMIN_SALT}:${password}`);
  return timingSafeEqualHex(candidate, ADMIN_DIGEST_HEX);
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  if (!isAdminUsername(username)) return false;
  return verifyAdminPasswordOnly(password);
}

export type AdminLoginAttemptResult =
  | { ok: true; config: AdminSecurityConfig }
  | {
      ok: false;
      reason: 'locked' | 'invalid';
      remainingSeconds?: number;
      attemptsRemaining?: number;
      config: AdminSecurityConfig;
    };

export function attemptAdminLogin(
  username: string,
  password: string
): AdminLoginAttemptResult {
  const now = Date.now();
  let config = loadAdminSecurityConfig();

  if (config.lockedUntilMs && config.lockedUntilMs > now) {
    const remainingSeconds = Math.max(1, Math.ceil((config.lockedUntilMs - now) / 1000));
    return {
      ok: false,
      reason: 'locked',
      remainingSeconds,
      config,
    };
  }

  // Clear expired lockout automatically
  if (config.lockedUntilMs && config.lockedUntilMs <= now) {
    config = {
      ...config,
      lockedUntilMs: undefined,
      failedLoginAttempts: 0,
    };
  }

  if (isAdminUsername(username) && verifyAdminPasswordOnly(password, config)) {
    const updated = saveAdminSecurityConfig(
      appendSecurityEvent(
        {
          ...config,
          failedLoginAttempts: 0,
          lockedUntilMs: undefined,
        },
        'login_success',
        'AdminUnknown signed in successfully'
      )
    );
    return { ok: true, config: updated };
  }

  const nextAttempts = config.failedLoginAttempts + 1;
  if (nextAttempts >= config.maxFailedAttempts) {
    const lockedUntilMs = now + config.lockoutMinutes * 60_000;
    const lockedCfg = saveAdminSecurityConfig(
      appendSecurityEvent(
        {
          ...config,
          failedLoginAttempts: 0,
          lockedUntilMs,
        },
        'login_locked',
        `Admin sign-in temporarily locked for ${config.lockoutMinutes}m after ${config.maxFailedAttempts} failed attempts`
      )
    );
    return {
      ok: false,
      reason: 'locked',
      remainingSeconds: config.lockoutMinutes * 60,
      config: lockedCfg,
    };
  }

  const failedCfg = saveAdminSecurityConfig(
    appendSecurityEvent(
      {
        ...config,
        failedLoginAttempts: nextAttempts,
      },
      'login_failed',
      `Failed admin login attempt (${nextAttempts}/${config.maxFailedAttempts})`
    )
  );
  return {
    ok: false,
    reason: 'invalid',
    attemptsRemaining: Math.max(0, config.maxFailedAttempts - nextAttempts),
    config: failedCfg,
  };
}

export function rotateAdminPassword(
  currentPassword: string,
  newPassword: string
): { error?: string; config?: AdminSecurityConfig } {
  const current = loadAdminSecurityConfig();
  if (!verifyAdminPasswordOnly(currentPassword, current)) {
    return { error: 'INVALID_CURRENT_PASSWORD' };
  }
  const trimmed = newPassword.trim();
  if (trimmed.length < 8) {
    return { error: 'PASSWORD_TOO_SHORT' };
  }
  const salt = generateRandomSaltHex();
  const digest = sha256Hex(`${salt}:${trimmed}`);
  const next = saveAdminSecurityConfig(
    appendSecurityEvent(
      {
        ...current,
        customPasswordSalt: salt,
        customPasswordHash: digest,
      },
      'password_updated',
      'Admin login password updated'
    )
  );
  return { config: next };
}

export function resetAdminPasswordToDefault(
  currentPassword: string
): { error?: string; config?: AdminSecurityConfig } {
  const current = loadAdminSecurityConfig();
  if (!verifyAdminPasswordOnly(currentPassword, current)) {
    return { error: 'INVALID_CURRENT_PASSWORD' };
  }
  const next = saveAdminSecurityConfig(
    appendSecurityEvent(
      {
        ...current,
        customPasswordSalt: undefined,
        customPasswordHash: undefined,
      },
      'password_reset',
      'Admin password restored to default credential'
    )
  );
  return { config: next };
}

export function updateAdminPasscodeConfig(params: {
  enabled: boolean;
  newPasscode?: string;
}): { error?: string; config?: AdminSecurityConfig } {
  const current = loadAdminSecurityConfig();
  if (!params.enabled) {
    const next = saveAdminSecurityConfig(
      appendSecurityEvent(
        {
          ...current,
          passcodeEnabled: false,
        },
        'passcode_updated',
        'Admin entry passcode lock disabled'
      )
    );
    return { config: next };
  }

  let nextHash = current.passcodeHash;
  if (typeof params.newPasscode === 'string' && params.newPasscode.trim().length > 0) {
    const clean = params.newPasscode.trim();
    if (clean.length < 4 || clean.length > 16) {
      return { error: 'PASSCODE_LENGTH' };
    }
    nextHash = hashWalletPasscode(clean);
  } else if (!nextHash) {
    nextHash = hashWalletPasscode(DEFAULT_PASSCODE_EXAMPLE);
  }

  const next = saveAdminSecurityConfig(
    appendSecurityEvent(
      {
        ...current,
        passcodeEnabled: true,
        passcodeHash: nextHash,
      },
      'passcode_updated',
      params.newPasscode
        ? 'Admin entry passcode updated & enabled'
        : 'Admin entry passcode lock enabled'
    )
  );
  return { config: next };
}

export function updateAdminActionPin(params: {
  currentPassword: string;
  enabled: boolean;
  newPin?: string;
}): { error?: string; config?: AdminSecurityConfig } {
  const current = loadAdminSecurityConfig();
  if (!verifyAdminPasswordOnly(params.currentPassword, current)) {
    return { error: 'INVALID_CURRENT_PASSWORD' };
  }

  if (!params.enabled) {
    const next = saveAdminSecurityConfig(
      appendSecurityEvent(
        {
          ...current,
          requireActionPinForGrants: false,
        },
        'action_pin_updated',
        'Admin action PIN confirmation disabled'
      )
    );
    return { config: next };
  }

  let nextSalt = current.actionPinSalt;
  let nextHash = current.actionPinHash;

  if (typeof params.newPin === 'string' && params.newPin.trim().length > 0) {
    const clean = params.newPin.trim();
    if (clean.length < 4 || clean.length > 12) {
      return { error: 'PIN_LENGTH' };
    }
    nextSalt = generateRandomSaltHex();
    nextHash = sha256Hex(`${nextSalt}:${clean}`);
  }

  if (!nextSalt || !nextHash) {
    return { error: 'PIN_REQUIRED' };
  }

  const next = saveAdminSecurityConfig(
    appendSecurityEvent(
      {
        ...current,
        requireActionPinForGrants: true,
        actionPinSalt: nextSalt,
        actionPinHash: nextHash,
      },
      'action_pin_updated',
      params.newPin
        ? 'Admin action PIN updated & enabled'
        : 'Admin action PIN confirmation enabled'
    )
  );
  return { config: next };
}

export function verifyAdminActionPin(
  candidatePin: string,
  config: AdminSecurityConfig = loadAdminSecurityConfig()
): boolean {
  const clean = candidatePin.trim();
  if (!clean || !config.actionPinSalt || !config.actionPinHash) return false;
  const digest = sha256Hex(`${config.actionPinSalt}:${clean}`);
  return timingSafeEqualHex(digest, config.actionPinHash);
}

export function updateAdminSecurityPolicy(patch: {
  autoLockMinutes?: AdminSecurityConfig['autoLockMinutes'];
  maxFailedAttempts?: AdminSecurityConfig['maxFailedAttempts'];
  lockoutMinutes?: AdminSecurityConfig['lockoutMinutes'];
  hideAdminFromPublicFeed?: boolean;
}): AdminSecurityConfig {
  const current = loadAdminSecurityConfig();
  const next = saveAdminSecurityConfig(
    appendSecurityEvent(
      {
        ...current,
        ...patch,
      },
      'policy_updated',
      'Admin security policy updated'
    )
  );
  return next;
}

export function clearAdminSecurityLog(currentPassword: string): {
  error?: string;
  config?: AdminSecurityConfig;
} {
  const current = loadAdminSecurityConfig();
  if (!verifyAdminPasswordOnly(currentPassword, current)) {
    return { error: 'INVALID_CURRENT_PASSWORD' };
  }
  const next = saveAdminSecurityConfig({
    ...current,
    securityLog: [],
  });
  return { config: next };
}

export function buildInMemoryAdminAccount(
  preferences: UserPreferences,
  secConfig: AdminSecurityConfig = loadAdminSecurityConfig()
): UserAccount {
  const now = new Date().toISOString();
  return {
    id: ADMIN_USER_ID,
    name: 'Admin Unknown',
    username: ADMIN_USERNAME,
    password: '',
    isAdmin: true,
    avatar: ADMIN_ROYAL_AVATAR_PRESET,
    balance: 999999999,
    uollarBalance: 0,
    tasbihTotal: 0,
    completedTasksTotal: 0,
    lastPrayerDate: getTodayDateKey(),
    prayers: createEmptyPrayers(),
    tasks: [],
    preferences: {
      ...preferences,
      passcodeEnabled: secConfig.passcodeEnabled,
      passcodeHash: secConfig.passcodeHash,
    },
    cosmetics: {
      ...DEFAULT_COSMETICS,
      ownedItems: [
        VERIFIED_GOLD_BADGE_ID,
        ADMIN_ELGAMED_TITLE_ID,
        'badge_og',
        'badge_early',
      ],
      equippedBadges: [VERIFIED_GOLD_BADGE_ID, 'badge_og', 'badge_early'],
      equippedTitleId: ADMIN_ELGAMED_TITLE_ID,
    },
    transactions: [],
    createdAt: now,
  };
}
