import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Infinity as InfinityIcon,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { formatU } from '../storage';
import {
  AdminChallenge,
  AdminSecurityConfig,
  AppLanguage,
  UserAccount,
} from '../types';
import { AdminSecurityPanel } from './AdminSecurityPanel';

interface AdminPanelProps {
  users: UserAccount[];
  challenges: AdminChallenge[];
  pendingDirectCount: number;
  adminSecurity: AdminSecurityConfig;
  initialSubTab?: 'operations' | 'security';
  lang?: AppLanguage;
  onOpenQuizzes?: () => void;
  onAdminSendCoins: (params: {
    recipientUsername: string;
    amount: number;
    note: string;
    highlighted: boolean;
    actionPin?: string;
  }) => string | null;
  onCreateChallenge: (input: {
    title: string;
    description: string;
    category: string;
    reward: number;
  }) => string | null;
  onToggleChallenge: (challengeId: string) => void;
  onDeleteChallenge: (challengeId: string) => void;
  onRotateAdminPassword: (currentPassword: string, newPassword: string) => string | null;
  onResetDefaultAdminPassword: (currentPassword: string) => string | null;
  onUpdateAdminPasscode: (enabled: boolean, newPasscode?: string) => string | null;
  onUpdateAdminActionPin: (params: {
    currentPassword: string;
    enabled: boolean;
    newPin?: string;
  }) => string | null;
  onUpdateAdminPolicy: (patch: {
    autoLockMinutes?: AdminSecurityConfig['autoLockMinutes'];
    maxFailedAttempts?: AdminSecurityConfig['maxFailedAttempts'];
    lockoutMinutes?: AdminSecurityConfig['lockoutMinutes'];
    hideAdminFromPublicFeed?: boolean;
  }) => void;
  onClearAdminSecurityLog: (currentPassword: string) => string | null;
  onLockAdminNow: () => void;
}

