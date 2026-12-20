import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Moon,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { AboutProjectSection } from './AboutProjectCard';
import {
  AVATAR_PRESETS,
  compressImageFileToAvatar,
  getPresetLabel,
  UserAvatar,
} from './UserAvatar';
import { formatTimestampLocalized } from '../i18n';
import {
  DEFAULT_PASSCODE_EXAMPLE,
  DEFAULT_PREFERENCES,
  hashWalletPasscode,
  verifyWalletPasscode,
} from '../storage';
import {
  AdminSecurityConfig,
  AppLanguage,
  AppTheme,
  UserAccount,
  UserPreferences,
} from '../types';

interface SettingsModuleProps {
  user: UserAccount;
  googlePhotoUrl?: string | null;
  adminSecurity?: AdminSecurityConfig;
  onUpdateProfile: (name: string) => void;
  onUpdateEmail: (email: string) => string | null;
  onLinkGoogleAccount: () => Promise<string | null>;
  onUpdateAvatar: (avatar: string | undefined) => void;
  onUpdatePassword: (currentPassword: string, newPassword: string) => string | null;
  onUpdatePreferences: (prefs: UserPreferences) => void;
  onLockWallet?: () => void;
  onOpenAdminSecurity?: () => void;
  onOpenFeedback?: () => void;
  onExportData: () => void;
  onClearHistory: () => void;
  onDeleteAccount: () => void;
}

