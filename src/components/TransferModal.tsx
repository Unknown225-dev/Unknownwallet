import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Film, Flame, Link2, Send, Upload, X } from 'lucide-react';
import { formatU, playSoundEffect, roundU } from '../storage';
import { AppLanguage } from '../types';

export interface TransferRecipient {
  id: string;
  username: string;
  name: string;
}

export interface TransferPayload {
  recipientUsername: string;
  amount: number;
  note: string;
  mode: 'normal' | 'conditional_video';
  mediaSource?: 'url' | 'storage';
  mediaUrl?: string;
  videoFile?: File;
  highlighted?: boolean;
}

interface TransferModalProps {
  isOpen: boolean;
  currentBalance: number;
  isInfinite?: boolean;
  currentUsername: string;
  highlightPasses: number;
  recipients: TransferRecipient[];
  soundEnabled?: boolean;
  lang?: AppLanguage;
  onClose: () => void;
  onSubmitTransfer: (params: TransferPayload) => Promise<string | null>;
}

type SendOption = 'normal' | 'url' | 'storage';
const HIGHLIGHT_FEE = 25;

export function TransferModal({
  isOpen,
  currentBalance,
  isInfinite = false,
  currentUsername,
  highlightPasses,
  recipients,
  soundEnabled = true,
  lang = 'ar',
  onClose,
  onSubmitTransfer,
}: TransferModalProps) {
  const isEn = lang === 'en';
  const [recipientUsername, setRecipientUsername] = useState(
    recipients[0]?.username ?? ''
  );
  const [amount, setAmount] = useState('50');
  const [note, setNote] = useState('');
  const [sendOption, setSendOption] = useState<SendOption>('normal');
  const [highlighted, setHighlighted] = useState(false);
  const [mediaUrl, setMediaUrl] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const cleanTarget = recipientUsername.trim().replace(/^@/, '').toLowerCase();
  const isSelf = cleanTarget.length > 0 && cleanTarget === currentUsername.toLowerCase();
  const matchedRecipient = cleanTarget
    ? recipients.find((r) => r.username.toLowerCase() === cleanTarget) ?? null
    : null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFile(file);
    setSendOption('storage');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!cleanTarget) {
      setError(isEn ? 'Please enter the recipient username.' : 'يرجى إدخال اسم المستخدم المستلم.');
      return;
    }
    if (isSelf) {
      setError(
        isEn
          ? 'You cannot transfer U to your own active account.'
          : 'لا يمكنك إرسال العملات إلى نفس حسابك الحالي.'
      );
      return;
    }
    if (!matchedRecipient && !isInfinite) {
      setError(
        isEn
          ? 'Account not found. Transfers can only be sent to an existing registered account.'
          : 'الحساب غير موجود. لا يمكن إرسال العملات إلا إلى حساب مسجل وموجود بالفعل.'
      );
      return;
    }

    const parsedAmount = roundU(Number(amount));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError(
        isEn ? 'Please enter a valid amount greater than 0 U.' : 'يرجى إدخال مبلغ صحيح أكبر من 0 U.'
      );
      return;
    }
    const extraFee = highlighted && highlightPasses <= 0 ? HIGHLIGHT_FEE : 0;
    if (!isInfinite && parsedAmount + extraFee > currentBalance) {
      setError(
        extraFee > 0
          ? isEn
            ? `Insufficient balance (${parsedAmount + extraFee} U needed including highlight fee).`
            : `الرصيد المتاح غير كافٍ (المطلوب ${parsedAmount + extraFee} U شاملة رسم التمييز).`
          : isEn
          ? 'Insufficient balance to complete this transfer.'
          : 'الرصيد المتاح غير كافٍ لإتمام هذا التحويل.'
      );
      return;
    }

    if (sendOption === 'url' && !mediaUrl.trim()) {
      setError(
        isEn
          ? 'Please enter the video URL the recipient must watch.'
          : 'يرجى إدخال رابط الفيديو الذي يجب على المستلم مشاهدته.'
      );
      return;
    }
    if (sendOption === 'storage' && !videoFile) {
      setError(
        isEn ? 'Please choose a video file from your device.' : 'يرجى اختيار ملف فيديو من تخزين جهازك.'
      );
      return;
    }

    setIsSubmitting(true);
    const err = await onSubmitTransfer({
      recipientUsername: matchedRecipient?.username || cleanTarget,
      amount: parsedAmount,
      note: note.trim(),
      mode: sendOption === 'normal' ? 'normal' : 'conditional_video',
      mediaSource: sendOption === 'normal' ? undefined : sendOption,
      mediaUrl: sendOption === 'url' ? mediaUrl.trim() : undefined,
      videoFile: sendOption === 'storage' && videoFile ? videoFile : undefined,
      highlighted,
    });
    setIsSubmitting(false);

    if (err) {
      setError(err);
      return;
    }

    setNote('');
    setMediaUrl('');
    setVideoFile(null);
    setSendOption('normal');
    setHighlighted(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 dark:bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2d2d2d] rounded-2xl p-6 space-y-5 shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="transfer-modal-title"
              className="text-lg font-bold text-zinc-950 dark:text-white"
            >
              {isEn ? 'Send U Coins' : 'إرسال عملات U'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Available Balance: ' : 'الرصيد المتاح: '}
              <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                {isInfinite ? '∞ U' : `${formatU(currentBalance)} U`}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] hover:bg-zinc-200 dark:hover:bg-[#242424] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isEn ? 'Close Transfer Modal' : 'إغلاق نافذة التحويل'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {recipients.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Registered Accounts:' : 'الحسابات الموجودة المسجلة:'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {recipients.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    playSoundEffect('tap', soundEnabled);
                    setRecipientUsername(rec.username);
                    setError(null);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    cleanTarget === rec.username.toLowerCase()
                      ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-zinc-100 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#282828] hover:border-zinc-500'
                  }`}
                >
                  {rec.name} (@{rec.username})
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-[#1a1313] border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-200 leading-relaxed">
            {isEn
              ? 'No other registered members found yet.'
              : 'لا يوجد أعضاء آخرون مسجلون حالياً.'}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isEn ? 'Choose Transfer Mode' : 'اختر طريقة الإرسال'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-zinc-100 dark:bg-[#171717] rounded-xl border border-zinc-200 dark:border-[#262626]">
              <button
                type="button"
                onClick={() => {
                  playSoundEffect('tap', soundEnabled);
                  setSendOption('normal');
                }}
                className={`min-h-[42px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  sendOption === 'normal'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {isEn ? 'Direct Send' : 'إرسال عادي'}
              </button>
              <button
                type="button"
                onClick={() => {
                  playSoundEffect('tap', soundEnabled);
                  setSendOption('url');
                }}
                className={`min-h-[42px] px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  sendOption === 'url'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span>{isEn ? 'Video Link' : 'بشرط فيديو رابط'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSoundEffect('tap', soundEnabled);
                  setSendOption('storage');
                }}
                className={`min-h-[42px] px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  sendOption === 'storage'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>{isEn ? 'Video File' : 'بشرط فيديو تخزين'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="transfer-recipient"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'Recipient Username' : 'اسم المستخدم المستلم'}
              </label>
              <input
                id="transfer-recipient"
                type="text"
                dir="ltr"
                required
                value={recipientUsername}
                onChange={(e) => {
                  setRecipientUsername(e.target.value);
                  setError(null);
                }}
                placeholder="username"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm font-mono-num text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="transfer-amount"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {isEn ? 'Amount (U)' : 'المبلغ (U)'}
              </label>
              <input
                id="transfer-amount"
                type="number"
                step="any"
                min={0.1}
                max={isInfinite ? undefined : Math.max(1, currentBalance)}
                dir="ltr"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-base font-mono-num font-bold text-left focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>
          </div>

          {/* Live Account Verification Banner */}
          {cleanTarget && (
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                matchedRecipient
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-[#101a12] dark:border-emerald-800/70 dark:text-emerald-300'
                  : 'bg-red-50 border-red-300 text-red-700 dark:bg-[#1b1111] dark:border-red-800/70 dark:text-red-300'
              }`}
            >
              {matchedRecipient ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {isEn
                      ? `Verified: Account exists (${matchedRecipient.name} · @${matchedRecipient.username})`
                      : `تم التحقق: الحساب موجود (${matchedRecipient.name} · @${matchedRecipient.username})`}
                  </span>
                </>
              ) : isSelf ? (
                <>
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span>
                    {isEn
                      ? 'You cannot send coins to your active account.'
                      : 'لا يمكنك إرسال العملات إلى حسابك الحالي.'}
                  </span>
                </>
              ) : isInfinite ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {isEn
                      ? `Admin mode: @${cleanTarget} will receive this transfer when they sign in.`
                      : `صلاحية الأدمن: سيتم إيداع التحويل لحساب @${cleanTarget} فور تسجيل دخوله.`}
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span>
                    {isEn
                      ? `Account @${cleanTarget} does not exist and cannot receive transfers.`
                      : `الحساب @${cleanTarget} غير موجود ولا يمكن الإرسال إليه.`}
                  </span>
                </>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            {[25, 50, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className="min-h-[36px] px-3 rounded-lg bg-zinc-100 dark:bg-[#181818] border border-zinc-200 dark:border-[#282828] hover:border-zinc-500 text-xs font-mono-num text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                {preset} U
              </button>
            ))}
          </div>

          {sendOption !== 'normal' && (
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#151515] border border-zinc-200 dark:border-[#2a2a2a] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-950 dark:text-white">
                <Film className="w-4 h-4" />
                <span>
                  {sendOption === 'url'
                    ? isEn
                      ? 'Condition: Watch video from link'
                      : 'الشرط: مشاهدة فيديو من رابط'
                    : isEn
                    ? 'Condition: Watch uploaded video file'
                    : 'الشرط: مشاهدة فيديو من التخزين'}
                </span>
              </div>

              {sendOption === 'url' ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="cond-video-url"
                    className="block text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    {isEn
                      ? 'Video Link (YouTube / TikTok / X / .mp4)'
                      : 'رابط الفيديو (YouTube / TikTok / X / .mp4)'}
                  </label>
                  <input
                    id="cond-video-url"
                    type="url"
                    dir="ltr"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://youtube.com/... or https://.../video.mp4"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-white dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-xs font-mono-num text-left placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
              ) : (
                <label className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#0b0b0b] border border-dashed border-zinc-400 dark:border-[#3a3a3a] hover:border-zinc-950 dark:hover:border-white text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>
                    {videoFile
                      ? isEn
                        ? `Selected: ${videoFile.name}`
                        : `تم اختيار: ${videoFile.name}`
                      : isEn
                      ? 'Choose video from device (MP4 / WebM)'
                      : 'اختر فيديو من تخزين الجهاز (MP4 / WebM)'}
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}

              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {isEn
                  ? 'Amount is deducted now and held until the recipient watches the video and confirms completion.'
                  : 'يُخصم المبلغ من رصيدك الآن، ولن يستلمه المستلم إلا بعد مشاهدة الفيديو وتأكيد الإتمام.'}
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="transfer-note"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              {isEn ? 'Optional Note' : 'رسالة مرفقة (اختياري)'}
            </label>
            <input
              id="transfer-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                sendOption !== 'normal'
                  ? isEn
                    ? 'e.g., Watch the full clip to unlock U'
                    : 'مثال: شاهد المقطع كاملاً لاستلام العملات'
                  : isEn
                  ? 'e.g., Gift for you'
                  : 'مثال: هدية لك'
              }
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
            />
          </div>

          {/* Highlight Transfer in Public Feed Option */}
          <button
            type="button"
            onClick={() => setHighlighted((prev) => !prev)}
            className={`w-full p-3 rounded-xl border text-start flex items-center justify-between gap-3 transition-colors cursor-pointer ${
              highlighted
                ? 'bg-zinc-100 border-zinc-950 text-zinc-950 dark:bg-[#191919] dark:border-white/70 dark:text-white'
                : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-400 dark:bg-[#141414] dark:border-[#262626] dark:text-zinc-300 dark:hover:border-zinc-500'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Flame
                className={`w-4 h-4 shrink-0 ${
                  highlighted ? 'text-amber-500 dark:text-amber-300' : 'text-zinc-500'
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold">
                  {isEn ? 'Highlight transfer in Public Feed' : 'تمييز التحويل في السجل العام'}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {highlightPasses > 0
                    ? isEn
                      ? `Uses a free Highlight Pass (you have ${highlightPasses})`
                      : `يستخدم بطاقة تمييز مجانية (لديك ${highlightPasses})`
                    : isEn
                    ? `+${HIGHLIGHT_FEE} U highlight fee is burned to prevent inflation`
                    : `رسم تمييز +${HIGHLIGHT_FEE} U يُحرق لمنع التضخم`}
                </p>
              </div>
            </div>
            <span
              className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs shrink-0 ${
                highlighted
                  ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white font-bold'
                  : 'border-zinc-400 dark:border-[#3a3a3a]'
              }`}
            >
              {highlighted ? '✓' : ''}
            </span>
          </button>

          {error && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || (!matchedRecipient && !isInfinite) || isSelf}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {isSubmitting
                ? isEn
                  ? 'Verifying & Sending...'
                  : 'جارٍ التحقق والإرسال...'
                : sendOption !== 'normal'
                ? isEn
                  ? 'Send Conditional Transfer'
                  : 'إرسال العملات بالشرط'
                : isEn
                ? 'Send Coins Now'
                : 'إرسال العملات الآن'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
