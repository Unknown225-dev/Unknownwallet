import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Film,
  GraduationCap,
  ImagePlus,
  KeyRound,
  LayoutTemplate,
  Loader2,
  Lock,
  NotebookPen,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Sticker,
  Store,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { formatU, roundU } from '../storage';
import {
  AppLanguage,
  DigitalOrderRecord,
  DigitalProductCategory,
  DigitalProductRecord,
  DigitalProductSecret,
} from '../types';
import { buildShareProductUrl } from '../shareLinks';
import { GooglePlayProductView } from './GooglePlayProductView';
import { ShareLinkButton } from './ShareLinkButton';
import { UserAvatar } from './UserAvatar';

export const DIGITAL_PRODUCT_MIN_UOLLAR = 1;
export const DIGITAL_PRODUCT_MAX_UOLLAR = 500;
const MAX_COVER_IMAGE_CHARS = 47500;

export const DIGITAL_PRODUCT_CATEGORIES: {
  id: DigitalProductCategory;
  ar: string;
  en: string;
  icon: typeof BookOpen;
}[] = [
  { id: 'ebook', ar: 'كتب', en: 'Books', icon: BookOpen },
  { id: 'booklet', ar: 'ملازم وملخصات', en: 'Booklets & Notes', icon: NotebookPen },
  { id: 'sticker', ar: 'ملصقات واتس', en: 'WhatsApp Stickers', icon: Sticker },
  { id: 'course', ar: 'كورسات وشروحات', en: 'Courses', icon: GraduationCap },
  { id: 'template', ar: 'قوالب وتصاميم', en: 'Templates', icon: LayoutTemplate },
  { id: 'software', ar: 'أدوات وأكواد', en: 'Tools & Code', icon: Code2 },
  { id: 'media', ar: 'ملفات ومونتاج', en: 'Media Packs', icon: Film },
  { id: 'resource', ar: 'موارد وقوائم', en: 'Resources', icon: Sparkles },
  { id: 'other', ar: 'أخرى', en: 'Other', icon: Package },
];

export function getDigitalCategoryMeta(cat: DigitalProductCategory) {
  return (
    DIGITAL_PRODUCT_CATEGORIES.find((c) => c.id === cat) ??
    DIGITAL_PRODUCT_CATEGORIES[DIGITAL_PRODUCT_CATEGORIES.length - 1]
  );
}

const getCategoryMeta = getDigitalCategoryMeta;

function isValidSafeHttpsUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return true;
  return /^https:\/\/.{3,392}$/.test(raw.trim());
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('read_error'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image_load_error'));
    img.src = src;
  });
}

async function compressCoverToDataUrl(file: File): Promise<string> {
  const raw = await readFileAsDataUrl(file);
  const img = await loadImage(raw);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  const widths = [720, 600, 480, 380, 300];
  const qualities = [0.76, 0.64, 0.52, 0.42];
  const aspect = img.height > 0 ? img.width / img.height : 16 / 9;

  for (const maxW of widths) {
    const targetW = Math.min(maxW, Math.max(240, img.width || maxW));
    const targetH = Math.max(135, Math.round(targetW / Math.max(1.1, Math.min(2.2, aspect))));
    canvas.width = targetW;
    canvas.height = targetH;

    // Cover-crop center
    const srcAspect = img.width / Math.max(1, img.height);
    const dstAspect = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;
    if (srcAspect > dstAspect) {
      sw = img.height * dstAspect;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / dstAspect;
      sy = (img.height - sh) / 2;
    }

    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

    for (const q of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= MAX_COVER_IMAGE_CHARS) {
        return dataUrl;
      }
    }
  }
  throw new Error('image_too_large');
}

export interface CreateDigitalProductInput {
  title: string;
  category: DigitalProductCategory;
  description: string;
  priceUollar: number;
  coverImage?: string;
  previewUrl?: string;
  downloadUrl: string;
  accessNote?: string;
}

interface DigitalProductsPanelProps {
  currentMemberUid: string;
  uollarBalance: number;
  isAdmin: boolean;
  canModerate: boolean;
  lang: AppLanguage;
  products: DigitalProductRecord[];
  orders: DigitalOrderRecord[];
  onOpenConvertUollar?: () => void;
  onCreateProduct: (
    input: CreateDigitalProductInput
  ) => Promise<string | null> | string | null;
  onToggleProductActive: (
    product: DigitalProductRecord,
    active: boolean
  ) => Promise<string | null> | string | null;
  onDeleteProduct: (
    product: DigitalProductRecord
  ) => Promise<string | null> | string | null;
  onPurchaseProduct: (
    product: DigitalProductRecord
  ) => Promise<string | null> | string | null;
  onFetchSecret: (productId: string) => Promise<DigitalProductSecret | null>;
  initialCategory?: DigitalProductCategory | 'all';
  categoryNonce?: number;
  openCreateNonce?: number;
  defaultCreateCategory?: DigitalProductCategory;
  focusProductId?: string | null;
  focusNonce?: number;
  sellerStoreName?: string;
  memberStoresByUid?: Record<
    string,
    { storeName?: string; storeHandle?: string; avatar?: string; storeBio?: string }
  >;
  onOpenStoreSettings?: () => void;
  onOpenSellerStore?: (sellerUid: string) => void;
  onNotify?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}

