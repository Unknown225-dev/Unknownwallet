import { useEffect, useState } from 'react';
import { Check, ExternalLink, Film, Play, X } from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { detectMediaPlatform, extractYouTubeEmbedUrl } from '../storage';
import { AppLanguage, ConditionalTransfer } from '../types';
import { getVideoBlobUrl } from '../videoStore';

interface ConditionalTransfersPanelProps {
  currentUserId: string;
  currentUsername: string;
  transfers: ConditionalTransfer[];
  lang?: AppLanguage;
  onRequestClaim: (transfer: ConditionalTransfer) => void;
}

export function ConditionalTransfersPanel({
  currentUserId,
  currentUsername,
  transfers,
  lang = 'ar',
  onRequestClaim,
}: ConditionalTransfersPanelProps) {
  const isEn = lang === 'en';
  const [openPreviewId, setOpenPreviewId] = useState<string | null>(null);
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [watchedIds, setWatchedIds] = useState<Record<string, boolean>>({});

  const incoming = transfers.filter(
    (t) =>
      t.toUserId === currentUserId ||
      t.toUsername.toLowerCase() === currentUsername.toLowerCase()
  );
  const outgoing = transfers.filter((t) => t.fromUserId === currentUserId);

  const pendingIncoming = incoming.filter((t) => t.status === 'pending');

  useEffect(() => {
    if (!openPreviewId && pendingIncoming.length > 0) {
      setOpenPreviewId(pendingIncoming[0].id);
    }
  }, [pendingIncoming.length]);

  useEffect(() => {
    if (!openPreviewId) return;
    const item = incoming.find((t) => t.id === openPreviewId);
    if (!item || item.mediaSource !== 'storage' || !item.videoStorageId) return;
    if (blobUrls[item.videoStorageId]) return;

    let cancelled = false;
    getVideoBlobUrl(item.videoStorageId).then((url) => {
      if (!cancelled && url) {
        setBlobUrls((prev) => ({ ...prev, [item.videoStorageId!]: url }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [openPreviewId, incoming, blobUrls]);

  if (incoming.length === 0 && outgoing.length === 0) {
    return null;
  }

  const markWatched = (id: string) => {
    setWatchedIds((prev) => ({ ...prev, [id]: true }));
  };

  const renderPlayer = (item: ConditionalTransfer) => {
    if (item.mediaSource === 'storage') {
      const src = item.videoStorageId ? blobUrls[item.videoStorageId] : null;
      return (
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#0a0a0a] border border-zinc-200 dark:border-[#282828] space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              {isEn
                ? `Uploaded video: ${item.fileName || 'video file'}`
                : `فيديو مرفوع من التخزين: ${item.fileName || 'ملف فيديو'}`}
            </span>
            <button
              type="button"
              onClick={() => setOpenPreviewId(null)}
              className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
              aria-label={isEn ? 'Close Player' : 'إغلاق المشغل'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {src ? (
            <video
              src={src}
              controls
              playsInline
              onPlay={() => markWatched(item.id)}
              onEnded={() => markWatched(item.id)}
              className="w-full max-h-72 rounded-xl bg-black border border-zinc-300 dark:border-[#222222]"
            />
          ) : (
            <p className="text-xs text-zinc-500 py-6 text-center">
              {isEn
                ? 'Loading video from local storage...'
                : 'جارٍ تحميل الفيديو من التخزين المحلي...'}
            </p>
          )}
        </div>
      );
    }

    const url = item.mediaUrl || '';
    const platform = detectMediaPlatform(url);
    const ytEmbed = platform === 'youtube' ? extractYouTubeEmbedUrl(url) : null;

    return (
      <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#0a0a0a] border border-zinc-200 dark:border-[#282828] space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span>{isEn ? 'Condition Video Preview' : 'معاينة فيديو الشرط'}</span>
          <button
            type="button"
            onClick={() => setOpenPreviewId(null)}
            className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
            aria-label={isEn ? 'Close Player' : 'إغلاق المشغل'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {platform === 'mp4' ? (
          <video
            src={url}
            controls
            playsInline
            onPlay={() => markWatched(item.id)}
            onEnded={() => markWatched(item.id)}
            className="w-full max-h-72 rounded-xl bg-black border border-zinc-300 dark:border-[#222222]"
          />
        ) : platform === 'youtube' && ytEmbed ? (
          <div className="space-y-2">
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-zinc-300 dark:border-[#222222]">
              <iframe
                src={ytEmbed}
                title={isEn ? `Video from ${item.fromUsername}` : `فيديو من ${item.fromUsername}`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                onLoad={() => markWatched(item.id)}
              />
            </div>
            <div className="flex justify-end">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => markWatched(item.id)}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              >
                <span>{isEn ? 'Open on YouTube' : 'فتح على YouTube'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {platform === 'tiktok'
                  ? isEn
                    ? 'TikTok Video Link'
                    : 'رابط فيديو TikTok'
                  : platform === 'x'
                  ? isEn
                    ? 'X (Twitter) Video Link'
                    : 'رابط فيديو X (Twitter)'
                  : isEn
                  ? 'External Video Link'
                  : 'رابط فيديو خارجي'}
              </p>
              <p dir="ltr" className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 truncate text-left">
                {url}
              </p>
            </div>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => markWatched(item.id)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isEn ? 'Watch Video' : 'مشاهدة الفيديو'}</span>
            </a>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#2a2a2a] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white flex items-center gap-2">
            <Film className="w-5 h-5" />
            <span>
              {isEn ? 'Video-Conditional Transfers' : 'التحويلات المشروطة بالفيديو'}
            </span>
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn
              ? 'U coins unlocked after watching the attached video first'
              : 'عملات U مرسلة بشرط مشاهدة الفيديو المرفق أولاً'}
          </p>
        </div>

        {pendingIncoming.length > 0 && (
          <span className="text-xs font-bold text-zinc-950 dark:text-white font-mono-num">
            {isEn
              ? `${pendingIncoming.length} waiting to be watched`
              : `${pendingIncoming.length} تحويل بانتظار المشاهدة`}
          </span>
        )}
      </div>

      {incoming.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            {isEn ? 'Incoming to you:' : 'واردة إليك:'}
          </p>
          <div className="space-y-3">
            {incoming.map((item) => {
              const isOpen = openPreviewId === item.id;
              const isClaimed = item.status === 'claimed';
              const isWatched = watchedIds[item.id];
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <span>
                          {isEn ? 'From ' : 'من '}
                          <strong className="text-zinc-950 dark:text-white">{item.fromName}</strong> (@
                          {item.fromUsername})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num text-emerald-600 dark:text-emerald-400 font-bold">
                          +{item.amount} U
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {item.mediaSource === 'storage'
                            ? isEn
                              ? 'Uploaded video'
                              : 'فيديو من التخزين'
                            : isEn
                            ? 'Video link'
                            : 'فيديو من رابط'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-zinc-950 dark:text-white">
                        {item.note ||
                          (isEn
                            ? 'Watch the attached video to claim U coins'
                            : 'شاهد الفيديو المرفق لاستلام عملة U')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setOpenPreviewId(isOpen ? null : item.id)}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-[#1b1b1b] border border-zinc-300 dark:border-[#2f2f2f] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-semibold text-zinc-950 dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>
                          {isOpen
                            ? isEn
                              ? 'Hide Video'
                              : 'إخفاء الفيديو'
                            : isEn
                            ? 'Play Video'
                            : 'تشغيل الفيديو'}
                        </span>
                      </button>

                      {isClaimed ? (
                        <span className="min-h-[42px] px-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          <Check className="w-4 h-4" />
                          <span>
                            {isEn ? `Claimed (+${item.amount} U)` : `تم الاستلام (+${item.amount} U)`}
                          </span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!isWatched && !isOpen) {
                              setOpenPreviewId(item.id);
                              return;
                            }
                            onRequestClaim(item);
                          }}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
                        >
                          {isWatched || isOpen
                            ? isEn
                              ? `Confirm Watched (+${item.amount} U)`
                              : `إتمام المشاهدة (+${item.amount} U)`
                            : isEn
                            ? 'Watch Video First'
                            : 'شاهد الفيديو أولاً'}
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && renderPlayer(item)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {outgoing.length > 0 && (
        <div className="pt-2 border-t border-zinc-200 dark:border-[#222222] space-y-2.5">
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Conditional transfers you sent:' : 'تحويلات مشروطة أرسلتها:'}
          </p>
          <div className="divide-y divide-zinc-200 dark:divide-[#1e1e1e] border border-zinc-200 dark:border-[#222222] rounded-xl bg-white dark:bg-[#121212] overflow-hidden">
            {outgoing.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="font-bold text-zinc-950 dark:text-white truncate">
                    {isEn ? 'To ' : 'إلى '}
                    {item.toName} (@{item.toUsername}) ·{' '}
                    <span className="font-mono-num">{item.amount} U</span>
                  </p>
                  <p className="text-zinc-500 font-mono-num">
                    {formatTimestampLocalized(item.createdAt, lang)} ·{' '}
                    {item.mediaSource === 'storage'
                      ? isEn
                        ? 'Uploaded video'
                        : 'فيديو من التخزين'
                      : isEn
                      ? 'Video link'
                      : 'فيديو من رابط'}
                  </p>
                </div>
                <span
                  className={`font-bold whitespace-nowrap ${
                    item.status === 'claimed'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {item.status === 'claimed'
                    ? isEn
                      ? 'Watched & Claimed'
                      : 'تمت المشاهدة والاستلام'
                    : isEn
                    ? 'Pending Watch'
                    : 'بانتظار المشاهدة'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
