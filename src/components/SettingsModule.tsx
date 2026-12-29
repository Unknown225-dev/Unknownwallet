import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Camera,
  CameraOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  Info,
  KeyRound,
  Lock,
  Mail,
  Moon,
  Palette,
  RefreshCcw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Trash2,
  Type,
  Upload,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AccountAndStoreUpdateInput,
  sanitizeStoreHandleInput,
  StoreCustomizerModal,
  StoreCustomizerTab,
} from './StoreCustomizerModal';
import {
  getStoreThemeSummaryLabel,
  getStoreTypeMeta,
  normalizeStoreType,
  resolveStoreThemeStyles,
  STORE_TYPES,
  StoreTypeId,
} from '../storeTheme';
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
import { evaluatePasswordStrength } from '../securityUtils';
import {
  APP_ACCENT_COLORS,
  APP_BG_STYLES,
  APP_BUTTON_SHAPES,
  APP_CARD_SHAPES,
  APP_FONT_FAMILIES,
  AppAppearancePrefs,
  DEFAULT_APP_APPEARANCE,
  normalizeAppAppearance,
} from '../appAppearance';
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
type SettingsCategoryId =
  | 'appearance'
  | 'account'
  | 'security'
  | 'general'
  | 'permissions'
  | 'about';

interface SettingsModuleProps {
  user: UserAccount;
  googlePhotoUrl?: string | null;
  adminSecurity?: AdminSecurityConfig;
  onUpdateProfile: (name: string) => void;
  onUpdateAccountAndStore?: (
    updates: AccountAndStoreUpdateInput
  ) => Promise<string | null> | string | null;
  onOpenMyStore?: () => void;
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
  prayerReminderSlot?: React.ReactNode;
}

