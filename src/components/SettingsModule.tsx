import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Camera,
  CameraOff,
  Check,
  Database,
  Download,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Moon,
  Palette,
  RefreshCcw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AboutProjectSection } from './AboutProjectCard';
import {
  AVATAR_PRESETS,
  compressImageFileToAvatar,
  getPresetLabel,
  UserAvatar,
} from './UserAvatar';
import {
  DEFAULT_PASSCODE_EXAMPLE,
  DEFAULT_PREFERENCES,
  hashWalletPasscode,
  OFFICIAL_CONTACT_EMAIL,
  playSoundEffect,
  verifyWalletPasscode,
} from '../storage';
import { formatTimestampLocalized } from '../i18n';
import {
  AdminSecurityConfig,
  AppFontSize,
  AppLanguage,
  AppTheme,
  ToastNotice,
  UserAccount,
  UserPreferences,
} from '../types';

type CameraPermissionState = 'checking' | 'granted' | 'denied' | 'prompt' | 'unsupported';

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
  onResetPreferences: () => void;
  onClearLocalData: () => void;
  onNotify?: (message: string, tone?: ToastNotice['tone']) => void;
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
  onResetPreferences,
  onClearLocalData,
  onNotify,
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
  const fontSize: AppFontSize =
    prefs.fontSize === 'small' || prefs.fontSize === 'large'
      ? prefs.fontSize
      : 'normal';
  const notificationsEnabled =
    typeof prefs.notificationsEnabled === 'boolean'
      ? prefs.notificationsEnabled
      : true;
  const isEn = lang === 'en';

  const isGoogleUser = user.authProvider === 'google';
  const isAdminUser =
    Boolean(user.isAdmin) ||
    (isGoogleUser &&
      user.email?.trim().toLowerCase() === OFFICIAL_CONTACT_EMAIL.toLowerCase());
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

  const [confirmResetDefaults, setConfirmResetDefaults] = useState(false);
  const [confirmClearLocalData, setConfirmClearLocalData] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  // Camera permission & live preview state
  const [cameraState, setCameraState] = useState<CameraPermissionState>('checking');
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraPreviewActive, setCameraPreviewActive] = useState(false);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);

  const notify = (arMessage: string, enMessage: string, tone: ToastNotice['tone'] = 'positive') => {
    onNotify?.(isEn ? enMessage : arMessage, tone);
  };

  useEffect(() => {
    setNameInput(user.name);
    setEmailInput(user.email || '');
    setEmailError(null);
    setEmailSaved(false);
    setPasscodeInput('');
    setPasscodeError(null);
    setPasscodeSaved(false);
  }, [user.id, user.name, user.email]);

  const stopCameraPreview = useCallback(() => {
    const stream = cameraStreamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = null;
    }
    setCameraPreviewActive(false);
  }, []);

  useEffect(() => {
    let active = true;
    let permStatus: PermissionStatus | null = null;

    const checkCameraPermission = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (active) setCameraState('unsupported');
        return;
      }
      if (!navigator.permissions || !navigator.permissions.query) {
        if (active) setCameraState('prompt');
        return;
      }
      try {
        permStatus = await navigator.permissions.query({
          name: 'camera' as PermissionName,
        });
        if (!active) return;
        setCameraState(
          permStatus.state === 'granted' ||
            permStatus.state === 'denied' ||
            permStatus.state === 'prompt'
            ? permStatus.state
            : 'prompt'
        );
        permStatus.onchange = () => {
          if (!active || !permStatus) return;
          setCameraState(
            permStatus.state === 'granted' ||
              permStatus.state === 'denied' ||
              permStatus.state === 'prompt'
              ? permStatus.state
              : 'prompt'
          );
        };
      } catch {
        if (active) setCameraState('prompt');
      }
    };

    void checkCameraPermission();
    return () => {
      active = false;
      if (permStatus) {
        permStatus.onchange = null;
      }
      stopCameraPreview();
    };
  }, [stopCameraPreview]);

  useEffect(() => {
    if (cameraPreviewActive && cameraVideoRef.current && cameraStreamRef.current) {
      cameraVideoRef.current.srcObject = cameraStreamRef.current;
      void cameraVideoRef.current.play().catch(() => undefined);
    }
  }, [cameraPreviewActive]);

  const handleRequestOrTestCamera = async () => {
    if (cameraPreviewActive) {
      stopCameraPreview();
      notify('تم إيقاف معاينة الكاميرا', 'Camera preview stopped', 'neutral');
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraState('unsupported');
      setCameraError(
        isEn
          ? 'This browser does not support camera access.'
          : 'هذا المتصفح لا يدعم الوصول المباشر إلى الكاميرا.'
      );
      return;
    }

    setCameraBusy(true);
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setCameraState('granted');
      setCameraPreviewActive(true);
      playSoundEffect('tap', prefs.soundEnabled);
      notify(
        'تم منح إذن الكاميرا بنجاح',
        'Camera permission granted',
        'positive'
      );
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraState('denied');
        setCameraError(
          isEn
            ? 'Camera access was blocked. Allow it from your browser site settings and retry.'
            : 'تم رفض إذن الكاميرا. اسمح بها من إعدادات الموقع في المتصفح ثم أعد المحاولة.'
        );
        notify('تم رفض إذن الكاميرا', 'Camera access denied', 'negative');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          isEn
            ? 'No camera device was detected on this device.'
            : 'لم يتم العثور على كاميرا متصلة بهذا الجهاز.'
        );
        notify('لا توجد كاميرا متاحة', 'No camera found', 'negative');
      } else {
        setCameraError(
          isEn
            ? 'Could not start the camera right now. Close other apps using it and retry.'
            : 'تعذر تشغيل الكاميرا حالياً. تأكد من عدم استخدامها في تطبيق آخر وحاول مجدداً.'
        );
      }
    } finally {
      setCameraBusy(false);
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setAvatarBusy(true);
    try {
      const compressed = await compressImageFileToAvatar(file);
      onUpdateAvatar(compressed);
      notify('تم تحديث صورة البروفايل', 'Profile picture updated');
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'INVALID_TYPE') {
        setAvatarError(
          isEn
            ? 'Please select a valid image file.'
            : 'يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).'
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

  const setLanguage = (nextLang: AppLanguage) => {
    if (nextLang === lang) return;
    playSoundEffect('tap', prefs.soundEnabled);
    onUpdatePreferences({
      ...prefs,
      language: nextLang,
    });
    // Use next language immediately for toast feedback
    onNotify?.(
      nextLang === 'en'
        ? 'Language changed to English (LTR) & saved'
        : 'تم تغيير اللغة إلى العربية (RTL) وحفظها',
      'positive'
    );
  };

  const setTheme = (nextTheme: AppTheme) => {
    if (nextTheme === theme) return;
    playSoundEffect('tap', prefs.soundEnabled);
    onUpdatePreferences({
      ...prefs,
      theme: nextTheme,
    });
    notify(
      nextTheme === 'dark' ? 'تم تفعيل الوضع الداكن وحفظه' : 'تم تفعيل الوضع الفاتح وحفظه',
      nextTheme === 'dark' ? 'Dark mode enabled & saved' : 'Light mode enabled & saved'
    );
  };

  const setFontSize = (nextSize: AppFontSize) => {
    if (nextSize === fontSize) return;
    playSoundEffect('tap', prefs.soundEnabled);
    onUpdatePreferences({
      ...prefs,
      fontSize: nextSize,
    });
    const labelAr = nextSize === 'small' ? 'صغير' : nextSize === 'large' ? 'كبير' : 'عادي';
    const labelEn = nextSize === 'small' ? 'Small' : nextSize === 'large' ? 'Large' : 'Normal';
    notify(
      `تم تغيير حجم الخط إلى "${labelAr}" وحفظه`,
      `Font size set to ${labelEn} & saved`
    );
  };

  const toggleNotifications = () => {
    const next = !notificationsEnabled;
    playSoundEffect('tap', prefs.soundEnabled);
    onUpdatePreferences({
      ...prefs,
      notificationsEnabled: next,
    });
    notify(
      next ? 'تم تفعيل الإشعارات العامة' : 'تم إيقاف الإشعارات العامة',
      next ? 'Notifications enabled' : 'Notifications muted',
      next ? 'positive' : 'neutral'
    );
  };

  const toggleSound = () => {
    const next = !prefs.soundEnabled;
    onUpdatePreferences({
      ...prefs,
      soundEnabled: next,
    });
    if (next) {
      playSoundEffect('notify', true);
    }
    notify(
      next ? 'تم تشغيل الأصوات داخل الموقع' : 'تم كتم الأصوات داخل الموقع',
      next ? 'Site sounds enabled' : 'Site sounds muted',
      next ? 'positive' : 'neutral'
    );
  };

  const toggleVisualPref = (key: 'coinAutoSpin' | 'showStatusBar') => {
    const next = !prefs[key];
    playSoundEffect('tap', prefs.soundEnabled);
    onUpdatePreferences({
      ...prefs,
      [key]: next,
    });
    notify('تم حفظ التفضيل بنجاح', 'Preference saved');
  };

  const handleTogglePasscodeLock = () => {
    setPasscodeError(null);
    setPasscodeSaved(false);
    if (passcodeEnabled) {
      onUpdatePreferences({
        ...prefs,
        passcodeEnabled: false,
      });
      notify('تم إيقاف قفل المحفظة', 'Wallet passcode disabled', 'neutral');
      return;
    }
    const nextHash = prefs.passcodeHash || hashWalletPasscode(DEFAULT_PASSCODE_EXAMPLE);
    onUpdatePreferences({
      ...prefs,
      passcodeEnabled: true,
      passcodeHash: nextHash,
    });
    notify('تم تفعيل قفل المحفظة', 'Wallet passcode enabled');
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
    notify('تم حفظ رمز المحفظة بنجاح', 'Passcode saved');
    window.setTimeout(() => setPasscodeSaved(false), 2600);
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const quickNavItems = [
    { id: 'settings-language', label: isEn ? 'Language' : 'اللغة', icon: Globe },
    { id: 'settings-appearance', label: isEn ? 'Appearance' : 'المظهر', icon: Palette },
    { id: 'settings-notifications', label: isEn ? 'Alerts' : 'الإشعارات', icon: Bell },
    { id: 'settings-camera', label: isEn ? 'Camera' : 'الكاميرا', icon: Camera },
    { id: 'settings-privacy', label: isEn ? 'Data' : 'البيانات', icon: Database },
    { id: 'settings-account', label: isEn ? 'Account' : 'الحساب', icon: User },
  ];

  const cameraStatusLabel =
    cameraState === 'granted'
      ? isEn
        ? 'Allowed'
        : 'مسموح'
      : cameraState === 'denied'
      ? isEn
        ? 'Blocked'
        : 'مرفوض من المتصفح'
      : cameraState === 'prompt'
      ? isEn
        ? 'Ask when needed'
        : 'عند الطلب'
      : cameraState === 'unsupported'
      ? isEn
        ? 'Not supported'
        : 'غير مدعوم'
      : isEn
      ? 'Checking...'
      : 'جارٍ الفحص...';

  return (
    <div className="space-y-6 pb-4">
      {/* One-handed mobile quick-jump navigation */}
      <nav
        aria-label={isEn ? 'Settings sections' : 'أقسام الإعدادات'}
        className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {quickNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="min-h-[42px] px-3.5 rounded-xl bg-zinc-100 dark:bg-[#141414] hover:bg-zinc-200 dark:hover:bg-[#202020] text-zinc-800 dark:text-zinc-200 text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Primary Settings Grid: The 5 Core User-Requested Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Column 1: Language, Appearance & Camera */}
        <div className="lg:col-span-6 space-y-5">
          {/* 1. Language & RTL/LTR */}
          <section
            id="settings-language"
            className="scroll-mt-20 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5 text-zinc-950 dark:text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                  {isEn ? '1. Language & Direction' : '1. اللغة واتجاه الصفحة'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {isEn
                    ? 'Switch interface text and automatically flip layout between RTL and LTR.'
                    : 'اختر لغة الواجهة ليتغير اتجاه الصفحة تلقائياً بين اليمين واليسار.'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-language-select"
                  className="block text-xs font-bold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Display Language' : 'لغة العرض'}
                </label>
                <select
                  id="settings-language-select"
                  value={lang}
                  onChange={(e) =>
                    setLanguage(e.target.value === 'en' ? 'en' : 'ar')
                  }
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2e2e2e] text-zinc-950 dark:text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-zinc-950/20 dark:focus:ring-white/25 transition-colors cursor-pointer"
                >
                  <option value="ar">العربية — RTL (من اليمين لليسار)</option>
                  <option value="en">English — LTR (Left to Right)</option>
                </select>
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-1">
                <span>{isEn ? 'Active direction' : 'الاتجاه الحالي'}</span>
                <span className="font-mono-num font-semibold text-zinc-800 dark:text-zinc-200">
                  {lang === 'ar' ? 'RTL · العربية' : 'LTR · English'}
                </span>
              </div>
            </div>
          </section>

          {/* 2. Appearance (Dark/Light Mode + Font Size) */}
          <section
            id="settings-appearance"
            className="scroll-mt-20 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
                {theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-zinc-950 dark:text-white" />
                ) : (
                  <Sun className="w-5 h-5 text-zinc-950 dark:text-white" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                  {isEn ? '2. Appearance' : '2. المظهر وحجم الخط'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {isEn
                    ? 'Customize dark or light mode and reading text size across the site.'
                    : 'تحكم في الوضع الداكن أو الفاتح وحجم الخط في جميع صفحات الموقع.'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-[#202020] rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] overflow-hidden">
              {/* Dark Mode Toggle Switch */}
              <PreferenceRow
                title={isEn ? 'Dark Mode' : 'الوضع الداكن'}
                description={
                  theme === 'dark'
                    ? isEn
                      ? 'Currently using dark surfaces'
                      : 'مفعّل حالياً (خلفية داكنة مريحة للعين)'
                    : isEn
                    ? 'Currently using light surfaces'
                    : 'موقوف حالياً (الوضع الفاتح مفعّل)'
                }
                enabled={theme === 'dark'}
                onToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              />

              {/* Font Size Control */}
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Type className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                    <p className="text-sm font-bold text-zinc-950 dark:text-white">
                      {isEn ? 'Font Size' : 'حجم الخط'}
                    </p>
                  </div>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {fontSize === 'small'
                      ? isEn
                        ? 'Small'
                        : 'صغير'
                      : fontSize === 'large'
                      ? isEn
                        ? 'Large'
                        : 'كبير'
                      : isEn
                      ? 'Normal'
                      : 'عادي'}
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label={isEn ? 'Font size' : 'حجم الخط'}
                  className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-200 dark:border-[#2a2a2a]"
                >
                  {(
                    [
                      { value: 'small', ar: 'صغير', en: 'Small' },
                      { value: 'normal', ar: 'عادي', en: 'Normal' },
                      { value: 'large', ar: 'كبير', en: 'Large' },
                    ] as const
                  ).map((opt) => {
                    const active = fontSize === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setFontSize(opt.value)}
                        className={`min-h-[44px] px-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-zinc-950 text-white dark:bg-white dark:text-black shadow-sm'
                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                        }`}
                      >
                        {isEn ? opt.en : opt.ar}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed pt-0.5">
                  {isEn
                    ? 'Preview: Text across menus, cards, and tasks scales smoothly to this size.'
                    : 'معاينة: يظهر النص في القوائم والبطاقات والمهام بهذا الحجم المريح للقراءة.'}
                </p>
              </div>
            </div>
          </section>

          {/* 5. Camera Permissions */}
          <section
            id="settings-camera"
            className="scroll-mt-20 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5 text-zinc-950 dark:text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                  {isEn ? '5. Camera Permissions' : '5. أذونات الكاميرا'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {isEn
                    ? 'Needed for live task proof photos. You can check or test access here anytime.'
                    : 'مطلوبة لالتقاط صور إثبات المهام المباشرة. يمكنك فحص الإذن وتجربة الكاميرا هنا.'}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  {isEn ? 'Current Status' : 'حالة الإذن الحالية'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                    cameraState === 'granted'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : cameraState === 'denied'
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  {cameraState === 'granted' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : cameraState === 'denied' ? (
                    <CameraOff className="w-3.5 h-3.5" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  <span>{cameraStatusLabel}</span>
                </span>
              </div>

              {cameraPreviewActive && (
                <div className="rounded-xl overflow-hidden bg-black aspect-video border border-zinc-200 dark:border-[#2a2a2a]">
                  <video
                    ref={cameraVideoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {cameraState === 'denied' && (
                <div className="rounded-xl bg-red-50 dark:bg-[#1d1111] border border-red-200 dark:border-red-900/60 p-3 flex items-start gap-2.5 text-xs text-red-800 dark:text-red-200 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {isEn
                      ? 'Open your browser site settings (icon beside the URL bar), set Camera to Allow, then reload or tap retry below.'
                      : 'لإعادة تفعيل الكاميرا: افتح إعدادات الموقع من شريط العنوان في المتصفح، اختر "السماح بالكاميرا"، ثم أعد المحاولة.'}
                  </span>
                </div>
              )}

              {cameraError && cameraState !== 'denied' && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {cameraError}
                </p>
              )}

              <button
                type="button"
                disabled={cameraBusy || cameraState === 'unsupported'}
                onClick={() => void handleRequestOrTestCamera()}
                className={`w-full min-h-[48px] px-4 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  cameraPreviewActive
                    ? 'bg-zinc-200 dark:bg-[#222222] text-zinc-950 dark:text-white hover:bg-zinc-300 dark:hover:bg-[#2d2d2d]'
                    : 'bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90'
                }`}
              >
                {cameraPreviewActive ? (
                  <>
                    <CameraOff className="w-4 h-4" />
                    <span>{isEn ? 'Stop Camera Preview' : 'إيقاف معاينة الكاميرا'}</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4" />
                    <span>
                      {cameraBusy
                        ? isEn
                          ? 'Requesting Access...'
                          : 'جارٍ طلب الإذن...'
                        : cameraState === 'granted'
                        ? isEn
                          ? 'Test Camera Preview'
                          : 'اختبار الكاميرا'
                        : isEn
                        ? 'Allow Camera Access'
                        : 'طلب إذن الكاميرا'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </section>
        </div>

        {/* Column 2: Notifications & Data/Privacy */}
        <div className="lg:col-span-6 space-y-5">
          {/* 3. Notifications & Sounds */}
          <section
            id="settings-notifications"
            className="scroll-mt-20 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 text-zinc-950 dark:text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                  {isEn ? '3. Notifications & Sound' : '3. الإشعارات والتنبيهات'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {isEn
                    ? 'Control in-app alerts, interface sounds, and wallet display cues.'
                    : 'تحكم في تشغيل أو إيقاف الإشعارات العامة والأصوات داخل الموقع.'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-[#202020] rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] overflow-hidden">
              <PreferenceRow
                title={isEn ? 'General Notifications' : 'الإشعارات العامة'}
                description={
                  isEn
                    ? 'Show pop-up updates for tasks, rewards, and transfers (critical alerts stay visible).'
                    : 'عرض التنبيهات عند إتمام المهام والمكافآت والتحويلات (مع إبقاء التنبيهات الهامة).'
                }
                enabled={notificationsEnabled}
                onToggle={toggleNotifications}
              />

              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-bold text-zinc-950 dark:text-white inline-flex items-center gap-1.5">
                      {prefs.soundEnabled ? (
                        <Volume2 className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-zinc-400" />
                      )}
                      <span>{isEn ? 'Site Sounds' : 'الأصوات داخل الموقع'}</span>
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {isEn
                        ? 'Subtle feedback tones on taps, rewards, tasbih, and alerts.'
                        : 'أصوات خفيفة عند الأزرار والتسبيح والمكافآت والتنبيهات.'}
                    </p>
                  </div>
                  <ToggleSwitch
                    enabled={prefs.soundEnabled}
                    label={isEn ? 'Site Sounds' : 'الأصوات داخل الموقع'}
                    onToggle={toggleSound}
                  />
                </div>

                {prefs.soundEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoundEffect('reward', true);
                      notify('تم تشغيل صوت التجربة', 'Test sound played', 'neutral');
                    }}
                    className="min-h-[38px] px-3.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1c] hover:bg-zinc-200 dark:hover:bg-[#262626] text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Test Sound' : 'تجربة الصوت'}</span>
                  </button>
                )}
              </div>

              <PreferenceRow
                title={isEn ? 'Auto-Spin 3D Banknote' : 'الدوران التلقائي للورقة النقدية 3D'}
                description={
                  isEn
                    ? 'Keep the 3D 100 Uollars banknote gently rotating in your wallet.'
                    : 'استمرار دوران ورقة ١٠٠ uollar ثلاثية الأبعاد تلقائياً في المحفظة.'
                }
                enabled={prefs.coinAutoSpin}
                onToggle={() => toggleVisualPref('coinAutoSpin')}
              />

              <PreferenceRow
                title={isEn ? 'Balance Status Bar' : 'شريط حالة الرصيد'}
                description={
                  isEn
                    ? 'Show balance tier progress inside the main wallet view.'
                    : 'إظهار شريط مستويات الرصيد داخل الواجهة الرئيسية للمحفظة.'
                }
                enabled={prefs.showStatusBar}
                onToggle={() => toggleVisualPref('showStatusBar')}
              />
            </div>
          </section>

          {/* 4. Data & Privacy */}
          <section
            id="settings-privacy"
            className="scroll-mt-20 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
                <Database className="w-5 h-5 text-zinc-950 dark:text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                  {isEn ? '4. Data & Privacy' : '4. البيانات والخصوصية'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {isEn
                    ? 'Export your data, reset preferences to defaults, or clear local browser storage.'
                    : 'تصدير بياناتك، إعادة تعيين الإعدادات، أو مسح البيانات المحفوظة محلياً.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {/* Reset Preferences to Defaults */}
              {!confirmResetDefaults ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetDefaults(true)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2d2d2d] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCcw className="w-4 h-4" />
                  <span>
                    {isEn
                      ? 'Reset Settings to Default'
                      : 'إعادة تعيين الإعدادات للافتراضي'}
                  </span>
                </button>
              ) : (
                <div className="p-4 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#383838] space-y-3">
                  <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 font-semibold leading-relaxed">
                    {isEn
                      ? 'Reset language (Arabic), theme (Dark), font size (Normal), notifications, and sounds back to defaults? Your account and balance will not be affected.'
                      : 'هل تريد إعادة اللغة (العربية)، المظهر (الداكن)، حجم الخط (عادي)، الإشعارات والأصوات إلى الوضع الافتراضي؟ لن يتأثر حسابك أو رصيدك.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetPreferences();
                        setConfirmResetDefaults(false);
                      }}
                      className="min-h-[44px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      {isEn ? 'Confirm Reset' : 'تأكيد إعادة التعيين'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetDefaults(false)}
                      className="min-h-[44px] px-3 rounded-xl bg-zinc-100 dark:bg-[#242424] text-zinc-800 dark:text-zinc-200 text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      {isEn ? 'Cancel' : 'إلغاء'}
                    </button>
                  </div>
                </div>
              )}

              {/* Clear Local Data */}
              {!confirmClearLocalData ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearLocalData(true)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-amber-50 dark:bg-[#1c160d] border border-amber-300 dark:border-amber-800/70 hover:border-amber-500 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {isEn ? 'Clear Local Data' : 'مسح البيانات المحفوظة محلياً'}
                  </span>
                </button>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-[#1d160c] border border-amber-400 dark:border-amber-700/70 space-y-3">
                  <p className="text-xs sm:text-sm text-amber-950 dark:text-amber-100 font-semibold leading-relaxed">
                    {isGoogleUser
                      ? isEn
                        ? 'This clears saved local preferences, drafts, and browser caches on this device. Your Google cloud wallet remains safe.'
                        : 'سيتم مسح التفضيلات والمسودات والبيانات المؤقتة المحفوظة على هذا الجهاز فقط، بينما تبقى بيانات حسابك السحابي آمنة.'
                      : isEn
                      ? 'This clears saved local preferences, drafts, and cached data on this device while keeping your current local wallet active.'
                      : 'سيتم مسح التفضيلات والمسودات والبيانات المؤقتة المحفوظة محلياً على هذا الجهاز مع الحفاظ على حسابك الحالي.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearLocalData();
                        setConfirmClearLocalData(false);
                      }}
                      className="min-h-[44px] px-3 rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-bold hover:bg-amber-700 cursor-pointer"
                    >
                      {isEn ? 'Confirm Clear' : 'تأكيد المسح'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearLocalData(false)}
                      className="min-h-[44px] px-3 rounded-xl bg-zinc-200 dark:bg-[#262626] text-zinc-800 dark:text-zinc-200 text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      {isEn ? 'Cancel' : 'إلغاء'}
                    </button>
                  </div>
                </div>
              )}

              {/* Export Wallet Data */}
              <button
                type="button"
                onClick={onExportData}
                className="w-full min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2d2d2d] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>
                  {isEn ? 'Export Wallet Data (JSON)' : 'تصدير بيانات المحفظة (JSON)'}
                </span>
              </button>

              {!isGoogleUser &&
                (!confirmClearHistory ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(true)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2d2d2d] hover:border-zinc-500 text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {isEn ? 'Clear Transaction History Only' : 'مسح سجل المعاملات فقط'}
                  </button>
                ) : (
                  <div className="p-3.5 rounded-xl bg-zinc-100 dark:bg-[#181818] border border-zinc-300 dark:border-[#333333] space-y-2.5">
                    <span className="block text-xs text-zinc-800 dark:text-zinc-300 font-semibold">
                      {isEn
                        ? 'Are you sure you want to clear transaction history?'
                        : 'هل أنت متأكد من مسح سجل المعاملات؟'}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClearHistory();
                          setConfirmClearHistory(false);
                        }}
                        className="min-h-[42px] px-3 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold cursor-pointer"
                      >
                        {isEn ? 'Confirm Clear' : 'تأكيد المسح'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearHistory(false)}
                        className="min-h-[42px] px-3 rounded-lg bg-zinc-200 dark:bg-[#242424] text-zinc-800 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                      >
                        {isEn ? 'Cancel' : 'إلغاء'}
                      </button>
                    </div>
                  </div>
                ))}

              {/* Delete Account */}
              {!isAdminUser &&
                (!confirmDeleteAccount ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAccount(true)}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-red-50 dark:bg-[#1a1111] border border-red-300 dark:border-red-900/60 hover:border-red-500 text-red-700 dark:text-red-300 text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{isEn ? 'Permanently Delete Account' : 'حذف الحساب نهائياً'}</span>
                  </button>
                ) : (
                  <div className="p-3.5 rounded-xl bg-red-50 dark:bg-[#1b1111] border border-red-400 dark:border-red-700/70 space-y-2.5">
                    <span className="block text-xs text-red-800 dark:text-red-200 font-semibold leading-relaxed">
                      {isGoogleUser
                        ? isEn
                          ? 'Your Google cloud wallet data and account will be permanently deleted.'
                          : 'سيتم حذف بيانات محفظة جوجل وإزالة الحساب نهائياً.'
                        : isEn
                        ? 'This account and its balance will be permanently removed from this device.'
                        : 'سيتم حذف الحساب ورصيده من هذا الجهاز نهائياً.'}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAccount();
                          setConfirmDeleteAccount(false);
                        }}
                        className="min-h-[42px] px-3 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                      >
                        {isEn ? 'Delete Forever' : 'حذف نهائي'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAccount(false)}
                        className="min-h-[42px] px-3 rounded-lg bg-zinc-200 dark:bg-[#262626] text-zinc-800 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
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

      {/* Hairline divider separating general settings from account & security */}
      <div
        id="settings-account"
        className="scroll-mt-20 pt-2 border-t border-zinc-200 dark:border-[#1f1f1f] space-y-1"
      >
        <h3 className="text-sm font-bold text-zinc-600 dark:text-zinc-400">
          {isEn ? 'Account & Security Settings' : 'إعدادات الحساب والأمان'}
        </h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Account Customization & Profile Picture */}
        <div className="lg:col-span-6 space-y-5">
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-5 transition-colors">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-zinc-950 dark:text-white" />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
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

            <div className="p-4 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#242424] space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <UserAvatar
                  avatar={user.avatar}
                  face={user.cosmetics?.equippedFace}
                  name={user.name}
                  size="xl"
                  isAdmin={isAdminUser}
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
                      className="min-h-[42px] px-3.5 py-1.5 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 disabled:opacity-60 transition-opacity inline-flex items-center gap-1.5 cursor-pointer"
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
                          notify('تم استخدام صورة حساب جوجل', 'Using Google photo');
                        }}
                        className="min-h-[42px] px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-300 dark:border-[#303030] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-bold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer"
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
                          notify('تمت إزالة الصورة', 'Photo removed', 'neutral');
                        }}
                        className="min-h-[42px] px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-300 dark:border-[#303030] hover:border-zinc-500 text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5 cursor-pointer"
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
                          notify('تم تحديث الأفاتار', 'Avatar updated');
                        }}
                        className={`p-1 rounded-xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                          selected
                            ? 'border-zinc-950 dark:border-white ring-2 ring-zinc-950/20 dark:ring-white/25 bg-zinc-100 dark:bg-[#1e1e1e]'
                            : 'border-zinc-200 dark:border-[#262626] hover:border-zinc-500 bg-zinc-50 dark:bg-[#161616]'
                        }`}
                      >
                        <UserAvatar
                          avatar={preset.id}
                          name={getPresetLabel(preset, lang)}
                          size="sm"
                        />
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
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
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
        </div>

        {/* Security & Wallet Lock Column */}
        <div className="lg:col-span-6 space-y-5">
          {isAdminUser ? (
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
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
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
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
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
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
                  className="w-full min-h-[46px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {isEn ? 'Manage Admin Security Settings' : 'فتح إعدادات الأمان الخاصة بالأدمن'}
                  </span>
                </button>
              )}
            </section>
          ) : isGoogleUser ? (
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Connected Google Account' : 'حساب جوجل المرتبط'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Signed in with Google and synced to cloud'
                      : 'مسجل عبر حساب جوجل ومزامن سحابياً'}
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
                    <span
                      dir="ltr"
                      className="text-xs font-mono-num text-zinc-950 dark:text-white truncate"
                    >
                      {user.email}
                    </span>
                  </div>
                )}
              </div>

              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {isEn
                  ? 'Your password and security settings are managed directly through your Google Account.'
                  : 'تتم إدارة كلمة المرور والأمان مباشرة عبر إعدادات حساب Google الخاص بك.'}
              </p>
            </section>
          ) : (
            <>
              <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-5 h-5 text-zinc-950 dark:text-white" />
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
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
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left font-mono-num focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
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

              <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors">
                <div className="flex items-center gap-2.5">
                  <KeyRound className="w-5 h-5 text-zinc-950 dark:text-white" />
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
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
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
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
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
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
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Wallet Passkey PIN (4 Digits)' : 'كلمة سر المحفظة (4 أرقام)'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? `Require a 4-digit PIN to enter the wallet (example: ${DEFAULT_PASSCODE_EXAMPLE})`
                      : `طلب رمز من 4 أرقام عند دخول المحفظة (مثال: ${DEFAULT_PASSCODE_EXAMPLE})`}
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-bold shrink-0 ${
                  passcodeEnabled
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-zinc-500 dark:text-zinc-400'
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
                    ? `Defaults to ${DEFAULT_PASSCODE_EXAMPLE} when first enabled — customize anytime below.`
                    : `يبدأ برمز المثال ${DEFAULT_PASSCODE_EXAMPLE} عند التفعيل لأول مرة ويمكنك تغييره أدناه.`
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
                    className="w-full min-h-[46px] ps-3.5 pe-12 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num tracking-[0.35em] text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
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
                    className="absolute inset-y-0 end-1 my-auto h-10 w-10 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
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
                <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'Account Protection Status' : 'حالة حماية الحساب'}
                </p>
                <div className="flex flex-wrap gap-3 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {prefs.securityPasswordHash && (
                    <span className="inline-flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>
                        {isEn ? 'Strong Password Protected' : 'كلمة مرور قوية مفعّلة'}
                      </span>
                    </span>
                  )}
                  {prefs.passkeyCredentialId && (
                    <span className="inline-flex items-center gap-1.5">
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
      </div>

      <AboutProjectSection lang={lang} onOpenFeedback={onOpenFeedback} />
    </div>
  );
}

function ToggleSwitch({
  enabled,
  label,
  onToggle,
}: {
  enabled: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={onToggle}
      className="min-w-[56px] min-h-[44px] flex items-center justify-end shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950/30 dark:focus-visible:ring-white/30 rounded-full"
    >
      <span
        className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
          enabled
            ? 'bg-zinc-950 dark:bg-white justify-end'
            : 'bg-zinc-300 dark:bg-[#2a2a2a] justify-start'
        }`}
      >
        <span
          className={`w-5 h-5 rounded-full transition-transform shadow-sm ${
            enabled ? 'bg-white dark:bg-black' : 'bg-white dark:bg-zinc-400'
          }`}
        />
      </span>
    </button>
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
        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
          {description}
        </p>
      </div>
      <ToggleSwitch enabled={enabled} label={title} onToggle={onToggle} />
    </div>
  );
}