type DigitalSubTab = 'browse' | 'purchases' | 'sell';
type SortMode = 'newest' | 'popular' | 'price_asc' | 'price_desc';

export function DigitalProductsPanel({
  currentMemberUid,
  uollarBalance,
  isAdmin,
  canModerate,
  lang,
  products,
  orders,
  onOpenConvertUollar,
  onCreateProduct,
  onToggleProductActive,
  onDeleteProduct,
  onPurchaseProduct,
  onFetchSecret,
  initialCategory,
  categoryNonce,
  openCreateNonce,
  defaultCreateCategory,
  focusProductId,
  focusNonce,
  sellerStoreName,
  memberStoresByUid,
  onOpenStoreSettings,
  onOpenSellerStore,
  onNotify,
}: DigitalProductsPanelProps) {
  const isEn = lang === 'en';
  const resolveStoreLabel = (
    sellerUid: string,
    fallbackName: string,
    explicitStoreName?: string
  ) =>
    explicitStoreName?.trim() ||
    memberStoresByUid?.[sellerUid]?.storeName?.trim() ||
    fallbackName;
  const resolveStoreHandle = (sellerUid: string, fallbackUsername: string) =>
    memberStoresByUid?.[sellerUid]?.storeHandle?.trim() || fallbackUsername;
  const [subTab, setSubTab] = useState<DigitalSubTab>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<DigitalProductCategory | 'all'>(
    initialCategory ?? 'all'
  );
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [detailProduct, setDetailProduct] = useState<DigitalProductRecord | null>(null);
  const [buyingProduct, setBuyingProduct] = useState<DigitalProductRecord | null>(null);
  const [buyBusy, setBuyBusy] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<DigitalProductRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Secret download cache (lazy fetched only for buyers / sellers)
  const [unlockedSecrets, setUnlockedSecrets] = useState<
    Record<string, DigitalProductSecret>
  >({});
  const [loadingSecretId, setLoadingSecretId] = useState<string | null>(null);
  const [secretErrorId, setSecretErrorId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Create form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DigitalProductCategory>(
    defaultCreateCategory ?? (initialCategory && initialCategory !== 'all' ? initialCategory : 'ebook')
  );
  const [description, setDescription] = useState('');
  const [priceInput, setPriceInput] = useState('15');
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [coverBusy, setCoverBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [accessNote, setAccessNote] = useState('');
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialCategory !== undefined) {
      setCategoryFilter(initialCategory);
      setSubTab('browse');
    }
  }, [initialCategory, categoryNonce]);

  useEffect(() => {
    if (openCreateNonce && openCreateNonce > 0) {
      if (defaultCreateCategory) {
        setCategory(defaultCreateCategory);
      } else if (initialCategory && initialCategory !== 'all') {
        setCategory(initialCategory);
      }
      setShowCreateModal(true);
    }
  }, [openCreateNonce, defaultCreateCategory, initialCategory]);

  const purchasedOrders = useMemo(
    () => orders.filter((o) => o.buyerUid === currentMemberUid),
    [orders, currentMemberUid]
  );
  const purchasedProductIds = useMemo(
    () => new Set(purchasedOrders.map((o) => o.productId)),
    [purchasedOrders]
  );
  const lastFocusNonceRef = useRef<number>(0);

  useEffect(() => {
    if (!focusProductId || !focusNonce) return;
    if (lastFocusNonceRef.current === focusNonce) return;
    const match = products.find((p) => p.id === focusProductId);
    if (!match) return;
    lastFocusNonceRef.current = focusNonce;
    if (match.sellerUid === currentMemberUid) {
      setSubTab('browse');
      setDetailProduct(match);
    } else if (purchasedProductIds.has(match.id)) {
      setSubTab('browse');
      setDetailProduct(match);
      if (!unlockedSecrets[match.id]) {
        setLoadingSecretId(match.id);
        setSecretErrorId(null);
        void onFetchSecret(match.id)
          .then((sec) => {
            if (sec) {
              setUnlockedSecrets((prev) => ({ ...prev, [match.id]: sec }));
            } else {
              setSecretErrorId(match.id);
            }
          })
          .catch(() => setSecretErrorId(match.id))
          .finally(() => setLoadingSecretId(null));
      }
    } else {
      setCategoryFilter('all');
      setSubTab('browse');
      setDetailProduct(match);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusProductId, focusNonce, products, purchasedProductIds, currentMemberUid]);
  const myProducts = useMemo(
    () => products.filter((p) => p.sellerUid === currentMemberUid),
    [products, currentMemberUid]
  );
  const mySales = useMemo(
    () => orders.filter((o) => o.sellerUid === currentMemberUid),
    [orders, currentMemberUid]
  );
  const totalEarnedUollar = useMemo(
    () => roundU(mySales.reduce((acc, s) => acc + s.priceUollar, 0)),
    [mySales]
  );
  const totalSalesCount = useMemo(
    () => myProducts.reduce((acc, p) => acc + p.salesCount, 0),
    [myProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.active && p.sellerUid !== currentMemberUid && !canModerate) {
        return false;
      }
      if (categoryFilter !== 'all' && p.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const storeLabel = resolveStoreLabel(p.sellerUid, p.sellerName, p.storeName);
      const storeHandle = resolveStoreHandle(p.sellerUid, p.sellerUsername);
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        storeLabel.toLowerCase().includes(q) ||
        storeHandle.toLowerCase().includes(q) ||
        p.sellerUsername.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'popular') {
      return [...list].sort((a, b) => b.salesCount - a.salesCount);
    }
    if (sortMode === 'price_asc') {
      return [...list].sort((a, b) => a.priceUollar - b.priceUollar);
    }
    if (sortMode === 'price_desc') {
      return [...list].sort((a, b) => b.priceUollar - a.priceUollar);
    }
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [products, categoryFilter, searchQuery, sortMode, currentMemberUid, canModerate]);

  const handleCopy = (key: string, value: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(value).catch(() => undefined);
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleUnlockSecret = async (productId: string) => {
    if (loadingSecretId === productId) return;
    setLoadingSecretId(productId);
    setSecretErrorId(null);
    try {
      const secret = await onFetchSecret(productId);
      if (!secret) {
        setSecretErrorId(productId);
        return;
      }
      setUnlockedSecrets((prev) => ({ ...prev, [productId]: secret }));
    } catch {
      setSecretErrorId(productId);
    } finally {
      setLoadingSecretId(null);
    }
  };

  const handlePickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCreateError(
        isEn ? 'Please choose a valid image file.' : 'يرجى اختيار ملف صورة صحيح.'
      );
      return;
    }
    setCoverBusy(true);
    setCreateError(null);
    try {
      const compressed = await compressCoverToDataUrl(file);
      setCoverImage(compressed);
    } catch {
      setCreateError(
        isEn
          ? 'Could not process cover image. Try a smaller image.'
          : 'تعذر معالجة الصورة المصغرة، جرّب صورة أصغر.'
      );
    } finally {
      setCoverBusy(false);
    }
  };

  const resetCreateForm = () => {
    setTitle('');
    setCategory('template');
    setDescription('');
    setPriceInput('15');
    setCoverImage(undefined);
    setPreviewUrl('');
    setDownloadUrl('');
    setAccessNote('');
    setCreateError(null);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createBusy) return;
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanPrice = roundU(Number(priceInput));
    const cleanPreview = previewUrl.trim();
    const cleanDownload = downloadUrl.trim();

    if (cleanTitle.length < 3 || cleanTitle.length > 100) {
      setCreateError(
        isEn
          ? 'Product title must be 3–100 characters.'
          : 'اسم المنتج يجب أن يكون بين 3 و 100 حرف.'
      );
      return;
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 1000) {
      setCreateError(
        isEn
          ? 'Description must be at least 10 characters.'
          : 'وصف المنتج يجب أن لا يقل عن 10 أحرف.'
      );
      return;
    }
    if (
      !Number.isFinite(cleanPrice) ||
      cleanPrice < DIGITAL_PRODUCT_MIN_UOLLAR ||
      cleanPrice > DIGITAL_PRODUCT_MAX_UOLLAR
    ) {
      setCreateError(
        isEn
          ? `Price must be between ${DIGITAL_PRODUCT_MIN_UOLLAR} and ${DIGITAL_PRODUCT_MAX_UOLLAR} uollar.`
          : `السعر يجب أن يكون بين ${DIGITAL_PRODUCT_MIN_UOLLAR} و ${DIGITAL_PRODUCT_MAX_UOLLAR} uollar.`
      );
      return;
    }
    if (cleanPreview && !isValidSafeHttpsUrl(cleanPreview)) {
      setCreateError(
        isEn
          ? 'Preview link must start with https://'
          : 'رابط المعاينة يجب أن يبدأ بـ https://'
      );
      return;
    }
    if (!cleanDownload || !isValidSafeHttpsUrl(cleanDownload)) {
      setCreateError(
        isEn
          ? 'A protected download link starting with https:// is required.'
          : 'رابط التحميل المحمي مطلوب ويجب أن يبدأ بـ https://.'
      );
      return;
    }

    setCreateBusy(true);
    setCreateError(null);
    const err = await onCreateProduct({
      title: cleanTitle,
      category,
      description: cleanDesc,
      priceUollar: cleanPrice,
      coverImage,
      previewUrl: cleanPreview || undefined,
      downloadUrl: cleanDownload,
      accessNote: accessNote.trim() || undefined,
    });
    setCreateBusy(false);
    if (err) {
      setCreateError(err);
      return;
    }
    resetCreateForm();
    setShowCreateModal(false);
    setSubTab('sell');
  };

  const handleConfirmPurchase = async () => {
    if (!buyingProduct || buyBusy) return;
    setBuyBusy(true);
    setBuyError(null);
    const err = await onPurchaseProduct(buyingProduct);
    setBuyBusy(false);
    if (err) {
      setBuyError(err);
      return;
    }
    const boughtId = buyingProduct.id;
    setBuyingProduct(null);
    setSubTab('purchases');
    void handleUnlockSecret(boughtId);
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct || deleteBusy) return;
    setDeleteBusy(true);
    await onDeleteProduct(deletingProduct);
    setDeleteBusy(false);
    setDeletingProduct(null);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Store className="w-4 h-4" />
              <span>
                {isEn
                  ? 'Member-to-Member Digital Storefront · Paid in uollar'
                  : 'سوق المنتجات الرقمية بين الأعضاء · البيع والشراء بـ uollar'}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
              {isEn
                ? 'Sell your digital goods & unlock instant downloads'
                : 'بع منتجاتك الرقمية واشترِ ملفات جاهزة فوراً'}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {isEn
                ? 'E-books, templates, notes, code snippets, editing packs, and courses. Download links stay locked and protected until purchased.'
                : 'كتب، ملخصات، قوالب، أكواد، ملفات مونتاج، وكورسات. رابط التحميل يبقى مخفياً ومحمياً ولا يظهر إلا بعد الشراء.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetCreateForm();
              setShowCreateModal(true);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Sell a Product' : 'بيع منتج رقمي'}</span>
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-200/80 dark:bg-[#161616] border border-zinc-200 dark:border-[#262626] rounded-xl">
          {(
            [
              {
                id: 'browse',
                label: isEn ? 'Browse' : 'تصفح السوق',
                count: products.filter((p) => p.active).length,
                icon: ShoppingBag,
              },
              {
                id: 'purchases',
                label: isEn ? 'My Purchases' : 'مشترياتي',
                count: purchasedOrders.length,
                icon: Download,
              },
              {
                id: 'sell',
                label: isEn ? 'My Sales' : 'منتجاتي ومبيعاتي',
                count: myProducts.length,
                icon: Store,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[40px] px-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded-md ${
                      active
                        ? 'bg-white/20 text-white dark:bg-black/15 dark:text-black'
                        : 'bg-zinc-300/70 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* === SUBTAB 1: BROWSE === */}
      {subTab === 'browse' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search products or sellers...'
                    : 'ابحث عن منتج رقمي أو بائع...'
                }
                className="w-full min-h-[42px] ps-9 pe-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#262626] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#262626] text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-zinc-500 cursor-pointer"
            >
              <option value="newest">{isEn ? 'Newest' : 'الأحدث'}</option>
              <option value="popular">{isEn ? 'Best Selling' : 'الأكثر مبيعاً'}</option>
              <option value="price_asc">{isEn ? 'Price: Low to High' : 'الأقل سعراً'}</option>
              <option value="price_desc">{isEn ? 'Price: High to Low' : 'الأعلى سعراً'}</option>
            </select>
          </div>

          {/* Category filter row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-[#161616] dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {isEn ? 'All' : 'الكل'}
            </button>
            {DIGITAL_PRODUCT_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-[#161616] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isEn ? cat.en : cat.ar}</span>
                </button>
              );
            })}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-dashed border-zinc-300 dark:border-[#2a2a2a] rounded-2xl p-10 text-center space-y-3">
              <Package className="w-8 h-8 text-zinc-400 mx-auto" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn
                  ? 'No digital products listed yet'
                  : 'لا توجد منتجات رقمية مطابقة حالياً'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Be the first creator to list a file, template, or guide and earn uollar!'
                  : 'كن أول من يضيف ملخصاً أو قالباً أو ملفاً جاهزاً واربح uollar مع كل عملية بيع!'}
              </p>
              <button
                type="button"
                onClick={() => {
                  resetCreateForm();
                  setShowCreateModal(true);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isEn ? 'Publish First Product' : 'انشر أول منتج الآن'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => {
                const meta = getCategoryMeta(product.category);
                const CatIcon = meta.icon;
                const isSeller = product.sellerUid === currentMemberUid;
                const isPurchased = purchasedProductIds.has(product.id);
                return (
                  <article
                    key={product.id}
                    className={`bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors ${
                      !product.active ? 'opacity-70' : ''
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setDetailProduct(product)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDetailProduct(product);
                        }
                      }}
                      className="cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0]"
                    >
                      <div className="relative aspect-[16/9] bg-zinc-200 dark:bg-[#161616] overflow-hidden flex items-center justify-center">
                        {product.coverImage ? (
                          <img
                            src={product.coverImage}
                            alt={product.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-zinc-500 dark:text-zinc-400">
                            <CatIcon className="w-10 h-10 opacity-70" />
                            <span className="text-[11px] font-semibold">
                              {isEn ? meta.en : meta.ar}
                            </span>
                          </div>
                        )}

                        <span className="absolute top-2.5 start-2.5 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[11px] font-bold inline-flex items-center gap-1 backdrop-blur-sm">
                          <CatIcon className="w-3 h-3" />
                          {isEn ? meta.en : meta.ar}
                        </span>

                        {!product.active && (
                          <span className="absolute top-2.5 end-2.5 px-2 py-1 rounded-lg bg-amber-500/90 text-black text-[10px] font-bold">
                            {isEn ? 'Paused' : 'موقوف'}
                          </span>
                        )}
                      </div>

                      <div className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-sm sm:text-base text-zinc-950 dark:text-white leading-snug line-clamp-2 group-hover:text-[#0b57d0] dark:group-hover:text-[#8ab4f8] transition-colors">
                            {product.title}
                          </h4>
                          <span
                            dir="ltr"
                            className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400 shrink-0"
                          >
                            {formatU(product.priceUollar)} U$
                          </span>
                        </div>

                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                          {product.description}
                        </p>

                        <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                          <div className="flex items-center gap-2 min-w-0">
                            <UserAvatar
                              name={product.sellerName}
                              avatar={product.sellerAvatar}
                              size="sm"
                            />
                            <span className="truncate font-bold text-[#0b57d0] dark:text-[#8ab4f8] inline-flex items-center gap-1">
                              {resolveStoreLabel(
                                product.sellerUid,
                                product.sellerName,
                                product.storeName
                              )}
                            </span>
                          </div>
                          <span className="font-mono-num shrink-0">
                            {product.salesCount}{' '}
                            {isEn ? 'sales' : product.salesCount === 1 ? 'بيعة' : 'مبيعات'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 pt-0 space-y-2">
                      {product.previewUrl && (
                        <a
                          href={product.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full min-h-[34px] px-3 rounded-lg border border-zinc-200 dark:border-[#2a2a2a] text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Live Preview' : 'معاينة قبل الشراء'}</span>
                        </a>
                      )}

                      {isSeller ? (
                        <div className="flex items-center gap-2">
                          <ShareLinkButton
                            url={buildShareProductUrl(product.id)}
                            isEn={isEn}
                            iconOnly
                            label={isEn ? 'Share product link' : 'مشاركة رابط المنتج'}
                            onCopied={onNotify}
                          />
                          <button
                            type="button"
                            onClick={() => setSubTab('sell')}
                            className="flex-1 min-h-[40px] rounded-xl bg-zinc-200 dark:bg-[#1c1c1c] text-zinc-800 dark:text-zinc-200 text-xs font-bold cursor-pointer"
                          >
                            {isEn ? 'Manage Your Product' : 'إدارة منتجك'}
                          </button>
                          {canModerate && (
                            <button
                              type="button"
                              onClick={() => setDeletingProduct(product)}
                              aria-label={isEn ? 'Delete product' : 'حذف المنتج'}
                              className="min-h-[40px] min-w-[40px] rounded-xl border border-red-300 dark:border-red-900/60 text-red-600 dark:text-red-400 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ) : isPurchased ? (
                        <div className="flex items-center gap-2">
                          <ShareLinkButton
                            url={buildShareProductUrl(product.id)}
                            isEn={isEn}
                            iconOnly
                            label={isEn ? 'Share product link' : 'مشاركة رابط المنتج'}
                            onCopied={onNotify}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setSubTab('purchases');
                              void handleUnlockSecret(product.id);
                            }}
                            className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Unlock className="w-4 h-4" />
                            <span>{isEn ? 'Owned · Open Download' : 'مملوك · افتح التحميل'}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <ShareLinkButton
                            url={buildShareProductUrl(product.id)}
                            isEn={isEn}
                            iconOnly
                            label={isEn ? 'Share product link' : 'مشاركة رابط المنتج'}
                            onCopied={onNotify}
                          />
                          <button
                            type="button"
                            disabled={!product.active}
                            onClick={() => {
                              setBuyError(null);
                              setBuyingProduct(product);
                            }}
                            className="flex-1 min-h-[40px] rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>
                              {isEn
                                ? `Buy (${formatU(product.priceUollar)} uollar)`
                                : `شراء فوري (${formatU(product.priceUollar)} uollar)`}
                            </span>
                          </button>
                          {canModerate && (
                            <button
                              type="button"
                              onClick={() => setDeletingProduct(product)}
                              aria-label={isEn ? 'Delete product' : 'حذف المنتج'}
                              className="min-h-[40px] min-w-[40px] rounded-xl border border-red-300 dark:border-red-900/60 text-red-600 dark:text-red-400 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* === SUBTAB 2: PURCHASES === */}
      {subTab === 'purchases' && (
        <div className="space-y-3">
          {purchasedOrders.length === 0 ? (
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-dashed border-zinc-300 dark:border-[#2a2a2a] rounded-2xl p-10 text-center space-y-2">
              <Download className="w-8 h-8 text-zinc-400 mx-auto" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn ? 'No digital purchases yet' : 'لم تشترِ أي منتج رقمي بعد'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Every item you buy unlocks here with its protected download link.'
                  : 'كل منتج تشتريه سيظهر هنا مع رابط التحميل المحمي وتعليمات الاستخدام.'}
              </p>
            </div>
          ) : (
            purchasedOrders.map((order) => {
              const secret = unlockedSecrets[order.productId];
              const isLoading = loadingSecretId === order.productId;
              const hasErr = secretErrorId === order.productId;
              return (
                <div
                  key={order.id}
                  className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <h4 className="font-bold text-sm sm:text-base text-zinc-950 dark:text-white">
                        {order.title}
                      </h4>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {isEn ? 'Store:' : 'المتجر:'}{' '}
                        {resolveStoreLabel(order.sellerUid, order.sellerName)} ·{' '}
                        {formatTimestampLocalized(order.createdAt, lang)}
                      </p>
                    </div>
                    <span
                      dir="ltr"
                      className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      -{formatU(order.priceUollar)} uollar
                    </span>
                  </div>

                  {secret ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={secret.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span>{isEn ? 'Open Download Link' : 'فتح رابط التحميل'}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopy(`dl-${order.id}`, secret.downloadUrl)}
                          className="min-h-[38px] px-3 rounded-xl border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedKey === `dl-${order.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{isEn ? 'Copied' : 'تم النسخ'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{isEn ? 'Copy Link' : 'نسخ الرابط'}</span>
                            </>
                          )}
                        </button>
                      </div>
                      {secret.accessNote && (
                        <div className="p-2.5 rounded-lg bg-white/80 dark:bg-black/40 border border-emerald-200/70 dark:border-emerald-900/50 text-xs text-zinc-700 dark:text-zinc-200 whitespace-pre-wrap">
                          <span className="font-bold text-emerald-800 dark:text-emerald-400 inline-flex items-center gap-1 mb-1">
                            <KeyRound className="w-3.5 h-3.5" />
                            {isEn ? 'Access Note:' : 'ملاحظات وكلمة سر / تعليمات:'}
                          </span>
                          <p>{secret.accessNote}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => void handleUnlockSecret(order.productId)}
                        className="min-h-[38px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {isLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Unlock className="w-4 h-4" />
                        )}
                        <span>
                          {isEn ? 'Reveal Download Link' : 'إظهار رابط التحميل المحمي'}
                        </span>
                      </button>
                      {hasErr && (
                        <span className="text-xs text-red-600 dark:text-red-400">
                          {isEn
                            ? 'Download link could not be loaded (product may have been deleted).'
                            : 'تعذر تحميل الرابط (قد يكون البائع حذف المنتج).'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* === SUBTAB 3: SELL & MANAGE === */}
      {subTab === 'sell' && (
        <div className="space-y-5">
          {/* Seller KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Products' : 'منتجاتي'}
              </p>
              <p className="font-mono-num text-xl font-bold text-zinc-950 dark:text-white mt-0.5">
                {myProducts.length}
              </p>
            </div>
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Total Sales' : 'المبيعات'}
              </p>
              <p className="font-mono-num text-xl font-bold text-zinc-950 dark:text-white mt-0.5">
                {totalSalesCount}
              </p>
            </div>
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Earned' : 'الأرباح'}
              </p>
              <p
                dir="ltr"
                className="font-mono-num text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-0.5"
              >
                {formatU(totalEarnedUollar)} U$
              </p>
            </div>
          </div>

          {myProducts.length === 0 ? (
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-dashed border-zinc-300 dark:border-[#2a2a2a] rounded-2xl p-8 text-center space-y-3">
              <Store className="w-8 h-8 text-zinc-400 mx-auto" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn ? 'Start selling your first digital product' : 'ابدأ ببيع أول منتج رقمي لك'}
              </p>
              <button
                type="button"
                onClick={() => {
                  resetCreateForm();
                  setShowCreateModal(true);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isEn ? 'Add Digital Product' : 'إضافة منتج رقمي'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myProducts.map((product) => {
                const secret = unlockedSecrets[product.id];
                return (
                  <div
                    key={product.id}
                    className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-sm sm:text-base text-zinc-950 dark:text-white truncate">
                            {product.title}
                          </h4>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              product.active
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {product.active
                              ? isEn
                                ? 'Active'
                                : 'معروض'
                              : isEn
                              ? 'Paused'
                              : 'موقوف'}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          <span dir="ltr" className="font-mono-num font-bold text-zinc-800 dark:text-zinc-200">
                            {formatU(product.priceUollar)} uollar
                          </span>{' '}
                          · {product.salesCount} {isEn ? 'sales' : 'مبيعات'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleUnlockSecret(product.id)}
                          className="min-h-[36px] px-3 rounded-lg border border-zinc-200 dark:border-[#2a2a2a] text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Link' : 'الرابط'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void onToggleProductActive(product, !product.active)}
                          className="min-h-[36px] px-3 rounded-lg border border-zinc-200 dark:border-[#2a2a2a] text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1a1a1a] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {product.active ? (
                            <ToggleRight className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-zinc-400" />
                          )}
                          <span>
                            {product.active
                              ? isEn
                                ? 'Pause'
                                : 'إيقاف'
                              : isEn
                              ? 'Resume'
                              : 'تفعيل'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingProduct(product)}
                          aria-label={isEn ? 'Delete product' : 'حذف المنتج'}
                          className="min-h-[36px] min-w-[36px] rounded-lg border border-red-300 dark:border-red-900/60 text-red-600 dark:text-red-400 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {secret && (
                      <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#161616] text-xs flex flex-wrap items-center justify-between gap-2">
                        <a
                          href={secret.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline truncate max-w-md"
                        >
                          {secret.downloadUrl}
                        </a>
                        {secret.accessNote && (
                          <span className="text-zinc-500 dark:text-zinc-400 truncate max-w-xs">
                            {secret.accessNote}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Recent Sales */}
          {mySales.length > 0 && (
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-5 space-y-3">
              <h4 className="font-bold text-sm text-zinc-950 dark:text-white">
                {isEn ? 'Recent Sales' : 'سجل المبيعات الأخيرة'}
              </h4>
              <div className="divide-y divide-zinc-200 dark:divide-[#222]">
                {mySales.slice(0, 15).map((sale) => (
                  <div
                    key={sale.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-zinc-900 dark:text-white">{sale.title}</p>
                      <p className="text-zinc-500 dark:text-zinc-400">
                        {isEn ? 'Buyer:' : 'المشتري:'} @{sale.buyerUsername} ·{' '}
                        {formatTimestampLocalized(sale.createdAt, lang)}
                      </p>
                    </div>
                    <span
                      dir="ltr"
                      className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400"
                    >
                      +{formatU(sale.priceUollar)} uollar
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* === MODAL: CREATE DIGITAL PRODUCT === */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2a2a2a] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Publish Digital Product' : 'نشر منتج رقمي جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-zinc-100 dark:hover:bg-[#1e1e1e] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 text-zinc-500" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-200 dark:border-[#2a2a2a] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Store className="w-4 h-4 text-red-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isEn ? 'Publishing under store' : 'سيُنشر هذا المنتج باسم متجرك'}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-zinc-950 dark:text-white truncate">
                    {sellerStoreName?.trim() ||
                      (isEn ? 'Unnamed store (uses your profile name)' : 'لم تسمِّ متجرك بعد (سيظهر اسم حسابك)')}
                  </p>
                </div>
              </div>
              {onOpenStoreSettings && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    onOpenStoreSettings();
                  }}
                  className="min-h-[34px] px-3 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-[11px] font-bold hover:opacity-90 cursor-pointer shrink-0"
                >
                  {sellerStoreName?.trim()
                    ? isEn
                      ? 'Edit Store'
                      : 'تعديل المتجر'
                    : isEn
                    ? 'Name My Store'
                    : 'سمِّ متجرك'}
                </button>
              )}
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  {isEn ? 'Product Title' : 'اسم المنتج'} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g., Notion Study Planner Template'
                      : 'مثال: قالب تنظيم المذاكرة أو ملخص برمجة PDF'
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    {isEn ? 'Category' : 'التصنيف'} *
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as DigitalProductCategory)
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500"
                  >
                    {DIGITAL_PRODUCT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isEn ? c.en : c.ar}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    {isEn
                      ? `Price (1–${DIGITAL_PRODUCT_MAX_UOLLAR} uollar)`
                      : `السعر (1–${DIGITAL_PRODUCT_MAX_UOLLAR} uollar)`}{' '}
                    *
                  </label>
                  <input
                    type="number"
                    required
                    min={DIGITAL_PRODUCT_MIN_UOLLAR}
                    max={DIGITAL_PRODUCT_MAX_UOLLAR}
                    step="0.5"
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] text-sm font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  {isEn ? 'Description' : 'وصف المنتج ومحتوياته'} *
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    category === 'sticker'
                      ? isEn
                        ? 'Describe the WhatsApp sticker pack (count, theme, animated/static)...'
                        : 'اشرح محتوى حزمة ملصقات الواتس (عدد الملصقات، النوع ثابت/متحرك، الفكرة)...'
                      : isEn
                      ? 'Explain what the buyer gets, file format, pages, or features...'
                      : 'اشرح للمشتري ماذا سيحصل عليه (صيغة الملف، عدد الصفحات، المميزات)...'
                  }
                  className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500 resize-none"
                />
              </div>

              {/* Cover Upload */}
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  {isEn ? 'Cover Image (optional)' : 'صورة مصغرة للمنتج (اختياري)'}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handlePickCover(e)}
                />
                {coverImage ? (
                  <div className="relative rounded-xl overflow-hidden border border-zinc-200 dark:border-[#2e2e2e] aspect-[16/9]">
                    <img
                      src={coverImage}
                      alt="preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCoverImage(undefined)}
                      className="absolute top-2 end-2 min-h-[30px] min-w-[30px] rounded-lg bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={coverBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[54px] rounded-xl border border-dashed border-zinc-300 dark:border-[#333] hover:bg-zinc-50 dark:hover:bg-[#181818] text-xs font-semibold text-zinc-600 dark:text-zinc-300 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {coverBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                    <span>
                      {isEn ? 'Upload 16:9 Cover Image' : 'رفع صورة غلاف (تُضغط تلقائياً)'}
                    </span>
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  {isEn ? 'Preview Link (optional)' : 'رابط معاينة قبل الشراء (اختياري)'}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  maxLength={400}
                  value={previewUrl}
                  onChange={(e) => setPreviewUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] text-xs sm:text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {isEn
                      ? 'Protected Delivery (hidden until paid)'
                      : 'التسليم المحمي (لا يظهر إلا بعد الشراء)'}
                  </span>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    {category === 'sticker'
                      ? isEn
                        ? 'WhatsApp Sticker Pack Link (https://)'
                        : 'رابط حزمة ملصقات واتس (https://)'
                      : isEn
                      ? 'Download / File Link (https://)'
                      : 'رابط التحميل / الملف (https://)'}{' '}
                    *
                  </label>
                  <input
                    type="url"
                    required
                    dir="ltr"
                    maxLength={400}
                    value={downloadUrl}
                    onChange={(e) => setDownloadUrl(e.target.value)}
                    placeholder={
                      category === 'sticker'
                        ? 'https://sticker.ly/s/...'
                        : 'https://drive.google.com/...'
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#111] border border-emerald-200 dark:border-emerald-900/70 text-xs sm:text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    {isEn
                      ? 'Access Note / Password (optional)'
                      : 'تعليمات أو كلمة سر فك الضغط (اختياري)'}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={accessNote}
                    onChange={(e) => setAccessNote(e.target.value)}
                    placeholder={
                      category === 'sticker'
                        ? isEn
                          ? 'Example: Open the link to add the sticker pack directly to WhatsApp...'
                          : 'مثال: افتح الرابط لإضافة حزمة الملصقات مباشرة إلى واتساب...'
                        : isEn
                        ? 'Instructions or license key shown after purchase...'
                        : 'أي تعليمات أو كلمة سر تظهر للمشتري بعد إتمام الدفع...'
                    }
                    className="w-full p-2.5 rounded-xl bg-white dark:bg-[#111] border border-emerald-200 dark:border-emerald-900/70 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
              </div>

              {createError && (
                <p className="text-xs font-bold text-red-600 dark:text-red-400">
                  {createError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-zinc-200 dark:border-[#333] text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  disabled={createBusy}
                  className="min-h-[42px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {createBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isEn ? 'Publish Product' : 'نشر المنتج في المتجر'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === MODAL: GOOGLE PLAY STYLE PRODUCT DETAIL === */}
      {detailProduct && (
        <GooglePlayProductView
          product={detailProduct}
          lang={lang}
          uollarBalance={uollarBalance}
          isAdmin={isAdmin}
          isSeller={detailProduct.sellerUid === currentMemberUid}
          isPurchased={purchasedProductIds.has(detailProduct.id)}
          canModerate={canModerate}
          storeName={resolveStoreLabel(
            detailProduct.sellerUid,
            detailProduct.sellerName,
            detailProduct.storeName
          )}
          storeHandle={resolveStoreHandle(
            detailProduct.sellerUid,
            detailProduct.sellerUsername
          )}
          storeAvatar={memberStoresByUid?.[detailProduct.sellerUid]?.avatar}
          storeBio={memberStoresByUid?.[detailProduct.sellerUid]?.storeBio}
          secret={unlockedSecrets[detailProduct.id] ?? null}
          loadingSecret={loadingSecretId === detailProduct.id}
          secretError={secretErrorId === detailProduct.id}
          onClose={() => setDetailProduct(null)}
          onBuyClick={(prod) => {
            setDetailProduct(null);
            setBuyError(null);
            setBuyingProduct(prod);
          }}
          onOpenDownload={(productId) => {
            void handleUnlockSecret(productId);
          }}
          onManageProduct={() => {
            setSubTab('sell');
          }}
          onDeleteProduct={
            canModerate
              ? (prod) => {
                  setDetailProduct(null);
                  setDeletingProduct(prod);
                }
              : undefined
          }
          onVisitStore={onOpenSellerStore}
          onNotify={onNotify}
        />
      )}

      {/* === MODAL: CONFIRM PURCHASE === */}
      {buyingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2a2a2a] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Confirm Digital Purchase' : 'تأكيد شراء المنتج الرقمي'}
              </h3>
              <button
                type="button"
                onClick={() => setBuyingProduct(null)}
                className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-zinc-100 dark:hover:bg-[#1e1e1e] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-zinc-500" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-200 dark:border-[#2a2a2a] space-y-1.5">
              <p className="font-bold text-sm text-zinc-950 dark:text-white">
                {buyingProduct.title}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Store:' : 'المتجر:'}{' '}
                {resolveStoreLabel(
                  buyingProduct.sellerUid,
                  buyingProduct.sellerName,
                  buyingProduct.storeName
                )}{' '}
                (@{resolveStoreHandle(buyingProduct.sellerUid, buyingProduct.sellerUsername)})
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-[#2a2a2a] text-xs">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'Price:' : 'السعر:'}
                </span>
                <span dir="ltr" className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                  {formatU(buyingProduct.priceUollar)} uollar
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'Your Balance:' : 'رصيدك الحالي:'}
                </span>
                <span dir="ltr" className="font-mono-num font-bold text-zinc-900 dark:text-white">
                  {isAdmin ? '∞ uollar' : `${formatU(uollarBalance)} uollar`}
                </span>
              </div>
            </div>

            {!isAdmin && uollarBalance < buyingProduct.priceUollar && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-2">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {isEn
                    ? 'Insufficient uollar balance. Convert U points to uollar to buy.'
                    : 'رصيد uollar غير كافٍ. حوّل نقاط U إلى uollar لإتمام الشراء.'}
                </p>
                {onOpenConvertUollar && (
                  <button
                    type="button"
                    onClick={() => {
                      setBuyingProduct(null);
                      onOpenConvertUollar();
                    }}
                    className="min-h-[34px] px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Convert U → uollar' : 'تحويل U إلى uollar'}</span>
                  </button>
                )}
              </div>
            )}

            {buyError && (
              <p className="text-xs font-bold text-red-600 dark:text-red-400">{buyError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <ShareLinkButton
                url={buildShareProductUrl(buyingProduct.id)}
                isEn={isEn}
                label={isEn ? 'Copy Link' : 'نسخ الرابط'}
                onCopied={onNotify}
              />
              <div className="flex items-center gap-2 ms-auto">
                <button
                  type="button"
                  onClick={() => setBuyingProduct(null)}
                  className="min-h-[40px] px-4 rounded-xl border border-zinc-200 dark:border-[#333] text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
              <button
                type="button"
                disabled={
                  buyBusy || (!isAdmin && uollarBalance < buyingProduct.priceUollar)
                }
                onClick={() => void handleConfirmPurchase()}
                className="min-h-[40px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                {buyBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isEn ? 'Pay & Unlock Link' : 'دفع وفتح رابط التحميل'}
                </span>
              </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: CONFIRM DELETE === */}
      {deletingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2a2a2a] rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Delete Product?' : 'حذف المنتج الرقمي؟'}
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {isEn
                ? `Are you sure you want to remove "${deletingProduct.title}" from the store?`
                : `هل أنت متأكد من حذف "${deletingProduct.title}" من المتجر؟`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="min-h-[38px] px-3.5 rounded-xl border border-zinc-200 dark:border-[#333] text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => void handleConfirmDelete()}
                className="min-h-[38px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {deleteBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isEn ? 'Delete' : 'حذف نهائي'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
