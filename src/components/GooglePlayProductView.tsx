import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { buildShareProductUrl } from '../shareLinks';
import { formatU } from '../storage';
import {
  AppLanguage,
  DigitalProductCategory,
  DigitalProductRecord,
  DigitalProductSecret,
} from '../types';
import { ShareLinkButton } from './ShareLinkButton';
import { UserAvatar } from './UserAvatar';
import { getDigitalCategoryMeta } from './DigitalProductsPanel';

interface GooglePlayProductViewProps {
  product: DigitalProductRecord;
  lang: AppLanguage;
  uollarBalance: number;
  isAdmin: boolean;
  isSeller: boolean;
  isPurchased: boolean;
  canModerate: boolean;
  storeName: string;
  storeHandle: string;
  storeAvatar?: string;
  storeBio?: string;
  secret?: DigitalProductSecret | null;
  loadingSecret?: boolean;
  secretError?: boolean;
  onClose: () => void;
  onBuyClick: (product: DigitalProductRecord) => void;
  onOpenDownload: (productId: string) => void;
  onManageProduct: () => void;
  onDeleteProduct?: (product: DigitalProductRecord) => void;
  onVisitStore?: (sellerUid: string) => void;
  onNotify?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}

function getAboutHeading(category: DigitalProductCategory, isEn: boolean): string {
  if (isEn) {
    switch (category) {
      case 'software':
        return 'About this app';
      case 'sticker':
        return 'About these stickers';
      case 'ebook':
        return 'About this book';
      case 'booklet':
        return 'About this booklet';
      case 'course':
        return 'About this course';
      case 'template':
        return 'About this template';
      case 'media':
        return 'About this media pack';
      case 'resource':
        return 'About this resource';
      default:
        return 'About this product';
    }
  }
  switch (category) {
    case 'software':
      return 'لمحة عن هذا التطبيق';
    case 'sticker':
      return 'لمحة عن هذه الملصقات';
    case 'ebook':
      return 'لمحة عن هذا الكتاب';
    case 'booklet':
      return 'لمحة عن هذه الملزمة';
    case 'course':
      return 'لمحة عن هذا الكورس';
    case 'template':
      return 'لمحة عن هذا القالب';
    case 'media':
      return 'لمحة عن هذه الحزمة';
    case 'resource':
      return 'لمحة عن هذا المورد';
    default:
      return 'لمحة عن هذا المنتج';
  }
}

function getCategoryAccent(category: DigitalProductCategory): {
  iconBg: string;
  cardGrad: string;
  cardGradAlt: string;
} {
  switch (category) {
    case 'sticker':
      return {
        iconBg: 'bg-lime-400 text-zinc-950',
        cardGrad: 'from-lime-500/90 via-emerald-600/90 to-zinc-900',
        cardGradAlt: 'from-emerald-600 via-teal-700 to-zinc-950',
      };
    case 'ebook':
      return {
        iconBg: 'bg-sky-500 text-white',
        cardGrad: 'from-sky-600 via-blue-700 to-zinc-950',
        cardGradAlt: 'from-indigo-600 via-blue-800 to-zinc-950',
      };
    case 'booklet':
      return {
        iconBg: 'bg-amber-400 text-zinc-950',
        cardGrad: 'from-amber-500 via-orange-600 to-zinc-950',
        cardGradAlt: 'from-orange-600 via-amber-700 to-zinc-950',
      };
    case 'course':
      return {
        iconBg: 'bg-violet-600 text-white',
        cardGrad: 'from-violet-600 via-purple-700 to-zinc-950',
        cardGradAlt: 'from-purple-700 via-indigo-800 to-zinc-950',
      };
    case 'template':
      return {
        iconBg: 'bg-rose-500 text-white',
        cardGrad: 'from-rose-500 via-pink-700 to-zinc-950',
        cardGradAlt: 'from-fuchsia-600 via-rose-700 to-zinc-950',
      };
    case 'software':
      return {
        iconBg: 'bg-blue-600 text-white',
        cardGrad: 'from-blue-600 via-cyan-700 to-zinc-950',
        cardGradAlt: 'from-cyan-600 via-blue-800 to-zinc-950',
      };
    default:
      return {
        iconBg: 'bg-emerald-500 text-white',
        cardGrad: 'from-emerald-600 via-zinc-800 to-zinc-950',
        cardGradAlt: 'from-blue-700 via-zinc-800 to-zinc-950',
      };
  }
}

