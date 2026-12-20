import { sha256Hex, timingSafeEqualHex } from './hashUtils';

export interface PasswordStrengthResult {
  score: number; // 0..5
  hasMinLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  isStrong: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const score = [hasMinLength, hasUpper, hasLower, hasNumber, hasSymbol].filter(Boolean).length;
  return {
    score,
    hasMinLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSymbol,
    isStrong: score === 5,
  };
}

export function generateSaltHex(byteLength = 16): string {
  try {
    const buf = new Uint8Array(byteLength);
    crypto.getRandomValues(buf);
    return Array.from(buf)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return sha256Hex(`${Date.now()}-${Math.random()}`).slice(0, byteLength * 2);
  }
}

export function hashSaltedSecret(secret: string): { salt: string; hash: string } {
  const salt = generateSaltHex(16);
  const hash = sha256Hex(`${salt}:${secret}`);
  return { salt, hash };
}

export function verifySaltedSecret(
  candidate: string,
  salt?: string,
  expectedHash?: string
): boolean {
  if (!candidate || !salt || !expectedHash) return false;
  const candidateHash = sha256Hex(`${salt}:${candidate}`);
  return timingSafeEqualHex(candidateHash, expectedHash);
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUint8Array(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials && typeof navigator.credentials.create === 'function')
  );
}

export interface PasskeyRegistrationResult {
  ok: boolean;
  credentialId?: string;
  label?: string;
  createdAt?: string;
  errorCode?: 'UNSUPPORTED' | 'CANCELLED' | 'NOT_ALLOWED' | 'FAILED';
}

export async function registerPasskeyCredential(params: {
  userId: string;
  username: string;
  displayName: string;
}): Promise<PasskeyRegistrationResult> {
  if (!isWebAuthnSupported()) {
    return { ok: false, errorCode: 'UNSUPPORTED' };
  }

  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const userIdBytes = new TextEncoder().encode(params.userId.slice(0, 64));

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'unknown Wallet',
        },
        user: {
          id: userIdBytes,
          name: params.username.slice(0, 64) || 'user',
          displayName: params.displayName.slice(0, 64) || params.username || 'Member',
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' }, // ES256
          { alg: -257, type: 'public-key' }, // RS256
        ],
        authenticatorSelection: {
          residentKey: 'preferred',
          userVerification: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;

    if (!credential || !credential.rawId) {
      return { ok: false, errorCode: 'CANCELLED' };
    }

    const credentialId = bufferToBase64Url(credential.rawId);
    const ua = navigator.userAgent || '';
    let label = 'Device Passkey';
    if (/Android/i.test(ua)) label = 'Android Passkey';
    else if (/iPhone|iPad|iPod/i.test(ua)) label = 'iPhone / iPad Passkey';
    else if (/Mac/i.test(ua)) label = 'Mac Passkey';
    else if (/Windows/i.test(ua)) label = 'Windows Hello Passkey';

    return {
      ok: true,
      credentialId,
      label,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'AbortError' || name === 'NotAllowedError') {
      return { ok: false, errorCode: 'NOT_ALLOWED' };
    }
    if (name === 'SecurityError' || name === 'NotSupportedError') {
      return { ok: false, errorCode: 'UNSUPPORTED' };
    }
    return { ok: false, errorCode: 'FAILED' };
  }
}

export async function verifyPasskeyCredential(credentialId: string): Promise<boolean> {
  if (!isWebAuthnSupported() || !credentialId) return false;
  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: base64UrlToUint8Array(credentialId),
            type: 'public-key',
          },
        ],
        userVerification: 'preferred',
        timeout: 60000,
      },
    });
    return Boolean(assertion);
  } catch {
    return false;
  }
}

export function validateTwoPartName(
  firstName: string,
  lastName: string
): { valid: boolean; fullName: string } {
  const first = firstName.trim().replace(/\s+/g, ' ');
  const last = lastName.trim().replace(/\s+/g, ' ');
  const fullName = `${first} ${last}`.trim();
  const valid =
    first.length >= 2 &&
    last.length >= 2 &&
    fullName.length >= 5 &&
    fullName.length <= 100;
  return { valid, fullName };
}
