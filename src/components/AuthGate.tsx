import React, { useState } from 'react';
import { ArrowLeft, Globe, Moon, Sun, UserCheck, UserPlus } from 'lucide-react';
import { AboutProjectFooter } from './AboutProjectCard';
import { AppDownloadNotice } from './AppDownloadNotice';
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
  onSignup: (name: string, username: string, password: string, email?: string) => string | null;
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
  onSignup,
  onGoogleSignIn,
  onQuickSwitch,
}: AuthGateProps) {
  const isEn = lang === 'en';
  const [mode, setMode] = useState<'login' | 'signup'>(
    existingUsers.length === 0 ? 'signup' : 'login'
  );
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'login') {
      const err = onLogin(username, password);
      if (err) setError(err);
    } else {
      const err = onSignup(name, username, password, email.trim());
      if (err) setError(err);
    }
  };

  const handleGoogleClick = async () => {
    if (googleLoading) return;
    setError(null);
    setGoogleLoading(true);
    try {
      const err = await onGoogleSignIn();
      if (err) setError(err);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white flex flex-col justify-between bg-dotted-grid transition-colors">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 flex items-center justify-between gap-4 sm:gap-8">
        <BrandMark size="lg" />
        <div className="flex items-center gap-2 shrink-0">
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

      {/* Android App Recommendation Notice (Web Only) */}
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-8">
        <AppDownloadNotice lang={lang} />
      </div>

      {/* Main Split Content */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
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
                ? 'Create your personal account to start: track prayers, tasbih, and mini-games, and send U directly or with video watch conditions.'
                : 'أنشئ حسابك الشخصي للبدء: تابع صلواتك والسبحة والألعاب، وأرسل عملة U مباشرة أو بشرط مشاهدة فيديو للمستلم.'}
            </p>
          </div>

          <div className="py-2">
            <Coin3D size={168} interactiveHint={true} lang={lang} />
          </div>
        </div>

        {/* Auth Card Column */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#262626] rounded-2xl p-6 sm:p-8 space-y-6 transition-colors">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-200/80 dark:bg-[#171717] rounded-xl border border-zinc-200 dark:border-[#262626]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'login'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Sign In' : 'تسجيل الدخول'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Create Account' : 'إنشاء حساب جديد'}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Full Name' : 'الاسم الكامل'}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isEn ? 'e.g., Ahmed Mohamed' : 'مثال: أحمد محمد'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors text-sm"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-username"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Username' : 'اسم المستخدم'}
                </label>
                <input
                  id="auth-username"
                  type="text"
                  required
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors text-sm text-left font-mono-num"
                />
              </div>

              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Email Address *' : 'البريد الإلكتروني *'}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    dir="ltr"
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors text-sm text-left font-mono-num"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Password' : 'كلمة المرور'}
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors text-sm text-left"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300 text-xs font-semibold"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {mode === 'login' ? (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>{isEn ? 'Enter Wallet' : 'دخول إلى المحفظة'}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>
                      {isEn
                        ? 'Create Account & Get 250 U'
                        : 'إنشاء الحساب والحصول على 250 U'}
                    </span>
                  </>
                )}
              </button>
            </form>

            {/* Google Sign-In Option */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-zinc-200 dark:bg-[#222222]" />
                <span className="text-xs font-medium text-zinc-500">
                  {isEn ? 'or' : 'أو'}
                </span>
                <div className="h-px flex-1 bg-zinc-200 dark:bg-[#222222]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={googleLoading}
                className="w-full min-h-[48px] px-5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white/70 hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] disabled:opacity-60 disabled:cursor-not-allowed text-zinc-950 dark:text-white font-bold text-sm transition-colors flex items-center justify-center gap-3 cursor-pointer"
              >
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
                <span>
                  {googleLoading
                    ? isEn
                      ? 'Signing in with Google...'
                      : 'جاري تسجيل الدخول بحساب جوجل...'
                    : isEn
                    ? 'Continue with Google'
                    : 'تسجيل الدخول بحساب جوجل'}
                </span>
              </button>
            </div>

            {/* Registered Accounts */}
            {existingUsers.length > 0 && (
              <div className="pt-3 border-t border-zinc-200 dark:border-[#222222] space-y-2.5">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'Saved accounts:'
                    : 'الحسابات المسجلة:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {existingUsers.map((u) => (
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
          </div>
        </div>
      </main>

      <AboutProjectFooter
        lang={lang}
        className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-5"
      />
    </div>
  );
}
