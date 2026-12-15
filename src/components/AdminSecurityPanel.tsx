import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { AdminSecurityConfig, AdminSecurityEventKind, AppLanguage } from '../types';

interface AdminSecurityPanelProps {
  config: AdminSecurityConfig;
  lang?: AppLanguage;
  onRotatePassword: (currentPassword: string, newPassword: string) => string | null;
  onResetDefaultPassword: (currentPassword: string) => string | null;
  onUpdatePasscode: (enabled: boolean, newPasscode?: string) => string | null;
  onUpdateActionPin: (params: {
    currentPassword: string;
    enabled: boolean;
    newPin?: string;
  }) => string | null;
  onUpdatePolicy: (patch: {
    autoLockMinutes?: AdminSecurityConfig['autoLockMinutes'];
    maxFailedAttempts?: AdminSecurityConfig['maxFailedAttempts'];
    lockoutMinutes?: AdminSecurityConfig['lockoutMinutes'];
    hideAdminFromPublicFeed?: boolean;
  }) => void;
  onClearSecurityLog: (currentPassword: string) => string | null;
  onLockAdminNow: () => void;
}

function getSecurityEventLabel(kind: AdminSecurityEventKind, isEn: boolean): string {
  if (isEn) {
    switch (kind) {
      case 'login_success':
        return 'Admin Sign-In';
      case 'login_failed':
        return 'Failed Sign-In';
      case 'login_locked':
        return 'Login Locked';
      case 'password_updated':
        return 'Password Changed';
      case 'password_reset':
        return 'Password Reset';
      case 'passcode_updated':
        return 'Passcode Updated';
      case 'action_pin_updated':
        return 'Action PIN Updated';
      case 'policy_updated':
        return 'Policy Updated';
      case 'session_locked':
        return 'Session Locked';
      case 'grant_authorized':
        return 'Grant Authorized';
    }
  }
  switch (kind) {
    case 'login_success':
      return 'دخول ناجح للأدمن';
    case 'login_failed':
      return 'محاولة دخول خاطئة';
    case 'login_locked':
      return 'حظر مؤقت للدخول';
    case 'password_updated':
      return 'تغيير كلمة مرور الأدمن';
    case 'password_reset':
      return 'استعادة كلمة المرور الافتراضية';
    case 'passcode_updated':
      return 'تحديث رمز قفل الدخول';
    case 'action_pin_updated':
      return 'تحديث رمز تأكيد العمليات';
    case 'policy_updated':
      return 'تحديث سياسة الأمان';
    case 'session_locked':
      return 'قفل جلسة الأدمن';
    case 'grant_authorized':
      return 'تفويض إرسال عملات';
  }
}

