import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  ArrowLeftRight,
  BookOpen,
  Check,
  Code2,
  Film,
  Gamepad2,
  GraduationCap,
  LayoutGrid,
  LayoutTemplate,
  NotebookPen,
  Package,
  Plus,
  Search,
  Sparkles,
  Sticker,
  Store,
} from 'lucide-react';
import { formatU, roundU } from '../storage';
import {
  AppLanguage,
  DevGameOrderRecord,
  DevGameRecord,
  DevGameSecret,
  DevItemType,
  DigitalOrderRecord,
  DigitalProductCategory,
  DigitalProductRecord,
  DigitalProductSecret,
} from '../types';
import {
  CreateDevGameInput,
  DevGamesMarketplace,
  getDevGameLanguageMeta,
} from './DevGamesMarketplace';
import {
  CreateDigitalProductInput,
  DigitalProductsPanel,
  getDigitalCategoryMeta,
} from './DigitalProductsPanel';
import { buildShareAppUrl, buildShareProductUrl } from '../shareLinks';
import { ShareLinkButton } from './ShareLinkButton';

export type UStoreSection =
  | 'all'
  | 'digital'
  | 'apps'
  | 'books'
  | 'booklets'
  | 'stickers'
  | 'games'
  | 'courses'
  | 'templates'
  | 'software'
  | 'media'
  | 'resources'
  | 'other';

type UStoreSortMode = 'newest' | 'popular' | 'price_asc' | 'price_desc';

interface UStoreHubProps {
  currentMemberUid: string;
  uollarBalance: number;
  isAdmin: boolean;
  canModerate: boolean;
  lang: AppLanguage;
  onOpenConvertUollar?: () => void;
  // Digital products (books, booklets, courses, templates, tools, etc.)
  digitalProducts: DigitalProductRecord[];
  digitalOrders: DigitalOrderRecord[];
  onCreateDigitalProduct: (
    input: CreateDigitalProductInput
  ) => Promise<string | null> | string | null;
  onToggleDigitalProductActive: (
    product: DigitalProductRecord,
    active: boolean
  ) => Promise<string | null> | string | null;
  onDeleteDigitalProduct: (
    product: DigitalProductRecord
  ) => Promise<string | null> | string | null;
  onPurchaseDigitalProduct: (
    product: DigitalProductRecord
  ) => Promise<string | null> | string | null;
  onFetchDigitalProductSecret: (
    productId: string
  ) => Promise<DigitalProductSecret | null>;
  // Apps & Games (APK, EXE, source code)
  devGames: DevGameRecord[];
  devGameOrders: DevGameOrderRecord[];
  onCreateDevGame: (
    input: CreateDevGameInput
  ) => Promise<string | null> | string | null;
  onToggleDevGameActive: (
    game: DevGameRecord,
    active: boolean
  ) => Promise<string | null> | string | null;
  onDeleteDevGame: (
    game: DevGameRecord
  ) => Promise<string | null> | string | null;
  onPurchaseDevGame: (
    game: DevGameRecord
  ) => Promise<string | null> | string | null;
  onFetchDevGameSecret: (gameId: string) => Promise<DevGameSecret | null>;
  focusTarget?: { kind: 'app' | 'product'; id: string; nonce: number } | null;
  onNotify?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}

const SECTION_TO_DIGITAL_CATEGORY: Partial<Record<UStoreSection, DigitalProductCategory | 'all'>> = {
  digital: 'all',
  books: 'ebook',
  booklets: 'booklet',
  stickers: 'sticker',
  courses: 'course',
  templates: 'template',
  software: 'software',
  media: 'media',
  resources: 'resource',
  other: 'other',
};

function getDigitalSectionForCategory(cat: DigitalProductCategory): UStoreSection {
  switch (cat) {
    case 'ebook':
      return 'books';
    case 'booklet':
      return 'booklets';
    case 'sticker':
      return 'stickers';
    case 'course':
      return 'courses';
    case 'template':
      return 'templates';
    case 'software':
      return 'software';
    case 'media':
      return 'media';
    case 'resource':
      return 'resources';
    default:
      return 'other';
  }
}

interface UnifiedStoreItem {
  key: string;
  rawId: string;
  source: 'dev' | 'digital';
  title: string;
  description: string;
  priceUollar: number;
  salesCount: number;
  createdAt: string;
  sellerName: string;
  sellerUsername: string;
  coverImage?: string;
  categoryLabel: string;
  formatLabel?: string;
  owned: boolean;
  isMine: boolean;
  targetSection: UStoreSection;
  fallbackIcon: typeof Package;
}

