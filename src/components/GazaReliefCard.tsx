import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  HeartHandshake,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  formatU,
  GAZA_RELIEF_REWARD,
  GAZA_RELIEF_URL,
  UOLLAR_EXCHANGE_RATE,
} from '../storage';
import { AppLanguage, TransactionRecord } from '../types';

export interface GazaReliefCardProps {
  userId: string;
  transactions: TransactionRecord[];
  lang?: AppLanguage;
  onClaimReward: () => void;
  onNotify?: (message: string, tone: 'positive' | 'negative' | 'neutral') => void;
}

interface CharityLogEntry {
  id: string;
  amount: number;
  date: string;
  note: string;
  createdAt: string;
  syncStatus: 'pending_sync';
}

interface CharityLocalState {
  monthlyTarget: number;
  goalEnabled: boolean;
  logs: CharityLogEntry[];
  lastUpdated: string;
}

const CHARITY_STORAGE_PREFIX = 'uollar_gaza_charity_v1:';
const DEFAULT_MONTHLY_TARGET = 500;

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentMonthPrefix(): string {
  return getTodayIsoDate().slice(0, 7);
}

function createInitialCharityState(): CharityLocalState {
  return {
    monthlyTarget: DEFAULT_MONTHLY_TARGET,
    goalEnabled: false,
    logs: [],
    lastUpdated: new Date().toISOString(),
  };
}

function loadCharityState(userKey: string): CharityLocalState {
  const safeKey = userKey || 'local';
  try {
    const raw = localStorage.getItem(`${CHARITY_STORAGE_PREFIX}${safeKey}`);
    if (!raw) return createInitialCharityState();
    const parsed = JSON.parse(raw) as Partial<CharityLocalState>;
    if (!parsed || typeof parsed !== 'object') return createInitialCharityState();
    const logs: CharityLogEntry[] = Array.isArray(parsed.logs)
      ? parsed.logs
          .filter(
            (row): row is CharityLogEntry =>
              Boolean(row) &&
              typeof row.id === 'string' &&
              typeof row.amount === 'number' &&
              row.amount > 0 &&
              typeof row.date === 'string'
          )
          .map((row) => ({
            id: row.id,
            amount: Math.round(row.amount * 100) / 100,
            date: row.date,
            note: typeof row.note === 'string' ? row.note.slice(0, 200) : '',
            createdAt: typeof row.createdAt === 'string' ? row.createdAt : new Date().toISOString(),
            syncStatus: 'pending_sync' as const,
          }))
          .slice(0, 120)
      : [];
    return {
      monthlyTarget: Math.max(
        1,
        Math.round(Number(parsed.monthlyTarget) || DEFAULT_MONTHLY_TARGET)
      ),
      goalEnabled: Boolean(parsed.goalEnabled),
      logs,
      lastUpdated:
        typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : new Date().toISOString(),
    };
  } catch {
    return createInitialCharityState();
  }
}

