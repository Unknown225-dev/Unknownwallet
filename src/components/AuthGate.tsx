import React, { useState } from 'react';
import { ArrowLeft, UserCheck, UserPlus } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { Coin3D } from './Coin3D';
import { UserAccount } from '../types';

interface AuthGateProps {
  existingUsers: UserAccount[];
  onLogin: (username: string, password: string) => string | null;
  onSignup: (name: string, username: string, password: string) => string | null;
  onQuickSwitch: (userId: string) => void;
}

export function AuthGate({
  existingUsers,
  onLogin,
  onSignup,
  onQuickSwitch,
}: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(
    existingUsers.length === 0 ? 'signup' : 'login'
  );
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'login') {
      const err = onLogin(username, password);
      if (err) setError(err);
    } else {
      const err = onSignup(name, username, password);
      if (err) setError(err);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between bg-dotted-grid">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 flex items-center justify-between gap-8">
        <BrandMark size="lg" />
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'signup' ? 'login' : 'signup');
            setError(null);
          }}
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {mode === 'signup' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
        </button>
      </header>

      {/* Main Split Content */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Hero Column */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-right gap-6">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs font-medium text-zinc-400">
              محفظة رقمية افتراضية · عملة U · تحويلات مشروطة ومهام يومية
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white [text-wrap:balance]">
              أدِر رصيدك من عملة U وحقق مكافآتك اليومية بوضوح.
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg mx-auto lg:mx-0">
              أنشئ حسابك الشخصي للبدء: تابع صلواتك والسبحة والألعاب، وأرسل عملة U مباشرة أو بشرط مشاهدة فيديو للمستلم.
            </p>
          </div>

          <div className="py-2">
            <Coin3D size={168} interactiveHint={true} />
          </div>
        </div>

        {/* Auth Card Column */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="bg-[#0e0e0e] border border-[#262626] rounded-2xl p-6 sm:p-8 space-y-6">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#171717] rounded-xl border border-[#262626]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                تسجيل الدخول
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                إنشاء حساب جديد
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-zinc-300">
                    الاسم الكامل
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: أحمد محمد"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#141414] border border-[#2a2a2a] text-white placeholder:text-zinc-600 focus:outline-none focus:border-white transition-colors text-sm"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-username" className="block text-xs font-semibold text-zinc-300">
                  اسم المستخدم
                </label>
                <input
                  id="auth-username"
                  type="text"
                  required
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#141414] border border-[#2a2a2a] text-white placeholder:text-zinc-600 focus:outline-none focus:border-white transition-colors text-sm text-left font-mono-num"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-zinc-300">
                  كلمة المرور
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#141414] border border-[#2a2a2a] text-white placeholder:text-zinc-600 focus:outline-none focus:border-white transition-colors text-sm text-left"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-950/50 border border-red-800/70 text-red-300 text-xs font-semibold"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 rounded-xl bg-white text-black font-bold text-sm hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {mode === 'login' ? (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>دخول إلى المحفظة</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>إنشاء الحساب والحصول على 250 U</span>
                  </>
                )}
              </button>
            </form>

            {/* Real Registered Accounts on This Device */}
            {existingUsers.length > 0 && (
              <div className="pt-3 border-t border-[#222222] space-y-2.5">
                <p className="text-xs text-zinc-400">
                  الحسابات المسجلة على هذا الجهاز:
                </p>
                <div className="flex flex-wrap gap-2">
                  {existingUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onQuickSwitch(u.id)}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] hover:border-white/50 text-xs text-zinc-200 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <span className="font-semibold">{u.name}</span>
                      <span className="text-zinc-500">·</span>
                      <span dir="ltr" className="font-mono-num text-zinc-400">
                        @{u.username}
                      </span>
                      <span className="text-zinc-500">·</span>
                      <span className="font-mono-num text-white">{u.balance} U</span>
                      <ArrowLeft className="w-3 h-3 text-zinc-500" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-5 text-center sm:text-right text-xs text-zinc-500 border-t border-[#181818]">
        unknown ·‿· — محفظة مكافآت افتراضية · جميع الحسابات حقيقية ومحفوظة محلياً على جهازك
      </footer>
    </div>
  );
}
