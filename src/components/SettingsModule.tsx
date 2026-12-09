import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Globe,
  KeyRound,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { AboutProjectSection } from './AboutProjectCard';
import { formatTimestampLocalized } from '../i18n';
import { DEFAULT_PREFERENCES } from '../storage';
import { AppLanguage, AppTheme, UserAccount, UserPreferences } from '../types';

interface SettingsModuleProps {
  user: UserAccount;
  onUpdateProfile: (name: string) => void;
  onUpdatePassword: (currentPassword: string, newPassword: string) => string | null;
  onUpdatePreferences: (prefs: UserPreferences) => void;
  onExportData: () => void;
  onClearHistory: () => void;
  onDeleteAccount: () => void;
}

export function SettingsModule({
  user,
  onUpdateProfile,
  onUpdatePassword,
  onUpdatePreferences,
  onExportData,
  onClearHistory,
  onDeleteAccount,
}: SettingsModuleProps) {
  const prefs: UserPreferences = { ...DEFAULT_PREFERENCES, ...user.preferences };
  const lang: AppLanguage = prefs.language === 'en' ? 'en' : 'ar';
  const theme: AppTheme = prefs.theme === 'light' ? 'light' : 'dark';
  const isEn = lang === 'en';

  const isGoogleUser = user.authProvider === 'google';
  const isAdminUser = Boolean(user.isAdmin);

  const [nameInput, setNameInput] = useState(user.name);
  const [nameSaved, setNameSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  useEffect(() => {
    setNameInput(user.name);
  }, [user.id, user.name]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onUpdateProfile(nameInput.trim());
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 2000);
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);
    const err = onUpdatePassword(currentPassword, newPassword);
    if (err) {
      setPasswordError(err);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setPasswordSaved(true);
    window.setTimeout(() => setPasswordSaved(false), 2500);
  };

  const togglePref = (key: 'soundEnabled' | 'coinAutoSpin' | 'showStatusBar') => {
    onUpdatePreferences({
      ...prefs,
      [key]: !prefs[key],
    });
  };

  const setLanguage = (nextLang: AppLanguage) => {
    if (nextLang === lang) return;
    onUpdatePreferences({
      ...prefs,
      language: nextLang,
    });
  };

  const setTheme = (nextTheme: AppTheme) => {
    if (nextTheme === theme) return;
    onUpdatePreferences({
      ...prefs,
      theme: nextTheme,
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile & Password Column */}
        <div className="lg:col-span-6 space-y-6">
          {/* Profile Settings */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-zinc-950 dark:text-white" />
              <div>
                <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Account Settings' : 'إعدادات الحساب'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  <span dir="ltr" className="font-mono-num">
                    @{user.username}
                  </span>{' '}
                  · {isEn ? 'Joined ' : 'مسجل منذ '}
                  {formatTimestampLocalized(user.createdAt, lang)}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveName} className="space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-name"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Display Name' : 'الاسم المعروض'}
                </label>
                <input
                  id="settings-name"
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
                />
              </div>

              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {nameSaved && <Check className="w-4 h-4" />}
                <span>
                  {nameSaved
                    ? isEn
                      ? 'Name Saved'
                      : 'تم حفظ الاسم'
                    : isEn
                    ? 'Save Name'
                    : 'حفظ الاسم'}
                </span>
              </button>
            </form>
          </section>

          {/* Security / Password or Google/Admin Account Info */}
          {isAdminUser ? (
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-3 transition-colors">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-zinc-950 dark:text-white" />
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Protected Admin Session' : 'جلسة أدمن محمية'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'AdminUnknown credentials are verified dynamically and never stored in browser storage.'
                      : 'بيانات دخول AdminUnknown محمية بالتحقق المشفّر ولا تُحفظ في المتصفح.'}
                  </p>
                </div>
              </div>
            </section>
          ) : isGoogleUser ? (
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Connected Google Account' : 'حساب جوجل المرتبط'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn ? 'Signed in with Google and synced to cloud' : 'مسجل عبر حساب جوجل ومزامن سحابياً'}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn ? 'Sign-In Status' : 'حالة الدخول'}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {isEn ? 'Signed in via Google' : 'مسجل عبر حساب جوجل'}
                  </span>
                </div>
                {user.email && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isEn ? 'Email Address' : 'البريد الإلكتروني'}
                    </span>
                    <span dir="ltr" className="text-xs font-mono-num text-zinc-950 dark:text-white truncate">
                      {user.email}
                    </span>
                  </div>
                )}
              </div>

              <p className="text-xs text-zinc-500 leading-relaxed">
                {isEn
                  ? 'Your password and security settings are managed directly through your Google Account.'
                  : 'تتم إدارة كلمة المرور والأمان مباشرة عبر إعدادات حساب Google الخاص بك.'}
              </p>
            </section>
          ) : (
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-zinc-950 dark:text-white" />
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Change Password' : 'تغيير كلمة المرور'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn ? 'Update your local account password' : 'حدّث كلمة مرور حسابك المحلي'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSavePassword} className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-cur-pw"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Current Password' : 'كلمة المرور الحالية'}
                  </label>
                  <input
                    id="settings-cur-pw"
                    type="password"
                    required
                    dir="ltr"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-new-pw"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'New Password' : 'كلمة المرور الجديدة'}
                  </label>
                  <input
                    id="settings-new-pw"
                    type="password"
                    required
                    dir="ltr"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
                  />
                </div>

                {passwordError && (
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                    {passwordError}
                  </p>
                )}

                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-200 dark:bg-[#1a1a1a] border border-zinc-300 dark:border-[#323232] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  {passwordSaved && (
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <span>
                    {passwordSaved
                      ? isEn
                        ? 'Password Updated'
                        : 'تم تحديث كلمة المرور'
                      : isEn
                      ? 'Update Password'
                      : 'تحديث كلمة المرور'}
                  </span>
                </button>
              </form>
            </section>
          )}
        </div>

        {/* Preferences & Data Management Column */}
        <div className="lg:col-span-6 space-y-6">
          {/* Language, Theme & UI Preferences */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-5 h-5 text-zinc-950 dark:text-white" />
              <div>
                <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Language, Theme & Experience' : 'اللغة والمظهر وتفضيلات الواجهة'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'Switch language, light/dark mode, sound, coin spin, and status bar'
                    : 'تبديل اللغة، الوضع الداكن والأبيض، الصوت، العملة، وشريط الحالة'}
                </p>
              </div>
            </div>

            {/* Language & Theme Switchers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Language Switcher */}
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#222222] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-950 dark:text-white">
                  <Globe className="w-4 h-4" />
                  <span>{isEn ? 'App Language' : 'لغة التطبيق'}</span>
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-200 dark:border-[#2a2a2a]">
                  <button
                    type="button"
                    onClick={() => setLanguage('ar')}
                    aria-pressed={lang === 'ar'}
                    className={`min-h-[38px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      lang === 'ar'
                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    العربية
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    aria-pressed={lang === 'en'}
                    className={`min-h-[38px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      lang === 'en'
                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              {/* Theme Switcher */}
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#222222] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-950 dark:text-white">
                  {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  <span>{isEn ? 'Appearance Theme' : 'مظهر الواجهة'}</span>
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-200 dark:border-[#2a2a2a]">
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    aria-pressed={theme === 'dark'}
                    className={`min-h-[38px] px-2.5 rounded-lg text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Dark' : 'داكن'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    aria-pressed={theme === 'light'}
                    className={`min-h-[38px] px-2.5 rounded-lg text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      theme === 'light'
                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Light' : 'أبيض'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-[#1f1f1f] border border-zinc-200 dark:border-[#222222] rounded-xl bg-white dark:bg-[#121212] overflow-hidden">
              <PreferenceRow
                title={isEn ? 'Sound Effects' : 'المؤثرات الصوتية'}
                description={
                  isEn
                    ? 'Subtle feedback tones on tasbih taps, rewards, and penalties'
                    : 'صوت خفيف عند التسبيح، واستلام المكافآت، أو تطبيق الخصم'
                }
                enabled={prefs.soundEnabled}
                onToggle={() => togglePref('soundEnabled')}
              />
              <PreferenceRow
                title={isEn ? 'Auto-Spin 3D U Coin' : 'الدوران التلقائي لعملة U'}
                description={
                  isEn
                    ? 'Keep the 3D currency emblem gently rotating in your wallet'
                    : 'استمرار دوران العملة ثلاثية الأبعاد تلقائياً في المحفظة'
                }
                enabled={prefs.coinAutoSpin}
                onToggle={() => togglePref('coinAutoSpin')}
              />
              <PreferenceRow
                title={isEn ? 'Balance Status Bar' : 'شريط حالة الرصيد'}
                description={
                  isEn
                    ? 'Show balance tier progress (Alhamdulillah, MashaAllah, No Envy Please)'
                    : 'إظهار مستويات الرصيد (الحمدلله، ما شاء الله، بلاش حسد بقى)'
                }
                enabled={prefs.showStatusBar}
                onToggle={() => togglePref('showStatusBar')}
              />
            </div>
          </section>

          {/* Data & Danger Zone */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Data & Backup' : 'البيانات والنسخ الاحتياطي'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Export a backup copy of your wallet or manage your account data'
                  : 'تصدير نسخة احتياطية من محفظتك أو إدارة بيانات حسابك'}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onExportData}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2d2d2d] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Export Wallet Data (JSON)' : 'تصدير بيانات المحفظة (JSON)'}</span>
              </button>

              {!isGoogleUser && (
                !confirmClearHistory ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(true)}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2d2d2d] hover:border-zinc-500 text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {isEn ? 'Clear Transaction History Only' : 'مسح سجل المعاملات فقط'}
                  </button>
                ) : (
                  <div className="p-3.5 rounded-xl bg-zinc-100 dark:bg-[#181818] border border-zinc-300 dark:border-[#333333] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-zinc-800 dark:text-zinc-300 font-semibold">
                      {isEn ? 'Are you sure you want to clear history?' : 'هل أنت متأكد من مسح السجل؟'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClearHistory();
                          setConfirmClearHistory(false);
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold cursor-pointer"
                      >
                        {isEn ? 'Confirm Clear' : 'تأكيد المسح'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearHistory(false)}
                        className="min-h-[38px] px-3 rounded-lg bg-zinc-200 dark:bg-[#242424] text-zinc-800 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                      >
                        {isEn ? 'Cancel' : 'إلغاء'}
                      </button>
                    </div>
                  </div>
                )
              )}

              {/* Delete Account */}
              {!isAdminUser && (!confirmDeleteAccount ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccount(true)}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-red-50 dark:bg-[#1a1111] border border-red-300 dark:border-red-900/60 hover:border-red-500 text-red-700 dark:text-red-300 text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isEn ? 'Permanently Delete Account' : 'حذف الحساب نهائياً'}</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-[#1b1111] border border-red-400 dark:border-red-700/70 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-red-800 dark:text-red-200 font-semibold">
                    {isGoogleUser
                      ? isEn
                        ? 'Your Google cloud wallet data and account will be permanently deleted'
                        : 'سيتم حذف بيانات محفظة جوجل وإزالة الحساب نهائياً'
                      : isEn
                      ? 'This account and its balance will be permanently removed from this device'
                      : 'سيتم حذف الحساب ورصيده من هذا الجهاز نهائياً'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteAccount();
                        setConfirmDeleteAccount(false);
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                    >
                      {isEn ? 'Delete Forever' : 'حذف نهائي'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAccount(false)}
                      className="min-h-[38px] px-3 rounded-lg bg-zinc-200 dark:bg-[#262626] text-zinc-800 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                    >
                      {isEn ? 'Cancel' : 'إلغاء'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <AboutProjectSection lang={lang} />
    </div>
  );
}

function PreferenceRow({
  title,
  description,
  enabled,
  onToggle,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="p-4 flex items-center justify-between gap-4">
      <div className="space-y-0.5 min-w-0">
        <p className="text-sm font-bold text-zinc-950 dark:text-white">{title}</p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
        className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer flex items-center ${
          enabled
            ? 'bg-zinc-950 dark:bg-white justify-end'
            : 'bg-zinc-300 dark:bg-[#2a2a2a] justify-start'
        }`}
      >
        <span
          className={`w-5 h-5 rounded-full transition-colors ${
            enabled ? 'bg-white dark:bg-black' : 'bg-zinc-500'
          }`}
        />
      </button>
    </div>
  );
}