export function AdminPanel({
  users,
  challenges,
  pendingDirectCount,
  adminSecurity,
  initialSubTab = 'operations',
  lang = 'ar',
  onOpenQuizzes,
  onAdminSendCoins,
  onCreateChallenge,
  onToggleChallenge,
  onDeleteChallenge,
  onRotateAdminPassword,
  onResetDefaultAdminPassword,
  onUpdateAdminPasscode,
  onUpdateAdminActionPin,
  onUpdateAdminPolicy,
  onClearAdminSecurityLog,
  onLockAdminNow,
}: AdminPanelProps) {
  const isEn = lang === 'en';
  const [adminSubTab, setAdminSubTab] = useState<'operations' | 'security'>(initialSubTab);

  useEffect(() => {
    setAdminSubTab(initialSubTab);
  }, [initialSubTab]);

  // Coin Grant Form State
  const [recipientUsername, setRecipientUsername] = useState(
    users[0]?.username ?? ''
  );
  const [amount, setAmount] = useState('500');
  const [note, setNote] = useState('');
  const [highlighted, setHighlighted] = useState(!adminSecurity.hideAdminFromPublicFeed);
  const [actionPinInput, setActionPinInput] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (adminSecurity.hideAdminFromPublicFeed) {
      setHighlighted(false);
    }
  }, [adminSecurity.hideAdminFromPublicFeed]);

  // Challenge Form State
  const [chTitle, setChTitle] = useState('');
  const [chDesc, setChDesc] = useState('');
  const [chCategory, setChCategory] = useState(isEn ? 'Community' : 'تحدي مجتمع');
  const [chReward, setChReward] = useState('100');
  const [chError, setChError] = useState<string | null>(null);

  const cleanTarget = recipientUsername.trim().replace(/^@/, '').toLowerCase();
  const matchedUser = cleanTarget
    ? users.find((u) => u.username.toLowerCase() === cleanTarget) ?? null
    : null;

  const handleSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSendError(null);
    setSendSuccess(null);

    const parsedAmount = Number(amount);
    if (!cleanTarget) {
      setSendError(
        isEn ? 'Enter or select a recipient username.' : 'اختر أو اكتب اسم المستخدم المستلم.'
      );
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setSendError(
        isEn ? 'Enter a valid amount greater than 0 U.' : 'يرجى إدخال مبلغ صحيح أكبر من 0 U.'
      );
      return;
    }

    if (adminSecurity.requireActionPinForGrants && !actionPinInput.trim()) {
      setSendError(
        isEn
          ? 'Enter your Admin Action PIN to authorize sending coins.'
          : 'أدخل رمز تأكيد عمليات الأدمن لإتمام الإرسال.'
      );
      return;
    }

    const err = onAdminSendCoins({
      recipientUsername: cleanTarget,
      amount: parsedAmount,
      note: note.trim(),
      highlighted: adminSecurity.hideAdminFromPublicFeed ? false : highlighted,
      actionPin: actionPinInput.trim() || undefined,
    });
    if (err) {
      setSendError(err);
      return;
    }

    setActionPinInput('');
    setSendSuccess(
      matchedUser
        ? isEn
          ? `Sent +${formatU(parsedAmount)} U to @${matchedUser.username}`
          : `تم إرسال +${formatU(parsedAmount)} U فوراً إلى @${matchedUser.username}`
        : isEn
        ? `Queued +${formatU(parsedAmount)} U for @${cleanTarget} (delivered on next sign-in)`
        : `تم تسجيل +${formatU(parsedAmount)} U لـ @${cleanTarget} (تُضاف تلقائياً عند دخوله)`
    );
    setNote('');
  };

  const handleChallengeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setChError(null);

    const parsedReward = Number(chReward);
    if (!chTitle.trim() || !chDesc.trim()) {
      setChError(
        isEn
          ? 'Please enter both the challenge title and description.'
          : 'يرجى كتابة عنوان التحدي وتفاصيله.'
      );
      return;
    }
    if (!Number.isFinite(parsedReward) || parsedReward <= 0) {
      setChError(
        isEn ? 'Please enter a valid reward greater than 0 U.' : 'يرجى تحديد مكافأة أكبر من 0 U.'
      );
      return;
    }

    const err = onCreateChallenge({
      title: chTitle.trim(),
      description: chDesc.trim(),
      category: chCategory.trim() || (isEn ? 'Challenge' : 'تحدي'),
      reward: parsedReward,
    });
    if (err) {
      setChError(err);
      return;
    }

    setChTitle('');
    setChDesc('');
    setChReward('100');
  };

  return (
    <div className="space-y-6">
      {/* Admin Header & Infinite Supply Summary */}
      <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Admin Control Center' : 'لوحة تحكم الأدمن'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'AdminUnknown · Unlimited U supply · Send coins & publish platform challenges'
                  : 'AdminUnknown · صلاحية عملات لا نهائية ∞ · إرسال العملات للمستخدمين ونشر التحديات'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenQuizzes && (
              <button
                type="button"
                onClick={onOpenQuizzes}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>{isEn ? 'Create & Send Quiz' : 'إنشاء وإرسال كويز'}</span>
              </button>
            )}
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#161616] border border-zinc-200 dark:border-[#2c2c2c]">
              <InfinityIcon className="w-4 h-4 text-zinc-950 dark:text-white" />
              <span className="font-mono-num text-sm font-bold text-zinc-950 dark:text-white">
                ∞ U
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#262626]">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Registered Users' : 'الحسابات المسجلة'}
            </p>
            <p className="font-mono-num text-xl font-bold text-zinc-950 dark:text-white mt-0.5">
              {users.length}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#262626]">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Active Challenges' : 'التحديات المنشورة'}
            </p>
            <p className="font-mono-num text-xl font-bold text-zinc-950 dark:text-white mt-0.5">
              {challenges.filter((c) => c.active).length} / {challenges.length}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#262626]">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Queued User Deliveries' : 'تحويلات بانتظار الاستلام'}
            </p>
            <p className="font-mono-num text-xl font-bold text-zinc-950 dark:text-white mt-0.5">
              {pendingDirectCount}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-zinc-200 dark:border-[#1f1f1f]">
          <button
            type="button"
            onClick={() => setAdminSubTab('operations')}
            className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              adminSubTab === 'operations'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'bg-white dark:bg-[#141414] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#2a2a2a]'
            }`}
          >
            {isEn ? 'Coins & Challenges' : 'إدارة العملات والتحديات'}
          </button>
          <button
            type="button"
            onClick={() => setAdminSubTab('security')}
            className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              adminSubTab === 'security'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'bg-white dark:bg-[#141414] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#2a2a2a]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{isEn ? 'Admin Security Settings' : 'إعدادات الأمان الخاصة بالأدمن'}</span>
          </button>
        </div>
      </section>

      {adminSubTab === 'security' ? (
        <AdminSecurityPanel
          config={adminSecurity}
          lang={lang}
          onRotatePassword={onRotateAdminPassword}
          onResetDefaultPassword={onResetDefaultAdminPassword}
          onUpdatePasscode={onUpdateAdminPasscode}
          onUpdateActionPin={onUpdateAdminActionPin}
          onUpdatePolicy={onUpdateAdminPolicy}
          onClearSecurityLog={onClearAdminSecurityLog}
          onLockAdminNow={onLockAdminNow}
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Send Infinite Coins to Users */}
        <section className="lg:col-span-6 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-zinc-950 dark:text-white" />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Send Coins to Users (∞ Supply)' : 'إرسال عملات للمستخدمين (رصيد لا نهائي)'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Select an existing account below or enter any @username'
                  : 'اختر أي مستخدم موجود أو اكتب اسم المستخدم لإرسال أي مبلغ فوراً'}
              </p>
            </div>
          </div>

          {users.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                {isEn ? 'Existing Accounts:' : 'الحسابات الموجودة حالياً:'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-0.5">
                {users.map((u) => {
                  const isSelected = cleanTarget === u.username.toLowerCase();
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setRecipientUsername(u.username);
                        setSendError(null);
                        setSendSuccess(null);
                      }}
                      className={`p-3 rounded-xl border text-start transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                          : 'bg-white dark:bg-[#141414] border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-500 text-zinc-950 dark:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{u.name}</span>
                        <span className="font-mono-num text-xs font-bold shrink-0">
                          {formatU(u.balance)} U
                        </span>
                      </div>
                      <div
                        className={`flex items-center justify-between gap-2 mt-1 text-[11px] ${
                          isSelected
                            ? 'text-zinc-300 dark:text-zinc-700'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        <span dir="ltr" className="font-mono-num truncate">
                          @{u.username}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#141414] border border-dashed border-zinc-300 dark:border-[#2b2b2b] text-xs text-zinc-500 dark:text-zinc-400">
              {isEn
                ? 'No user accounts created on this device yet. You can still type a @username below to queue coins for their next sign-in.'
                : 'لا توجد حسابات مسجلة على هذا الجهاز بعد. يمكنك كتابة @username لإيداع العملات له فور تسجيل دخوله.'}
            </div>
          )}

          <form onSubmit={handleSendSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-recipient"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Recipient Username' : 'اسم المستخدم المستلم'}
                </label>
                <input
                  id="admin-recipient"
                  type="text"
                  dir="ltr"
                  value={recipientUsername}
                  onChange={(e) => {
                    setRecipientUsername(e.target.value);
                    setSendError(null);
                  }}
                  placeholder="username"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-amount"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Amount (U)' : 'المبلغ (U)'}
                </label>
                <input
                  id="admin-amount"
                  type="number"
                  step="any"
                  min={0.1}
                  dir="ltr"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num font-bold text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[50, 250, 1000, 10000, 100000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#161616] border border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-500 text-xs font-mono-num text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  +{preset.toLocaleString('en-US')} U
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-note"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'Optional Note' : 'رسالة مرفقة (اختياري)'}
              </label>
              <input
                id="admin-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={isEn ? 'e.g., Admin reward gift' : 'مثال: مكافأة من الإدارة'}
                className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>

            {!adminSecurity.hideAdminFromPublicFeed && (
              <button
                type="button"
                onClick={() => setHighlighted((prev) => !prev)}
                className={`w-full p-3 rounded-xl border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  highlighted
                    ? 'bg-white border-zinc-950 text-zinc-950 dark:bg-[#181818] dark:border-white/70 dark:text-white'
                    : 'bg-white/60 border-zinc-200 text-zinc-600 dark:bg-[#141414] dark:border-[#262626] dark:text-zinc-400'
                }`}
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold">
                  <Flame className="w-4 h-4 text-amber-500" />
                  {isEn
                    ? 'Show highlighted notice in Public Feed'
                    : 'إظهار التحويل مميزاً في السجل العام للمجتمع'}
                </span>
                <span className="text-xs font-bold">{highlighted ? '✓' : '—'}</span>
              </button>
            )}

            {adminSecurity.requireActionPinForGrants && (
              <div className="space-y-1.5 p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2f2f2f]">
                <label
                  htmlFor="admin-grant-pin"
                  className="block text-xs font-bold text-zinc-950 dark:text-white"
                >
                  {isEn ? 'Admin Action PIN Required *' : 'رمز تأكيد عمليات الأدمن (إجباري) *'}
                </label>
                <input
                  id="admin-grant-pin"
                  type="password"
                  dir="ltr"
                  required
                  value={actionPinInput}
                  onChange={(e) => {
                    setActionPinInput(e.target.value);
                    setSendError(null);
                  }}
                  placeholder="••••"
                  className="w-full min-h-[40px] px-3 rounded-lg bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>
            )}

            {sendError && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                {sendError}
              </p>
            )}
            {sendSuccess && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{sendSuccess}</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{isEn ? 'Send Infinite U Now' : 'إرسال العملات الآن'}</span>
            </button>
          </form>
        </section>

        {/* Create & Manage Admin Challenges */}
        <section className="lg:col-span-6 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-zinc-950 dark:text-white" />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Admin Challenges' : 'إنشاء وإدارة التحديات'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Challenges you publish appear in the Tasks tab for all users to complete'
                  : 'التحديات التي تنشرها تظهر فوراً في قسم المهام لجميع المستخدمين'}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleChallengeSubmit}
            className="p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#282828] space-y-3"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="ch-title"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'Challenge Title' : 'عنوان التحدي'}
              </label>
              <input
                id="ch-title"
                type="text"
                value={chTitle}
                onChange={(e) => setChTitle(e.target.value)}
                placeholder={
                  isEn ? 'e.g., Read Surah Al-Kahf Today' : 'مثال: تحدي قراءة سورة الكهف اليوم'
                }
                className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="ch-category"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Category' : 'التصنيف'}
                </label>
                <input
                  id="ch-category"
                  type="text"
                  value={chCategory}
                  onChange={(e) => setChCategory(e.target.value)}
                  placeholder={isEn ? 'Community / Faith' : 'عام / روحي / إنتاجية'}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ch-reward"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? 'Challenge Reward (U)' : 'مكافأة التحدي (U)'}
                </label>
                <input
                  id="ch-reward"
                  type="number"
                  step="any"
                  min={0.1}
                  dir="ltr"
                  value={chReward}
                  onChange={(e) => setChReward(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num font-bold text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ch-desc"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'Challenge Details' : 'تفاصيل وشروط التحدي'}
              </label>
              <textarea
                id="ch-desc"
                rows={2}
                value={chDesc}
                onChange={(e) => setChDesc(e.target.value)}
                placeholder={
                  isEn
                    ? 'Describe what users should do to earn this reward...'
                    : 'اشرح المطلوب من المستخدمين لإتمام هذا التحدي...'
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white resize-none"
              />
            </div>

            {chError && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                {chError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isEn ? 'Publish Challenge' : 'نشر التحدي'}</span>
            </button>
          </form>

          {/* Existing Challenges List */}
          <div className="space-y-2.5">
            {challenges.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-zinc-300 dark:border-[#262626] rounded-xl text-xs text-zinc-500">
                {isEn
                  ? 'No admin challenges published yet.'
                  : 'لم يتم نشر أي تحديات بعد.'}
              </div>
            ) : (
              challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="p-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-[#1e1e1e] text-zinc-700 dark:text-zinc-300 font-semibold">
                        {ch.category}
                      </span>
                      <span className="font-mono-num font-bold text-zinc-950 dark:text-white">
                        +{formatU(ch.reward)} U
                      </span>
                      <span
                        className={`font-semibold ${
                          ch.active
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-zinc-400'
                        }`}
                      >
                        · {ch.active ? (isEn ? 'Active' : 'نشط') : isEn ? 'Paused' : 'متوقف'}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                      {ch.title}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                      {ch.description}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {isEn
                        ? `Completed by ${ch.completedByUserIds.length} user(s)`
                        : `أتمّه ${ch.completedByUserIds.length} مستخدم`}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleChallenge(ch.id)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-zinc-100 dark:bg-[#1a1a1a] border border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-500 text-zinc-700 dark:text-zinc-300 flex items-center justify-center cursor-pointer"
                      aria-label={ch.active ? 'Pause challenge' : 'Activate challenge'}
                      title={
                        ch.active
                          ? isEn
                            ? 'Pause'
                            : 'إيقاف مؤقت'
                          : isEn
                          ? 'Activate'
                          : 'تفعيل'
                      }
                    >
                      {ch.active ? (
                        <PauseCircle className="w-4 h-4" />
                      ) : (
                        <PlayCircle className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteChallenge(ch.id)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-zinc-100 dark:bg-[#1a1a1a] border border-zinc-200 dark:border-[#2a2a2a] hover:border-red-500 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center cursor-pointer"
                      aria-label={isEn ? 'Delete challenge' : 'حذف التحدي'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
      )}
    </div>
  );
}
