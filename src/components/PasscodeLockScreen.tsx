import React, { useState } from 'react';
import { Delete, Eye, EyeOff, Fingerprint, Globe, Loader2, Lock, LogOut, Moon, Sun } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { UserAvatar } from './UserAvatar';
import { normalizeCosmetics } from '../storage';
import { AppLanguage, AppTheme, UserAccount } from '../types';

interface PasscodeLockScreenProps {
  user: UserAccount;
  lang: AppLanguage;
  theme: AppTheme;
  mode?: 'pin' | 'password';
  onUnlock: (passcode: string) => boolean;
  onUnlockWithPasskey?: () => Promise<boolean>;
  onLogout: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PasscodeLockScreen({
  user,
  lang,
  theme,
  mode = 'pin',
  onUnlock,
  onUnlockWithPasskey,
  onLogout,
  onToggleLanguage,
  onToggleTheme,
}: PasscodeLockScreenProps) {
  const isEn = lang === 'en';
  const isPasswordMode = mode === 'password';
  const cosmetics = normalizeCosmetics(user.cosmetics);

  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePasskeyUnlock = async () => {
    if (!onUnlockWithPasskey || passkeyBusy) return;
    setError(null);
    setPasskeyBusy(true);
    try {
      const ok = await onUnlockWithPasskey();
      if (!ok) {
        setError(
          isEn
            ? 'Passkey verification failed or was cancelled. Enter your passcode instead.'
            : 'فشل التحقق عبر Passkey أو تم إلغاؤه. أدخل رمز المحفظة بدلاً من ذلك.'
        );
      }
    } finally {
      setPasskeyBusy(false);
    }
  };

  const attemptUnlock = (candidate: string) => {
    const clean = isPasswordMode ? candidate : candidate.trim();
    if (!clean.trim()) {
      setError(
        isPasswordMode
          ? isEn
            ? 'Please enter your account password.'
            : 'يرجى إدخال كلمة المرور الخاصة بحسابك.'
          : isEn
          ? 'Please enter your passcode.'
          : 'يرجى إدخال رمز الحماية أولاً.'
      );
      return;
    }
    const ok = onUnlock(clean);
    if (!ok) {
      setError(
        isPasswordMode
          ? isEn
            ? 'Incorrect password. Please try again.'
            : 'كلمة المرور غير صحيحة. حاول مرة أخرى.'
          : isEn
          ? 'Incorrect passcode. Please try again.'
          : 'الرمز غير صحيح. حاول مرة أخرى.'
      );
      setPasscode('');
    } else {
      setError(null);
      setPasscode('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    attemptUnlock(passcode);
  };

  const handleAppendDigit = (digit: string) => {
    if (passcode.length >= 16) return;
    setError(null);
    setPasscode((prev) => `${prev}${digit}`);
  };

  const handleBackspace = () => {
    setError(null);
    setPasscode((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError(null);
    setPasscode('');
  };

  return (
    <div className="min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white flex flex-col justify-between px-4 py-6 sm:px-6 transition-colors">
      {/* Top Bar */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between gap-3">
        <BrandMark size="md" face={cosmetics.equippedFace} />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="min-h-[38px] px-3 rounded-xl bg-zinc-100 dark:bg-[#121212] border border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            aria-label={isEn ? 'Switch language' : 'تغيير اللغة'}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isEn ? 'AR' : 'EN'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[38px] w-10 rounded-xl bg-zinc-100 dark:bg-[#121212] border border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/50 flex items-center justify-center cursor-pointer transition-colors"
            aria-label={isEn ? 'Toggle theme' : 'تبديل المظهر'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main Lock Card */}
      <main className="w-full max-w-md mx-auto my-auto py-6">
        <div className="bg-zinc-50 dark:bg-[#0c0c0c] border border-zinc-200 dark:border-[#242424] rounded-2xl p-6 sm:p-7 space-y-6 transition-colors">
          {/* Account & Lock Identity */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="relative">
              <UserAvatar
                avatar={user.avatar}
                face={cosmetics.equippedFace}
                name={user.name}
                size="lg"
              />
              <span className="absolute -bottom-1 -end-1 w-6 h-6 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black border border-white dark:border-black flex items-center justify-center">
                <Lock className="w-3 h-3" />
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-sm font-bold text-zinc-950 dark:text-white">
                {user.name}
              </p>
              <p dir="ltr" className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
                @{user.username}
              </p>
            </div>

            <div className="space-y-1 pt-1">
              <h1 className="text-lg sm:text-xl font-extrabold text-zinc-950 dark:text-white">
                {isPasswordMode
                  ? isEn
                    ? 'Enter Your Password'
                    : 'أعد إدخال كلمة المرور'
                  : isEn
                  ? 'Wallet Passkey (4-Digit PIN)'
                  : 'كلمة سر المحفظة (Passkey)'}
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {isPasswordMode
                  ? isEn
                    ? 'For Google account security, you must enter the strong password you created to enter your wallet.'
                    : 'لحماية حساب جوجل، يلزم إدخال كلمة المرور القوية التي أنشأتها للدخول إلى محفظتك.'
                  : isEn
                  ? 'Enter your 4-digit PIN to unlock your wallet'
                  : 'أدخل كلمة سر المحفظة المكونة من 4 أرقام للدخول بأمان'}
              </p>
            </div>
          </div>

          {/* 4-Digit Visual Indicator (PIN mode only) */}
          {!isPasswordMode && (
            <div className="flex items-center justify-center gap-3" aria-hidden="true">
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-full border transition-all ${
                    passcode.length > idx
                      ? 'bg-zinc-950 border-zinc-950 dark:bg-white dark:border-white scale-110'
                      : 'bg-transparent border-zinc-300 dark:border-[#3a3a3a]'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Input & Keypad Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                type={showPasscode ? 'text' : 'password'}
                dir="ltr"
                autoFocus
                autoComplete="current-password"
                maxLength={128}
                value={passcode}
                onChange={(e) => {
                  setError(null);
                  setPasscode(e.target.value);
                }}
                placeholder={isPasswordMode ? '••••••••' : '••••'}
                aria-label={
                  isPasswordMode
                    ? isEn
                      ? 'Account password'
                      : 'كلمة المرور'
                    : isEn
                    ? 'Passcode'
                    : 'رمز الحماية'
                }
                className={`w-full min-h-[50px] ps-4 pe-12 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] focus:outline-none focus:border-zinc-950 dark:focus:border-white text-zinc-950 dark:text-white transition-colors ${
                  isPasswordMode
                    ? 'text-left text-sm font-mono-num'
                    : 'text-center text-lg font-mono-num font-bold tracking-[0.3em]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={
                  showPasscode
                    ? isEn
                      ? 'Hide password'
                      : 'إخفاء الرمز'
                    : isEn
                    ? 'Show password'
                    : 'إظهار الرمز'
                }
                className="absolute inset-y-0 end-2 my-auto h-9 w-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                {showPasscode ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-semibold text-center text-red-600 dark:text-red-400"
              >
                {error}
              </p>
            )}

            {/* Tactile Numeric Keypad (PIN mode only) */}
            {!isPasswordMode && (
              <div dir="ltr" className="grid grid-cols-3 gap-2">
                {KEYPAD_DIGITS.map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleAppendDigit(digit)}
                    className="min-h-[48px] rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/60 active:scale-[0.98] text-base font-mono-num font-bold text-zinc-950 dark:text-white transition-all cursor-pointer"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClear}
                  className="min-h-[48px] rounded-xl bg-zinc-100 dark:bg-[#181818] border border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-bold text-zinc-600 dark:text-zinc-300 transition-colors cursor-pointer"
                >
                  {isEn ? 'Clear' : 'مسح'}
                </button>
                <button
                  type="button"
                  onClick={() => handleAppendDigit('0')}
                  className="min-h-[48px] rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/60 active:scale-[0.98] text-base font-mono-num font-bold text-zinc-950 dark:text-white transition-all cursor-pointer"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  aria-label={isEn ? 'Backspace' : 'حذف رقم'}
                  className="min-h-[48px] rounded-xl bg-zinc-100 dark:bg-[#181818] border border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/60 flex items-center justify-center text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-sm font-extrabold transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{isEn ? 'Unlock Wallet' : 'دخول المحفظة'}</span>
            </button>

            {onUnlockWithPasskey && (
              <button
                type="button"
                disabled={passkeyBusy}
                onClick={() => void handlePasskeyUnlock()}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {passkeyBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Fingerprint className="w-4 h-4" />
                )}
                <span>
                  {isEn ? 'Unlock with Passkey' : 'فتح باستخدام Passkey'}
                </span>
              </button>
            )}
          </form>

          <div className="pt-2 border-t border-zinc-200 dark:border-[#202020] flex items-center justify-center">
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>
                {isEn ? 'Sign Out / Switch Account' : 'تسجيل الخروج / تبديل الحساب'}
              </span>
            </button>
          </div>
        </div>
      </main>

      <div className="h-4" />
    </div>
  );
}