export function SettingsModule({
  user,
  googlePhotoUrl,
  adminSecurity,
  onUpdateProfile,
  onUpdateEmail,
  onLinkGoogleAccount,
  onUpdateAvatar,
  onUpdatePassword,
  onUpdatePreferences,
  onLockWallet,
  onOpenAdminSecurity,
  onOpenFeedback,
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
  const passcodeEnabled = Boolean(prefs.passcodeEnabled && prefs.passcodeHash);
  const isUsingDefaultPasscode =
    passcodeEnabled && verifyWalletPasscode(DEFAULT_PASSCODE_EXAMPLE, prefs.passcodeHash);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [nameInput, setNameInput] = useState(user.name);
  const [nameSaved, setNameSaved] = useState(false);
  const [emailInput, setEmailInput] = useState(user.email || '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSaved, setEmailSaved] = useState(false);
  const [googleLinkLoading, setGoogleLinkLoading] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscodeInput, setShowPasscodeInput] = useState(false);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [passcodeSaved, setPasscodeSaved] = useState(false);

  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  useEffect(() => {
    setNameInput(user.name);
    setEmailInput(user.email || '');
    setEmailError(null);
    setEmailSaved(false);
    setPasscodeInput('');
    setPasscodeError(null);
    setPasscodeSaved(false);
  }, [user.id, user.name, user.email]);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setAvatarBusy(true);
    try {
      const compressed = await compressImageFileToAvatar(file);
      onUpdateAvatar(compressed);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'INVALID_TYPE') {
        setAvatarError(
          isEn ? 'Please select a valid image file.' : 'يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).'
        );
      } else {
        setAvatarError(
          isEn
            ? 'Could not process this image. Please try another photo.'
            : 'تعذر معالجة هذه الصورة. يرجى اختيار صورة أخرى.'
        );
      }
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onUpdateProfile(nameInput.trim());
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 2000);
  };

  const handleSaveEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setEmailSaved(false);
    const err = onUpdateEmail(emailInput);
    if (err) {
      setEmailError(err);
      return;
    }
    setEmailSaved(true);
    window.setTimeout(() => setEmailSaved(false), 2200);
  };

  const handleConnectGoogle = async () => {
    if (googleLinkLoading) return;
    setEmailError(null);
    setGoogleLinkLoading(true);
    try {
      const err = await onLinkGoogleAccount();
      if (err) setEmailError(err);
    } finally {
      setGoogleLinkLoading(false);
    }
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

  const handleTogglePasscodeLock = () => {
    setPasscodeError(null);
    setPasscodeSaved(false);
    if (passcodeEnabled) {
      onUpdatePreferences({
        ...prefs,
        passcodeEnabled: false,
      });
      return;
    }
    const nextHash = prefs.passcodeHash || hashWalletPasscode(DEFAULT_PASSCODE_EXAMPLE);
    onUpdatePreferences({
      ...prefs,
      passcodeEnabled: true,
      passcodeHash: nextHash,
    });
  };

  const handleSavePasscode = (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError(null);
    setPasscodeSaved(false);
    const clean = passcodeInput.trim();
    if (!/^\d{4}$/.test(clean)) {
      setPasscodeError(
        isEn
          ? 'Wallet Passkey PIN must be exactly 4 digits (e.g., 1234).'
          : 'كلمة سر المحفظة (Passkey) يجب أن تتكون من 4 أرقام فقط (مثال: 1234).'
      );
      return;
    }
    const nextHash = hashWalletPasscode(clean);
    onUpdatePreferences({
      ...prefs,
      passcodeEnabled: true,
      passcodeHash: nextHash,
    });
    setPasscodeInput('');
    setPasscodeSaved(true);
    window.setTimeout(() => setPasscodeSaved(false), 2600);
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
          {/* Account Customization & Profile Picture */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-zinc-950 dark:text-white" />
              <div>
                <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Account Customization & Profile' : 'تخصيص الحساب وصورة البروفايل'}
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

            {/* Profile Picture Controls */}
            <div className="p-4 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#242424] space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <UserAvatar
                  avatar={user.avatar}
                  face={user.cosmetics?.equippedFace}
                  name={user.name}
                  size="xl"
                />
                <div className="flex-1 min-w-[200px] space-y-2">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-zinc-950 dark:text-white inline-flex items-center gap-1.5">
                      <Camera className="w-4 h-4" />
                      <span>{isEn ? 'Profile Picture' : 'صورة البروفايل'}</span>
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isEn
                        ? 'Upload a photo from your device or choose a ready-made avatar'
                        : 'ارفع صورة من جهازك أو اختر أفاتار جاهز يظهر للأصدقاء والجروبات'}
                    </p>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFileChange}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 disabled:opacity-60 transition-opacity inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {avatarBusy
                          ? isEn
                            ? 'Processing...'
                            : 'جاري المعالجة...'
                          : isEn
                          ? 'Upload Photo'
                          : 'رفع صورة'}
                      </span>
                    </button>

                    {isGoogleUser && googlePhotoUrl && user.avatar !== googlePhotoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarError(null);
                          onUpdateAvatar(googlePhotoUrl);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-300 dark:border-[#303030] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-bold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Use Google Photo' : 'صورة جوجل'}</span>
                      </button>
                    )}

                    {user.avatar && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarError(null);
                          onUpdateAvatar(undefined);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-300 dark:border-[#303030] hover:border-zinc-500 text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Remove' : 'إزالة'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {avatarError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {avatarError}
                </p>
              )}

              {/* Ready-Made Avatars */}
              <div className="pt-3 border-t border-zinc-200 dark:border-[#222222] space-y-2">
                <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  {isEn ? 'Quick Avatar Icons:' : 'أفاتارات سريعة:'}
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected = user.avatar === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={getPresetLabel(preset, lang)}
                        aria-label={getPresetLabel(preset, lang)}
                        aria-pressed={selected}
                        onClick={() => {
                          setAvatarError(null);
                          onUpdateAvatar(preset.id);
                        }}
                        className={`p-1 rounded-xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                          selected
                            ? 'border-zinc-950 dark:border-white ring-2 ring-zinc-950/20 dark:ring-white/25 bg-zinc-100 dark:bg-[#1e1e1e]'
                            : 'border-zinc-200 dark:border-[#262626] hover:border-zinc-500 bg-zinc-50 dark:bg-[#161616]'
                        }`}
                      >
                        <UserAvatar avatar={preset.id} name={getPresetLabel(preset, lang)} size="sm" />
                      </button>
                    );
                  })}
                </div>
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
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Dedicated Admin Security' : 'إعدادات الأمان الخاصة بالأدمن'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Admin password rotation, Grant Action PIN, brute-force lockout, and idle auto-lock.'
                      : 'تغيير كلمة مرور الأدمن، رمز تأكيد العمليات الحساسة، القفل التلقائي، وسجل الأمان.'}
                  </p>
                </div>
              </div>

              {adminSecurity && (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626]">
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {isEn ? 'Grant Action PIN' : 'رمز تأكيد الإرسال'}
                    </p>
                    <p className="font-bold text-zinc-950 dark:text-white mt-0.5">
                      {adminSecurity.requireActionPinForGrants
                        ? isEn
                          ? 'Active'
                          : 'مفعّل'
                        : isEn
                        ? 'Off'
                        : 'غير مفعّل'}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626]">
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {isEn ? 'Idle Auto-Lock' : 'القفل التلقائي'}
                    </p>
                    <p className="font-mono-num font-bold text-zinc-950 dark:text-white mt-0.5">
                      {adminSecurity.autoLockMinutes === 0
                        ? isEn
                          ? 'Off'
                          : 'معطّل'
                        : isEn
                        ? `${adminSecurity.autoLockMinutes} min`
                        : `${adminSecurity.autoLockMinutes} د`}
                    </p>
                  </div>
                </div>
              )}

              {onOpenAdminSecurity && (
                <button
                  type="button"
                  onClick={onOpenAdminSecurity}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {isEn ? 'Manage Admin Security Settings' : 'فتح إعدادات الأمان الخاصة بالأدمن'}
                  </span>
                </button>
              )}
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
            <>
              {/* Link Email & Google Account */}
              <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-5 h-5 text-zinc-950 dark:text-white" />
                  <div>
                    <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                      {isEn ? 'Link Email Address' : 'ربط الحساب بالبريد الإلكتروني'}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isEn
                        ? 'Save your email for feedback replies or sign in with Google'
                        : 'اربط بريدك الإلكتروني لاستلام الردود أو انتقل لحساب جوجل للمزامنة السحابية'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveEmail} className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-linked-email"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      {isEn ? 'Your Email Address *' : 'البريد الإلكتروني *'}
                    </label>
                    <input
                      id="settings-linked-email"
                      type="email"
                      required
                      dir="ltr"
                      maxLength={160}
                      value={emailInput}
                      onChange={(e) => {
                        setEmailError(null);
                        setEmailInput(e.target.value);
                      }}
                      placeholder="name@example.com"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left font-mono-num focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
                    />
                  </div>

                  {emailError && (
                    <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                      {emailError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
                    >
                      {emailSaved && <Check className="w-4 h-4 text-emerald-500" />}
                      <span>
                        {emailSaved
                          ? isEn
                            ? 'Email Saved'
                            : 'تم حفظ البريد'
                          : isEn
                          ? 'Save Email'
                          : 'حفظ البريد الإلكتروني'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleConnectGoogle}
                      disabled={googleLinkLoading}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#323232] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <span>
                        {googleLinkLoading
                          ? isEn
                            ? 'Connecting Google...'
                            : 'جاري الربط بجوجل...'
                          : isEn
                          ? 'Connect Google Email'
                          : 'الربط عبر بريد جوجل'}
                      </span>
                    </button>
                  </div>
                </form>
              </section>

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
            </>
          )}

          {/* Wallet Passcode Security Lock */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Wallet Passkey PIN (4 Digits)' : 'كلمة سر المحفظة (Passkey - 4 أرقام)'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? `Require a 4-digit PIN to enter the wallet (example: ${DEFAULT_PASSCODE_EXAMPLE})`
                      : `طلب كلمة سر من 4 أرقام عند دخول المحفظة لمزيد من الحماية (مثال: ${DEFAULT_PASSCODE_EXAMPLE})`}
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-1 rounded-md text-[11px] font-bold shrink-0 ${
                  passcodeEnabled
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-zinc-200 dark:bg-[#1a1a1a] text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-[#2b2b2b]'
                }`}
              >
                {passcodeEnabled
                  ? isEn
                    ? 'Enabled'
                    : 'مفعّل'
                  : isEn
                  ? 'Off'
                  : 'غير مفعّل'}
              </span>
            </div>

            <div className="border border-zinc-200 dark:border-[#222222] rounded-xl bg-white dark:bg-[#121212] overflow-hidden">
              <PreferenceRow
                title={isEn ? 'Enable Passcode on Entry' : 'تفعيل القفل عند دخول المحفظة'}
                description={
                  isEn
                    ? `Defaults to ${DEFAULT_PASSCODE_EXAMPLE} when first enabled — customize anytime below`
                    : `يبدأ برمز المثال ${DEFAULT_PASSCODE_EXAMPLE} عند التفعيل لأول مرة ويمكنك تغييره لأي رمز تريده`
                }
                enabled={passcodeEnabled}
                onToggle={handleTogglePasscodeLock}
              />
            </div>

            {isUsingDefaultPasscode && (
              <p className="text-xs text-zinc-600 dark:text-zinc-300 bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] rounded-xl px-3.5 py-2.5 leading-relaxed">
                {isEn
                  ? `Active passcode is currently the example default (${DEFAULT_PASSCODE_EXAMPLE}). Enter your own passcode below to customize it.`
                  : `القفل يعمل حالياً بالرمز الافتراضي (مثال: ${DEFAULT_PASSCODE_EXAMPLE}). يمكنك إدخال الرمز الذي تريده أدناه وحفظه.`}
              </p>
            )}

            <form onSubmit={handleSavePasscode} className="space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-wallet-passcode"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {passcodeEnabled
                    ? isEn
                      ? `Change 4-Digit Passkey PIN (e.g. ${DEFAULT_PASSCODE_EXAMPLE})`
                      : `تغيير كلمة سر المحفظة (4 أرقام - مثال: ${DEFAULT_PASSCODE_EXAMPLE})`
                    : isEn
                    ? `Choose 4-Digit Passkey PIN (e.g. ${DEFAULT_PASSCODE_EXAMPLE})`
                    : `اختيار كلمة سر محفظة (4 أرقام - مثال: ${DEFAULT_PASSCODE_EXAMPLE})`}
                </label>
                <div className="relative">
                  <input
                    id="settings-wallet-passcode"
                    type={showPasscodeInput ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="\d{4}"
                    dir="ltr"
                    minLength={4}
                    maxLength={4}
                    value={passcodeInput}
                    onChange={(e) => {
                      setPasscodeError(null);
                      setPasscodeInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    }}
                    placeholder={DEFAULT_PASSCODE_EXAMPLE}
                    className="w-full min-h-[44px] ps-3.5 pe-11 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num tracking-[0.35em] text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscodeInput((prev) => !prev)}
                    aria-label={
                      showPasscodeInput
                        ? isEn
                          ? 'Hide passcode'
                          : 'إخفاء الرمز'
                        : isEn
                        ? 'Show passcode'
                        : 'إظهار الرمز'
                    }
                    className="absolute inset-y-0 end-2 my-auto h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  >
                    {showPasscodeInput ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {passcodeError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {passcodeError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-xs sm:text-sm font-bold transition-opacity inline-flex items-center gap-2 cursor-pointer"
                >
                  {passcodeSaved && (
                    <Check className="w-4 h-4 text-emerald-500 dark:text-emerald-600" />
                  )}
                  <span>
                    {passcodeSaved
                      ? isEn
                        ? 'Passcode Saved'
                        : 'تم حفظ الرمز وتفعيل القفل'
                      : isEn
                      ? 'Save Passcode'
                      : 'حفظ الرمز وتفعيل القفل'}
                  </span>
                </button>

                {passcodeEnabled && onLockWallet && (
                  <button
                    type="button"
                    onClick={onLockWallet}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2d2d2d] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Lock Wallet Now' : 'قفل المحفظة الآن'}</span>
                  </button>
                )}
              </div>
            </form>

            {!user.isAdmin && (prefs.securityPasswordHash || prefs.passkeyCredentialId) && (
              <div className="pt-3 border-t border-zinc-200 dark:border-[#222222] space-y-2">
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'Account Protection Status' : 'حالة حماية الحساب'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {prefs.securityPasswordHash && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>
                        {isEn ? 'Strong Password Protected' : 'كلمة مرور قوية مفعّلة'}
                      </span>
                    </span>
                  )}
                  {prefs.passkeyCredentialId && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                      <Fingerprint className="w-3.5 h-3.5" />
                      <span>
                        {isEn
                          ? `Passkey Linked (${prefs.passkeyLabel || 'Device'})`
                          : `Passkey مرتبط (${prefs.passkeyLabel || 'الجهاز'})`}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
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
                title={isEn ? 'Auto-Spin 3D Banknote' : 'الدوران التلقائي للورقة النقدية 3D'}
                description={
                  isEn
                    ? 'Keep the 3D 100 Uollars banknote gently rotating in your wallet'
                    : 'استمرار دوران ورقة ١٠٠ uollar ثلاثية الأبعاد تلقائياً في المحفظة'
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

      <AboutProjectSection lang={lang} onOpenFeedback={onOpenFeedback} />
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