export function GooglePlayProductView({
  product,
  lang,
  uollarBalance,
  isAdmin,
  isSeller,
  isPurchased,
  canModerate,
  storeName,
  storeHandle,
  storeAvatar,
  storeBio,
  secret,
  loadingSecret,
  secretError,
  onClose,
  onBuyClick,
  onOpenDownload,
  onManageProduct,
  onDeleteProduct,
  onVisitStore,
  onNotify,
}: GooglePlayProductViewProps) {
  const isEn = lang === 'en';
  const meta = getDigitalCategoryMeta(product.category);
  const CatIcon = meta.icon;
  const accent = getCategoryAccent(product.category);
  const BackIcon = isEn ? ArrowLeft : ArrowRight;
  const DetailArrowIcon = isEn ? ArrowRight : ArrowLeft;
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [copiedNote, setCopiedNote] = useState(false);

  const canAfford = isAdmin || uollarBalance >= product.priceUollar;
  const descLines = product.description
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const shortHighlight =
    descLines[0]?.slice(0, 95) ||
    (isEn ? 'Instant digital delivery in your wallet.' : 'تسليم رقمي فوري داخل المحفظة.');

  const handleCopyText = (text: string) => {
    void navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedNote(true);
        onNotify?.(isEn ? 'Copied to clipboard' : 'تم النسخ', 'positive');
        window.setTimeout(() => setCopiedNote(false), 1800);
      })
      .catch(() => {});
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 overflow-hidden"
    >
      <div className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-2xl bg-white dark:bg-[#0f0f10] text-zinc-950 dark:text-white sm:rounded-3xl border-0 sm:border sm:border-zinc-200 dark:sm:border-[#262626] flex flex-col overflow-hidden shadow-2xl">
        {/* Google Play Top App Bar */}
        <header className="sticky top-0 z-10 px-3 sm:px-5 py-3 bg-white/95 dark:bg-[#0f0f10]/95 backdrop-blur-md border-b border-zinc-100 dark:border-[#1f1f1f] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            data-keep-shape="true"
            onClick={onClose}
            aria-label={isEn ? 'Back' : 'رجوع'}
            className="w-10 h-10 rounded-full hover:bg-zinc-100 dark:hover:bg-[#1e1e1e] flex items-center justify-center text-zinc-800 dark:text-zinc-200 cursor-pointer transition-colors"
          >
            <BackIcon className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1.5">
            <ShareLinkButton
              url={buildShareProductUrl(product.id)}
              isEn={isEn}
              iconOnly
              label={isEn ? 'Share product' : 'مشاركة المنتج'}
              onCopied={onNotify}
            />
            {canModerate && onDeleteProduct && (
              <button
                type="button"
                data-keep-shape="true"
                onClick={() => onDeleteProduct(product)}
                aria-label={isEn ? 'Delete product' : 'حذف المنتج'}
                className="w-10 h-10 rounded-full hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              data-keep-shape="true"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'إغلاق'}
              className="w-10 h-10 rounded-full hover:bg-zinc-100 dark:hover:bg-[#1e1e1e] flex items-center justify-center text-zinc-700 dark:text-zinc-300 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Storefront Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-8 pt-5 space-y-6">
          {/* Play Store Hero Header */}
          <div className="flex items-start gap-4 sm:gap-5">
            <div
              className={`w-[76px] h-[76px] sm:w-[92px] sm:h-[92px] rounded-[20px] sm:rounded-[22px] overflow-hidden shrink-0 shadow-md border border-zinc-200/70 dark:border-white/10 flex items-center justify-center ${
                product.coverImage ? 'bg-zinc-100 dark:bg-[#1a1a1a]' : accent.iconBg
              }`}
            >
              {product.coverImage ? (
                <button
                  type="button"
                  onClick={() => setLightboxImage(product.coverImage!)}
                  className="w-full h-full cursor-zoom-in block"
                  aria-label={isEn ? 'Zoom cover image' : 'تكبير صورة المنتج'}
                >
                  <img
                    src={product.coverImage}
                    alt={product.title}
                    className="w-full h-full object-cover"
                  />
                </button>
              ) : (
                <CatIcon className="w-9 h-9 sm:w-11 sm:h-11" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
              <h2 className="text-[20px] sm:text-2xl font-extrabold text-zinc-950 dark:text-white leading-snug break-words">
                {product.title}
              </h2>

              {/* Prominent Google Play Blue Store / Developer Name */}
              <button
                type="button"
                data-keep-shape="true"
                onClick={() => {
                  if (onVisitStore) {
                    onClose();
                    onVisitStore(product.sellerUid);
                  }
                }}
                className={`text-sm sm:text-[15px] font-bold text-[#0b57d0] dark:text-[#8ab4f8] inline-flex items-center gap-1.5 text-start transition-opacity ${
                  onVisitStore ? 'hover:underline cursor-pointer' : 'cursor-default'
                }`}
              >
                <span className="truncate">{storeName}</span>
                <span className="text-[11px] font-semibold opacity-85 shrink-0">®</span>
              </button>

              {!product.active && (
                <p className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
                  {isEn ? 'Currently paused by seller' : 'موقوف مؤقتاً من صاحب المتجر'}
                </p>
              )}
            </div>
          </div>

          {/* 3-Column Play Store Metrics Strip */}
          <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-zinc-200 dark:divide-[#262626] py-1">
            {/* Column 1: Price */}
            <div className="px-2 text-center space-y-1 flex flex-col items-center justify-center">
              <span
                dir="ltr"
                className="font-mono-num text-sm sm:text-base font-extrabold text-zinc-950 dark:text-white"
              >
                {formatU(product.priceUollar)} U$
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                {isEn ? 'Price (uollar)' : 'السعر (uollar)'}
              </span>
            </div>

            {/* Column 2: Category Badge (like [3+] Play Store box) */}
            <div className="px-2 text-center space-y-1 flex flex-col items-center justify-center">
              <span className="w-7 h-7 rounded-md border-[1.5px] border-zinc-800 dark:border-zinc-200 inline-flex items-center justify-center text-zinc-950 dark:text-white">
                <CatIcon className="w-4 h-4" />
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium line-clamp-1">
                {isEn ? meta.en : meta.ar}
              </span>
            </div>

            {/* Column 3: Sales / Downloads */}
            <div className="px-2 text-center space-y-1 flex flex-col items-center justify-center">
              <span className="inline-flex items-center gap-1 text-sm sm:text-base font-extrabold text-zinc-950 dark:text-white font-mono-num">
                <Download className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                <span>{product.salesCount}</span>
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                {isEn
                  ? product.salesCount === 1
                    ? 'Sale'
                    : 'Sales'
                  : product.salesCount === 1
                    ? 'مبيعة'
                    : 'مبيعات'}
              </span>
            </div>
          </div>

          {/* Primary Google Play Blue Pill Action Button */}
          <div className="space-y-2.5">
            {isSeller ? (
              <button
                type="button"
                data-keep-shape="true"
                onClick={() => {
                  onClose();
                  onManageProduct();
                }}
                className="w-full min-h-[46px] px-6 rounded-full bg-[#0b57d0] hover:bg-[#0842a0] dark:bg-[#a8c7fa] dark:hover:bg-[#8ab4f8] text-white dark:text-[#062e6f] text-sm sm:text-[15px] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Store className="w-4 h-4" />
                <span>{isEn ? 'Manage Your Product' : 'إدارة منتجك'}</span>
              </button>
            ) : isPurchased ? (
              <button
                type="button"
                data-keep-shape="true"
                onClick={() => onOpenDownload(product.id)}
                className="w-full min-h-[46px] px-6 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm sm:text-[15px] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                <span>{isEn ? 'Open Download' : 'فتح التحميل'}</span>
              </button>
            ) : (
              <button
                type="button"
                data-keep-shape="true"
                disabled={!product.active}
                onClick={() => onBuyClick(product)}
                className="w-full min-h-[46px] px-6 rounded-full bg-[#0b57d0] hover:bg-[#0842a0] dark:bg-[#a8c7fa] dark:hover:bg-[#8ab4f8] disabled:opacity-45 disabled:cursor-not-allowed text-white dark:text-[#062e6f] text-sm sm:text-[15px] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {isEn
                    ? `Buy · ${formatU(product.priceUollar)} uollar`
                    : `شراء — ${formatU(product.priceUollar)} uollar`}
                </span>
              </button>
            )}

            {!isSeller && !isPurchased && !canAfford && (
              <p className="text-[11px] text-center text-amber-700 dark:text-amber-400 font-semibold">
                {isEn
                  ? `Your balance: ${formatU(uollarBalance)} uollar (needs ${formatU(
                      product.priceUollar - uollarBalance
                    )} more)`
                  : `رصيدك الحالي: ${formatU(uollarBalance)} uollar (تحتاج ${formatU(
                      product.priceUollar - uollarBalance
                    )} إضافية)`}
              </p>
            )}

            {product.previewUrl && (
              <a
                href={product.previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-keep-shape="true"
                className="w-full min-h-[40px] px-5 rounded-full border border-zinc-300 dark:border-[#343434] hover:bg-zinc-50 dark:hover:bg-[#1a1a1a] text-xs sm:text-sm font-bold text-[#0b57d0] dark:text-[#8ab4f8] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{isEn ? 'Live Preview' : 'معاينة قبل الشراء'}</span>
              </a>
            )}
          </div>

          {/* Unlocked Secret Content (for owners & sellers) */}
          {(isPurchased || isSeller) && (
            <section className="rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.06] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isEn ? 'Unlocked Content' : 'المحتوى متاح للتحميل'}
                  </span>
                </p>
                {!secret && !loadingSecret && (
                  <button
                    type="button"
                    onClick={() => onOpenDownload(product.id)}
                    className="text-xs font-bold text-emerald-700 dark:text-emerald-300 underline cursor-pointer"
                  >
                    {isEn ? 'Reveal link' : 'عرض الرابط'}
                  </button>
                )}
              </div>

              {loadingSecret && (
                <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isEn ? 'Loading download link...' : 'جاري تحميل رابط الوصول...'}</span>
                </div>
              )}

              {secretError && !loadingSecret && (
                <p className="text-xs text-red-600 dark:text-red-400 font-semibold">
                  {isEn
                    ? 'Could not load the download link right now. Please try again.'
                    : 'تعذر تحميل رابط المنتج حالياً. حاول مرة أخرى.'}
                </p>
              )}

              {secret && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={secret.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-keep-shape="true"
                      className="flex-1 min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{isEn ? 'Open / Download File' : 'فتح / تحميل المنتج'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyText(secret.downloadUrl)}
                      className="min-h-[42px] px-3 rounded-xl border border-zinc-300 dark:border-[#333333] bg-white dark:bg-[#161616] text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedNote ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isEn ? 'Copy' : 'نسخ'}</span>
                    </button>
                  </div>

                  {secret.accessNote && (
                    <div className="rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] p-3 space-y-1">
                      <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 inline-flex items-center gap-1">
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Seller Note' : 'ملاحظات الوصول'}</span>
                      </p>
                      <p className="text-xs text-zinc-800 dark:text-zinc-200 whitespace-pre-line leading-relaxed">
                        {secret.accessNote}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Horizontal Showcase Cards (Play Store Screenshots Carousel Style) */}
          <div className="-mx-4 sm:-mx-6 px-4 sm:px-6 overflow-x-auto pb-1 snap-x snap-mandatory flex gap-3">
            {/* Showcase Card 1: Cover Image or Main Title Card */}
            {product.coverImage ? (
              <button
                type="button"
                onClick={() => setLightboxImage(product.coverImage!)}
                className="snap-start shrink-0 w-[180px] sm:w-[205px] h-[255px] sm:h-[280px] rounded-2xl overflow-hidden relative border border-zinc-200 dark:border-[#2a2a2a] shadow-sm cursor-zoom-in text-start group"
              >
                <img
                  src={product.coverImage}
                  alt={product.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-x-0 top-0 p-3.5 bg-gradient-to-b from-black/75 via-black/35 to-transparent">
                  <p className="text-white text-sm font-extrabold line-clamp-2 drop-shadow">
                    {isEn ? meta.en : meta.ar}
                  </p>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-center justify-between gap-2">
                  <span className="text-white/95 text-[11px] font-bold truncate">
                    {storeName}
                  </span>
                </div>
              </button>
            ) : (
              <div
                className={`snap-start shrink-0 w-[180px] sm:w-[205px] h-[255px] sm:h-[280px] rounded-2xl p-4 relative overflow-hidden bg-gradient-to-br ${accent.cardGrad} text-white flex flex-col justify-between shadow-sm`}
              >
                <span className="text-xs font-extrabold uppercase tracking-wider text-white/90">
                  {isEn ? meta.en : meta.ar}
                </span>
                <div className="flex flex-col items-center text-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center">
                    <CatIcon className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-extrabold line-clamp-2 leading-snug">
                    {product.title}
                  </p>
                </div>
                <span className="text-[11px] font-bold text-white/85 truncate text-center">
                  {storeName}
                </span>
              </div>
            )}

            {/* Showcase Card 2: What this product is about */}
            <div
              className={`snap-start shrink-0 w-[180px] sm:w-[205px] h-[255px] sm:h-[280px] rounded-2xl p-4 relative overflow-hidden bg-gradient-to-br ${accent.cardGradAlt} text-white flex flex-col justify-between shadow-sm`}
            >
              <div className="space-y-1">
                <p className="text-lg font-extrabold leading-tight">
                  {isEn ? 'Overview' : 'عبارة عن إيه؟'}
                </p>
                <span className="inline-block w-8 h-0.5 bg-white/70 rounded-full" />
              </div>

              <p className="text-xs sm:text-[13px] text-white/95 leading-relaxed line-clamp-6">
                {shortHighlight}
              </p>

              <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/85">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isEn ? meta.en : meta.ar}</span>
              </div>
            </div>

            {/* Showcase Card 3: Instant Delivery & Protection */}
            <div className="snap-start shrink-0 w-[180px] sm:w-[205px] h-[255px] sm:h-[280px] rounded-2xl p-4 relative overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-800 to-black text-white flex flex-col justify-between border border-white/10 shadow-sm">
              <div className="space-y-1">
                <p className="text-lg font-extrabold leading-tight">
                  {isEn ? 'Instant Access' : 'تسليم فوري'}
                </p>
                <span className="inline-block w-8 h-0.5 bg-emerald-400 rounded-full" />
              </div>

              <div className="space-y-2.5 text-xs text-zinc-200 leading-relaxed">
                <div className="flex items-start gap-2">
                  <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {isEn
                      ? 'Download link unlocks right after purchase.'
                      : 'رابط التحميل يتفعل فوراً بعد الشراء.'}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#8ab4f8] shrink-0 mt-0.5" />
                  <span>
                    {isEn
                      ? `Sold via ${storeName} using uollar.`
                      : `مباع عبر ${storeName} بعملة uollar.`}
                  </span>
                </div>
              </div>

              <span className="font-mono-num text-xs font-extrabold text-emerald-300">
                {formatU(product.priceUollar)} uollar
              </span>
            </div>
          </div>

          {/* About This Product / App / Stickers Section */}
          <section className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg sm:text-xl font-extrabold text-zinc-950 dark:text-white">
                {getAboutHeading(product.category, isEn)}
              </h3>
              <span className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-[#1a1a1a] flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0">
                <DetailArrowIcon className="w-4 h-4" />
              </span>
            </div>

            <p className="text-sm sm:text-[15px] text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>

            {/* Metadata Tags */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="px-3 py-1 rounded-lg border border-zinc-200 dark:border-[#2a2a2a] text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5">
                <CatIcon className="w-3.5 h-3.5" />
                <span>{isEn ? meta.en : meta.ar}</span>
              </span>
              <span className="px-3 py-1 rounded-lg border border-zinc-200 dark:border-[#2a2a2a] text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Digital Product' : 'منتج رقمي'}
              </span>
              <span className="px-3 py-1 rounded-lg border border-zinc-200 dark:border-[#2a2a2a] text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {formatTimestampLocalized(product.createdAt, lang)}
              </span>
            </div>
          </section>

          {/* Store / Developer Info Card */}
          <section className="pt-3 border-t border-zinc-200 dark:border-[#222222] space-y-3">
            <h4 className="text-sm font-extrabold text-zinc-950 dark:text-white">
              {isEn ? 'Store & Developer' : 'معلومات المتجر والمطوّر'}
            </h4>

            <div className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 dark:bg-[#151516] border border-zinc-200 dark:border-[#262626] p-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar
                  name={storeName}
                  avatar={storeAvatar || product.sellerAvatar}
                  size="md"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm sm:text-base font-extrabold text-[#0b57d0] dark:text-[#8ab4f8] truncate">
                    {storeName}
                  </p>
                  <p
                    dir="ltr"
                    className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 truncate text-start"
                  >
                    @{storeHandle}
                  </p>
                  {storeBio && (
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 line-clamp-1">
                      {storeBio}
                    </p>
                  )}
                </div>
              </div>

              {onVisitStore && (
                <button
                  type="button"
                  data-keep-shape="true"
                  onClick={() => {
                    onClose();
                    onVisitStore(product.sellerUid);
                  }}
                  className="min-h-[38px] px-3.5 rounded-full bg-white dark:bg-[#1f1f22] border border-zinc-300 dark:border-[#343434] hover:border-[#0b57d0] dark:hover:border-[#8ab4f8] text-xs font-bold text-[#0b57d0] dark:text-[#8ab4f8] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {isEn ? 'Visit Store' : 'زيارة المتجر'}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Simple Full-Screen Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label={isEn ? 'Close image' : 'إغلاق الصورة'}
            className="absolute top-4 end-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt={product.title}
            className="max-w-full max-h-[88vh] rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