export function AdminSecurityPanel({
  config,
  lang = 'ar',
  onRotatePassword,
  onResetDefaultPassword,
  onUpdatePasscode,
  onUpdateActionPin,
  onUpdatePolicy,
  onClearSecurityLog,
  onLockAdminNow,
}: AdminSecurityPanelProps) {
  const isEn = lang === 'en';
  const hasCustomPassword = Boolean(config.customPasswordHash && config.customPasswordSalt);
  const hasActionPin = Boolean(config.actionPinHash && config.actionPinSalt);

  // Rotate Password State
  const [curPwForRotate, setCurPwForRotate] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPwFields, setShowPwFields] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  // Entry Passcode State
  const [entryPasscodeInput, setEntryPasscodeInput] = useState('');
  const [showEntryPasscode, setShowEntryPasscode] = useState(false);
  const [entryPasscodeError, setEntryPasscodeError] = useState<string | null>(null);
  const [entryPasscodeSaved, setEntryPasscodeSaved] = useState(false);

  // Action PIN State
  const [curPwForPin, setCurPwForPin] = useState('');
  const [actionPinInput, setActionPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState<string | null>(null);

  // Clear Log State
  const [confirmClearLog, setConfirmClearLog] = useState(false);
  const [curPwForLog, setCurPwForLog] = useState('');
  const [logError, setLogError] = useState<string | null>(null);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (newPw.trim().length < 8) {
      setPwError(
        isEn
          ? 'Admin password must be at least 8 characters.'
          : 'يجب أن تتكون كلمة مرور الأدمن من 8 أحرف على الأقل.'
      );
      return;
    }
    if (newPw !== confirmPw) {
      setPwError(
        isEn ? 'New passwords do not match.' : 'كلمة المرور الجديدة وتأكيدها غير متطابقتين.'
      );
      return;
    }

    const err = onRotatePassword(curPwForRotate, newPw);
    if (err) {
      setPwError(err);
      return;
    }
    setCurPwForRotate('');
    setNewPw('');
    setConfirmPw('');
    setPwSuccess(
      isEn ? 'Admin password updated securely.' : 'تم تحديث كلمة مرور الأدمن بأمان.'
    );
  };

  const handleResetDefaultPw = () => {
    setPwError(null);
    setPwSuccess(null);
    if (!curPwForRotate) {
      setPwError(
        isEn
          ? 'Enter your current admin password above first.'
          : 'أدخل كلمة مرور الأدمن الحالية أولاً لتأكيد الاستعادة.'
      );
      return;
    }
    const err = onResetDefaultPassword(curPwForRotate);
    if (err) {
      setPwError(err);
      return;
    }
    setCurPwForRotate('');
    setPwSuccess(
      isEn ? 'Restored default admin password.' : 'تمت استعادة كلمة مرور الأدمن الافتراضية.'
    );
  };

  const handleSaveEntryPasscode = (e: React.FormEvent) => {
    e.preventDefault();
    setEntryPasscodeError(null);
    setEntryPasscodeSaved(false);
    const err = onUpdatePasscode(true, entryPasscodeInput);
    if (err) {
      setEntryPasscodeError(err);
      return;
    }
    setEntryPasscodeInput('');
    setEntryPasscodeSaved(true);
    window.setTimeout(() => setEntryPasscodeSaved(false), 2500);
  };

  const handleActionPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinSuccess(null);

    const err = onUpdateActionPin({
      currentPassword: curPwForPin,
      enabled: true,
      newPin: actionPinInput.trim() || undefined,
    });
    if (err) {
      setPinError(err);
      return;
    }
    setCurPwForPin('');
    setActionPinInput('');
    setPinSuccess(
      isEn
        ? 'Action confirmation PIN saved and activated.'
        : 'تم حفظ وتفعيل رمز تأكيد العمليات الحساسة.'
    );
  };

  const handleDisableActionPin = () => {
    setPinError(null);
    setPinSuccess(null);
    if (!curPwForPin) {
      setPinError(
        isEn
          ? 'Enter current admin password to disable the action PIN.'
          : 'أدخل كلمة مرور الأدمن الحالية لإيقاف رمز العمليات.'
      );
      return;
    }
    const err = onUpdateActionPin({
      currentPassword: curPwForPin,
      enabled: false,
    });
    if (err) {
      setPinError(err);
      return;
    }
    setCurPwForPin('');
    setPinSuccess(
      isEn ? 'Action confirmation PIN disabled.' : 'تم إيقاف رمز تأكيد العمليات.'
    );
  };

  const handleClearLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLogError(null);
    const err = onClearSecurityLog(curPwForLog);
    if (err) {
      setLogError(err);
      return;
    }
    setCurPwForLog('');
    setConfirmClearLog(false);
  };

  return (
    <div className="space-y-6">
      {/* Admin Security Overview Banner */}
      <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Admin Security Settings' : 'إعدادات الأمان الخاصة بالأدمن'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Manage admin credentials, action confirmation PIN, idle auto-lock, and brute-force defense'
                  : 'تخصيص كلمة مرور الأدمن، رمز تأكيد العمليات الحساسة، القفل التلقائي، والحماية من المحاولات الخاطئة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLockAdminNow}
            className="min-h-[42px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isEn ? 'Lock Admin Session' : 'قفل جلسة الأدمن الآن'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#262626]">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Admin Password' : 'كلمة مرور الأدمن'}
            </p>
            <p className="text-xs sm:text-sm font-bold text-zinc-950 dark:text-white mt-1">
              {hasCustomPassword
                ? isEn
                  ? 'Custom Rotated'
                  : 'مخصصة ومحدّثة'
                : isEn
                ? 'Default Key'
                : 'الافتراضية'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#262626]">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Entry Passcode' : 'قفل الدخول'}
            </p>
            <p
              className={`text-xs sm:text-sm font-bold mt-1 ${
                config.passcodeEnabled
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {config.passcodeEnabled
                ? isEn
                  ? 'Active'
                  : 'مفعّل'
                : isEn
                ? 'Off'
                : 'غير مفعّل'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#262626]">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Grant Action PIN' : 'رمز تأكيد الإرسال'}
            </p>
            <p
              className={`text-xs sm:text-sm font-bold mt-1 ${
                config.requireActionPinForGrants
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {config.requireActionPinForGrants
                ? isEn
                  ? 'Required'
                  : 'مطلوب قبل الإرسال'
                : isEn
                ? 'Off'
                : 'غير مفعّل'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#262626]">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Idle Auto-Lock' : 'القفل التلقائي'}
            </p>
            <p className="font-mono-num text-xs sm:text-sm font-bold text-zinc-950 dark:text-white mt-1">
              {config.autoLockMinutes === 0
                ? isEn
                  ? 'Disabled'
                  : 'معطّل'
                : isEn
                ? `${config.autoLockMinutes} min`
                : `${config.autoLockMinutes} دقائق`}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Password Rotation + Action PIN */}
        <div className="lg:col-span-6 space-y-6">
          {/* Rotate Admin Password */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
                <div>
                  <h4 className="text-base font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Rotate Admin Password' : 'تغيير كلمة مرور الأدمن'}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Set a custom high-strength password stored as a salted SHA-256 hash'
                      : 'تعيين كلمة مرور مخصصة للأدمن (8 أحرف على الأقل) محفوظة بتشفير SHA-256'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPwFields((v) => !v)}
                className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#151515] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
                aria-label={showPwFields ? 'Hide passwords' : 'Show passwords'}
              >
                {showPwFields ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="adm-cur-pw"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Current Admin Password' : 'كلمة مرور الأدمن الحالية'}
                </label>
                <input
                  id="adm-cur-pw"
                  type={showPwFields ? 'text' : 'password'}
                  dir="ltr"
                  required
                  value={curPwForRotate}
                  onChange={(e) => {
                    setCurPwForRotate(e.target.value);
                    setPwError(null);
                  }}
                  placeholder="••••••••"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="adm-new-pw"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'New Password (8+ chars)' : 'كلمة المرور الجديدة (8+ أحرف)'}
                  </label>
                  <input
                    id="adm-new-pw"
                    type={showPwFields ? 'text' : 'password'}
                    dir="ltr"
                    minLength={8}
                    required
                    value={newPw}
                    onChange={(e) => {
                      setNewPw(e.target.value);
                      setPwError(null);
                    }}
                    placeholder="••••••••"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="adm-confirm-pw"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Confirm New Password' : 'تأكيد كلمة المرور'}
                  </label>
                  <input
                    id="adm-confirm-pw"
                    type={showPwFields ? 'text' : 'password'}
                    dir="ltr"
                    minLength={8}
                    required
                    value={confirmPw}
                    onChange={(e) => {
                      setConfirmPw(e.target.value);
                      setPwError(null);
                    }}
                    placeholder="••••••••"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
              </div>

              {pwError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {pwError}
                </p>
              )}
              {pwSuccess && (
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{pwSuccess}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {isEn ? 'Save New Admin Password' : 'حفظ كلمة مرور الأدمن'}
                </button>

                {hasCustomPassword && (
                  <button
                    type="button"
                    onClick={handleResetDefaultPw}
                    className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Restore Default' : 'استعادة الافتراضية'}</span>
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Action PIN Confirmation for Sensitive Grants */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
                <div>
                  <h4 className="text-base font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Sensitive Action PIN' : 'رمز تأكيد إرسال العملات (Action PIN)'}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Require an extra PIN prompt before sending infinite U coins to any user'
                      : 'طلب رمز سري إضافي قبل تنفيذ إرسال العملات اللانهائية لأي مستخدم'}
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-1 rounded-md text-[11px] font-bold shrink-0 ${
                  config.requireActionPinForGrants
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-zinc-200 dark:bg-[#1a1a1a] text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-[#2b2b2b]'
                }`}
              >
                {config.requireActionPinForGrants
                  ? isEn
                    ? 'Active'
                    : 'مفعّل'
                  : isEn
                  ? 'Off'
                  : 'معطّل'}
              </span>
            </div>

            <form onSubmit={handleActionPinSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="adm-pin-curpw"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn ? 'Current Admin Password' : 'كلمة مرور الأدمن الحالية'}
                  </label>
                  <input
                    id="adm-pin-curpw"
                    type="password"
                    dir="ltr"
                    required
                    value={curPwForPin}
                    onChange={(e) => {
                      setCurPwForPin(e.target.value);
                      setPinError(null);
                    }}
                    placeholder="••••••••"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="adm-action-pin"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {hasActionPin
                      ? isEn
                        ? 'New Action PIN (optional to keep current)'
                        : 'رمز العمليات الجديد (اختياري للإبقاء على الحالي)'
                      : isEn
                      ? 'Action PIN (4-12 chars)'
                      : 'رمز تأكيد العمليات (4 إلى 12 رقم/حرف)'}
                  </label>
                  <input
                    id="adm-action-pin"
                    type="password"
                    dir="ltr"
                    minLength={4}
                    maxLength={12}
                    required={!hasActionPin}
                    value={actionPinInput}
                    onChange={(e) => {
                      setActionPinInput(e.target.value);
                      setPinError(null);
                    }}
                    placeholder="••••"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
              </div>

              {pinError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {pinError}
                </p>
              )}
              {pinSuccess && (
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{pinSuccess}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {config.requireActionPinForGrants
                    ? isEn
                      ? 'Update Action PIN'
                      : 'تحديث رمز العمليات'
                    : isEn
                    ? 'Enable Action PIN'
                    : 'تفعيل رمز العمليات'}
                </button>

                {config.requireActionPinForGrants && (
                  <button
                    type="button"
                    onClick={handleDisableActionPin}
                    className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-red-500 text-xs font-semibold text-red-600 dark:text-red-400 cursor-pointer"
                  >
                    {isEn ? 'Disable' : 'إيقاف'}
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: Entry Lock, Session Policy & Audit Log */}
        <div className="lg:col-span-6 space-y-6">
          {/* Admin Entry Passcode Lock */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
                <div>
                  <h4 className="text-base font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Admin Entry Passcode' : 'قفل دخول الأدمن (Passcode)'}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Persists across admin logins and activates automatically on idle timeout'
                      : 'يُحفظ لحساب الأدمن ويعمل تلقائياً عند الخمول أو قفل الجلسة'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.passcodeEnabled}
                onClick={() => onUpdatePasscode(!config.passcodeEnabled)}
                className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer flex items-center ${
                  config.passcodeEnabled
                    ? 'bg-zinc-950 dark:bg-white justify-end'
                    : 'bg-zinc-300 dark:bg-[#2a2a2a] justify-start'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full transition-colors ${
                    config.passcodeEnabled ? 'bg-white dark:bg-black' : 'bg-zinc-500'
                  }`}
                />
              </button>
            </div>

            <form onSubmit={handleSaveEntryPasscode} className="space-y-3">
              <div className="relative">
                <input
                  type={showEntryPasscode ? 'text' : 'password'}
                  dir="ltr"
                  minLength={4}
                  maxLength={16}
                  required
                  value={entryPasscodeInput}
                  onChange={(e) => {
                    setEntryPasscodeError(null);
                    setEntryPasscodeInput(e.target.value);
                  }}
                  placeholder={isEn ? 'Set 4-16 char passcode' : 'أدخل رمزاً من 4 إلى 16 حرف/رقم'}
                  className="w-full min-h-[42px] ps-3.5 pe-11 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
                <button
                  type="button"
                  onClick={() => setShowEntryPasscode((v) => !v)}
                  className="absolute inset-y-0 end-2 my-auto h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  aria-label={showEntryPasscode ? 'Hide passcode' : 'Show passcode'}
                >
                  {showEntryPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {entryPasscodeError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {entryPasscodeError}
                </p>
              )}
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
              >
                {entryPasscodeSaved && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                <span>
                  {entryPasscodeSaved
                    ? isEn
                      ? 'Passcode Saved'
                      : 'تم حفظ رمز القفل'
                    : isEn
                    ? 'Save & Enable Entry Lock'
                    : 'حفظ وتفعيل قفل الأدمن'}
                </span>
              </button>
            </form>
          </section>

          {/* Session & Brute-Force Guard Policies */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-zinc-950 dark:text-white" />
              <div>
                <h4 className="text-base font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Session & Brute-Force Guard' : 'سياسة الجلسة والحماية من التخمين'}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'Auto-lock after inactivity and temporarily block repeated wrong passwords'
                    : 'إغلاق الجلسة تلقائياً عند ترك الشاشة وحظر محاولات الدخول الخاطئة المتكررة'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Auto-lock selector */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Idle Auto-Lock Timeout' : 'القفل التلقائي عند الخمول'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {([0, 2, 5, 15, 30] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => onUpdatePolicy({ autoLockMinutes: mins })}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        config.autoLockMinutes === mins
                          ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                          : 'bg-white dark:bg-[#141414] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                      }`}
                    >
                      {mins === 0
                        ? isEn
                          ? 'Off'
                          : 'معطّل'
                        : isEn
                        ? `${mins}m`
                        : `${mins} د`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Max attempts */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Max Failed Login Attempts' : 'أقصى محاولات دخول خاطئة'}
                  </p>
                  <div className="flex gap-1.5">
                    {([3, 5, 10] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onUpdatePolicy({ maxFailedAttempts: cnt })}
                        className={`flex-1 min-h-[36px] rounded-lg text-xs font-mono-num font-bold border transition-colors cursor-pointer ${
                          config.maxFailedAttempts === cnt
                            ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                            : 'bg-white dark:bg-[#141414] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lockout duration */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Lockout Duration' : 'مدة الحظر المؤقت'}
                  </p>
                  <div className="flex gap-1.5">
                    {([1, 5, 15] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => onUpdatePolicy({ lockoutMinutes: mins })}
                        className={`flex-1 min-h-[36px] rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          config.lockoutMinutes === mins
                            ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                            : 'bg-white dark:bg-[#141414] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                        }`}
                      >
                        {isEn ? `${mins}m` : `${mins} د`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stealth Public Feed Toggle */}
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#222222] flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Stealth Admin Grants' : 'إرسال صامت بدون إعلان عام'}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Disable public community feed announcements for admin transfers by default'
                      : 'منع ظهور تحويلات الأدمن في السجل العام للمجتمع افتراضياً لمزيد من الخصوصية'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(config.hideAdminFromPublicFeed)}
                  onClick={() =>
                    onUpdatePolicy({
                      hideAdminFromPublicFeed: !config.hideAdminFromPublicFeed,
                    })
                  }
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer flex items-center ${
                    config.hideAdminFromPublicFeed
                      ? 'bg-zinc-950 dark:bg-white justify-end'
                      : 'bg-zinc-300 dark:bg-[#2a2a2a] justify-start'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full transition-colors ${
                      config.hideAdminFromPublicFeed
                        ? 'bg-white dark:bg-black'
                        : 'bg-zinc-500'
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* Admin Security Audit Log */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-zinc-950 dark:text-white" />
                <h4 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Admin Security Audit Log' : 'سجل أمان الأدمن'}
                </h4>
              </div>
              {config.securityLog.length > 0 && !confirmClearLog && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClearLog(true);
                    setLogError(null);
                  }}
                  className="text-xs font-semibold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Clear Log' : 'مسح السجل'}</span>
                </button>
              )}
            </div>

            {confirmClearLog && (
              <form
                onSubmit={handleClearLogSubmit}
                className="p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2d2d2d] space-y-2.5"
              >
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {isEn
                    ? 'Confirm with current admin password to clear security log:'
                    : 'أدخل كلمة مرور الأدمن لتأكيد مسح سجل الأمان:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="password"
                    dir="ltr"
                    required
                    value={curPwForLog}
                    onChange={(e) => setCurPwForLog(e.target.value)}
                    placeholder="••••••••"
                    className="flex-1 min-w-[140px] min-h-[38px] px-3 rounded-lg bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-xs text-left"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] px-3 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {isEn ? 'Confirm' : 'تأكيد'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClearLog(false);
                      setCurPwForLog('');
                      setLogError(null);
                    }}
                    className="min-h-[38px] px-3 rounded-lg bg-zinc-200 dark:bg-[#242424] text-xs font-semibold cursor-pointer"
                  >
                    {isEn ? 'Cancel' : 'إلغاء'}
                  </button>
                </div>
                {logError && (
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                    {logError}
                  </p>
                )}
              </form>
            )}

            {config.securityLog.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 py-4 text-center border border-dashed border-zinc-300 dark:border-[#262626] rounded-xl">
                {isEn ? 'No security events recorded yet.' : 'لا توجد أحداث أمنية مسجلة حتى الآن.'}
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {config.securityLog.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#242424] flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p
                        className={`font-bold ${
                          ev.kind === 'login_locked' || ev.kind === 'login_failed'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-zinc-950 dark:text-white'
                        }`}
                      >
                        {getSecurityEventLabel(ev.kind, isEn)}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 break-words">
                        {ev.detail}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono-num text-zinc-400 shrink-0">
                      {formatTimestampLocalized(ev.timestamp, lang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
