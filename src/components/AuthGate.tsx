import React, { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Globe, Info, Moon, Shield, Sun } from 'lucide-react';
import { AboutProjectFooter, AboutSiteModal } from './AboutProjectCard';
import { BrandMark } from './BrandMark';
import { Coin3D } from './Coin3D';
import { UserAvatar } from './UserAvatar';
import { formatU } from '../storage';
import { AppLanguage, AppTheme, UserAccount } from '../types';

interface AuthGateProps {
  existingUsers: UserAccount[];
  lang: AppLanguage;
  theme: AppTheme;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onLogin: (username: string, password: string) => string | null;
  onGoogleSignIn: () => Promise<string | null>;
  onQuickSwitch: (userId: string) => void;
}

export function AuthGate({
  existingUsers,
  lang,
  theme,
  onToggleLanguage,
  onToggleTheme,
  onLogin,
  onGoogleSignIn,
  onQuickSwitch,
}: AuthGateProps) {
  const isEn = lang === 'en';
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const savedGoogleUsers = existingUsers.filter((u) => u.authProvider === 'google');

  const handleGoogleClick = async () => {
    if (googleLoading) return;
    setError(null);
    setAdminError(null);
    setGoogleLoading(true);
    try {
      const err = await onGoogleSignIn();
      if (err) setError(err);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    const err = onLogin(adminUsername, adminPassword);
    if (err) setAdminError(err);
  };

  return (
    <div className="min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white flex flex-col justify-between bg-dotted-grid transition-colors">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-6xl xl:max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-[max(1.25rem,env(safe-area-inset-top))] pb-4 sm:py-6 flex items-center justify-between gap-2 sm:gap-6">
        <BrandMark size="lg" />
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAboutModal(true)}
            aria-label={isEn ? 'About' : 'حول الموقع'}
            className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3.5 rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-500 text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Info className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'About' : 'حول الموقع'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="min-h-[44px] px-3 rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-500 text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            aria-label={isEn ? 'Switch to Arabic' : 'تغيير اللغة إلى الإنجليزية'}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isEn ? 'AR' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-500 text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-center cursor-pointer transition-colors"
            aria-label={
              theme === 'dark'
                ? isEn
                  ? 'Switch to Light Mode'
                  : 'التبديل للوضع الأبيض'
                : isEn
                ? 'Switch to Dark Mode'
                : 'التبديل للوضع الداكن'
            }
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="w-full max-w-6xl xl:max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Hero Column */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-start gap-6">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {isEn
                ? 'Virtual Rewards Wallet · U Currency · Conditional Transfers & Daily Tasks'
                : 'محفظة رقمية افتراضية · عملة U · تحويلات مشروطة ومهام يومية'}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-zinc-950 dark:text-white [text-wrap:balance]">
              {isEn
                ? 'Manage your U balance and earn daily rewards clearly.'
                : 'أدِر رصيدك من عملة U وحقق مكافآتك اليومية بوضوح.'}
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg mx-auto lg:mx-0">
              {isEn
                ? 'Sign in or create your account using Google only: track prayers, tasbih, quizzes, freelance, digital goods, and conditional U transfers synced across devices.'
                : 'سجّل الدخول أو أنشئ حسابك عبر جوجل فقط: تابع صلواتك والسبحة والكويزات والفري لانس والمنتجات الرقمية وتحويلات U بأمان عبر جميع أجهزتك.'}
            </p>
            <div className="pt-1 flex justify-center lg:justify-start">
              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="min-h-[42px] px-4 rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] hover:border-zinc-950 dark:hover:border-white/70 text-xs sm:text-sm font-bold text-zinc-900 dark:text-white inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{isEn ? 'Explore Features & About the Site' : 'تعرّف على مزايا ومعلومات الموقع'}</span>
              </button>
            </div>
          </div>

          <div className="py-2">
            <Coin3D size={168} interactiveHint={true} lang={lang} />
          </div>
        </div>

        {/* Auth Card Column (Google Sign-In) */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#262626] rounded-2xl p-6 sm:p-8 space-y-6 transition-colors">
            <div className="space-y-2 text-center">
              <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-white">
                {isEn ? 'Sign In or Create Account' : 'تسجيل الدخول أو إنشاء حساب'}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {isEn
                  ? 'Continue with your Google account. New members receive 250 U automatically.'
                  : 'ادخل بحساب جوجل فقط. يحصل كل عضو جديد على 250 U تلقائياً.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300 text-xs font-semibold"
              >
                {error}
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={googleLoading}
                className="w-full min-h-[52px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 disabled:cursor-not-allowed font-bold text-sm sm:text-base transition-colors flex items-center justify-center gap-3 cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 5.04c1.64 0 3.11.56 4.27 1.66l3.2-3.2C17.53 1.71 14.99.6 12 .6 7.36.6 3.35 3.26 1.4 7.13l3.73 2.9C6.02 7.38 8.76 5.04 12 5.04z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.74-2.4 3.59l3.71 2.88c2.17-2 3.71-4.94 3.71-8.71z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.13 14.03a7.17 7.17 0 0 1-.38-2.03c0-.71.13-1.39.38-2.03L1.4 7.07A11.39 11.39 0 0 0 .2 12c0 1.84.44 3.58 1.2 4.93l3.73-2.9z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23.4c3.24 0 5.96-1.07 7.95-2.91l-3.71-2.88c-1.08.72-2.45 1.15-4.24 1.15-3.24 0-5.98-2.19-6.96-5.13l-3.73 2.9C3.35 20.74 7.36 23.4 12 23.4z"
                    />
                  </svg>
                </span>
                <span>
                  {googleLoading
                    ? isEn
                      ? 'Connecting to Google...'
                      : 'جاري الاتصال بحساب جوجل...'
                    : isEn
                    ? 'Continue with Google'
                    : 'المتابعة بحساب جوجل'}
                </span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isEn
                  ? 'Protected sign-in · Google sync across devices'
                  : 'حماية كاملة ومزامنة آمنة عبر حساب جوجل'}
              </span>
            </div>

            {/* Saved Google Accounts */}
            {savedGoogleUsers.length > 0 && (
              <div className="pt-4 border-t border-zinc-200 dark:border-[#222222] space-y-2.5">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'Saved Google accounts:' : 'حسابات جوجل المسجلة:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedGoogleUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onQuickSwitch(u.id)}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/50 text-xs text-zinc-800 dark:text-zinc-200 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <UserAvatar
                        avatar={u.avatar}
                        face={u.cosmetics?.equippedFace}
                        name={u.name}
                        size="xs"
                      />
                      <span className="font-semibold">{u.name}</span>
                      <span className="text-zinc-400 dark:text-zinc-500">·</span>
                      <span dir="ltr" className="font-mono-num text-zinc-500 dark:text-zinc-400">
                        @{u.username}
                      </span>
                      <span className="text-zinc-400 dark:text-zinc-500">·</span>
                      <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                        {formatU(u.balance)} U
                      </span>
                      <ArrowLeft className="w-3 h-3 text-zinc-500 ltr:rotate-180" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Discreet Admin Sign-In Trigger */}
            <div className="pt-3 border-t border-zinc-200/80 dark:border-[#222222]">
              <button
                type="button"
                onClick={() => {
                  setShowAdminLogin((prev) => !prev);
                  setAdminError(null);
                }}
                className="w-full min-h-[34px] text-[11px] font-semibold text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-300 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{isEn ? 'Admin Access' : 'دخول الإدارة'}</span>
                {showAdminLogin ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showAdminLogin && (
                <form onSubmit={handleAdminSubmit} className="mt-3 space-y-3">
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    placeholder={isEn ? 'Admin username' : 'اسم مستخدم الإدارة'}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-xs sm:text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-white text-left font-mono-num"
                  />
                  <input
                    type="password"
                    required
                    dir="ltr"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-xs sm:text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-white text-left"
                  />
                  {adminError && (
                    <p
                      role="alert"
                      className="text-[11px] font-semibold text-red-600 dark:text-red-400"
                    >
                      {adminError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full min-h-[40px] rounded-xl border border-zinc-300 dark:border-[#333333] bg-zinc-100 dark:bg-[#1a1a1a] hover:bg-zinc-200 dark:hover:bg-[#242424] text-xs font-bold text-zinc-900 dark:text-white transition-colors cursor-pointer"
                  >
                    {isEn ? 'Sign In as Admin' : 'تسجيل دخول الإدارة'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <AboutProjectFooter
        lang={lang}
        className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-5"
      />

      <AboutSiteModal
        isOpen={showAboutModal}
        lang={lang}
        onClose={() => setShowAboutModal(false)}
      />
    </div>
  );
}