function saveCharityState(userKey: string, state: CharityLocalState): void {
  const safeKey = userKey || 'local';
  try {
    localStorage.setItem(`${CHARITY_STORAGE_PREFIX}${safeKey}`, JSON.stringify(state));
  } catch {
    // Gracefully skip storage quota issues offline
  }
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function GazaReliefCard({
  userId,
  transactions,
  lang = 'ar',
  onClaimReward,
  onNotify,
}: GazaReliefCardProps) {
  const isEn = lang === 'en';
  const cacheKey = userId || 'local';

  const [charityState, setCharityState] = useState<CharityLocalState>(() =>
    loadCharityState(cacheKey)
  );
  const [hydratedKey, setHydratedKey] = useState<string>(cacheKey);
  const prevKeyRef = useRef<string>(cacheKey);

  const [hasOpenedLink, setHasOpenedLink] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showTracker, setShowTracker] = useState<boolean>(false);

  // Manual external donation log form
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState<string>(() => getTodayIsoDate());
  const [noteInput, setNoteInput] = useState('');
  const [targetInput, setTargetInput] = useState<string>(() =>
    String(loadCharityState(cacheKey).monthlyTarget)
  );
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (prevKeyRef.current !== cacheKey) {
      prevKeyRef.current = cacheKey;
      const loaded = loadCharityState(cacheKey);
      setCharityState(loaded);
      setTargetInput(String(loaded.monthlyTarget));
      setHydratedKey(cacheKey);
    }
  }, [cacheKey]);

  useEffect(() => {
    if (hydratedKey !== cacheKey) return;
    saveCharityState(cacheKey, charityState);
  }, [cacheKey, hydratedKey, charityState]);

  const recordedRewardCount = useMemo(
    () =>
      transactions.filter(
        (tx) =>
          tx.title.includes('إغاثة أهل غزة') ||
          tx.title.includes('Urgent Relief for Gaza')
      ).length,
    [transactions]
  );

  const currentMonth = getCurrentMonthPrefix();
  const monthlyLoggedTotal = useMemo(
    () =>
      charityState.logs
        .filter((item) => item.date.startsWith(currentMonth))
        .reduce((sum, item) => sum + item.amount, 0),
    [charityState.logs, currentMonth]
  );
  const monthlyPct = Math.min(
    100,
    Math.round((monthlyLoggedTotal / Math.max(1, charityState.monthlyTarget)) * 100)
  );
  const pendingCount = charityState.logs.length;
  const rewardUollar = GAZA_RELIEF_REWARD / UOLLAR_EXCHANGE_RATE;

  const handleCopyLink = async () => {
    const ok = await copyTextSafely(GAZA_RELIEF_URL);
    if (ok) {
      setCopiedLink(true);
      onNotify?.(
        isEn
          ? 'Official campaign link copied.'
          : 'تم نسخ رابط الحملة الرسمي بنجاح.',
        'positive'
      );
      window.setTimeout(() => setCopiedLink(false), 2200);
    } else {
      onNotify?.(
        isEn ? 'Could not copy link automatically.' : 'تعذّر نسخ الرابط تلقائياً.',
        'neutral'
      );
    }
  };

  const handleSaveTarget = () => {
    const parsed = Math.round(Number(targetInput));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFormError(
        isEn ? 'Enter a valid monthly charity target.' : 'أدخل هدف صدقة شهري صحيح أكبر من صفر.'
      );
      return;
    }
    setFormError(null);
    setCharityState((prev) => ({
      ...prev,
      monthlyTarget: parsed,
      goalEnabled: true,
      lastUpdated: new Date().toISOString(),
    }));
    onNotify?.(
      isEn
        ? 'Monthly charity goal updated locally.'
        : 'تم تحديث هدف الصدقة الشهري محلياً.',
      'positive'
    );
  };

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const amount = Number(amountInput.trim());
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError(
        isEn ? 'Enter a positive donation amount.' : 'أدخل قيمة تبرع صحيحة موجبة.'
      );
      return;
    }
    if (!dateInput) {
      setFormError(isEn ? 'Select the donation date.' : 'اختر تاريخ التبرع.');
      return;
    }
    const newEntry: CharityLogEntry = {
      id: `gaza-log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      amount: Math.round(amount * 100) / 100,
      date: dateInput,
      note: noteInput.trim().slice(0, 200),
      createdAt: new Date().toISOString(),
      syncStatus: 'pending_sync',
    };
    setCharityState((prev) => ({
      ...prev,
      goalEnabled: true,
      logs: [newEntry, ...prev.logs].slice(0, 120),
      lastUpdated: new Date().toISOString(),
    }));
    setAmountInput('');
    setNoteInput('');
    onNotify?.(
      isEn
        ? 'External donation logged locally (pending_sync).'
        : 'تم تسجيل التبرع الخارجي محلياً (pending_sync).',
      'positive'
    );
  };

  const handleDeleteLog = (id: string) => {
    setCharityState((prev) => ({
      ...prev,
      logs: prev.logs.filter((row) => row.id !== id),
      lastUpdated: new Date().toISOString(),
    }));
  };

  return (
    <section
      dir={isEn ? 'ltr' : 'rtl'}
      aria-label={
        isEn
          ? 'Support Palestine - Urgent Relief for Gaza'
          : 'إغاثة أهل غزة - بنك الطعام المصري'
      }
      className="bg-black text-white border border-emerald-900/60 rounded-3xl overflow-hidden shadow-2xl"
    >
      {/* Slim Top Flag Accent Stripe */}
      <div className="grid grid-cols-4 h-1.5 w-full" aria-hidden="true">
        <div className="bg-[#E4312B]" />
        <div className="bg-black" />
        <div className="bg-white" />
        <div className="bg-[#007A3D]" />
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        {/* Subtle Top Meta */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#00994D] shrink-0" />
            <span>{isEn ? 'Support Palestine · Urgent Relief' : 'دعم فلسطين · إغاثة عاجلة'}</span>
          </div>
          <span dir="ltr" className="font-mono-num text-zinc-400">
            efb.eg
            {pendingCount > 0 ? ` · ${pendingCount} pending_sync` : ''}
          </span>
        </div>

        {/* Palestinian Flag Hero Banner — Black Text Centered on White Middle Stripe */}
        <div
          className="relative rounded-2xl overflow-hidden border border-zinc-800 shadow-lg select-none"
          aria-label="علم فلسطين - فلسطين حره"
        >
          <div className="flex flex-col w-full">
            <div className="h-9 sm:h-11 bg-black w-full" />
            <div className="min-h-[54px] sm:min-h-[64px] bg-white w-full flex items-center justify-center px-16 sm:px-24">
              <p className="text-2xl sm:text-4xl font-extrabold tracking-tight text-black leading-none text-center">
                فلسطين حره
              </p>
            </div>
            <div className="h-9 sm:h-11 bg-[#007A3D] w-full" />
          </div>

          {/* Crisp Red Hoist Triangle (Right side in RTL, Left side in LTR) */}
          <svg
            viewBox="0 0 120 120"
            preserveAspectRatio="none"
            aria-hidden="true"
            className={`absolute top-0 bottom-0 h-full w-24 sm:w-36 pointer-events-none ${
              isEn ? 'left-0' : 'right-0 -scale-x-100'
            }`}
          >
            <polygon points="0,0 112,60 0,120" fill="#E4312B" />
          </svg>
        </div>

        {/* Crisp White Campaign Card */}
        <div className="bg-white text-black rounded-2xl p-5 sm:p-6 space-y-5 border-t-4 border-t-[#007A3D]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-black leading-snug">
                {isEn
                  ? 'Urgent Relief for Gaza - Egyptian Food Bank'
                  : 'إغاثة أهل غزة - بنك الطعام المصري'}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed max-w-xl">
                {isEn
                  ? 'Direct link to the official Egyptian Food Bank urgent relief campaign for the people of Gaza.'
                  : 'رابط مباشر إلى الصفحة الرسمية لحملة الإغاثة العاجلة لأهل غزة على موقع بنك الطعام المصري.'}
              </p>
            </div>

            <div className={`shrink-0 ${isEn ? 'text-right' : 'text-left'}`}>
              <span
                dir="ltr"
                className="font-mono-num tabular-nums text-xl sm:text-2xl font-extrabold text-[#007A3D]"
              >
                +{formatU(GAZA_RELIEF_REWARD)} U
              </span>
              <p className="text-[11px] text-zinc-500 font-mono-num">
                {rewardUollar} uollar
                {recordedRewardCount > 0
                  ? isEn
                    ? ` · ${recordedRewardCount} confirmed`
                    : ` · ${recordedRewardCount} مؤكد`
                  : ''}
              </p>
            </div>
          </div>

          {/* Security Assurance — No in-app payments */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-[#007A3D]/25 text-xs text-zinc-800 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#007A3D] shrink-0 mt-0.5" />
            <p>
              {isEn
                ? 'No payments or card details are collected inside the app. Your donation is completed securely on the official Egyptian Food Bank website (efb.eg).'
                : 'لا يتم تحصيل أي مبالغ أو بيانات بطاقات داخل التطبيق. يتم التبرع بأمان تام مباشرة على الموقع الرسمي لبنك الطعام المصري.'}
            </p>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <a
              href={GAZA_RELIEF_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setHasOpenedLink(true)}
              className="min-h-[48px] px-5 rounded-xl bg-[#E4312B] hover:bg-[#c82621] text-white text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Donate Now' : 'تبرع الآن'}</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="min-h-[48px] px-4 rounded-xl bg-white border-2 border-[#007A3D] hover:bg-emerald-50 text-[#007A3D] text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 shrink-0 text-[#007A3D]" />
              ) : (
                <Copy className="w-4 h-4 shrink-0" />
              )}
              <span>
                {copiedLink
                  ? isEn
                    ? 'Link Copied'
                    : 'تم النسخ'
                  : isEn
                  ? 'Copy Link'
                  : 'نسخ الرابط'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClaimReward}
              className="min-h-[48px] px-4 rounded-xl bg-black hover:bg-zinc-900 text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {isEn
                  ? `I Donated · +${formatU(GAZA_RELIEF_REWARD)} U`
                  : `أتممت التبرع · +${formatU(GAZA_RELIEF_REWARD)} U`}
              </span>
            </button>
          </div>

          {hasOpenedLink && (
            <p className="text-xs font-semibold text-[#007A3D]">
              {isEn
                ? 'Official campaign opened — after completing your donation on efb.eg, you can confirm honestly above or log it in your monthly Sadaqah tracker below.'
                : 'تم فتح صفحة الحملة الرسمية — بعد إتمام التبرع على الموقع، يمكنك تأكيده أعلاه أو توثيقه في سجل الصدقة الشهري أدناه.'}
            </p>
          )}

          {/* Subtle Monthly Charity Goal Progress Bar (Always visible when enabled or has logs) */}
          {(charityState.goalEnabled || charityState.logs.length > 0) && (
            <div className="pt-3 border-t border-zinc-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-black">
                  {isEn ? 'Monthly Charity / Sadaqah Progress' : 'تقدّم هدف الصدقة الشهري'}
                </span>
                <span dir="ltr" className="font-mono-num tabular-nums text-zinc-700 font-semibold">
                  {monthlyLoggedTotal.toLocaleString('en-US')} /{' '}
                  {charityState.monthlyTarget.toLocaleString('en-US')} EGP ({monthlyPct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-zinc-200 overflow-hidden">
                <div
                  className="h-full bg-[#007A3D] transition-all duration-300"
                  style={{ width: `${monthlyPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

      {/* Optional Toggle: Charity / Sadaqah Goal & Manual External Log (Local + pending_sync) */}
      <div className="border border-zinc-800 rounded-2xl bg-zinc-950 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTracker((v) => !v)}
          aria-expanded={showTracker}
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-zinc-900 transition-colors cursor-pointer"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-white">
              {isEn
                ? 'Charity / Sadaqah Goal & External Log (Optional)'
                : 'هدف الصدقة الشهري وتسجيل التبرع الخارجي (اختياري)'}
            </p>
            <p className="text-[11px] text-zinc-400">
              {isEn
                ? 'Local tracking only (pending_sync) — does not add arbitrary points.'
                : 'توثيق شخصي محلي جاهز للمزامنة لاحقاً — بدون زيادة عشوائية للنقاط.'}
            </p>
          </div>
          {showTracker ? (
            <ChevronUp className="w-4 h-4 text-zinc-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
          )}
        </button>

        {showTracker && (
          <div className="p-4 pt-3 border-t border-zinc-800 space-y-5">
            {/* Monthly Target Setup */}
            <div className="space-y-2">
              <label
                htmlFor="gaza-monthly-target"
                className="block text-xs font-bold text-zinc-200"
              >
                {isEn
                  ? 'Monthly Charity Target (EGP)'
                  : 'هدف الصدقة الشهري (بالجنيه المصري)'}
              </label>
              <div className="flex gap-2">
                <input
                  id="gaza-monthly-target"
                  type="number"
                  min={1}
                  dir="ltr"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-black border border-zinc-700 focus:border-white focus:outline-none text-sm font-mono-num font-bold text-white text-left"
                />
                <button
                  type="button"
                  onClick={handleSaveTarget}
                  className="min-h-[42px] px-4 rounded-xl bg-[#007A3D] hover:bg-[#006331] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {isEn ? 'Save Target' : 'حفظ الهدف'}
                </button>
              </div>
            </div>

            {/* Log Completed External Donation */}
            <form onSubmit={handleAddLog} className="space-y-3 pt-4 border-t border-zinc-800">
              <p className="text-xs font-bold text-white">
                {isEn ? 'Log Completed External Donation' : 'تسجيل تبرع خارجي مكتمل'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="space-y-1 text-xs">
                  <span className="text-zinc-400">{isEn ? 'Amount (EGP)' : 'المبلغ'}</span>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    dir="ltr"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="100"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-zinc-700 focus:border-white focus:outline-none text-sm font-mono-num text-white text-left"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-zinc-400">{isEn ? 'Date' : 'التاريخ'}</span>
                  <input
                    type="date"
                    dir="ltr"
                    value={dateInput}
                    onChange={(e) => {
                      setDateInput(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-zinc-700 focus:border-white focus:outline-none text-sm font-mono-num text-white text-left"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-zinc-400">
                  {isEn ? 'Optional Note' : 'ملاحظة (اختياري)'}
                </span>
                <input
                  type="text"
                  maxLength={200}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={isEn ? 'e.g., Food basket donation' : 'مثال: سهم إغاثة غذائية'}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-zinc-700 focus:border-white focus:outline-none text-sm text-white"
                />
              </label>

              {formError && (
                <p className="text-xs font-semibold text-red-500">{formError}</p>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#E4312B] hover:bg-[#c82621] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{isEn ? 'Save Local Log (pending_sync)' : 'حفظ السجل محلياً'}</span>
              </button>
            </form>

            {/* Logged Donations List */}
            <div className="space-y-2 pt-3 border-t border-zinc-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-200">
                  {isEn ? 'Logged External Donations' : 'التبرعات الخارجية المسجّلة'}
                </span>
                <span className="font-mono-num text-zinc-500">
                  {charityState.logs.length}
                </span>
              </div>

              {charityState.logs.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  {isEn
                    ? 'No external donations logged yet.'
                    : 'لا توجد تبرعات مسجّلة في السجل الشخصي بعد.'}
                </p>
              ) : (
                <div className="divide-y divide-zinc-800 border-t border-b border-zinc-800 max-h-56 overflow-y-auto">
                  {charityState.logs.map((entry) => (
                    <div
                      key={entry.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-mono-num font-bold text-white">
                          {entry.amount.toLocaleString('en-US')} EGP
                          <span className="mx-2 text-zinc-600" aria-hidden="true">·</span>
                          <span className="text-zinc-400 font-normal">{entry.date}</span>
                        </p>
                        {entry.note && (
                          <p className="text-zinc-400 truncate">{entry.note}</p>
                        )}
                        <p className="font-mono-num text-[10px] text-red-500">
                          {entry.syncStatus}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(entry.id)}
                        className="min-h-[34px] min-w-[34px] rounded-lg text-zinc-500 hover:text-red-500 flex items-center justify-center cursor-pointer shrink-0"
                        aria-label={isEn ? 'Delete log entry' : 'حذف السجل'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      </div>
    </section>
  );
}