export function SettingsModule({
  user,
  googlePhotoUrl,
  adminSecurity,
  onUpdateProfile,
  onUpdateAccountAndStore,
  onOpenMyStore,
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
  prayerReminderSlot,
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
  const [bioInput, setBioInput] = useState(user.bio ?? '');
  const [storeNameInput, setStoreNameInput] = useState(user.storeName ?? '');
  const [storeHandleInput, setStoreHandleInput] = useState(user.storeHandle ?? '');
  const [storeBioInput, setStoreBioInput] = useState(user.storeBio ?? '');
  const [storeTypeInput, setStoreTypeInput] = useState<StoreTypeId>(() =>
    normalizeStoreType(user.storeType)
  );
  const [storeSaving, setStoreSaving] = useState(false);
  const [storeSaved, setStoreSaved] = useState(false);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [showStoreThemeModal, setShowStoreThemeModal] = useState(false);
  const [storeThemeModalTab, setStoreThemeModalTab] =
    useState<StoreCustomizerTab>('design');
  const [emailInput, setEmailInput] = useState(user.email || '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSaved, setEmailSaved] = useState(false);
  const [googleLinkLoading, setGoogleLinkLoading] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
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

  const [activeCategory, setActiveCategory] = useState<SettingsCategoryId | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const settingsTopRef = useRef<HTMLDivElement | null>(null);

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
    setBioInput(user.bio ?? '');
    setStoreNameInput(user.storeName ?? '');
    setStoreHandleInput(user.storeHandle ?? '');
    setStoreBioInput(user.storeBio ?? '');
    setStoreTypeInput(normalizeStoreType(user.storeType));
    setStoreError(null);
    setStoreSaved(false);
    setEmailInput(user.email || '');
    setEmailError(null);
    setEmailSaved(false);
    setPasscodeInput('');
    setPasscodeError(null);
    setPasscodeSaved(false);
  }, [
    user.id,
    user.name,
    user.bio,
    user.storeName,
    user.storeHandle,
    user.storeBio,
    user.storeType,
    user.email,
  ]);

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
    if (onUpdateAccountAndStore) {
      void onUpdateAccountAndStore({
        name: nameInput.trim(),
        bio: bioInput.trim().slice(0, 200),
      });
    } else {
      onUpdateProfile(nameInput.trim());
    }
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 2000);
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateAccountAndStore || storeSaving) return;
    const cleanStoreName = storeNameInput.trim().slice(0, 60);
    if (cleanStoreName && cleanStoreName.length < 2) {
      setStoreError(
        isEn
          ? 'Store name must be at least 2 characters.'
          : 'اسم المتجر يجب أن لا يقل عن حرفين.'
      );
      return;
    }
    setStoreSaving(true);
    setStoreError(null);
    setStoreSaved(false);
    const err = await onUpdateAccountAndStore({
      storeName: cleanStoreName,
      storeHandle: sanitizeStoreHandleInput(storeHandleInput),
      storeBio: storeBioInput.trim().slice(0, 240),
      storeType: normalizeStoreType(storeTypeInput),
    });
    setStoreSaving(false);
    if (err) {
      setStoreError(err);
      return;
    }
    setStoreSaved(true);
    window.setTimeout(() => setStoreSaved(false), 2200);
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
    if (newPassword !== confirmNewPassword) {
      setPasswordError(
        isEn
          ? 'New password and confirmation do not match.'
          : 'كلمة المرور الجديدة وتأكيدها غير متطابقين.'
      );
      return;
    }
    const err = onUpdatePassword(currentPassword, newPassword);
    if (err) {
      setPasswordError(err);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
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

  const openCategory = (catId: SettingsCategoryId, sectionId?: string) => {
    playSoundEffect('tap', prefs.soundEnabled);
    setActiveCategory(catId);
    window.setTimeout(() => {
      if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      settingsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const backToHub = () => {
    playSoundEffect('tap', prefs.soundEnabled);
    setActiveCategory(null);
    window.setTimeout(() => {
      settingsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 20);
  };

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

  const currentAppLook: AppAppearancePrefs = normalizeAppAppearance(
    prefs as unknown as Record<string, unknown>
  );
  const currentAccentMeta =
    APP_ACCENT_COLORS.find((c) => c.id === currentAppLook.accentColor) ??
    APP_ACCENT_COLORS[0];
  const currentFontMeta =
    APP_FONT_FAMILIES.find((f) => f.id === currentAppLook.fontFamily) ??
    APP_FONT_FAMILIES[0];

  const categories: {
    id: SettingsCategoryId;
    title: string;
    description: string;
    status: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    keywords: string[];
    defaultSectionId?: string;
  }[] = [
    {
      id: 'appearance',
      title: isEn ? 'Appearance & Style' : 'الشكل والمظهر',
      description: isEn
        ? 'Dark mode, button & card shapes, colors, fonts, background'
        : 'الوضع الداكن، شكل الأزرار والبطاقات، الألوان والخطوط والخلفية',
      status: `${theme === 'dark' ? (isEn ? 'Dark' : 'داكن') : isEn ? 'Light' : 'فاتح'} · ${
        isEn ? currentAccentMeta.en : currentAccentMeta.ar
      } · ${currentFontMeta.en}`,
      icon: Palette,
      accentClass: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
      keywords: [
        'appearance',
        'theme',
        'dark',
        'light',
        'color',
        'accent',
        'font',
        'button',
        'card',
        'shape',
        'background',
        'motion',
        'animation',
        'مظهر',
        'شكل',
        'ثيم',
        'داكن',
        'فاتح',
        'لون',
        'الوان',
        'ألوان',
        'خط',
        'خطوط',
        'حجم',
        'ازرار',
        'أزرار',
        'بطاقات',
        'كارد',
        'خلفية',
        'حركة',
        'تخصيص',
      ],
      defaultSectionId: 'settings-appearance',
    },
    {
      id: 'account',
      title: isEn ? 'Account & Store' : 'الحساب والمتجر',
      description: isEn
        ? 'Profile photo, name, bio, store identity, type & design'
        : 'صورة البروفايل، الاسم، النبذة، اسم ونوع وتخصيص متجرك',
      status: user.storeName?.trim()
        ? `${user.storeName.trim()} · @${user.username}`
        : `@${user.username}`,
      icon: Store,
      accentClass: 'bg-zinc-950/5 dark:bg-white/10 text-zinc-950 dark:text-white border-zinc-300/70 dark:border-white/15',
      keywords: [
        'account',
        'profile',
        'avatar',
        'photo',
        'name',
        'bio',
        'store',
        'shop',
        'handle',
        'type',
        'stickers',
        'books',
        'حساب',
        'بروفايل',
        'صورة',
        'افاتار',
        'أفاتار',
        'اسم',
        'نبذة',
        'متجر',
        'متجري',
        'نوع',
        'تصميم',
        'بيع',
        'استيكرات',
        'كتب',
        'ملازم',
      ],
    },
    {
      id: 'security',
      title: isEn ? 'Security & Password' : 'الأمان وكلمة المرور',
      description: isEn
        ? 'Change password, 4-digit wallet PIN, email or Google link'
        : 'تغيير كلمة المرور، قفل المحفظة، وربط البريد أو جوجل',
      status: isAdminUser
        ? isEn
          ? 'Admin Security Active'
          : 'حماية الأدمن نشطة'
        : passcodeEnabled
        ? isEn
          ? 'PIN Lock On'
          : 'القفل مفعّل'
        : isEn
        ? 'PIN Lock Off'
        : 'القفل غير مفعّل',
      icon: Lock,
      accentClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
      keywords: [
        'security',
        'password',
        'passcode',
        'pin',
        'passkey',
        'lock',
        'email',
        'google',
        'admin',
        'امان',
        'أمان',
        'حماية',
        'باسوورد',
        'كلمة مرور',
        'كلمة سر',
        'قفل',
        'رمز',
        'ارقام',
        'أرقام',
        'بريد',
        'ايميل',
        'إيميل',
        'جوجل',
      ],
    },
    {
      id: 'general',
      title: isEn ? 'Language & Alerts' : 'اللغة والإشعارات',
      description: isEn
        ? 'Arabic/English, direction, alerts, sounds & 3D banknote'
        : 'تغيير اللغة والاتجاه، الإشعارات، الأصوات، والورقة 3D',
      status: `${lang === 'ar' ? 'العربية' : 'English'} · ${
        prefs.soundEnabled
          ? isEn
            ? 'Sound On'
            : 'الصوت مفعّل'
          : isEn
          ? 'Muted'
          : 'الصوت مكتوم'
      }`,
      icon: Globe,
      accentClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
      keywords: [
        'language',
        'arabic',
        'english',
        'rtl',
        'ltr',
        'notifications',
        'alerts',
        'sound',
        'audio',
        'mute',
        'banknote',
        'spin',
        'status bar',
        'لغة',
        'عربي',
        'انجليزي',
        'إنجليزي',
        'اتجاه',
        'اشعارات',
        'إشعارات',
        'تنبيهات',
        'صوت',
        'اصوات',
        'أصوات',
        'كتم',
        'شريط',
        'ورقة',
      ],
    },
    {
      id: 'permissions',
      title: isEn ? 'Camera & Data' : 'الكاميرا والبيانات',
      description: isEn
        ? 'Camera access, JSON export, reset defaults & local storage'
        : 'أذونات الكاميرا، تصدير البيانات، إعادة الضبط ومسح الجهاز',
      status: `${isEn ? 'Camera:' : 'الكاميرا:'} ${cameraStatusLabel}`,
      icon: Database,
      accentClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
      keywords: [
        'camera',
        'permission',
        'data',
        'privacy',
        'export',
        'json',
        'backup',
        'reset',
        'clear',
        'delete',
        'history',
        'كاميرا',
        'اذن',
        'إذن',
        'صلاحية',
        'بيانات',
        'خصوصية',
        'تصدير',
        'نسخة',
        'اعادة',
        'إعادة',
        'افتراضي',
        'مسح',
        'حذف',
        'سجل',
      ],
    },
    {
      id: 'about',
      title: isEn ? 'About & Support' : 'عن التطبيق والدعم',
      description: isEn
        ? 'Project information, contact details & feedback'
        : 'معلومات التطبيق، التواصل الرسمي وإرسال الملاحظات',
      status: 'uwallet',
      icon: Info,
      accentClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20',
      keywords: [
        'about',
        'info',
        'support',
        'contact',
        'feedback',
        'help',
        'عن',
        'حول',
        'معلومات',
        'دعم',
        'تواصل',
        'ملاحظات',
        'مساعدة',
        'شكوى',
      ],
    },
  ];

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredCategories = normalizedSearch
    ? categories.filter((cat) => {
        const haystack = [cat.title, cat.description, ...cat.keywords]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedSearch);
      })
    : categories;

  const activeCategoryMeta = activeCategory
    ? categories.find((c) => c.id === activeCategory) ?? null
    : null;
  const ChevronIcon = isEn ? ChevronRight : ChevronLeft;
  const BackArrowIcon = isEn ? ArrowLeft : ArrowRight;

  return (
    <div ref={settingsTopRef} className="space-y-5 pb-4 scroll-mt-20">
      {/* Categorized Settings Hub */}
      {!activeCategory && (
        <div className="space-y-4">
          {/* Compact Profile Summary Card -> Jumps straight to Account & Store */}
          <button
            type="button"
            data-keep-shape="true"
            onClick={() => openCategory('account')}
            className="w-full p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] hover:border-zinc-400 dark:hover:border-zinc-600 flex items-center gap-3.5 text-start transition-colors cursor-pointer group"
          >
            <UserAvatar
              avatar={user.avatar}
              face={user.cosmetics?.equippedFace}
              name={user.name}
              size="lg"
              isAdmin={isAdminUser}
            />
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-zinc-950 dark:text-white truncate">
                {user.name}
              </p>
              <p
                dir="ltr"
                className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 truncate text-start"
              >
                @{user.username}
                {user.storeName?.trim() ? ` · ${user.storeName.trim()}` : ''}
              </p>
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 mt-0.5">
                {isEn
                  ? 'Tap to edit profile & store identity'
                  : 'اضغط لتعديل الحساب والمتجر'}
              </p>
            </div>
            <ChevronIcon className="w-5 h-5 text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white shrink-0 transition-transform" />
          </button>

          {/* Instant Settings Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search settings (style, password, font, store...)'
                  : 'ابحث في الإعدادات (الشكل، الأزرار، باسوورد، متجر...)'
              }
              className="w-full min-h-[46px] ps-10 pe-10 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-white/60 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isEn ? 'Clear search' : 'مسح البحث'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-950 dark:hover:text-white absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Cards Grid */}
          {filteredCategories.length === 0 ? (
            <div className="p-8 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-center space-y-2">
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn ? 'No matching settings found' : 'لا توجد إعدادات مطابقة لبحثك'}
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
              >
                {isEn ? 'Show all categories' : 'عرض جميع الأقسام'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-keep-shape="true"
                    onClick={() => openCategory(cat.id, cat.defaultSectionId)}
                    className="w-full p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] hover:border-zinc-950/35 dark:hover:border-white/30 hover:bg-white dark:hover:bg-[#141414] flex items-start gap-3.5 text-start transition-all cursor-pointer group"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${cat.accentClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white truncate">
                          {cat.title}
                        </h3>
                        <ChevronIcon className="w-4 h-4 text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white shrink-0 transition-colors" />
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                        {cat.description}
                      </p>
                      <p className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 truncate pt-0.5">
                        {cat.status}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Focused Category Header + Back Bar + Quick Category Switcher */}
      {activeCategory && activeCategoryMeta && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
            <button
              type="button"
              onClick={backToHub}
              className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <BackArrowIcon className="w-4 h-4" />
              <span>{isEn ? 'All' : 'الأقسام'}</span>
            </button>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold text-zinc-950 dark:text-white truncate">
                {activeCategoryMeta.title}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {activeCategoryMeta.description}
              </p>
            </div>
          </div>

          <nav
            aria-label={isEn ? 'Switch settings category' : 'التبديل بين أقسام الإعدادات'}
            className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
          >
            {categories.map((item) => {
              const Icon = item.icon;
              const isSelected = activeCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openCategory(item.id, item.defaultSectionId)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-zinc-100 dark:bg-[#141414] border-transparent hover:bg-zinc-200 dark:hover:bg-[#202020] text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.title}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Primary Settings Grid: General, Appearance & Permissions */}
      {(activeCategory === 'general' ||
        activeCategory === 'appearance' ||
        activeCategory === 'permissions') && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Column 1: Language, Appearance & Camera */}
        <div
          className={
            activeCategory === 'appearance'
              ? 'lg:col-span-12 space-y-5'
              : 'lg:col-span-6 space-y-5'
          }
        >
          {/* 1. Language & RTL/LTR */}
          {activeCategory === 'general' && (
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
                  {isEn ? 'Language & Direction' : 'اللغة واتجاه الصفحة'}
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
          )}

          {/* 2. Appearance (Dark/Light Mode + Font Size) */}
          {activeCategory === 'appearance' && (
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
                  {isEn ? 'Appearance & Style' : 'المظهر وحجم الخط'}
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

            {/* Advanced App Style & Buttons Customizer */}
            {(() => {
              const appLook: AppAppearancePrefs = normalizeAppAppearance(
                prefs as unknown as Record<string, unknown>
              );
              const updateLook = (patch: Partial<AppAppearancePrefs>) => {
                playSoundEffect('tap', prefs.soundEnabled);
                onUpdatePreferences({
                  ...prefs,
                  ...appLook,
                  ...patch,
                });
              };
              const isCustomLook =
                appLook.buttonShape !== DEFAULT_APP_APPEARANCE.buttonShape ||
                appLook.cardShape !== DEFAULT_APP_APPEARANCE.cardShape ||
                appLook.accentColor !== DEFAULT_APP_APPEARANCE.accentColor ||
                appLook.fontFamily !== DEFAULT_APP_APPEARANCE.fontFamily ||
                appLook.bgStyle !== DEFAULT_APP_APPEARANCE.bgStyle ||
                appLook.reduceMotion !== DEFAULT_APP_APPEARANCE.reduceMotion;

              return (
                <div className="rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Palette className="w-4 h-4 text-red-500 shrink-0" />
                      <h3 className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                        {isEn
                          ? 'Customize Buttons, Cards & App Style'
                          : 'تخصيص أزرار وشكل التطبيق'}
                      </h3>
                    </div>
                    {isCustomLook && (
                      <button
                        type="button"
                        onClick={() => updateLook(DEFAULT_APP_APPEARANCE)}
                        className="text-[11px] font-bold text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{isEn ? 'Reset Style' : 'استعادة الافتراضي'}</span>
                      </button>
                    )}
                  </div>

                  {/* Live Mini Preview */}
                  <div className="app-card-preview p-3.5 bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-200 dark:border-[#262626] rounded-2xl flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-950 dark:text-white">
                        {isEn ? 'Live Preview' : 'معاينة مباشرة لشكل التطبيق'}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {isEn
                          ? 'Every button, card & font updates immediately.'
                          : 'يتغيّر شكل كل الأزرار والبطاقات والخط فوراً.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        className="min-h-[36px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-default"
                      >
                        {isEn ? 'Primary' : 'زر أساسي'}
                      </button>
                      <button
                        type="button"
                        className="min-h-[36px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold cursor-default"
                      >
                        {isEn ? 'Action' : 'ثانوي'}
                      </button>
                    </div>
                  </div>

                  {/* Button Shape & Card Shape */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                        {isEn ? 'Button Shape' : 'شكل الأزرار'}
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {APP_BUTTON_SHAPES.map((shape) => {
                          const active = appLook.buttonShape === shape.id;
                          return (
                            <button
                              key={shape.id}
                              type="button"
                              data-keep-shape="true"
                              onClick={() => updateLook({ buttonShape: shape.id })}
                              className={`min-h-[38px] px-3 border text-xs font-bold transition-all cursor-pointer ${shape.radiusClass} ${
                                active
                                  ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                                  : 'bg-zinc-50 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2c2c2c] hover:border-zinc-400'
                              }`}
                            >
                              {isEn ? shape.en : shape.ar}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                        {isEn ? 'Cards & Containers Shape' : 'شكل البطاقات والأقسام'}
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {APP_CARD_SHAPES.map((shape) => {
                          const active = appLook.cardShape === shape.id;
                          return (
                            <button
                              key={shape.id}
                              type="button"
                              data-keep-shape="true"
                              onClick={() => updateLook({ cardShape: shape.id })}
                              className={`min-h-[38px] px-3 border text-xs font-bold transition-all cursor-pointer ${shape.radiusClass} ${
                                active
                                  ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                                  : 'bg-zinc-50 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2c2c2c] hover:border-zinc-400'
                              }`}
                            >
                              {isEn ? shape.en : shape.ar}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Accent Color */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      {isEn ? 'Buttons & Accent Color' : 'لون الأزرار والتفاصيل المميزة'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {APP_ACCENT_COLORS.map((color) => {
                        const active = appLook.accentColor === color.id;
                        return (
                          <button
                            key={color.id}
                            type="button"
                            onClick={() => updateLook({ accentColor: color.id })}
                            className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                              active
                                ? 'border-zinc-950 dark:border-white ring-2 ring-zinc-950/15 dark:ring-white/25 bg-zinc-100 dark:bg-[#1f1f1f]'
                                : 'border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-400'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                              style={{ backgroundColor: color.swatchHex }}
                            />
                            <span className="text-zinc-800 dark:text-zinc-200">
                              {isEn ? color.en : color.ar}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Background Pattern */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      {isEn ? 'App Background Pattern' : 'خلفية التطبيق'}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {APP_BG_STYLES.map((bg) => {
                        const active = appLook.bgStyle === bg.id;
                        return (
                          <button
                            key={bg.id}
                            type="button"
                            onClick={() => updateLook({ bgStyle: bg.id })}
                            className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                              active
                                ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                                : 'bg-zinc-50 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2c2c2c] hover:border-zinc-400'
                            }`}
                          >
                            {isEn ? bg.en : bg.ar}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* App Font Family */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      {isEn ? 'App Font Family' : 'نوع خط التطبيق'}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {APP_FONT_FAMILIES.map((font) => {
                        const active = appLook.fontFamily === font.id;
                        return (
                          <button
                            key={font.id}
                            type="button"
                            onClick={() => updateLook({ fontFamily: font.id })}
                            className={`p-2 rounded-xl border text-center cursor-pointer transition-all ${
                              active
                                ? 'border-red-500 ring-2 ring-red-500/20 bg-zinc-50 dark:bg-[#1c1c1c]'
                                : 'border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-400'
                            }`}
                          >
                            <p
                              className={`text-sm font-bold text-zinc-950 dark:text-white ${font.className}`}
                            >
                              {isEn ? font.sampleEn : font.sampleAr}
                            </p>
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                              {isEn ? font.en : font.ar}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Reduce Motion Toggle */}
                  <div className="pt-2 border-t border-zinc-200 dark:border-[#202020] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-950 dark:text-white">
                        {isEn ? 'Reduce Animations' : 'تقليل تأثيرات الحركة'}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {isEn
                          ? 'Calmer, faster transitions across screens.'
                          : 'تجعل التنقل أهدأ وأسرع بدون مؤثرات حركة إضافية.'}
                      </p>
                    </div>
                    <ToggleSwitch
                      enabled={appLook.reduceMotion}
                      label={isEn ? 'Reduce Animations' : 'تقليل تأثيرات الحركة'}
                      onToggle={() =>
                        updateLook({ reduceMotion: !appLook.reduceMotion })
                      }
                    />
                  </div>
                </div>
              );
            })()}
          </section>
          )}

          {/* 5. Camera Permissions */}
          {activeCategory === 'permissions' && (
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
                  {isEn ? 'Camera Permissions' : 'أذونات الكاميرا'}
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
          )}
        </div>

        {/* Column 2: Notifications & Data/Privacy */}
        <div className="lg:col-span-6 space-y-5">
          {/* 3. Notifications & Sounds */}
          {activeCategory === 'general' && (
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
                  {isEn ? 'Notifications & Sound' : 'الإشعارات والتنبيهات'}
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

            {prayerReminderSlot}
          </section>
          )}

          {/* 4. Data & Privacy */}
          {activeCategory === 'permissions' && (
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
                  {isEn ? 'Data & Privacy' : 'البيانات والخصوصية'}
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
          )}
        </div>
      </div>
      )}

      {/* Account & Store / Security Categories */}
      {(activeCategory === 'account' || activeCategory === 'security') && (
      <div id="settings-account" className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Account Customization & Profile Picture */}
        {activeCategory === 'account' && (
        <div className="lg:col-span-12 space-y-5">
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

              {onUpdateAccountAndStore && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-bio"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Account Bio (optional)' : 'نبذة عن حسابك (اختياري)'}
                  </label>
                  <textarea
                    id="settings-bio"
                    rows={2}
                    maxLength={200}
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    placeholder={
                      isEn ? 'Write a short bio...' : 'اكتب نبذة قصيرة عنك تظهر للأعضاء...'
                    }
                    className="w-full p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors resize-none"
                  />
                </div>
              )}

              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {nameSaved && <Check className="w-4 h-4" />}
                <span>
                  {nameSaved
                    ? isEn
                      ? 'Profile Saved'
                      : 'تم حفظ بيانات الحساب'
                    : isEn
                    ? 'Save Profile'
                    : 'حفظ الاسم والنبذة'}
                </span>
              </button>
            </form>
          </section>

          {onUpdateAccountAndStore && (
            <section
              id="settings-store"
              className="scroll-mt-20 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white truncate">
                      {isEn ? 'My Digital Store Identity' : 'متجري الخاص وهوية البيع'}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isEn
                        ? 'Choose your own store name and upload digital products under it.'
                        : 'اختر اسم متجرك بنفسك واعرض منتجاتك الرقمية باسم متجرك.'}
                    </p>
                  </div>
                </div>
              </div>

              {(() => {
                const previewTheme = resolveStoreThemeStyles(user.storeTheme);
                return (
                  <div
                    className={`p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-all ${previewTheme.wrapperClass} ${previewTheme.fontClass}`}
                  >
                    <div className="flex items-center gap-3 w-full sm:w-auto sm:flex-1 min-w-0">
                      <UserAvatar
                        avatar={user.avatar}
                        face={user.cosmetics?.equippedFace}
                        name={user.name}
                        size="md"
                        isAdmin={isAdminUser}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-bold truncate ${previewTheme.wrapperTextPrimary}`}
                        >
                          {storeNameInput.trim() ||
                            (isEn ? `${user.name}'s Store` : `متجر ${user.name}`)}
                        </p>
                        <p
                          dir="ltr"
                          className={`text-[11px] font-mono-num truncate text-start ${previewTheme.wrapperTextSecondary}`}
                        >
                          @{sanitizeStoreHandleInput(storeHandleInput) || user.username}
                        </p>
                        <p
                          className={`text-[11px] font-bold truncate mt-0.5 ${previewTheme.accentTextOnWrapper}`}
                        >
                          {(() => {
                            const typeMeta = getStoreTypeMeta(storeTypeInput);
                            return `${typeMeta.emoji} ${isEn ? typeMeta.en : typeMeta.ar}`;
                          })()}{' '}
                          · {getStoreThemeSummaryLabel(user.storeTheme, lang)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStoreThemeModalTab('design');
                        setShowStoreThemeModal(true);
                      }}
                      className={`w-full sm:w-auto min-h-[40px] px-3.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-all ${previewTheme.buttonRadiusClass} ${previewTheme.buttonClass}`}
                    >
                      <Palette className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isEn ? 'Customize Theme & Font' : 'تخصيص الألوان والخط والشكل'}
                      </span>
                    </button>
                  </div>
                );
              })()}

              <form onSubmit={(e) => void handleSaveStore(e)} className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-store-name"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Store Name' : 'اسم المتجر'}
                  </label>
                  <input
                    id="settings-store-name"
                    type="text"
                    maxLength={60}
                    value={storeNameInput}
                    onChange={(e) => setStoreNameInput(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g., Creative Hub, Noor Digital...'
                        : 'مثال: متجر إبداع، استوديو نور الرقمي...'
                    }
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm focus:outline-none focus:border-red-500 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-store-type"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Store Type / Specialty' : 'نوع المتجر / التخصص'}
                  </label>
                  <select
                    id="settings-store-type"
                    value={storeTypeInput}
                    onChange={(e) => setStoreTypeInput(normalizeStoreType(e.target.value))}
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-bold focus:outline-none focus:border-red-500 transition-colors cursor-pointer"
                  >
                    {STORE_TYPES.map((typeItem) => (
                      <option key={typeItem.id} value={typeItem.id}>
                        {typeItem.emoji} {isEn ? typeItem.en : typeItem.ar}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-store-handle"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Store Handle @ (optional)' : 'معرّف المتجر @ (اختياري)'}
                  </label>
                  <div className="relative">
                    <span
                      dir="ltr"
                      className="absolute start-3.5 top-1/2 -translate-y-1/2 text-xs font-mono-num text-zinc-400 pointer-events-none"
                    >
                      @
                    </span>
                    <input
                      id="settings-store-handle"
                      type="text"
                      dir="ltr"
                      maxLength={40}
                      value={storeHandleInput}
                      onChange={(e) =>
                        setStoreHandleInput(sanitizeStoreHandleInput(e.target.value))
                      }
                      placeholder={user.username}
                      className="w-full min-h-[44px] ps-8 pe-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num focus:outline-none focus:border-red-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-store-bio"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Store Description (optional)' : 'وصف المتجر (اختياري)'}
                  </label>
                  <textarea
                    id="settings-store-bio"
                    rows={2}
                    maxLength={240}
                    value={storeBioInput}
                    onChange={(e) => setStoreBioInput(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Describe what digital items you sell...'
                        : 'اكتب نبذة قصيرة عما يبيعه متجرك...'
                    }
                    className="w-full p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm focus:outline-none focus:border-red-500 transition-colors resize-none"
                  />
                </div>

                {storeError && (
                  <p className="text-xs font-bold text-red-600 dark:text-red-400" role="alert">
                    {storeError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={storeSaving}
                    className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {storeSaved && <Check className="w-4 h-4" />}
                    <span>
                      {storeSaving
                        ? isEn
                          ? 'Saving...'
                          : 'جارٍ الحفظ...'
                        : storeSaved
                        ? isEn
                          ? 'Store Saved'
                          : 'تم حفظ المتجر'
                        : isEn
                        ? 'Save Store Name'
                        : 'حفظ اسم المتجر'}
                    </span>
                  </button>

                  {onOpenMyStore && (
                    <button
                      type="button"
                      onClick={onOpenMyStore}
                      className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white text-xs sm:text-sm font-bold text-zinc-950 dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Store className="w-4 h-4" />
                      <span>
                        {isEn ? 'Open My Store & Upload' : 'افتح متجري وارفع منتج'}
                      </span>
                    </button>
                  )}
                </div>
              </form>
            </section>
          )}
        </div>
        )}

        {/* Security & Wallet Lock Column */}
        {activeCategory === 'security' && (
        <div className="lg:col-span-12 space-y-5">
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
                  ? 'Your Google login password is managed in Google Account, while your wallet lock password can be changed below.'
                  : 'يتم تغيير كلمة مرور بريد Google من إعدادات Google، ويمكنك تغيير كلمة مرور التطبيق والمحفظة بالأسفل.'}
              </p>
            </section>
          ) : (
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
          )}

          {/* Change Password Card (For Both Google & Local Accounts) */}
          {!isAdminUser && (() => {
            const hasExistingPassword = isGoogleUser
              ? Boolean(prefs.securityPasswordSalt && prefs.securityPasswordHash)
              : Boolean(user.password);
            const pwStrength = evaluatePasswordStrength(newPassword);
            const strengthColor =
              pwStrength.score >= 5
                ? 'bg-emerald-500'
                : pwStrength.score >= 3
                ? 'bg-amber-500'
                : 'bg-red-500';
            const strengthPct = Math.round((pwStrength.score / 5) * 100);

            return (
              <section
                id="settings-password"
                className="scroll-mt-20 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-4 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                        {isEn ? 'Change Password' : 'تغيير كلمة المرور'}
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {isGoogleUser
                          ? isEn
                            ? 'Update your app & wallet security password'
                            : 'غيّر كلمة المرور الخاصة بدخول محفظتك وتطبيقك'
                          : isEn
                          ? 'Update your local account password'
                          : 'حدّث كلمة مرور حسابك المحلي'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPasswordFields((v) => !v)}
                    aria-label={
                      showPasswordFields
                        ? isEn
                          ? 'Hide passwords'
                          : 'إخفاء كلمات المرور'
                        : isEn
                        ? 'Show passwords'
                        : 'إظهار كلمات المرور'
                    }
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:border-zinc-950 dark:hover:border-white cursor-pointer shrink-0"
                  >
                    {showPasswordFields ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <form onSubmit={handleSavePassword} className="space-y-3">
                  {hasExistingPassword && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-cur-pw"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        {isEn ? 'Current Password' : 'كلمة المرور الحالية'}
                      </label>
                      <input
                        id="settings-cur-pw"
                        type={showPasswordFields ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        dir="ltr"
                        value={currentPassword}
                        onChange={(e) => {
                          setPasswordError(null);
                          setCurrentPassword(e.target.value);
                        }}
                        placeholder="••••••••"
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-red-500 transition-colors"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-new-pw"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      {isEn ? 'New Password' : 'كلمة المرور الجديدة'}
                    </label>
                    <input
                      id="settings-new-pw"
                      type={showPasswordFields ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      dir="ltr"
                      value={newPassword}
                      onChange={(e) => {
                        setPasswordError(null);
                        setNewPassword(e.target.value);
                      }}
                      placeholder="••••••••"
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-red-500 transition-colors"
                    />
                    {newPassword.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-[#222222] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-200 ${strengthColor}`}
                            style={{ width: `${Math.max(15, strengthPct)}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                          {[
                            { ok: pwStrength.hasMinLength, ar: '8+ أحرف', en: '8+ chars' },
                            { ok: pwStrength.hasUpper, ar: 'حرف كبير', en: 'Uppercase' },
                            { ok: pwStrength.hasLower, ar: 'حرف صغير', en: 'Lowercase' },
                            { ok: pwStrength.hasNumber, ar: 'رقم', en: 'Number' },
                            { ok: pwStrength.hasSymbol, ar: 'رمز', en: 'Symbol' },
                          ].map((rule) => (
                            <span
                              key={rule.en}
                              className={
                                rule.ok
                                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                                  : 'text-zinc-500 dark:text-zinc-400'
                              }
                            >
                              {rule.ok ? '✓' : '·'} {isEn ? rule.en : rule.ar}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-confirm-pw"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      {isEn ? 'Confirm New Password' : 'تأكيد كلمة المرور الجديدة'}
                    </label>
                    <input
                      id="settings-confirm-pw"
                      type={showPasswordFields ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      dir="ltr"
                      value={confirmNewPassword}
                      onChange={(e) => {
                        setPasswordError(null);
                        setConfirmNewPassword(e.target.value);
                      }}
                      placeholder="••••••••"
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-red-500 transition-colors"
                    />
                  </div>

                  {passwordError && (
                    <p className="text-xs font-bold text-red-600 dark:text-red-400" role="alert">
                      {passwordError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {passwordSaved ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                    <span>
                      {passwordSaved
                        ? isEn
                          ? 'Password Updated'
                          : 'تم تغيير كلمة المرور'
                        : isEn
                        ? 'Update Password'
                        : 'تغيير كلمة المرور'}
                    </span>
                  </button>
                </form>
              </section>
            );
          })()}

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
        )}
      </div>
      )}

      {activeCategory === 'about' && (
        <AboutProjectSection lang={lang} onOpenFeedback={onOpenFeedback} />
      )}

      {onUpdateAccountAndStore && (
        <StoreCustomizerModal
          open={showStoreThemeModal}
          user={user}
          isAdmin={isAdminUser}
          lang={lang}
          initialTab={storeThemeModalTab}
          onClose={() => setShowStoreThemeModal(false)}
          onSave={onUpdateAccountAndStore}
        />
      )}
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
