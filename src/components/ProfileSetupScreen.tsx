import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import {
  AVATAR_PRESETS,
  compressImageFileToAvatar,
  getPresetLabel,
  isValidAvatarValue,
  UserAvatar,
} from './UserAvatar';
import {
  evaluatePasswordStrength,
  hashSaltedSecret,
  isWebAuthnSupported,
  registerPasskeyCredential,
  validateTwoPartName,
} from '../securityUtils';
import { normalizeCosmetics } from '../storage';
import { AppLanguage, AppTheme, UserAccount } from '../types';

export interface ProfileSetupCompletionPayload {
  fullName: string;
  avatar: string;
  securityPasswordSalt?: string;
  securityPasswordHash?: string;
  newLocalPassword?: string;
  passkeyCredentialId?: string;
  passkeyLabel?: string;
  passkeyCreatedAt?: string;
  walletPasscodePin?: string;
}

interface ProfileSetupScreenProps {
  user: UserAccount;
  lang: AppLanguage;
  theme: AppTheme;
  onComplete: (payload: ProfileSetupCompletionPayload) => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
}

export function ProfileSetupScreen({
  user,
  lang,
  theme,
  onComplete,
  onLogout,
  onDeleteAccount,
  onToggleLanguage,
  onToggleTheme,
}: ProfileSetupScreenProps) {
  const isEn = lang === 'en';
  const isGoogle = user.authProvider === 'google';
  const cosmetics = normalizeCosmetics(user.cosmetics);

  const initialParts = (user.name || '').trim().split(/\s+/).filter(Boolean);
  const [firstName, setFirstName] = useState(initialParts[0] || '');
  const [lastName, setLastName] = useState(initialParts.slice(1).join(' ') || '');

  const initialValidAvatar = isValidAvatarValue(user.avatar) ? user.avatar!.trim() : '';
  const [avatar, setAvatar] = useState(initialValidAvatar);
  const [avatarConfirmed, setAvatarConfirmed] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const localAlreadyStrong = !isGoogle && evaluatePasswordStrength(user.password || '').isStrong;
  const requiresStrongPassword = isGoogle;
  const [strongPassword, setStrongPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [passkeySupported] = useState(() => isWebAuthnSupported());
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [passkeyId, setPasskeyId] = useState(user.preferences?.passkeyCredentialId || '');
  const [passkeyLabel, setPasskeyLabel] = useState(user.preferences?.passkeyLabel || '');
  const [passkeyCreatedAt, setPasskeyCreatedAt] = useState(
    user.preferences?.passkeyCreatedAt || ''
  );
  const [passkeyStatus, setPasskeyStatus] = useState<string | null>(null);
  const [passkeyError, setPasskeyError] = useState<string | null>(null);
  const [walletPin, setWalletPin] = useState('');
  const [showWalletPin, setShowWalletPin] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const nameCheck = validateTwoPartName(firstName, lastName);
  const pwStrength = evaluatePasswordStrength(strongPassword);
  const hasAvatar = isValidAvatarValue(avatar) && avatarConfirmed;
  const hasValidPassword = requiresStrongPassword
    ? pwStrength.isStrong && strongPassword === confirmPassword
    : strongPassword.length === 0 || (pwStrength.isStrong && strongPassword === confirmPassword);
  const isWalletPinValid = walletPin.length === 0 || /^\d{4}$/.test(walletPin);

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setAvatarBusy(true);
    try {
      const compressed = await compressImageFileToAvatar(file);
      setAvatar(compressed);
      setAvatarConfirmed(true);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      setAvatarError(
        code === 'INVALID_TYPE'
          ? isEn
            ? 'Please choose a valid image file (JPG, PNG, WebP).'
            : 'يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).'
          : isEn
          ? 'Could not process this image. Please try another one.'
          : 'تعذر معالجة الصورة. يرجى اختيار صورة أخرى.'
      );
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSelectPreset = (presetId: string) => {
    setAvatarError(null);
    setAvatar(presetId);
    setAvatarConfirmed(true);
  };

  const handleRegisterPasskey = async () => {
    setPasskeyError(null);
    setPasskeyStatus(null);
    setPasskeyBusy(true);
    try {
      const res = await registerPasskeyCredential({
        userId: user.id,
        username: user.username,
        displayName: nameCheck.fullName || user.name || user.username,
      });
      if (!res.ok || !res.credentialId) {
        if (res.errorCode === 'UNSUPPORTED') {
          setPasskeyError(
            isEn
              ? 'Passkey is not supported in this browser or preview frame. You can continue without it.'
              : 'ميزة Passkey غير مدعومة في هذا المتصفح أو الإطار الحالي. يمكنك المتابعة بدونها لأنها اختيارية.'
          );
        } else if (res.errorCode === 'NOT_ALLOWED' || res.errorCode === 'CANCELLED') {
          setPasskeyError(
            isEn
              ? 'Passkey setup was cancelled. You can try again or skip.'
              : 'تم إلغاء إعداد Passkey. يمكنك المحاولة مجدداً أو المتابعة بدونها.'
          );
        } else {
          setPasskeyError(
            isEn
              ? 'Could not create Passkey on this device. You can skip this optional step.'
              : 'تعذر إنشاء Passkey على هذا الجهاز. يمكنك تخطي هذه الخطوة الاختيارية.'
          );
        }
        return;
      }
      setPasskeyId(res.credentialId);
      setPasskeyLabel(res.label || 'Device Passkey');
      setPasskeyCreatedAt(res.createdAt || new Date().toISOString());
      setPasskeyStatus(
        isEn
          ? `Passkey linked (${res.label || 'Device Passkey'})`
          : `تم ربط Passkey بنجاح (${res.label || 'هذا الجهاز'})`
      );
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!nameCheck.valid) {
      setFormError(
        isEn
          ? 'Please enter both your first and last name (at least 2 characters each).'
          : 'يرجى إدخال الاسم الثنائي كاملاً (الاسم الأول واسم العائلة، حرفين على الأقل لكل منهما).'
      );
      return;
    }

    if (!hasAvatar) {
      setFormError(
        isEn
          ? 'Profile picture is required. Upload a photo or choose an avatar icon.'
          : 'صورة البروفايل إجبارية. يرجى رفع صورة جديدة أو اختيار رمز بروفايل.'
      );
      return;
    }

    if (requiresStrongPassword && !pwStrength.isStrong) {
      setFormError(
        isEn
          ? 'Please create a strong password meeting all security requirements.'
          : 'يرجى إنشاء كلمة مرور قوية تستوفي جميع شروط الأمان.'
      );
      return;
    }

    if (strongPassword && !pwStrength.isStrong) {
      setFormError(
        isEn
          ? 'The new password must meet all 5 strength requirements.'
          : 'كلمة المرور الجديدة يجب أن تستوفي جميع شروط القوة الخمسة.'
      );
      return;
    }

    if ((requiresStrongPassword || strongPassword) && strongPassword !== confirmPassword) {
      setFormError(
        isEn
          ? 'Passwords do not match.'
          : 'كلمة المرور وتأكيدها غير متطابقتين.'
      );
      return;
    }

    if (walletPin && !/^\d{4}$/.test(walletPin)) {
      setFormError(
        isEn
          ? 'Wallet Passkey PIN must be exactly 4 digits.'
          : 'كلمة سر المحفظة (Passkey) يجب أن تتكون من 4 أرقام بالضبط.'
      );
      return;
    }

    const payload: ProfileSetupCompletionPayload = {
      fullName: nameCheck.fullName,
      avatar,
      ...(passkeyId
        ? {
            passkeyCredentialId: passkeyId,
            passkeyLabel: passkeyLabel || 'Device Passkey',
            passkeyCreatedAt: passkeyCreatedAt || new Date().toISOString(),
          }
        : {}),
      ...(walletPin ? { walletPasscodePin: walletPin } : {}),
    };

    if (strongPassword) {
      const { salt, hash } = hashSaltedSecret(strongPassword);
      payload.securityPasswordSalt = salt;
      payload.securityPasswordHash = hash;
      if (!isGoogle) {
        payload.newLocalPassword = strongPassword;
      }
    }

    onComplete(payload);
  };

  const strengthPercent = (pwStrength.score / 5) * 100;
  const strengthColor =
    pwStrength.score <= 2
      ? 'bg-red-500'
      : pwStrength.score <= 4
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  const criteriaList = [
    { ok: pwStrength.hasMinLength, label: isEn ? '8+ characters' : '8 أحرف على الأقل' },
    { ok: pwStrength.hasUpper, label: isEn ? 'Uppercase (A-Z)' : 'حرف كبير (A-Z)' },
    { ok: pwStrength.hasLower, label: isEn ? 'Lowercase (a-z)' : 'حرف صغير (a-z)' },
    { ok: pwStrength.hasNumber, label: isEn ? 'Number (0-9)' : 'رقم (0-9)' },
    { ok: pwStrength.hasSymbol, label: isEn ? 'Symbol (!@#$)' : 'رمز خاص (!@#$)' },
  ];

  return (
    <div className="min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white flex flex-col justify-between px-4 py-6 sm:px-6 transition-colors">
      {/* Top Bar */}
      <div className="w-full max-w-2xl mx-auto flex items-center justify-between gap-3">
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
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Setup Card */}
      <main className="w-full max-w-2xl mx-auto my-6">
        <div className="bg-zinc-50 dark:bg-[#0c0c0c] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-7 space-y-6 transition-colors">
          <div className="space-y-1.5 text-center sm:text-start">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-950 text-white dark:bg-white dark:text-black text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isEn ? 'Complete Your Profile' : 'إكمال إعداد الحساب'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-white pt-1">
              {isEn ? 'Set up your name, photo & security' : 'أكمل اسمك الثنائي وصورة البروفايل والأمان'}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              {isEn
                ? `Welcome @${user.username}. Finish these required steps once before entering your wallet.`
                : `أهلاً @${user.username}. أكمل هذه الخطوات المطلوبة مرة واحدة فقط للدخول إلى محفظتك.`}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 1. Mandatory Two-Part Name */}
            <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-zinc-950 dark:text-white" />
                  <h2 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Full Name (First & Last)' : 'الاسم الثنائي'}
                  </h2>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30">
                  {isEn ? 'Required' : 'إجباري'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-first-name"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'First Name *' : 'الاسم الأول *'}
                  </label>
                  <input
                    id="setup-first-name"
                    type="text"
                    required
                    maxLength={48}
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      setFormError(null);
                    }}
                    placeholder={isEn ? 'e.g., Ahmed' : 'مثال: أحمد'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2b2b2b] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-last-name"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Last Name *' : 'الاسم الثاني / العائلة *'}
                  </label>
                  <input
                    id="setup-last-name"
                    type="text"
                    required
                    maxLength={48}
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      setFormError(null);
                    }}
                    placeholder={isEn ? 'e.g., Khaled' : 'مثال: خالد'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2b2b2b] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
              </div>
              {nameCheck.valid && (
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isEn ? `Display Name: ${nameCheck.fullName}` : `الاسم المعتمد: ${nameCheck.fullName}`}</span>
                </p>
              )}
            </section>

            {/* 2. Mandatory Profile Picture Change */}
            <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-zinc-950 dark:text-white" />
                  <h2 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Change Profile Picture' : 'تغيير صورة البروفايل'}
                  </h2>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30">
                  {isEn ? 'Required' : 'إجباري'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <UserAvatar
                  avatar={avatar}
                  face={cosmetics.equippedFace}
                  name={nameCheck.fullName || user.name}
                  size="xl"
                />
                <div className="flex flex-col gap-2 min-w-0 flex-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadAvatar}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[42px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
                    >
                      {avatarBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      <span>{isEn ? 'Upload New Photo' : 'رفع صورة جديدة'}</span>
                    </button>

                    {initialValidAvatar && !avatarConfirmed && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatar(initialValidAvatar);
                          setAvatarConfirmed(true);
                        }}
                        className="min-h-[42px] px-3.5 rounded-xl bg-zinc-100 dark:bg-[#191919] border border-zinc-300 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white text-xs font-bold text-zinc-950 dark:text-white cursor-pointer"
                      >
                        {isEn ? 'Keep Current Photo' : 'اعتماد الصورة الحالية'}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Upload a photo from your device or pick one of the icons below.'
                      : 'ارفع صورة من جهازك أو اختر أحد الرموز الجاهزة بالأسفل.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {AVATAR_PRESETS.map((preset) => {
                  const selected = avatar === preset.id && avatarConfirmed;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      title={getPresetLabel(preset, lang)}
                      className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        selected
                          ? 'border-zinc-950 dark:border-white bg-zinc-100 dark:bg-[#1f1f1f] scale-[1.03]'
                          : 'border-zinc-200 dark:border-[#262626] hover:border-zinc-500'
                      }`}
                    >
                      <UserAvatar avatar={preset.id} name={preset.ar} size="sm" />
                      <span className="text-[10px] font-semibold text-zinc-600 dark:text-zinc-400 truncate max-w-full">
                        {getPresetLabel(preset, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {avatarError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {avatarError}
                </p>
              )}
              {hasAvatar && (
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Profile picture confirmed' : 'تم اعتماد صورة البروفايل'}</span>
                </p>
              )}
            </section>

            {/* 3. Strong Password (Mandatory for Google sign-in, optional upgrade for local) */}
            <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-zinc-950 dark:text-white" />
                  <h2 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                    {isGoogle
                      ? isEn
                        ? 'Strong Security Password (Google Account)'
                        : 'كلمة مرور قوية (لحساب جوجل)'
                      : isEn
                      ? 'Strong Security Password'
                      : 'كلمة مرور قوية للحماية'}
                  </h2>
                </div>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                    requiresStrongPassword
                      ? 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30'
                      : 'bg-zinc-100 dark:bg-[#1c1c1c] text-zinc-600 dark:text-zinc-300 border-zinc-300 dark:border-[#2c2c2c]'
                  }`}
                >
                  {requiresStrongPassword
                    ? isEn
                      ? 'Required'
                      : 'إجباري لأمن قوي'
                    : localAlreadyStrong
                    ? isEn
                      ? 'Strong ✓'
                      : 'قوية ✓'
                    : isEn
                    ? 'Optional Upgrade'
                    : 'ترقية اختيارية'}
                </span>
              </div>

              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isGoogle
                  ? isEn
                    ? 'Because you signed in with Google, add a strong extra password stored securely as a salted hash to protect your wallet.'
                    : 'لأنك سجلت الدخول بحساب جوجل، أضف كلمة مرور قوية إضافية تُحفظ مشفرة لحماية محفظتك.'
                  : localAlreadyStrong
                  ? isEn
                    ? 'Your password already meets all strength requirements. Leave blank to keep it.'
                    : 'كلمة مرورك الحالية قوية بالفعل. اترك الحقول فارغة للإبقاء عليها.'
                  : isEn
                  ? 'You can upgrade to a stronger password now (recommended) or leave blank to keep your current one.'
                  : 'يُنصح بترقية كلمة المرور لرمز قوي الآن، أو اترك الحقول فارغة للإبقاء على الحالية.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-strong-pw"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Strong Password' : 'كلمة المرور القوية'}
                    {requiresStrongPassword ? ' *' : ''}
                  </label>
                  <div className="relative">
                    <input
                      id="setup-strong-pw"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      required={requiresStrongPassword}
                      value={strongPassword}
                      onChange={(e) => {
                        setStrongPassword(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Abc@1234"
                      className="w-full min-h-[44px] ps-3.5 pe-11 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2b2b2b] text-sm font-mono-num text-left text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 end-2 my-auto h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="setup-confirm-pw"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Confirm Password' : 'تأكيد كلمة المرور'}
                    {requiresStrongPassword ? ' *' : ''}
                  </label>
                  <input
                    id="setup-confirm-pw"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required={requiresStrongPassword || Boolean(strongPassword)}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Abc@1234"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2b2b2b] text-sm font-mono-num text-left text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
              </div>

              {(requiresStrongPassword || strongPassword.length > 0) && (
                <div className="space-y-2.5">
                  <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-[#222222] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${strengthColor}`}
                      style={{ width: `${strengthPercent}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {criteriaList.map((item) => (
                      <span
                        key={item.label}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                          item.ok
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-zinc-100 dark:bg-[#191919] text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-[#282828]'
                        }`}
                      >
                        <Check className={`w-3 h-3 ${item.ok ? 'opacity-100' : 'opacity-30'}`} />
                        <span>{item.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* 4. Optional Passkey */}
            <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-zinc-950 dark:text-white" />
                  <h2 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Passkey (Biometric / Device Key)' : 'مفتاح المرور (Passkey)'}
                  </h2>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-[#1c1c1c] text-zinc-600 dark:text-zinc-300 border border-zinc-300 dark:border-[#2c2c2c]">
                  {isEn ? 'Optional' : 'اختياري'}
                </span>
              </div>

              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Set a 4-digit Wallet Passkey PIN to lock entry, and optionally link your device biometric key.'
                  : 'عيّن كلمة سر محفظة (Passkey) مكونة من 4 أرقام لقفل الدخول، ويمكنك أيضاً ربط بصمة جهازك اختيارياً.'}
              </p>

              {/* 4-Digit Wallet Passkey PIN */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-200 dark:border-[#242424] space-y-2.5">
                <label
                  htmlFor="setup-wallet-pin"
                  className="block text-xs font-bold text-zinc-800 dark:text-zinc-200"
                >
                  {isEn ? '4-Digit Wallet Passkey PIN' : 'كلمة سر المحفظة (Passkey - 4 أرقام)'}
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1 max-w-[180px]">
                    <input
                      id="setup-wallet-pin"
                      type={showWalletPin ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="\d{4}"
                      dir="ltr"
                      maxLength={4}
                      value={walletPin}
                      onChange={(e) => {
                        setFormError(null);
                        setWalletPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      }}
                      placeholder="1234"
                      className="w-full min-h-[44px] ps-3.5 pe-10 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2b2b2b] text-base font-mono-num font-bold tracking-[0.35em] text-center text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWalletPin((v) => !v)}
                      className="absolute inset-y-0 end-1.5 my-auto h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                      aria-label={showWalletPin ? 'Hide PIN' : 'Show PIN'}
                    >
                      {showWalletPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {[0, 1, 2, 3].map((idx) => (
                      <span
                        key={idx}
                        className={`w-2.5 h-2.5 rounded-full transition-colors ${
                          walletPin.length > idx
                            ? 'bg-emerald-500'
                            : 'bg-zinc-300 dark:bg-[#2c2c2c]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                {walletPin.length > 0 && walletPin.length < 4 && (
                  <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    {isEn ? 'Enter all 4 digits.' : 'أدخل 4 أرقام كاملة.'}
                  </p>
                )}
                {walletPin.length === 4 && (
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {isEn ? '4-digit wallet Passkey PIN ready' : 'تم تجهيز كلمة سر المحفظة (4 أرقام)'}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={passkeyBusy || !passkeySupported}
                  onClick={() => void handleRegisterPasskey()}
                  className="min-h-[42px] px-4 rounded-xl bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-300 dark:border-[#303030] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {passkeyBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Fingerprint className="w-4 h-4" />
                  )}
                  <span>
                    {passkeyId
                      ? isEn
                        ? 'Replace Passkey'
                        : 'إعادة ربط Passkey'
                      : isEn
                      ? 'Add Passkey Now'
                      : 'إضافة Passkey الآن'}
                  </span>
                </button>

                {passkeyId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPasskeyId('');
                      setPasskeyLabel('');
                      setPasskeyCreatedAt('');
                      setPasskeyStatus(null);
                    }}
                    className="min-h-[42px] px-3 rounded-xl text-xs font-semibold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    {isEn ? 'Remove' : 'إزالة'}
                  </button>
                )}
              </div>

              {!passkeySupported && (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'WebAuthn Passkey is unavailable on this browser/device. You can skip this step.'
                    : 'ميزة Passkey غير متاحة على هذا المتصفح أو الجهاز حالياً. يمكنك تخطيها والمتابعة.'}
                </p>
              )}

              {passkeyStatus && (
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{passkeyStatus}</span>
                </p>
              )}
              {passkeyError && (
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300" role="alert">
                  {passkeyError}
                </p>
              )}
            </section>

            {formError && (
              <p className="text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400 text-center" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={!nameCheck.valid || !hasAvatar || !hasValidPassword || !isWalletPinValid}
              className="w-full min-h-[50px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-extrabold transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isEn ? 'Save & Enter Wallet' : 'حفظ البيانات والدخول إلى المحفظة'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-zinc-200 dark:border-[#202020] space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isEn ? 'Sign Out / Switch Account' : 'تسجيل الخروج / تبديل الحساب'}</span>
              </button>

              {!confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-500/10 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Delete Account Permanently' : 'حذف الحساب نهائياً'}</span>
                </button>
              )}
            </div>

            {confirmDelete && (
              <div
                role="alertdialog"
                aria-label={isEn ? 'Confirm account deletion' : 'تأكيد حذف الحساب'}
                className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 space-y-3 text-center"
              >
                <p className="text-xs sm:text-sm font-bold text-red-700 dark:text-red-300 leading-relaxed">
                  {isEn
                    ? `Are you sure you want to permanently delete @${user.username}? All account data will be erased and cannot be undone.`
                    : `هل أنت متأكد من حذف الحساب @${user.username} نهائياً؟ سيتم مسح جميع البيانات ولا يمكن التراجع عن ذلك.`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onDeleteAccount}
                    className="min-h-[42px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Yes, Delete Permanently' : 'تأكيد الحذف النهائي'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] text-zinc-800 dark:text-zinc-200 text-xs font-bold hover:border-zinc-950 dark:hover:border-white transition-colors cursor-pointer"
                  >
                    {isEn ? 'Cancel' : 'إلغاء'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <div className="h-4" />
    </div>
  );
}
