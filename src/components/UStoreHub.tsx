import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Film,
  Gamepad2,
  GraduationCap,
  LayoutGrid,
  LayoutTemplate,
  NotebookPen,
  Package,
  Palette,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Sticker,
  Store,
  X,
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
  MemberProfile,
  UserAccount,
} from '../types';
import {
  AccountAndStoreUpdateInput,
  StoreCustomizerModal,
  StoreCustomizerTab,
} from './StoreCustomizerModal';
import {
  getStoreTypeMeta,
  ResolvedStoreThemeStyles,
  resolveStoreThemeStyles,
  STORE_TYPES,
  StoreThemeConfig,
  StoreTypeId,
} from '../storeTheme';
import { UserAvatar } from './UserAvatar';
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
  | 'my_store'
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
  currentUser?: UserAccount;
  memberProfiles?: MemberProfile[];
  onUpdateAccountAndStore?: (
    updates: AccountAndStoreUpdateInput
  ) => Promise<string | null> | string | null;
  openMyStoreNonce?: number;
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
  sellerUid: string;
  sellerName: string;
  sellerUsername: string;
  storeName: string;
  storeHandle: string;
  storeType: StoreTypeId;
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
  currentUser,
  memberProfiles,
  onUpdateAccountAndStore,
  openMyStoreNonce,
  onNotify,
}: UStoreHubProps) {
  const isEn = lang === 'en';
  const [activeSection, setActiveSection] = useState<UStoreSection>('all');
  const [showHub, setShowHub] = useState(true);
  const topRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<UStoreSortMode>('newest');
  const [storeTypeFilter, setStoreTypeFilter] = useState<'all' | StoreTypeId>('all');
  const [selectedSellerUid, setSelectedSellerUid] = useState<string | null>(null);
  const [showStoreCustomizer, setShowStoreCustomizer] = useState(false);
  const [customizerTab, setCustomizerTab] = useState<StoreCustomizerTab>('design');
  const openStoreCustomizer = (tab: StoreCustomizerTab) => {
    setCustomizerTab(tab);
    setShowStoreCustomizer(true);
  };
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
  const lastOpenMyStoreNonceRef = useRef<number>(0);

  useEffect(() => {
    if (!openMyStoreNonce || openMyStoreNonce === lastOpenMyStoreNonceRef.current) return;
    lastOpenMyStoreNonceRef.current = openMyStoreNonce;
    setSelectedSellerUid(null);
    setShowHub(false);
    setActiveSection('my_store');
  }, [openMyStoreNonce]);

  useEffect(() => {
    if (!focusTarget || focusTarget.nonce === lastExternalFocusRef.current) return;
    lastExternalFocusRef.current = focusTarget.nonce;
    setShowHub(false);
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

  const memberStoresByUid = useMemo(() => {
    const map: Record<
      string,
      {
        name: string;
        username: string;
        avatar?: string;
        storeName?: string;
        storeHandle?: string;
        storeBio?: string;
        storeType?: StoreTypeId;
        storeTheme?: StoreThemeConfig;
      }
    > = {};
    for (const m of memberProfiles ?? []) {
      map[m.uid] = {
        name: m.name,
        username: m.username,
        avatar: m.avatar,
        storeName: m.storeName,
        storeHandle: m.storeHandle,
        storeBio: m.storeBio,
        storeType: m.storeType,
        storeTheme: m.storeTheme,
      };
    }
    if (currentUser) {
      map[currentMemberUid] = {
        name: currentUser.name,
        username: currentUser.username,
        avatar: currentUser.avatar,
        storeName: currentUser.storeName,
        storeHandle: currentUser.storeHandle,
        storeBio: currentUser.storeBio,
        storeType: currentUser.storeType,
        storeTheme: currentUser.storeTheme,
      };
    }
    return map;
  }, [memberProfiles, currentUser, currentMemberUid]);

  const myStoreName = currentUser?.storeName?.trim() || '';
  const myStoreDisplayTitle =
    myStoreName ||
    (currentUser
      ? isEn
        ? `${currentUser.name}'s Store`
        : `متجر ${currentUser.name}`
      : isEn
      ? 'My Store'
      : 'متجري');
  const myStoreHandle =
    currentUser?.storeHandle?.trim() || currentUser?.username || 'store';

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
    const myDigitalCount = digitalProducts.filter(
      (p) => p.sellerUid === currentMemberUid
    ).length;
    const myDevCount = devGames.filter(
      (g) => g.sellerUid === currentMemberUid
    ).length;
    return {
      total: visibleDevGames.length + visibleDigitalProducts.length,
      myStore: myDigitalCount + myDevCount,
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
  }, [visibleDevGames, visibleDigitalProducts, digitalProducts, devGames, currentMemberUid]);

  const sections: {
    id: UStoreSection;
    ar: string;
    en: string;
    count: number;
    icon: typeof Store;
  }[] = [
    { id: 'all', ar: 'الكل', en: 'All', count: counts.total, icon: LayoutGrid },
    { id: 'my_store', ar: 'متجري', en: 'My Store', count: counts.myStore, icon: Store },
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
    setShowHub(false);
    setActiveSection(next);
    if (next !== 'all') {
      setSelectedSellerUid(null);
    }
    if (next === 'apps' || next === 'games') {
      setDevFilterNonce((n) => n + 1);
    } else if (next in SECTION_TO_DIGITAL_CATEGORY) {
      setCategoryNonce((n) => n + 1);
    }
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 25);
  };

  const backToUStoreHub = () => {
    setSelectedSellerUid(null);
    setStoreTypeFilter('all');
    setSearchQuery('');
    setActiveSection('all');
    setShowHub(true);
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 20);
  };

  const handleQuickCreateDigital = (cat: DigitalProductCategory = 'ebook') => {
    setShowHub(false);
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
    setShowHub(false);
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
      const memberMeta = memberStoresByUid[g.sellerUid];
      return {
        key: `dev-${g.id}`,
        rawId: g.id,
        source: 'dev',
        title: g.title,
        description: g.description,
        priceUollar: g.priceUollar,
        salesCount: g.salesCount,
        createdAt: g.createdAt,
        sellerUid: g.sellerUid,
        sellerName: g.sellerName,
        sellerUsername: g.sellerUsername,
        storeName: memberMeta?.storeName?.trim() || g.sellerName,
        storeHandle: memberMeta?.storeHandle?.trim() || g.sellerUsername,
        storeType: getStoreTypeMeta(memberMeta?.storeType).id,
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
      const memberMeta = memberStoresByUid[p.sellerUid];
      return {
        key: `dig-${p.id}`,
        rawId: p.id,
        source: 'digital',
        title: p.title,
        description: p.description,
        priceUollar: p.priceUollar,
        salesCount: p.salesCount,
        createdAt: p.createdAt,
        sellerUid: p.sellerUid,
        sellerName: p.sellerName,
        sellerUsername: p.sellerUsername,
        storeName: p.storeName?.trim() || memberMeta?.storeName?.trim() || p.sellerName,
        storeHandle: memberMeta?.storeHandle?.trim() || p.sellerUsername,
        storeType: getStoreTypeMeta(memberMeta?.storeType).id,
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
      if (selectedSellerUid && item.sellerUid !== selectedSellerUid) return false;
      if (!selectedSellerUid && activeSection === 'all' && storeTypeFilter !== 'all') {
        if (item.storeType !== storeTypeFilter) return false;
      }
      if (!q) return true;
      const storeTypeMeta = getStoreTypeMeta(item.storeType);
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        (item.formatLabel?.toLowerCase().includes(q) ?? false) ||
        item.storeName.toLowerCase().includes(q) ||
        item.storeHandle.toLowerCase().includes(q) ||
        storeTypeMeta.ar.toLowerCase().includes(q) ||
        storeTypeMeta.en.toLowerCase().includes(q) ||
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
    memberStoresByUid,
    selectedSellerUid,
    activeSection,
    storeTypeFilter,
    searchQuery,
    sortMode,
    isEn,
  ]);

  const myStoreItems = useMemo(
    () =>
      unifiedItems
        .filter((item) => item.sellerUid === currentMemberUid)
        .concat([]),
    [unifiedItems, currentMemberUid]
  );

  const myDigitalEarned = useMemo(
    () =>
      roundU(
        digitalOrders
          .filter((o) => o.sellerUid === currentMemberUid)
          .reduce((acc, o) => acc + o.priceUollar, 0) +
          devGameOrders
            .filter((o) => o.sellerUid === currentMemberUid)
            .reduce((acc, o) => acc + o.priceUollar, 0)
      ),
    [digitalOrders, devGameOrders, currentMemberUid]
  );

  const myTotalSalesCount = useMemo(
    () =>
      digitalProducts
        .filter((p) => p.sellerUid === currentMemberUid)
        .reduce((acc, p) => acc + p.salesCount, 0) +
      devGames
        .filter((g) => g.sellerUid === currentMemberUid)
        .reduce((acc, g) => acc + g.salesCount, 0),
    [digitalProducts, devGames, currentMemberUid]
  );

  const selectedSellerInfo = selectedSellerUid
    ? memberStoresByUid[selectedSellerUid]
    : undefined;

  const myStoreThemeStyles = useMemo(
    () => resolveStoreThemeStyles(currentUser?.storeTheme),
    [currentUser?.storeTheme]
  );

  const selectedSellerThemeStyles = useMemo(
    () => resolveStoreThemeStyles(selectedSellerInfo?.storeTheme),
    [selectedSellerInfo?.storeTheme]
  );

  const isDevSection = activeSection === 'apps' || activeSection === 'games';
  const digitalCategoryFilter = SECTION_TO_DIGITAL_CATEGORY[activeSection];
  const isHubView =
    showHub && activeSection === 'all' && !selectedSellerUid && !searchQuery.trim() && storeTypeFilter === 'all';
  const ChevronIcon = isEn ? ChevronRight : ChevronLeft;
  const BackArrowIcon = isEn ? ArrowLeft : ArrowRight;

  const activeSectionMeta = sections.find((s) => s.id === activeSection) ?? sections[0];

  const hubCards: {
    id: UStoreSection;
    title: string;
    description: string;
    status: string;
    icon: typeof Store;
    accentClass: string;
  }[] = [
    {
      id: 'all',
      title: isEn ? 'Browse All Stores & Items' : 'تصفح كل المتاجر والمنتجات',
      description: isEn
        ? 'Search, filter by store type, and discover every listing.'
        : 'ابحث وتصفّح حسب نوع المتجر وشاهد كل المنتجات المعروضة.',
      status: `${counts.total} ${isEn ? 'item(s) available' : 'منتج متاح الآن'}`,
      icon: LayoutGrid,
      accentClass: 'bg-zinc-950/5 dark:bg-white/10 text-zinc-950 dark:text-white border-zinc-300/70 dark:border-white/15',
    },
    {
      id: 'my_store',
      title: isEn ? 'My Store' : 'متجري الشخصي',
      description: isEn
        ? 'Customize your store theme, name, type, and upload products.'
        : 'خصّص اسم وتصميم ونوع متجرك وارفع منتجاتك الرقمية.',
      status: `${counts.myStore} ${isEn ? 'product(s)' : 'منتج'} · ${myTotalSalesCount} ${isEn ? 'sales' : 'مبيع'}`,
      icon: Store,
      accentClass: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
    },
    {
      id: 'digital',
      title: isEn ? 'All Digital Products' : 'كل المنتجات الرقمية',
      description: isEn
        ? 'Books, booklets, stickers, courses, templates, tools & more.'
        : 'كتب، ملازم، ملصقات، كورسات، قوالب، أدوات وموارد جاهزة.',
      status: `${counts.digital} ${isEn ? 'digital item(s)' : 'منتج رقمي'}`,
      icon: Package,
      accentClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    },
    {
      id: 'books',
      title: isEn ? 'Books & E-books' : 'كتب إلكترونية',
      description: isEn ? 'Guides, references, and digital books.' : 'كتب رقمية ومراجع وملفات PDF.',
      status: `${counts.books} ${isEn ? 'book(s)' : 'كتاب'}`,
      icon: BookOpen,
      accentClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
    },
    {
      id: 'booklets',
      title: isEn ? 'Booklets & Study Notes' : 'ملازم وملخصات دراسية',
      description: isEn ? 'Study sheets, summaries, and exam packs.' : 'ملخصات وملازم دراسية ومراجعات.',
      status: `${counts.booklets} ${isEn ? 'booklet(s)' : 'ملزمة'}`,
      icon: NotebookPen,
      accentClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    },
    {
      id: 'stickers',
      title: isEn ? 'WhatsApp Stickers' : 'ملصقات واتس',
      description: isEn ? 'Ready sticker packs delivered via safe link.' : 'حزم استيكرات واتساب جاهزة للتحميل.',
      status: `${counts.stickers} ${isEn ? 'pack(s)' : 'حزمة'}`,
      icon: Sticker,
      accentClass: 'bg-green-600/10 text-green-700 dark:text-green-400 border-green-600/25',
    },
    {
      id: 'apps',
      title: isEn ? 'Apps (APK / EXE)' : 'تطبيقات (APK / EXE)',
      description: isEn ? 'Android & desktop apps published by members.' : 'تطبيقات موبايل وكمبيوتر من المطورين.',
      status: `${counts.apps} ${isEn ? 'app(s)' : 'تطبيق'}`,
      icon: AppWindow,
      accentClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/20',
    },
    {
      id: 'games',
      title: isEn ? 'Games & Source Code' : 'ألعاب وأكواد',
      description: isEn ? 'Indie games and playable builds.' : 'ألعاب موبايل وكمبيوتر أو سورس كود.',
      status: `${counts.games} ${isEn ? 'game(s)' : 'لعبة'}`,
      icon: Gamepad2,
      accentClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20',
    },
    {
      id: 'courses',
      title: isEn ? 'Courses & Lessons' : 'كورسات وشروحات',
      description: isEn ? 'Educational packs and tutorials.' : 'دروس ومحتوى تعليمي منظم.',
      status: `${counts.courses} ${isEn ? 'course(s)' : 'كورس'}`,
      icon: GraduationCap,
      accentClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
    },
    {
      id: 'templates',
      title: isEn ? 'Templates & Designs' : 'قوالب وتصاميم',
      description: isEn ? 'Ready design files, media packs & tools.' : 'ملفات تصميم وقوالب وموارد جاهزة.',
      status: `${counts.templates + counts.software + counts.media + counts.resources + counts.other} ${
        isEn ? 'item(s)' : 'ملف'
      }`,
      icon: LayoutTemplate,
      accentClass: 'bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-500/20',
    },
  ];

  return (
    <div ref={topRef} className="space-y-5 scroll-mt-20">
      {/* Compact ustore Header (Always visible) */}
      <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-5 space-y-4 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                dir="ltr"
                className="text-lg sm:text-xl font-pixel font-bold tracking-tight text-zinc-950 dark:text-white text-start"
              >
                ustore
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {isEn
                  ? 'Stores, digital products, apps, books & stickers'
                  : 'المتاجر، المنتجات الرقمية، التطبيقات، الكتب والملصقات'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a]">
              <p
                dir="ltr"
                className="text-xs sm:text-sm font-mono-num font-bold text-emerald-700 dark:text-emerald-400"
              >
                {isAdmin ? '∞ uollar' : `${formatU(roundU(uollarBalance))} uollar`}
              </p>
            </div>
            {onOpenConvertUollar && (
              <button
                type="button"
                onClick={onOpenConvertUollar}
                className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white text-xs font-bold text-zinc-950 dark:text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{isEn ? 'Convert U' : 'تحويل U'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Focused Back Bar + Quick Category Switcher (when inside a section) */}
        {!isHubView && (
          <div className="space-y-2.5 pt-2 border-t border-zinc-200 dark:border-[#202020]">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={backToUStoreHub}
                className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <BackArrowIcon className="w-4 h-4" />
                <span>{isEn ? 'All Categories' : 'الأقسام'}</span>
              </button>
              <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                {selectedSellerUid
                  ? selectedSellerInfo?.storeName?.trim() || selectedSellerInfo?.name || (isEn ? 'Storefront' : 'متجر عضو')
                  : isEn
                  ? activeSectionMeta.en
                  : activeSectionMeta.ar}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={isEn ? 'ustore sections' : 'أقسام ustore'}
              className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
            >
              {sections.map((sec) => {
                const Icon = sec.icon;
                const active = activeSection === sec.id && !selectedSellerUid;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectSection(sec.id)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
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
          </div>
        )}
      </section>

      {/* === CLEAN CARD HUB VIEW === */}
      {isHubView && (
        <div className="space-y-4">
          {/* Quick Publish Row */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => handleQuickCreateDigital('ebook')}
              className="w-full sm:w-auto min-h-[42px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Add Book / Booklet / Digital' : 'إضافة كتاب / ملزمة / منتج رقمي'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickCreateDigital('sticker')}
              className="w-full sm:w-auto min-h-[42px] px-4 rounded-xl bg-zinc-50 dark:bg-[#141414] border border-zinc-200 dark:border-[#2c2c2c] hover:border-emerald-500 text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Sticker className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{isEn ? 'Sell WhatsApp Stickers' : 'بيع ملصقات واتس'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickCreateDev('app')}
              className="w-full sm:w-auto min-h-[42px] px-4 rounded-xl bg-zinc-50 dark:bg-[#141414] border border-zinc-200 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Upload App / Game' : 'رفع تطبيق أو لعبة'}</span>
            </button>
          </div>

          {/* Categorized Hub Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {hubCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  data-keep-shape="true"
                  onClick={() => selectSection(card.id)}
                  className="w-full p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] hover:border-zinc-950/35 dark:hover:border-white/30 hover:bg-white dark:hover:bg-[#141414] flex items-start gap-3.5 text-start transition-all cursor-pointer group"
                >
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${card.accentClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white truncate">
                        {card.title}
                      </h3>
                      <ChevronIcon className="w-4 h-4 text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white shrink-0 transition-colors" />
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                      {card.description}
                    </p>
                    <p className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 truncate pt-0.5">
                      {card.status}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Section Body (Browse All / Seller Storefront) */}
      {!isHubView && activeSection === 'all' && (
        <div className="space-y-6">
          {/* Personal Store Quick Banner */}
          {currentUser && !selectedSellerUid && (
            <section
              className={`rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-all ${myStoreThemeStyles.wrapperClass} ${myStoreThemeStyles.fontClass}`}
            >
              <div className="flex items-center gap-3 w-full sm:w-auto sm:flex-1 min-w-0">
                <UserAvatar
                  name={currentUser.name}
                  avatar={currentUser.avatar}
                  face={currentUser.cosmetics?.equippedFace}
                  size="lg"
                  isAdmin={isAdmin}
                />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div
                    className={`flex items-center gap-1.5 text-[11px] font-bold ${myStoreThemeStyles.accentTextOnWrapper}`}
                  >
                    <Store className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {isEn ? 'Your Personal Store' : 'متجرك الشخصي'}
                    </span>
                  </div>
                  <h3
                    className={`text-base sm:text-lg font-bold truncate ${myStoreThemeStyles.wrapperTextPrimary}`}
                  >
                    {myStoreDisplayTitle}
                  </h3>
                  <p
                    className={`text-xs leading-relaxed break-words ${myStoreThemeStyles.wrapperTextSecondary}`}
                  >
                    {(() => {
                      const typeMeta = getStoreTypeMeta(currentUser.storeType);
                      return `${typeMeta.emoji} ${isEn ? typeMeta.en : typeMeta.ar}`;
                    })()}{' '}
                    ·{' '}
                    <span dir="ltr" className="font-mono-num">
                      @{myStoreHandle}
                    </span>{' '}
                    · {counts.myStore} {isEn ? 'products' : 'منتج'}
                    {!myStoreName &&
                      ` · ${
                        isEn
                          ? 'Tap customize to name & style your store'
                          : 'اضغط تخصيص لتسمية وتصميم متجرك'
                      }`}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                {onUpdateAccountAndStore && (
                  <button
                    type="button"
                    onClick={() => openStoreCustomizer(myStoreName ? 'design' : 'identity')}
                    className={`min-h-[42px] px-3.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${myStoreThemeStyles.buttonRadiusClass} ${myStoreThemeStyles.secondaryButtonClass}`}
                  >
                    <Palette className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {myStoreName
                        ? isEn
                          ? 'Theme & Style'
                          : 'تخصيص المظهر'
                        : isEn
                        ? 'Name & Style'
                        : 'سمِّ متجرك'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveSection('my_store')}
                  className={`min-h-[42px] px-3.5 sm:px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${myStoreThemeStyles.buttonRadiusClass} ${myStoreThemeStyles.buttonClass} ${
                    onUpdateAccountAndStore ? '' : 'col-span-2'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {isEn ? 'My Store & Upload' : 'متجري ورفع منتج'}
                  </span>
                </button>
              </div>
            </section>
          )}

          {/* Selected Seller Storefront View (Themed with Seller's Custom Store Design) */}
          {selectedSellerUid && (
            <section
              className={`rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-5 transition-all ${selectedSellerThemeStyles.wrapperClass} ${selectedSellerThemeStyles.fontClass}`}
            >
              <div
                className={`rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${selectedSellerThemeStyles.headerBgClass}`}
              >
                <div className="flex items-center gap-3 w-full sm:w-auto sm:flex-1 min-w-0">
                  <UserAvatar
                    name={selectedSellerInfo?.name || 'Store'}
                    avatar={selectedSellerInfo?.avatar}
                    size="lg"
                  />
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <p
                      className={`text-[11px] font-bold inline-flex items-center gap-1 ${selectedSellerThemeStyles.accentTextOnWrapper}`}
                    >
                      <Store className="w-3.5 h-3.5 shrink-0" />
                      <span>{isEn ? 'Viewing Storefront' : 'أنت داخل متجر'}</span>
                    </p>
                    <p
                      className={`text-lg sm:text-xl font-bold truncate ${selectedSellerThemeStyles.wrapperTextPrimary}`}
                    >
                      {selectedSellerInfo?.storeName?.trim() ||
                        selectedSellerInfo?.name ||
                        (isEn ? 'Member Store' : 'متجر عضو')}
                    </p>
                    <p
                      dir="ltr"
                      className={`text-xs font-mono-num text-start truncate ${selectedSellerThemeStyles.wrapperTextSecondary}`}
                    >
                      @{selectedSellerInfo?.storeHandle?.trim() || selectedSellerInfo?.username || 'store'}
                    </p>
                    <p
                      className={`text-xs font-bold truncate ${selectedSellerThemeStyles.accentTextOnWrapper}`}
                    >
                      {(() => {
                        const typeMeta = getStoreTypeMeta(selectedSellerInfo?.storeType);
                        return `${typeMeta.emoji} ${isEn ? typeMeta.en : typeMeta.ar}`;
                      })()}
                    </p>
                    {selectedSellerInfo?.storeBio && (
                      <p
                        className={`text-xs line-clamp-2 leading-relaxed pt-0.5 ${selectedSellerThemeStyles.wrapperTextSecondary}`}
                      >
                        {selectedSellerInfo.storeBio}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSellerUid(null)}
                  className={`w-full sm:w-auto min-h-[40px] px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-all ${selectedSellerThemeStyles.buttonRadiusClass} ${selectedSellerThemeStyles.secondaryButtonClass}`}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Show All Stores' : 'عرض كل المتاجر'}</span>
                </button>
              </div>

              {unifiedItems.length === 0 ? (
                <div
                  className={`rounded-2xl p-8 text-center space-y-2 border border-dashed ${selectedSellerThemeStyles.kpiBoxClass}`}
                >
                  <Store
                    className={`w-8 h-8 mx-auto opacity-60 ${selectedSellerThemeStyles.wrapperTextSecondary}`}
                  />
                  <p className={`text-sm font-bold ${selectedSellerThemeStyles.wrapperTextPrimary}`}>
                    {isEn
                      ? 'This store has no visible products yet.'
                      : 'لا توجد منتجات معروضة حالياً في هذا المتجر.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {unifiedItems.map((item) => (
                    <UStorePreviewCard
                      key={item.key}
                      item={item}
                      isEn={isEn}
                      themeStyles={selectedSellerThemeStyles}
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
            </section>
          )}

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

          {/* Store Type Filter Bar */}
          {!selectedSellerUid && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                {isEn ? 'Browse by Store Type' : 'تصفح حسب نوع المتجر'}
              </p>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
                <button
                  type="button"
                  onClick={() => setStoreTypeFilter('all')}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    storeTypeFilter === 'all'
                      ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                      : 'bg-zinc-50 dark:bg-[#121212] border border-zinc-200 dark:border-[#262626] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                  }`}
                >
                  {isEn ? 'All Store Types' : 'كل الأنواع'}
                </button>
                {STORE_TYPES.map((t) => {
                  const active = storeTypeFilter === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStoreTypeFilter(t.id)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-red-600 text-white'
                          : 'bg-zinc-50 dark:bg-[#121212] border border-zinc-200 dark:border-[#262626] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                      }`}
                    >
                      <span aria-hidden="true">{t.emoji}</span>
                      <span>{isEn ? t.en : t.ar}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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

          {/* Unified Listings Grid (hidden when browsing a seller's themed storefront above) */}
          {!selectedSellerUid && (
            <>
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
                      onFilterSeller={(uid) => {
                        setSelectedSellerUid(uid);
                        setActiveSection('all');
                      }}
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
            </>
          )}
        </div>
      )}

      {/* === MY STORE TAB (Themed Storefront Canvas) === */}
      {activeSection === 'my_store' && (
        <section
          className={`rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-5 transition-all ${myStoreThemeStyles.wrapperClass} ${myStoreThemeStyles.fontClass}`}
        >
          <div
            className={`rounded-2xl p-4 sm:p-5 space-y-5 ${myStoreThemeStyles.headerBgClass}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex items-start gap-3.5 w-full sm:w-auto sm:flex-1 min-w-0">
                {currentUser && (
                  <UserAvatar
                    name={currentUser.name}
                    avatar={currentUser.avatar}
                    face={currentUser.cosmetics?.equippedFace}
                    size="xl"
                    isAdmin={isAdmin}
                  />
                )}
                <div className="flex-1 min-w-0 space-y-1">
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${myStoreThemeStyles.accentTextOnWrapper}`}
                  >
                    <Store className="w-4 h-4 shrink-0" />
                    <span>{isEn ? 'My Personal Storefront' : 'واجهة متجري الشخصي'}</span>
                  </div>
                  <h3
                    className={`text-xl sm:text-2xl font-bold truncate ${myStoreThemeStyles.wrapperTextPrimary}`}
                  >
                    {myStoreDisplayTitle}
                  </h3>
                  <p
                    className={`text-xs font-bold ${myStoreThemeStyles.accentTextOnWrapper}`}
                  >
                    {(() => {
                      const typeMeta = getStoreTypeMeta(currentUser?.storeType);
                      return `${typeMeta.emoji} ${isEn ? typeMeta.en : typeMeta.ar}`;
                    })()}
                  </p>
                  <p
                    dir="ltr"
                    className={`text-xs font-mono-num text-start ${myStoreThemeStyles.wrapperTextSecondary}`}
                  >
                    @{myStoreHandle}
                  </p>
                  {currentUser?.storeBio ? (
                    <p
                      className={`text-xs sm:text-sm leading-relaxed max-w-xl break-words ${myStoreThemeStyles.wrapperTextSecondary}`}
                    >
                      {currentUser.storeBio}
                    </p>
                  ) : (
                    <p className={`text-xs leading-relaxed ${myStoreThemeStyles.wrapperTextSecondary}`}>
                      {isEn
                        ? 'Add your custom store name, handle, theme, colors, and font so buyers love your storefront.'
                        : 'خصّص اسم متجرك وخلفيته وألوان الأزرار وشكل الكروت والخط ليظهر متجرك بشكل جذاب للمشترين.'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                {onUpdateAccountAndStore && (
                  <>
                    <button
                      type="button"
                      onClick={() => openStoreCustomizer('design')}
                      className={`w-full sm:w-auto min-h-[44px] px-4 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${myStoreThemeStyles.buttonRadiusClass} ${myStoreThemeStyles.secondaryButtonClass}`}
                    >
                      <Palette className="w-4 h-4 shrink-0" />
                      <span>{isEn ? 'Store Design' : 'تصميم المتجر'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openStoreCustomizer('identity')}
                      className={`w-full sm:w-auto min-h-[44px] px-4 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${myStoreThemeStyles.buttonRadiusClass} ${myStoreThemeStyles.secondaryButtonClass}`}
                    >
                      <Pencil className="w-4 h-4 shrink-0" />
                      <span>{isEn ? 'Name & Info' : 'الاسم والبيانات'}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleQuickCreateDigital('ebook')}
                  className={`w-full sm:w-auto min-h-[44px] px-4 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${myStoreThemeStyles.buttonRadiusClass} ${myStoreThemeStyles.buttonClass}`}
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>{isEn ? 'Upload Digital Product' : 'رفع منتج رقمي جديد'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-2">
              <div className={`rounded-xl p-3 ${myStoreThemeStyles.kpiBoxClass}`}>
                <p className={`text-[11px] ${myStoreThemeStyles.wrapperTextSecondary}`}>
                  {isEn ? 'Products' : 'المنتجات'}
                </p>
                <p
                  className={`text-lg sm:text-xl font-mono-num font-bold mt-0.5 ${myStoreThemeStyles.wrapperTextPrimary}`}
                >
                  {counts.myStore}
                </p>
              </div>
              <div className={`rounded-xl p-3 ${myStoreThemeStyles.kpiBoxClass}`}>
                <p className={`text-[11px] ${myStoreThemeStyles.wrapperTextSecondary}`}>
                  {isEn ? 'Sales' : 'المبيعات'}
                </p>
                <p
                  className={`text-lg sm:text-xl font-mono-num font-bold mt-0.5 ${myStoreThemeStyles.wrapperTextPrimary}`}
                >
                  {myTotalSalesCount}
                </p>
              </div>
              <div className={`rounded-xl p-3 ${myStoreThemeStyles.kpiBoxClass}`}>
                <p className={`text-[11px] ${myStoreThemeStyles.wrapperTextSecondary}`}>
                  {isEn ? 'Earned' : 'الأرباح'}
                </p>
                <p
                  dir="ltr"
                  className={`text-lg sm:text-xl font-mono-num font-bold mt-0.5 text-start ${
                    myStoreThemeStyles.isLightBg ? 'text-emerald-700' : 'text-emerald-400'
                  }`}
                >
                  {formatU(myDigitalEarned)} U$
                </p>
              </div>
            </div>
          </div>

          {myStoreItems.length === 0 ? (
            <div
              className={`border border-dashed p-8 sm:p-10 text-center space-y-3 ${myStoreThemeStyles.cardRadiusClass} ${myStoreThemeStyles.kpiBoxClass}`}
            >
              <Store
                className={`w-9 h-9 mx-auto opacity-70 ${myStoreThemeStyles.accentTextOnWrapper}`}
              />
              <p
                className={`text-sm sm:text-base font-bold ${myStoreThemeStyles.wrapperTextPrimary}`}
              >
                {isEn
                  ? 'Your store has no digital products yet'
                  : 'متجرك جاهز! ارفع أول منتج رقمي الآن'}
              </p>
              <p
                className={`text-xs max-w-md mx-auto ${myStoreThemeStyles.wrapperTextSecondary}`}
              >
                {isEn
                  ? 'Publish e-books, study booklets, WhatsApp sticker packs, templates, courses, or upload APK/EXE apps under your own store name.'
                  : 'انشر كتباً، ملازم، ملصقات واتس، قوالب، كورسات أو ارفع تطبيقات وألعاب باسم متجرك الخاص.'}
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2 pt-1">
                {onUpdateAccountAndStore && (
                  <button
                    type="button"
                    onClick={() => openStoreCustomizer('design')}
                    className={`min-h-[42px] px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${myStoreThemeStyles.buttonRadiusClass} ${myStoreThemeStyles.secondaryButtonClass}`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Customize Theme & Font' : 'تخصيص الألوان والخط'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleQuickCreateDigital('ebook')}
                  className={`min-h-[42px] px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${myStoreThemeStyles.buttonRadiusClass} ${myStoreThemeStyles.buttonClass}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Upload Digital Product' : 'رفع منتج رقمي'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickCreateDev('app')}
                  className={`min-h-[42px] px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${myStoreThemeStyles.buttonRadiusClass} ${myStoreThemeStyles.secondaryButtonClass}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Upload App / Game' : 'رفع تطبيق / لعبة'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myStoreItems.map((item) => (
                <UStorePreviewCard
                  key={item.key}
                  item={item}
                  isEn={isEn}
                  themeStyles={myStoreThemeStyles}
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
        </section>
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

      {!isDevSection &&
        activeSection !== 'all' &&
        activeSection !== 'my_store' &&
        digitalCategoryFilter !== undefined && (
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
          sellerStoreName={currentUser?.storeName}
          memberStoresByUid={memberStoresByUid}
          onOpenStoreSettings={
            onUpdateAccountAndStore ? () => openStoreCustomizer('design') : undefined
          }
          onOpenSellerStore={(sellerUid) => {
            setShowHub(false);
            setSelectedSellerUid(sellerUid);
            setActiveSection('all');
          }}
          onNotify={onNotify}
        />
      )}

      {currentUser && onUpdateAccountAndStore && (
        <StoreCustomizerModal
          open={showStoreCustomizer}
          user={currentUser}
          isAdmin={isAdmin}
          lang={lang}
          initialTab={customizerTab}
          onClose={() => setShowStoreCustomizer(false)}
          onSave={onUpdateAccountAndStore}
        />
      )}
    </div>
  );
}

function UStorePreviewCard({
  item,
  isEn,
  themeStyles,
  onOpen,
  onFilterSeller,
  onNotify,
}: {
  item: UnifiedStoreItem;
  isEn: boolean;
  themeStyles?: ResolvedStoreThemeStyles;
  onOpen: () => void;
  onFilterSeller?: (sellerUid: string) => void;
  onNotify?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = item.fallbackIcon;
  const shareUrl =
    item.source === 'dev'
      ? buildShareAppUrl(item.rawId)
      : buildShareProductUrl(item.rawId);

  const cardShellClass = themeStyles
    ? `${themeStyles.cardRadiusClass} ${themeStyles.cardClass}`
    : 'bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl hover:border-zinc-400 dark:hover:border-zinc-600';
  const titleClass = themeStyles
    ? themeStyles.cardTextPrimary
    : 'text-zinc-950 dark:text-white';
  const metaClass = themeStyles
    ? themeStyles.cardTextSecondary
    : 'text-zinc-500 dark:text-zinc-400';
  const descClass = themeStyles
    ? themeStyles.cardTextSecondary
    : 'text-zinc-600 dark:text-zinc-400';
  const dividerClass = themeStyles
    ? themeStyles.cardDividerClass
    : 'border-zinc-200 dark:border-[#202020]';
  const priceClass = themeStyles
    ? themeStyles.accentTextOnCard
    : 'text-zinc-950 dark:text-white';
  const btnClass = themeStyles
    ? `${themeStyles.buttonRadiusClass} ${themeStyles.buttonClass}`
    : 'rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90';
  const mediaBgClass = themeStyles
    ? themeStyles.isLightCard
      ? 'bg-zinc-100'
      : 'bg-black/35'
    : 'bg-zinc-200 dark:bg-[#171717]';

  return (
    <article
      className={`overflow-hidden flex flex-col transition-all ${cardShellClass}`}
    >
      <div
        className={`aspect-video w-full overflow-hidden flex items-center justify-center ${mediaBgClass}`}
      >
        {item.coverImage && !imgFailed ? (
          <img
            src={item.coverImage}
            alt={item.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <Icon className={`w-10 h-10 opacity-50 ${metaClass}`} />
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="space-y-1">
          <div className={`flex items-center gap-1.5 text-xs ${metaClass}`}>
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
          <h3 className={`text-sm sm:text-base font-bold line-clamp-1 ${titleClass}`}>
            {item.title}
          </h3>
          <p className={`text-xs line-clamp-2 leading-relaxed ${descClass}`}>
            {item.description}
          </p>
        </div>

        <div
          className={`mt-auto pt-3 border-t flex items-center justify-between gap-3 ${dividerClass}`}
        >
          <div className="min-w-0">
            <p dir="ltr" className={`text-sm font-mono-num font-bold ${priceClass}`}>
              {formatU(item.priceUollar)} uollar
            </p>
            {onFilterSeller ? (
              <button
                type="button"
                onClick={() => onFilterSeller(item.sellerUid)}
                className={`text-[11px] truncate max-w-full inline-flex items-center gap-1 cursor-pointer transition-colors hover:opacity-80 ${metaClass}`}
                title={isEn ? 'View seller store' : 'عرض متجر البائع'}
              >
                <Store className="w-3 h-3 shrink-0" />
                <span className="truncate">{item.storeName}</span>
              </button>
            ) : (
              <p className={`text-[11px] truncate inline-flex items-center gap-1 ${metaClass}`}>
                <Store className="w-3 h-3 shrink-0" />
                <span className="truncate">{item.storeName}</span>
              </p>
            )}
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
              className={`min-h-[40px] px-3.5 text-xs font-bold transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${btnClass}`}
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
