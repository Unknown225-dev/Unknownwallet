export type ShareLinkKind = 'app' | 'product' | 'article' | 'quiz';

export interface IncomingShareParam {
  kind: ShareLinkKind;
  id: string;
}

const SAFE_SHARE_ID_RE = /^[a-zA-Z0-9_\-]{1,128}$/;
const PENDING_SHARE_STORAGE_KEY = 'uollar_pending_share_link_v1';

function sanitizeShareId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  if (!SAFE_SHARE_ID_RE.test(cleaned)) return null;
  return cleaned;
}

function buildShareUrl(paramName: ShareLinkKind, id: string): string {
  const safeId = sanitizeShareId(id);
  if (!safeId || typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set(paramName, safeId);
    return url.toString();
  } catch {
    return '';
  }
}

export function buildShareAppUrl(gameId: string): string {
  return buildShareUrl('app', gameId);
}

export function buildShareProductUrl(productId: string): string {
  return buildShareUrl('product', productId);
}

export function buildShareArticleUrl(articleId: string): string {
  return buildShareUrl('article', articleId);
}

export function buildShareQuizUrl(quizId: string): string {
  return buildShareUrl('quiz', quizId);
}

export function getIncomingShareParam(): IncomingShareParam | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const appId = sanitizeShareId(params.get('app'));
    if (appId) return { kind: 'app', id: appId };
    const productId = sanitizeShareId(params.get('product'));
    if (productId) return { kind: 'product', id: productId };
    const articleId = sanitizeShareId(params.get('article'));
    if (articleId) return { kind: 'article', id: articleId };
    const quizId = sanitizeShareId(params.get('quiz'));
    if (quizId) return { kind: 'quiz', id: quizId };
    return null;
  } catch {
    return null;
  }
}

export function savePendingShareParam(param: IncomingShareParam): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PENDING_SHARE_STORAGE_KEY, JSON.stringify(param));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function readPendingShareParam(): IncomingShareParam | null {
  const fromUrl = getIncomingShareParam();
  if (fromUrl) return fromUrl;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_SHARE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<IncomingShareParam> | null;
    if (
      parsed &&
      (parsed.kind === 'app' ||
        parsed.kind === 'product' ||
        parsed.kind === 'article' ||
        parsed.kind === 'quiz')
    ) {
      const safeId = sanitizeShareId(parsed.id);
      if (safeId) return { kind: parsed.kind, id: safeId };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearIncomingShareParam(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PENDING_SHARE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    const url = new URL(window.location.href);
    let changed = false;
    for (const key of ['app', 'product', 'article', 'quiz'] as const) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }
    if (!changed) return;
    const next = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState({}, '', next);
  } catch {
    // Ignore history restrictions gracefully
  }
}

export async function copyShareLink(url: string): Promise<boolean> {
  if (!url || typeof window === 'undefined') return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Fall back to execCommand for iframes / WebViews
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const PENDING_REFERRAL_STORAGE_KEY = 'uollar_pending_referrer_uid_v1';
const PERMANENT_APP_ORIGIN = 'https://unknownwallet.ai.studio';

export function buildReferralShareUrl(referrerUid?: string | null): string {
  const safeUid = sanitizeShareId(referrerUid);
  if (!safeUid) return PERMANENT_APP_ORIGIN;
  return `${PERMANENT_APP_ORIGIN}/?ref=${encodeURIComponent(safeUid)}`;
}

export function getIncomingReferralUidFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    return sanitizeShareId(params.get('ref'));
  } catch {
    return null;
  }
}

export function savePendingReferralUid(uid: string): void {
  const safeUid = sanitizeShareId(uid);
  if (!safeUid || typeof window === 'undefined') return;
  try {
    // Keep the first valid referrer until consumed by a new signup
    const existing = window.localStorage.getItem(PENDING_REFERRAL_STORAGE_KEY);
    if (!existing) {
      window.localStorage.setItem(PENDING_REFERRAL_STORAGE_KEY, safeUid);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function readPendingReferralUid(): string | null {
  const fromUrl = getIncomingReferralUidFromUrl();
  if (fromUrl) return fromUrl;
  if (typeof window === 'undefined') return null;
  try {
    return sanitizeShareId(window.localStorage.getItem(PENDING_REFERRAL_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function clearPendingReferralUid(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('ref')) return;
    url.searchParams.delete('ref');
    const next = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState({}, '', next);
  } catch {
    // Ignore history restrictions gracefully
  }
}
