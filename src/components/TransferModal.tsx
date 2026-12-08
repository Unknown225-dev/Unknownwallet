import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Film, Link2, Send, Upload, X } from 'lucide-react';
import { UserAccount } from '../types';

export interface TransferPayload {
  recipientUsername: string;
  amount: number;
  note: string;
  mode: 'normal' | 'conditional_video';
  mediaSource?: 'url' | 'storage';
  mediaUrl?: string;
  videoFile?: File;
}

interface TransferModalProps {
  isOpen: boolean;
  currentBalance: number;
  currentUsername: string;
  recipients: UserAccount[];
  onClose: () => void;
  onSubmitTransfer: (params: TransferPayload) => Promise<string | null>;
}

type SendOption = 'normal' | 'url' | 'storage';

export function TransferModal({
  isOpen,
  currentBalance,
  currentUsername,
  recipients,
  onClose,
  onSubmitTransfer,
}: TransferModalProps) {
  const [recipientUsername, setRecipientUsername] = useState(
    recipients[0]?.username ?? ''
  );
  const [amount, setAmount] = useState('50');
  const [note, setNote] = useState('');
  const [sendOption, setSendOption] = useState<SendOption>('normal');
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
      setError('يرجى إدخال اسم المستخدم المستلم.');
      return;
    }
    if (isSelf) {
      setError('لا يمكنك إرسال العملات إلى نفس حسابك الحالي.');
      return;
    }
    if (!matchedRecipient) {
      setError('الحساب غير موجود. لا يمكن إرسال العملات إلا إلى حساب مسجل وموجود بالفعل.');
      return;
    }

    const parsedAmount = Math.round(Number(amount));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من 0 U.');
      return;
    }
    if (parsedAmount > currentBalance) {
      setError('الرصيد المتاح غير كافٍ لإتمام هذا التحويل.');
      return;
    }

    if (sendOption === 'url' && !mediaUrl.trim()) {
      setError('يرجى إدخال رابط الفيديو الذي يجب على المستلم مشاهدته.');
      return;
    }
    if (sendOption === 'storage' && !videoFile) {
      setError('يرجى اختيار ملف فيديو من تخزين جهازك.');
      return;
    }

    setIsSubmitting(true);
    const err = await onSubmitTransfer({
      recipientUsername: matchedRecipient.username,
      amount: parsedAmount,
      note: note.trim(),
      mode: sendOption === 'normal' ? 'normal' : 'conditional_video',
      mediaSource: sendOption === 'normal' ? undefined : sendOption,
      mediaUrl: sendOption === 'url' ? mediaUrl.trim() : undefined,
      videoFile: sendOption === 'storage' && videoFile ? videoFile : undefined,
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
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
    >
      <div className="w-full max-w-lg bg-[#111111] border border-[#2d2d2d] rounded-2xl p-6 space-y-5 shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="transfer-modal-title" className="text-lg font-bold text-white">
              إرسال عملات U
            </h2>
            <p className="text-xs text-zinc-400">
              الرصيد المتاح:{' '}
              <span className="font-mono-num text-white font-semibold">
                {currentBalance.toLocaleString('en-US')} U
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#1a1a1a] hover:bg-[#242424] text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="إغلاق نافذة التحويل"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {recipients.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs text-zinc-400">الحسابات الموجودة المسجلة:</p>
            <div className="flex flex-wrap gap-1.5">
              {recipients.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    setRecipientUsername(rec.username);
                    setError(null);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    cleanTarget === rec.username.toLowerCase()
                      ? 'bg-white text-black border-white'
                      : 'bg-[#171717] text-zinc-300 border-[#282828] hover:border-zinc-500'
                  }`}
                >
                  {rec.name} (@{rec.username})
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-[#1a1313] border border-red-900/60 text-xs text-red-200 leading-relaxed">
            لا يوجد حساب آخر مسجل على هذا الجهاز حالياً. أنشئ حساباً ثانياً حقيقياً أولاً حتى يتحقق النظام من وجوده قبل الإرسال.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-zinc-300">
              اختر طريقة الإرسال
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-[#171717] rounded-xl border border-[#262626]">
              <button
                type="button"
                onClick={() => setSendOption('normal')}
                className={`min-h-[42px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  sendOption === 'normal'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                إرسال عادي
              </button>
              <button
                type="button"
                onClick={() => setSendOption('url')}
                className={`min-h-[42px] px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  sendOption === 'url'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span>بشرط فيديو رابط</span>
              </button>
              <button
                type="button"
                onClick={() => setSendOption('storage')}
                className={`min-h-[42px] px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  sendOption === 'storage'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>بشرط فيديو تخزين</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="transfer-recipient" className="block text-xs font-semibold text-zinc-300">
                اسم المستخدم المستلم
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
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#161616] border border-[#2a2a2a] text-white text-sm font-mono-num text-left focus:outline-none focus:border-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="transfer-amount" className="block text-xs font-semibold text-zinc-300">
                المبلغ (U)
              </label>
              <input
                id="transfer-amount"
                type="number"
                min={1}
                max={Math.max(1, currentBalance)}
                dir="ltr"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#161616] border border-[#2a2a2a] text-white text-base font-mono-num font-bold text-left focus:outline-none focus:border-white"
              />
            </div>
          </div>

          {/* Live Account Verification Banner */}
          {cleanTarget && (
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                matchedRecipient
                  ? 'bg-[#101a12] border-emerald-800/70 text-emerald-300'
                  : 'bg-[#1b1111] border-red-800/70 text-red-300'
              }`}
            >
              {matchedRecipient ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>
                    تم التحقق: الحساب موجود ({matchedRecipient.name} · @{matchedRecipient.username})
                  </span>
                </>
              ) : isSelf ? (
                <>
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>لا يمكنك إرسال العملات إلى حسابك الحالي.</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>الحساب @{cleanTarget} غير موجود ولا يمكن الإرسال إليه.</span>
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
                className="min-h-[36px] px-3 rounded-lg bg-[#181818] border border-[#282828] hover:border-zinc-500 text-xs font-mono-num text-zinc-300 cursor-pointer"
              >
                {preset} U
              </button>
            ))}
          </div>

          {sendOption !== 'normal' && (
            <div className="p-4 rounded-xl bg-[#151515] border border-[#2a2a2a] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Film className="w-4 h-4" />
                <span>
                  {sendOption === 'url'
                    ? 'الشرط: مشاهدة فيديو من رابط'
                    : 'الشرط: مشاهدة فيديو من التخزين'}
                </span>
              </div>

              {sendOption === 'url' ? (
                <div className="space-y-1.5">
                  <label htmlFor="cond-video-url" className="block text-xs text-zinc-300">
                    رابط الفيديو (YouTube / TikTok / X / .mp4)
                  </label>
                  <input
                    id="cond-video-url"
                    type="url"
                    dir="ltr"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://youtube.com/... or https://.../video.mp4"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#0b0b0b] border border-[#2a2a2a] text-white text-xs font-mono-num text-left placeholder:text-zinc-600 focus:outline-none focus:border-white"
                  />
                </div>
              ) : (
                <label className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0b0b0b] border border-dashed border-[#3a3a3a] hover:border-white text-xs font-semibold text-zinc-200 flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>
                    {videoFile
                      ? `تم اختيار: ${videoFile.name}`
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

              <p className="text-[11px] text-zinc-400 leading-relaxed">
                يُخصم المبلغ من رصيدك الآن، ولن يستلمه المستلم إلا بعد مشاهدة الفيديو وتأكيد الإتمام.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="transfer-note" className="block text-xs font-semibold text-zinc-300">
              رسالة مرفقة (اختياري)
            </label>
            <input
              id="transfer-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                sendOption !== 'normal'
                  ? 'مثال: شاهد المقطع كاملاً لاستلام العملات'
                  : 'مثال: هدية لك'
              }
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#161616] border border-[#2a2a2a] text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-white"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !matchedRecipient}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white text-black font-bold text-sm hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {isSubmitting
                ? 'جارٍ التحقق والإرسال...'
                : sendOption !== 'normal'
                ? 'إرسال العملات بالشرط'
                : 'إرسال العملات الآن'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