export function UStoreHub({
  currentMemberUid,
  uollarBalance,
  isAdmin,
  canModerate,
  lang,
  onOpenConvertUollar,
  digitalProducts,
  digitalOrders,
  onCreateDigitalProduct,
  onToggleDigitalProductActive,
  onDeleteDigitalProduct,
  onPurchaseDigitalProduct,
  onFetchDigitalProductSecret,
  devGames,
  devGameOrders,
  onCreateDevGame,
  onToggleDevGameActive,
  onDeleteDevGame,
  onPurchaseDevGame,
  onFetchDevGameSecret,
  focusTarget,
  onNotify,
}: UStoreHubProps) {
  const isEn = lang === 'en';
  const [activeSection, setActiveSection] = useState<UStoreSection>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<UStoreSortMode>('newest');
  const [categoryNonce, setCategoryNonce] = useState(0);
  const [devFilterNonce, setDevFilterNonce] = useState(0);
  const [openDigitalCreateNonce, setOpenDigitalCreateNonce] = useState(0);
  const [defaultDigitalCreateCat, setDefaultDigitalCreateCat] =
    useState<DigitalProductCategory>('ebook');
  const [openDevCreateNonce, setOpenDevCreateNonce] = useState(0);
  const [defaultDevItemType, setDefaultDevItemType] = useState<DevItemType>('app');
  const [localFocusTarget, setLocalFocusTarget] = useState<{
    kind: 'app' | 'product';
    id: string;
    nonce: number;
  } | null>(null);
  const lastExternalFocusRef = useRef<number>(0);

  useEffect(() => {
    if (!focusTarget || focusTarget.nonce === lastExternalFocusRef.current) return;
    lastExternalFocusRef.current = focusTarget.nonce;
    if (focusTarget.kind === 'app') {
      const game = devGames.find((g) => g.id === focusTarget.id);
      setActiveSection(game?.itemType === 'app' ? 'apps' : 'games');
      setLocalFocusTarget(focusTarget);
    } else {
      const prod = digitalProducts.find((p) => p.id === focusTarget.id);
      setActiveSection(prod ? getDigitalSectionForCategory(prod.category) : 'digital');
      setLocalFocusTarget(focusTarget);
    }
  }, [focusTarget, devGames, digitalProducts]);

  const visibleDevGames = useMemo(
    () =>
      devGames.filter(
        (g) => g.active || g.sellerUid === currentMemberUid || canModerate
      ),
    [devGames, currentMemberUid, canModerate]
  );

  const visibleDigitalProducts = useMemo(
    () =>
      digitalProducts.filter(
        (p) => p.active || p.sellerUid === currentMemberUid || canModerate
      ),
    [digitalProducts, currentMemberUid, canModerate]
  );

  const ownedDevIds = useMemo(
    () =>
      new Set(
        devGameOrders
          .filter((o) => o.buyerUid === currentMemberUid)
          .map((o) => o.gameId)
      ),
    [devGameOrders, currentMemberUid]
  );

  const ownedDigitalIds = useMemo(
    () =>
      new Set(
        digitalOrders
          .filter((o) => o.buyerUid === currentMemberUid)
          .map((o) => o.productId)
      ),
    [digitalOrders, currentMemberUid]
  );

  const counts = useMemo(() => {
    const apps = visibleDevGames.filter((g) => g.itemType === 'app').length;
    const games = visibleDevGames.filter((g) => g.itemType !== 'app').length;
    const byCat: Record<DigitalProductCategory, number> = {
      ebook: 0,
      booklet: 0,
      sticker: 0,
      course: 0,
      template: 0,
      software: 0,
      media: 0,
      resource: 0,
      other: 0,
    };
    for (const p of visibleDigitalProducts) {
      byCat[p.category] = (byCat[p.category] ?? 0) + 1;
    }
    return {
      total: visibleDevGames.length + visibleDigitalProducts.length,
      digital: visibleDigitalProducts.length,
      apps,
      games,
      books: byCat.ebook,
      booklets: byCat.booklet,
      stickers: byCat.sticker,
      courses: byCat.course,
      templates: byCat.template,
      software: byCat.software,
      media: byCat.media,
      resources: byCat.resource,
      other: byCat.other,
    };
  }, [visibleDevGames, visibleDigitalProducts]);

  const sections: {
    id: UStoreSection;
    ar: string;
    en: string;
    count: number;
    icon: typeof Store;
  }[] = [
    { id: 'all', ar: 'الكل', en: 'All', count: counts.total, icon: LayoutGrid },
    { id: 'digital', ar: 'منتجات رقمية', en: 'Digital Products', count: counts.digital, icon: Package },
    { id: 'apps', ar: 'تطبيقات', en: 'Apps', count: counts.apps, icon: AppWindow },
    { id: 'books', ar: 'كتب', en: 'Books', count: counts.books, icon: BookOpen },
    { id: 'booklets', ar: 'ملازم وملخصات', en: 'Booklets & Notes', count: counts.booklets, icon: NotebookPen },
    { id: 'stickers', ar: 'ملصقات واتس', en: 'WhatsApp Stickers', count: counts.stickers, icon: Sticker },
    { id: 'games', ar: 'ألعاب', en: 'Games', count: counts.games, icon: Gamepad2 },
    { id: 'courses', ar: 'كورسات', en: 'Courses', count: counts.courses, icon: GraduationCap },
    { id: 'templates', ar: 'قوالب وتصاميم', en: 'Templates', count: counts.templates, icon: LayoutTemplate },
    { id: 'software', ar: 'أدوات وأكواد', en: 'Tools & Code', count: counts.software, icon: Code2 },
    { id: 'media', ar: 'ملفات ومونتاج', en: 'Media Packs', count: counts.media, icon: Film },
    { id: 'resources', ar: 'موارد وقوائم', en: 'Resources', count: counts.resources, icon: Sparkles },
    { id: 'other', ar: 'أخرى', en: 'Other', count: counts.other, icon: Package },
  ];

  const showcaseCategories: {
    id: UStoreSection;
    ar: string;
    en: string;
    hintAr: string;
    hintEn: string;
    count: number;
    icon: typeof Store;
  }[] = [
    {
      id: 'apps',
      ar: 'تطبيقات',
      en: 'Apps',
      hintAr: 'APK أو EXE',
      hintEn: 'APK or EXE',
      count: counts.apps,
      icon: AppWindow,
    },
    {
      id: 'books',
      ar: 'كتب',
      en: 'Books',
      hintAr: 'كتب إلكترونية ومراجع',
      hintEn: 'E-books & guides',
      count: counts.books,
      icon: BookOpen,
    },
    {
      id: 'booklets',
      ar: 'ملازم وملخصات',
      en: 'Booklets & Notes',
      hintAr: 'ملخصات دراسية وشروحات',
      hintEn: 'Study notes & sheets',
      count: counts.booklets,
      icon: NotebookPen,
    },
    {
      id: 'stickers',
      ar: 'ملصقات واتس',
      en: 'WhatsApp Stickers',
      hintAr: 'حزم جاهزة عبر رابط',
      hintEn: 'Ready packs via link',
      count: counts.stickers,
      icon: Sticker,
    },
    {
      id: 'games',
      ar: 'ألعاب',
      en: 'Games',
      hintAr: 'موبايل، كمبيوتر أو كود',
      hintEn: 'Mobile, PC or code',
      count: counts.games,
      icon: Gamepad2,
    },
    {
      id: 'courses',
      ar: 'كورسات',
      en: 'Courses',
      hintAr: 'دروس ومحتوى تعليمي',
      hintEn: 'Video & lesson packs',
      count: counts.courses,
      icon: GraduationCap,
    },
    {
      id: 'templates',
      ar: 'قوالب وتصاميم',
      en: 'Templates',
      hintAr: 'ملفات جاهزة وموارد',
      hintEn: 'Ready design files',
      count: counts.templates,
      icon: LayoutTemplate,
    },
  ];

  const selectSection = (next: UStoreSection) => {
    setActiveSection(next);
    if (next === 'apps' || next === 'games') {
      setDevFilterNonce((n) => n + 1);
    } else if (next in SECTION_TO_DIGITAL_CATEGORY) {
      setCategoryNonce((n) => n + 1);
    }
  };

  const handleQuickCreateDigital = (cat: DigitalProductCategory = 'ebook') => {
    setDefaultDigitalCreateCat(cat);
    const targetSec =
      activeSection in SECTION_TO_DIGITAL_CATEGORY && activeSection !== 'digital'
        ? activeSection
        : 'digital';
    setActiveSection(targetSec);
    setCategoryNonce((n) => n + 1);
    setOpenDigitalCreateNonce((n) => n + 1);
  };

  const handleQuickCreateDev = (type: DevItemType = 'app') => {
    setDefaultDevItemType(type);
    setActiveSection(type === 'app' ? 'apps' : 'games');
    setDevFilterNonce((n) => n + 1);
    setOpenDevCreateNonce((n) => n + 1);
  };

  const unifiedItems = useMemo<UnifiedStoreItem[]>(() => {
    const devItems: UnifiedStoreItem[] = visibleDevGames.map((g) => {
      const isApp = g.itemType === 'app';
      const langMeta = getDevGameLanguageMeta(g.language);
      const formatParts: string[] = [];
      if (g.hasApk) formatParts.push('APK');
      if (g.hasExe) formatParts.push('EXE');
      if (formatParts.length === 0 && g.hasInlineCode) formatParts.push(langMeta.shortLabel);
      return {
        key: `dev-${g.id}`,
        rawId: g.id,
        source: 'dev',
        title: g.title,
        description: g.description,
        priceUollar: g.priceUollar,
        salesCount: g.salesCount,
        createdAt: g.createdAt,
        sellerName: g.sellerName,
        sellerUsername: g.sellerUsername,
        coverImage: g.coverImage,
        categoryLabel: isApp
          ? isEn
            ? 'App'
            : 'تطبيق'
          : isEn
          ? 'Game'
          : 'لعبة',
        formatLabel: formatParts.join(' / ') || undefined,
        owned: ownedDevIds.has(g.id),
        isMine: g.sellerUid === currentMemberUid,
        targetSection: isApp ? 'apps' : 'games',
        fallbackIcon: isApp ? AppWindow : Gamepad2,
      };
    });

    const digItems: UnifiedStoreItem[] = visibleDigitalProducts.map((p) => {
      const meta = getDigitalCategoryMeta(p.category);
      return {
        key: `dig-${p.id}`,
        rawId: p.id,
        source: 'digital',
        title: p.title,
        description: p.description,
        priceUollar: p.priceUollar,
        salesCount: p.salesCount,
        createdAt: p.createdAt,
        sellerName: p.sellerName,
        sellerUsername: p.sellerUsername,
        coverImage: p.coverImage,
        categoryLabel: isEn ? meta.en : meta.ar,
        owned: ownedDigitalIds.has(p.id),
        isMine: p.sellerUid === currentMemberUid,
        targetSection: getDigitalSectionForCategory(p.category),
        fallbackIcon: meta.icon,
      };
    });

    const q = searchQuery.trim().toLowerCase();
    const merged = [...devItems, ...digItems].filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        (item.formatLabel?.toLowerCase().includes(q) ?? false) ||
        item.sellerName.toLowerCase().includes(q) ||
        item.sellerUsername.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'popular') {
      return merged.sort((a, b) => b.salesCount - a.salesCount);
    }
    if (sortMode === 'price_asc') {
      return merged.sort((a, b) => a.priceUollar - b.priceUollar);
    }
    if (sortMode === 'price_desc') {
      return merged.sort((a, b) => b.priceUollar - a.priceUollar);
    }
    return merged.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [
    visibleDevGames,
    visibleDigitalProducts,
    ownedDevIds,
    ownedDigitalIds,
    currentMemberUid,
    searchQuery,
    sortMode,
    isEn,
  ]);

  const isDevSection = activeSection === 'apps' || activeSection === 'games';
  const digitalCategoryFilter = SECTION_TO_DIGITAL_CATEGORY[activeSection];

  return (
    <div className="space-y-6">
      {/* ustore Header */}
      <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-6 space-y-5 transition-colors">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <h2
                dir="ltr"
                className="text-xl sm:text-2xl font-pixel font-bold tracking-tight text-zinc-950 dark:text-white"
              >
                ustore
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {isEn
                ? 'One marketplace for digital products, apps, books, study booklets, WhatsApp stickers, games, courses & templates.'
                : 'سوق واحد موحّد يضم المنتجات الرقمية، التطبيقات، الكتب، الملازم، ملصقات الواتس، الألعاب، الكورسات والقوالب.'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {counts.apps} {isEn ? 'apps' : 'تطبيق'} · {counts.games}{' '}
              {isEn ? 'games' : 'لعبة'} · {counts.books}{' '}
              {isEn ? 'books' : 'كتاب'} · {counts.booklets}{' '}
              {isEn ? 'booklets' : 'ملزمة'} · {counts.stickers}{' '}
              {isEn ? 'stickers' : 'ملصقات واتس'} · {counts.digital}{' '}
              {isEn ? 'digital items' : 'منتج رقمي'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a]">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Your Balance' : 'رصيدك المتاح'}
              </p>
              <p
                dir="ltr"
                className="text-sm sm:text-base font-mono-num font-bold text-emerald-700 dark:text-emerald-400"
              >
                {isAdmin ? '∞ uollar' : `${formatU(roundU(uollarBalance))} uollar`}
              </p>
            </div>
            {onOpenConvertUollar && (
              <button
                type="button"
                onClick={onOpenConvertUollar}
                className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white text-xs font-bold text-zinc-950 dark:text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{isEn ? 'Convert U' : 'حوّل U إلى uollar'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Publish Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleQuickCreateDigital('ebook')}
            className="min-h-[44px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {isEn ? 'Add Book / Booklet / Digital' : 'إضافة كتاب / ملزمة / منتج رقمي'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleQuickCreateDigital('sticker')}
            className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#151515] border border-zinc-300 dark:border-[#303030] hover:border-emerald-500 text-zinc-950 dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Sticker className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isEn ? 'Sell WhatsApp Stickers' : 'بيع ملصقات واتس'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleQuickCreateDev('app')}
            className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#151515] border border-zinc-300 dark:border-[#303030] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? 'Upload App / Game' : 'رفع تطبيق أو لعبة (APK / EXE)'}</span>
          </button>
        </div>

        {/* Category Navigation Bar */}
        <div
          role="tablist"
          aria-label={isEn ? 'ustore sections' : 'أقسام ustore'}
          className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {sections.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectSection(sec.id)}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isEn ? sec.en : sec.ar}</span>
                <span
                  className={`font-mono-num text-[11px] ${
                    active ? 'opacity-80' : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {sec.count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section Body */}
      {activeSection === 'all' && (
        <div className="space-y-6">
          {/* Quick Department Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
            {showcaseCategories.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => selectSection(card.id)}
                  className="text-start p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] hover:border-zinc-950 dark:hover:border-white/70 transition-colors space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Icon className="w-5 h-5 text-zinc-900 dark:text-white" />
                    <span className="text-xs font-mono-num font-bold text-zinc-500 dark:text-zinc-400">
                      {card.count}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-950 dark:text-white">
                      {isEn ? card.en : card.ar}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isEn ? card.hintEn : card.hintAr}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Unified Search & Sort */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search apps, books, booklets, games, sellers...'
                    : 'ابحث عن تطبيق، كتاب، ملزمة، لعبة أو بائع...'
                }
                className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white transition-colors"
              />
            </div>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as UStoreSortMode)}
              aria-label={isEn ? 'Sort listings' : 'ترتيب العناصر'}
              className="min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-xs sm:text-sm font-bold text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white cursor-pointer"
            >
              <option value="newest">{isEn ? 'Newest' : 'الأحدث'}</option>
              <option value="popular">{isEn ? 'Best Selling' : 'الأكثر مبيعاً'}</option>
              <option value="price_asc">{isEn ? 'Price: Low to High' : 'الأقل سعراً'}</option>
              <option value="price_desc">{isEn ? 'Price: High to Low' : 'الأعلى سعراً'}</option>
            </select>
          </div>

          {/* Unified Listings Grid */}
          {unifiedItems.length === 0 ? (
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-dashed border-zinc-300 dark:border-[#2d2d2d] rounded-2xl p-8 text-center space-y-3">
              <Store className="w-8 h-8 mx-auto text-zinc-400" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {searchQuery.trim()
                  ? isEn
                    ? 'No matching listings found in ustore.'
                    : 'لا توجد عناصر مطابقة لبحثك في ustore.'
                  : isEn
                  ? 'ustore is ready for your first listing.'
                  : 'قسم ustore جاهز لأول منتج رقمي أو تطبيق أو كتاب أو ملزمة.'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Upload an app/game (APK/EXE) or list a book, booklet, course, or template priced in uollar.'
                  : 'يمكنك نشر كتاب أو ملزمة أو كورس أو رفع تطبيق أو لعبة بصيغة APK أو EXE بعملة uollar.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleQuickCreateDigital('booklet')}
                  className="min-h-[42px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Add Booklet / Book' : 'إضافة ملزمة أو كتاب'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickCreateDev('game')}
                  className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#303030] text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Upload App / Game' : 'رفع تطبيق أو لعبة'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {unifiedItems.map((item) => (
                <UStorePreviewCard
                  key={item.key}
                  item={item}
                  isEn={isEn}
                  onNotify={onNotify}
                  onOpen={() => {
                    selectSection(item.targetSection);
                    setLocalFocusTarget({
                      kind: item.source === 'dev' ? 'app' : 'product',
                      id: item.rawId,
                      nonce: Date.now(),
                    });
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {isDevSection && (
        <DevGamesMarketplace
          currentMemberUid={currentMemberUid}
          uollarBalance={uollarBalance}
          isAdmin={isAdmin}
          canModerate={canModerate}
          lang={lang}
          games={devGames}
          orders={devGameOrders}
          onOpenConvertUollar={onOpenConvertUollar}
          onCreateGame={onCreateDevGame}
          onToggleGameActive={onToggleDevGameActive}
          onDeleteGame={onDeleteDevGame}
          onPurchaseGame={onPurchaseDevGame}
          onFetchSecret={onFetchDevGameSecret}
          initialTypeFilter={activeSection === 'apps' ? 'app' : 'game'}
          filterNonce={devFilterNonce}
          openCreateNonce={openDevCreateNonce}
          defaultItemType={defaultDevItemType}
          focusGameId={localFocusTarget?.kind === 'app' ? localFocusTarget.id : null}
          focusNonce={localFocusTarget?.kind === 'app' ? localFocusTarget.nonce : 0}
          onNotify={onNotify}
        />
      )}

      {!isDevSection && activeSection !== 'all' && digitalCategoryFilter !== undefined && (
        <DigitalProductsPanel
          currentMemberUid={currentMemberUid}
          uollarBalance={uollarBalance}
          isAdmin={isAdmin}
          canModerate={canModerate}
          lang={lang}
          products={digitalProducts}
          orders={digitalOrders}
          onOpenConvertUollar={onOpenConvertUollar}
          onCreateProduct={onCreateDigitalProduct}
          onToggleProductActive={onToggleDigitalProductActive}
          onDeleteProduct={onDeleteDigitalProduct}
          onPurchaseProduct={onPurchaseDigitalProduct}
          onFetchSecret={onFetchDigitalProductSecret}
          initialCategory={digitalCategoryFilter}
          categoryNonce={categoryNonce}
          openCreateNonce={openDigitalCreateNonce}
          defaultCreateCategory={defaultDigitalCreateCat}
          focusProductId={
            localFocusTarget?.kind === 'product' ? localFocusTarget.id : null
          }
          focusNonce={localFocusTarget?.kind === 'product' ? localFocusTarget.nonce : 0}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}

function UStorePreviewCard({
  item,
  isEn,
  onOpen,
  onNotify,
}: {
  item: UnifiedStoreItem;
  isEn: boolean;
  onOpen: () => void;
  onNotify?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = item.fallbackIcon;
  const shareUrl =
    item.source === 'dev'
      ? buildShareAppUrl(item.rawId)
      : buildShareProductUrl(item.rawId);

  return (
    <article className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl overflow-hidden flex flex-col transition-colors hover:border-zinc-400 dark:hover:border-zinc-600">
      <div className="aspect-video w-full bg-zinc-200 dark:bg-[#171717] overflow-hidden flex items-center justify-center">
        {item.coverImage && !imgFailed ? (
          <img
            src={item.coverImage}
            alt={item.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <Icon className="w-10 h-10 text-zinc-400 dark:text-zinc-600" />
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <span>{item.categoryLabel}</span>
            {item.formatLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{item.formatLabel}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {item.salesCount} {isEn ? 'sales' : 'مبيع'}
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white line-clamp-1">
            {item.title}
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="mt-auto pt-3 border-t border-zinc-200 dark:border-[#202020] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p
              dir="ltr"
              className="text-sm font-mono-num font-bold text-zinc-950 dark:text-white"
            >
              {formatU(item.priceUollar)} uollar
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              {item.sellerName}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <ShareLinkButton
              url={shareUrl}
              isEn={isEn}
              iconOnly
              label={isEn ? 'Share link' : 'مشاركة الرابط'}
              onCopied={onNotify}
            />
            <button
              type="button"
              onClick={onOpen}
              className="min-h-[40px] px-3.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {(item.owned || item.isMine) && <Check className="w-3.5 h-3.5" />}
              <span>
                {item.owned
                  ? isEn
                    ? 'Open'
                    : 'افتح'
                  : item.isMine
                  ? isEn
                    ? 'Manage'
                    : 'إدارة'
                  : isEn
                  ? 'View & Buy'
                  : 'عرض وشراء'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
