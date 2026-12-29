import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Crosshair,
  Download,
  ExternalLink,
  Flame,
  Loader2,
  Lock,
  MessageSquarePlus,
  Pin,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Store,
  Unlock,
  Users,
  Vote,
  X,
} from 'lucide-react';
import {
  EGYPTIAN_PROVERBS_BOX_PRICE,
  EGYPTIAN_PROVERBS_WIKI_URL,
  EgyptianProverbEntry,
  fetchRandomEgyptianProverb,
  loadSavedProverbs,
  saveDiscoveredProverb,
} from '../egyptianProverbs';
import {
  formatTimestampLocalized,
  getBackstageAssetLocalized,
  getCommunityPollLocalized,
  getStoreItemLocalized,
  getTierLabelLocalized,
  getTitleTextLocalized,
} from '../i18n';
import { formatU, roundU } from '../storage';
import {
  ADMIN_ELGAMED_TITLE_ID,
  BACKSTAGE_PACK_ASSETS,
  COLLECTIBLE_67_ID,
  COMMUNITY_POLLS,
  DEFAULT_FACE,
  getStoreItemById,
  MYSTERY_DROP_PRICE,
  PUBLIC_STORE_CATALOG,
  STORE_CATALOG,
  StoreCatalogItem,
  VERIFIED_BLUE_BADGE_ID,
  VERIFIED_BLUE_BADGE_PRICE,
  VERIFIED_GOLD_BADGE_ID,
} from '../storeCatalog';
import {
  AppLanguage,
  CommunityState,
  DigitalOrderRecord,
  DigitalProductRecord,
  DigitalProductSecret,
  ProfileAccentTheme,
  ProfileFrameStyle,
  UserAccount,
  UserCosmetics,
} from '../types';
import {
  CreateDigitalProductInput,
  DigitalProductsPanel,
} from './DigitalProductsPanel';
import { Figure67ThreeD } from './Figure67ThreeD';
import { ProfileBadgeList, VerifiedCheckBadge } from './ProfileBadges';

export type HubSection = 'shop' | 'digital' | 'locker' | 'community' | 'perks';
type ShopFilter = 'all' | 'starter' | 'mid' | 'rare' | 'limited';

interface StoreCommunityHubProps {
  user: UserAccount;
  cosmetics: UserCosmetics;
  community: CommunityState;
  initialSection?: HubSection;
  lang?: AppLanguage;
  soundEnabled?: boolean;
  currentMemberUid?: string;
  canModerate?: boolean;
  digitalProducts?: DigitalProductRecord[];
  digitalOrders?: DigitalOrderRecord[];
  onCreateDigitalProduct?: (
    input: CreateDigitalProductInput
  ) => Promise<string | null> | string | null;
  onToggleDigitalProductActive?: (
    product: DigitalProductRecord,
    active: boolean
  ) => Promise<string | null> | string | null;
  onDeleteDigitalProduct?: (
    product: DigitalProductRecord
  ) => Promise<string | null> | string | null;
  onPurchaseDigitalProduct?: (
    product: DigitalProductRecord
  ) => Promise<string | null> | string | null;
  onFetchDigitalProductSecret?: (
    productId: string
  ) => Promise<DigitalProductSecret | null>;
  onPurchaseItem: (item: StoreCatalogItem, inputText?: string) => string | null;
  onOpenMysteryDrop: () => { error?: string; rewardName?: string; refundAmount?: number };
  onOpenProverbsBox: (proverbTitle: string) => string | null;
  onOpenGames?: () => void;
  onOpenConvertUollar?: () => void;
  onUpdateCosmetics: (next: Partial<UserCosmetics>) => void;
  onCastPollVote: (pollId: string, optionId: string) => void;
  onToggleUpvotePost: (postId: string) => void;
}

export function StoreCommunityHub({
  user,
  cosmetics,
  community,
  initialSection = 'shop',
  lang = 'ar',
  soundEnabled = true,
  currentMemberUid = '',
  canModerate = false,
  digitalProducts = [],
  digitalOrders = [],
  onCreateDigitalProduct,
  onToggleDigitalProductActive,
  onDeleteDigitalProduct,
  onPurchaseDigitalProduct,
  onFetchDigitalProductSecret,
  onPurchaseItem,
  onOpenMysteryDrop,
  onOpenProverbsBox,
  onOpenGames,
  onOpenConvertUollar,
  onUpdateCosmetics,
  onCastPollVote,
  onToggleUpvotePost,
}: StoreCommunityHubProps) {
  const isEn = lang === 'en';
  const uollarBalance = roundU(user.uollarBalance ?? 0);
  const [section, setSection] = useState<HubSection>(initialSection);
  const [showHub, setShowHub] = useState(true);
  const [shopFilter, setShopFilter] = useState<ShopFilter>('all');
  const [promptItem, setPromptItem] = useState<StoreCatalogItem | null>(null);
  const [promptInput, setPromptInput] = useState('');
  const [promptError, setPromptError] = useState<string | null>(null);
  const [mysteryResult, setMysteryResult] = useState<string | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [proverbQuery, setProverbQuery] = useState('');
  const [proverbLoading, setProverbLoading] = useState(false);
  const [proverbError, setProverbError] = useState<string | null>(null);
  const [activeProverb, setActiveProverb] = useState<EgyptianProverbEntry | null>(null);
  const [savedProverbs, setSavedProverbs] = useState<EgyptianProverbEntry[]>(() =>
    loadSavedProverbs(user.id)
  );
  const [showProverbHistory, setShowProverbHistory] = useState(false);
  const [showProverbStory, setShowProverbStory] = useState(false);

  useEffect(() => {
    setSavedProverbs(loadSavedProverbs(user.id));
  }, [user.id]);

  const nowMs = Date.now();

  const equippedTitleText = getTitleTextLocalized(
    cosmetics.equippedTitleId ? getStoreItemById(cosmetics.equippedTitleId) : undefined,
    lang
  );

  const ownedBadges = STORE_CATALOG.filter(
    (i) => i.kind === 'badge' && cosmetics.ownedItems.includes(i.id)
  );
  const ownedTitles = STORE_CATALOG.filter(
    (i) => i.kind === 'title' && cosmetics.ownedItems.includes(i.id)
  );
  const ownedFaces = [
    DEFAULT_FACE,
    ...STORE_CATALOG.filter(
      (i) => i.kind === 'face' && cosmetics.ownedItems.includes(i.id) && i.faceValue
    ).map((i) => i.faceValue as string),
  ];

  const handleToggleBadge = (badgeId: string) => {
    const isEquipped = cosmetics.equippedBadges.includes(badgeId);
    if (isEquipped) {
      onUpdateCosmetics({
        equippedBadges: cosmetics.equippedBadges.filter((id) => id !== badgeId),
      });
    } else {
      const next = [...cosmetics.equippedBadges.slice(-2), badgeId];
      onUpdateCosmetics({ equippedBadges: next });
    }
  };

  const handleBuyClick = (item: StoreCatalogItem) => {
    const localized = getStoreItemLocalized(item, lang);
    if (localized.requiresInput) {
      setPromptItem(localized);
      setPromptInput('');
      setPromptError(null);
      return;
    }
    const err = onPurchaseItem(localized);
    if (err) {
      setPromptError(err);
    }
  };

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptItem) return;
    if (!promptInput.trim()) {
      setPromptError(
        isEn ? 'Please enter the required text before confirming.' : 'يرجى كتابة النص المطلوب قبل التأكيد.'
      );
      return;
    }
    const err = onPurchaseItem(promptItem, promptInput.trim());
    if (err) {
      setPromptError(err);
      return;
    }
    setPromptItem(null);
    setPromptInput('');
    setPromptError(null);
  };

  const handleMysteryClick = () => {
    const res = onOpenMysteryDrop();
    if (res.error) {
      setMysteryResult(res.error);
      return;
    }
    if (res.refundAmount) {
      setMysteryResult(
        isEn
          ? `You received ${res.rewardName} + ${formatU(res.refundAmount)} uollar refund since you already own the full pool!`
          : `حصلت على ${res.rewardName} + تعويض +${formatU(res.refundAmount)} uollar لأنك تمتلك كل العناصر!`
      );
    } else if (res.rewardName) {
      setMysteryResult(
        isEn
          ? `Congrats! Mystery Drop unlocked: ${res.rewardName}`
          : `مبروك! حصلت من صندوق الغموض على: ${res.rewardName}`
      );
    }
  };

  const handleOpenProverbsClick = async () => {
    if (proverbLoading) return;
    if (!user.isAdmin && uollarBalance < EGYPTIAN_PROVERBS_BOX_PRICE) {
      setProverbError(
        isEn
          ? `You need ${formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar to open the Egyptian Proverbs Box.`
          : `تحتاج ${formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar لفتح box أمثال مصريه.`
      );
      return;
    }

    setProverbLoading(true);
    setProverbError(null);
    setShowProverbStory(false);

    try {
      const entry = await fetchRandomEgyptianProverb({
        query: proverbQuery.trim() || undefined,
        excludeTitles: savedProverbs.map((item) => item.title),
      });
      const err = onOpenProverbsBox(entry.proverb);
      if (err) {
        setProverbError(err);
        return;
      }
      setActiveProverb(entry);
      const updated = saveDiscoveredProverb(user.id, entry);
      setSavedProverbs(updated);
    } catch {
      setProverbError(
        isEn
          ? 'Could not fetch an Egyptian proverb right now. Please try again.'
          : 'تعذر جلب مثل مصري حالياً، حاول مرة أخرى.'
      );
    } finally {
      setProverbLoading(false);
    }
  };

  const handleCopyCode = (id: string, code: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(code).catch(() => undefined);
    }
    setCopiedCodeId(id);
    window.setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleDownloadAsset = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredShopItems = PUBLIC_STORE_CATALOG.filter((item) => {
    if (shopFilter === 'limited') {
      return Boolean(item.maxStock || item.seasonalEndsAtMs);
    }
    if (shopFilter === 'starter' || shopFilter === 'mid' || shopFilter === 'rare') {
      return item.tier === shopFilter;
    }
    return true;
  });

  const verifiedBlueItem = getStoreItemById(VERIFIED_BLUE_BADGE_ID);
  const ownsVerifiedBlue = cosmetics.ownedItems.includes(VERIFIED_BLUE_BADGE_ID);
  const canAffordVerifiedBlue =
    Boolean(user.isAdmin) || uollarBalance >= VERIFIED_BLUE_BADGE_PRICE;

  const activePinnedNotes = community.posts.filter(
    (p) => p.kind === 'pinned_note' && (!p.expiresAtMs || p.expiresAtMs > nowMs)
  );
  const publicTransfers = community.posts.filter((p) => p.kind === 'public_transfer');
  const communitySuggestions = community.posts.filter(
    (p) => p.kind === 'suggestion' || p.kind === 'perk_topic' || p.kind === 'perk_shoutout'
  );

  const ChevronIcon = isEn ? ChevronRight : ChevronLeft;
  const BackArrowIcon = isEn ? ArrowLeft : ArrowRight;

  const storeHubCards: {
    id: HubSection;
    title: string;
    description: string;
    status: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
  }[] = [
    {
      id: 'shop',
      title: isEn ? 'Store & Drops' : 'المتجر والعناصر',
      description: isEn
        ? 'Badges, titles, avatar faces, limited drops & mystery boxes.'
        : 'الشارات، الألقاب، الوجوه، الإصدارات المحدودة وصناديق المفاجآت.',
      status: `${PUBLIC_STORE_CATALOG.length} ${isEn ? 'item(s)' : 'عنصر متاح'}`,
      icon: ShoppingBag,
      accentClass: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
    },
    {
      id: 'digital',
      title: isEn ? 'Digital Goods' : 'منتجات رقمية',
      description: isEn
        ? 'Buy & sell e-books, templates, summaries, code & editing packs.'
        : 'بع واشترِ كتب، ملخصات، قوالب، أكواد وملفات جاهزة بـ uollar.',
      status: `${digitalProducts.length} ${isEn ? 'product(s)' : 'منتج رقمي'}`,
      icon: Store,
      accentClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    },
    {
      id: 'locker',
      title: isEn ? 'My Locker' : 'خزانتي والتخصيص',
      description: isEn
        ? 'Equip your owned badges, titles, faces & visual flair.'
        : 'جهّز شاراتك وألقابك ووجوهك وتخصيصات حسابك.',
      status: `${cosmetics.ownedItems.length} ${isEn ? 'owned item(s)' : 'عنصر مملوك'}`,
      icon: Award,
      accentClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    },
    {
      id: 'community',
      title: isEn ? 'Community Hub' : 'ساحة المجتمع',
      description: isEn
        ? 'Polls, pinned notes, suggestions & public activity.'
        : 'استطلاعات الرأي، الملاحظات المثبتة والاقتراحات.',
      status: `${communitySuggestions.length} ${isEn ? 'post(s)' : 'مشاركة'}`,
      icon: Users,
      accentClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
    },
    {
      id: 'perks',
      title: isEn ? 'Perks & Vault' : 'الامتيازات والكواليس',
      description: isEn
        ? 'Unlock creator backstage assets, templates & special perks.'
        : 'افتح ملفات الكواليس والقوالب الحصرية والمزايا الخاصة.',
      status: isEn ? 'Exclusive packs' : 'ملفات ومزايا حصرية',
      icon: Unlock,
      accentClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20',
    },
  ];

  const activeStoreMeta =
    storeHubCards.find((c) => c.id === section) ?? storeHubCards[0];

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-5 space-y-4 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Style Store & Community Hub' : 'متجر التميّز وساحة المجتمع'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEn
                ? 'Choose a card to browse cosmetics, digital goods, your locker, community, or perks.'
                : 'اختر البطاقة المناسبة لتصفح العناصر، المنتجات الرقمية، خزانتك أو المجتمع.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p
              dir="ltr"
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a] font-mono-num text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400"
            >
              {user.isAdmin ? '∞ uollar' : `${formatU(uollarBalance)} uollar`}
            </p>
            {onOpenConvertUollar && (
              <button
                type="button"
                onClick={onOpenConvertUollar}
                className="min-h-[38px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:opacity-90 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{isEn ? 'Convert U' : 'تحويل U'}</span>
              </button>
            )}
          </div>
        </div>

        {!showHub && (
          <div className="space-y-2.5 pt-2 border-t border-zinc-200 dark:border-[#202020]">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowHub(true)}
                className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <BackArrowIcon className="w-4 h-4" />
                <span>{isEn ? 'All' : 'الأقسام'}</span>
              </button>
              <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                {activeStoreMeta.title}
              </p>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              {storeHubCards.map((tab) => {
                const Icon = tab.icon;
                const active = section === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setShowHub(false);
                      setSection(tab.id);
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                        : 'bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Clean Hub Cards */}
      {showHub && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {storeHubCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                data-keep-shape="true"
                onClick={() => {
                  setSection(card.id);
                  setShowHub(false);
                }}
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
      )}

      {!showHub && (
      <>
      {/* === SECTION 1: SHOP === */}
      {section === 'shop' && (
        <div className="space-y-6">
          {/* Digital Products Marketplace Spotlight */}
          <section className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <Store className="w-4 h-4" />
                <span>
                  {isEn ? 'New · Member Marketplace' : 'جديد · سوق المنتجات الرقمية'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white">
                {isEn
                  ? 'Buy & sell digital products with uollar'
                  : 'بع واشترِ منتجات رقمية جاهزة بـ uollar'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                {isEn
                  ? 'Share e-books, templates, summaries, code, or editing packs. Download links unlock safely right after purchase.'
                  : 'كتب، ملخصات، قوالب، أكواد، وملفات مونتاج. رابط التحميل محمي ولا يُفتح إلا بعد الشراء مباشرة.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSection('digital')}
              className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4" />
              <span>
                {isEn
                  ? `Open Digital Market${digitalProducts.filter((p) => p.active).length > 0 ? ` (${digitalProducts.filter((p) => p.active).length})` : ''}`
                  : `تصفح المنتجات الرقمية${digitalProducts.filter((p) => p.active).length > 0 ? ` (${digitalProducts.filter((p) => p.active).length})` : ''}`}
              </span>
            </button>
          </section>

          {/* Mystery Drop Banner */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#2b2b2b] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-colors">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <Box className="w-4 h-4 text-zinc-950 dark:text-white" />
                <span>
                  {isEn
                    ? 'Random Mystery Drop · Virtual uollar Only · Zero Real Money'
                    : 'صندوق الغموض العشوائي · عملة uollar افتراضية فقط · بدون دفع حقيقي'}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
                {isEn
                  ? 'Open a Mystery Drop to unlock a random badge, title, or face'
                  : 'افتح صندوق الغموض واحصل على شارة أو لقب أو وجه نادر'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {isEn ? (
                  <>
                    Spend{' '}
                    <span dir="ltr" className="font-mono-num text-zinc-950 dark:text-white font-bold">
                      {formatU(MYSTERY_DROP_PRICE)} uollar
                    </span>{' '}
                    to draw a random unowned cosmetic item from the mystery pool.
                  </>
                ) : (
                  <>
                    ادفع{' '}
                    <span dir="ltr" className="font-mono-num text-zinc-950 dark:text-white font-bold">
                      {formatU(MYSTERY_DROP_PRICE)} uollar
                    </span>{' '}
                    لتفتح لك القرعة عنصراً عشوائياً من مجموعة الألقاب والشارات والوجوه غير المملوكة لديك.
                  </>
                )}
              </p>
              {mysteryResult && (
                <p className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 pt-1">
                  {mysteryResult}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleMysteryClick}
              disabled={!user.isAdmin && uollarBalance < MYSTERY_DROP_PRICE}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isEn
                  ? `Open Mystery Drop (${formatU(MYSTERY_DROP_PRICE)} uollar)`
                  : `افتح صندوق الغموض (${formatU(MYSTERY_DROP_PRICE)} uollar)`}
              </span>
            </button>
          </section>

          {/* Egyptian Proverbs Box (Linked to arz.wikipedia.org) */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#2b2b2b] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <BookOpen className="w-4 h-4 text-zinc-950 dark:text-white shrink-0" />
                  <span>
                    {isEn
                      ? 'Egyptian Proverbs Box · Linked to Wikipedia Masri'
                      : 'box أمثال مصريه · مربوط بويكيبيديا مصرى'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={EGYPTIAN_PROVERBS_WIKI_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-zinc-800 dark:text-zinc-200 hover:underline"
                  >
                    <span>
                      {isEn ? 'Egyptian Proverbs List' : 'لستة الأمثال المصرية'}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
                  {isEn
                    ? 'box أمثال مصريه — Egyptian Proverbs Box'
                    : 'box أمثال مصريه — اكتشف مثل مصري ومعناه'}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isEn ? (
                    <>
                      Spend{' '}
                      <span dir="ltr" className="font-mono-num text-zinc-950 dark:text-white font-bold">
                        {formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar
                      </span>{' '}
                      to search the linked Egyptian Arabic Wikipedia proverbs list and reveal an authentic Egyptian proverb along with its meaning.
                    </>
                  ) : (
                    <>
                      ادفع{' '}
                      <span dir="ltr" className="font-mono-num text-zinc-950 dark:text-white font-bold">
                        {formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar
                      </span>{' '}
                      ليبحث الصندوق داخل صفحة لستة الأمثال المصرية على ويكيبيديا مصرى ويطلعلك مثل مصري أصيل ومعناه.
                    </>
                  )}
                </p>
              </div>

              <span dir="ltr" className="font-mono-num text-sm font-bold text-zinc-950 dark:text-white shrink-0">
                {formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={proverbQuery}
                  onChange={(e) => {
                    setProverbQuery(e.target.value);
                    if (proverbError) setProverbError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleOpenProverbsClick();
                    }
                  }}
                  maxLength={40}
                  placeholder={
                    isEn
                      ? 'Optional keyword (e.g., باب, حمار, عيش)...'
                      : 'كلمة مفتاحية للبحث (اختياري) مثل: باب، حمار، عيش...'
                  }
                  className="w-full min-h-[46px] ps-10 pe-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleOpenProverbsClick()}
                disabled={
                  proverbLoading ||
                  (!user.isAdmin && uollarBalance < EGYPTIAN_PROVERBS_BOX_PRICE)
                }
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {proverbLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {isEn
                        ? 'Searching Wikipedia...'
                        : 'جاري البحث في ويكيبيديا...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Box className="w-4 h-4" />
                    <span>
                      {isEn
                        ? `Open Proverbs Box (${formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar)`
                        : `افتح box أمثال مصريه (${formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar)`}
                    </span>
                  </>
                )}
              </button>
            </div>

            {proverbError && (
              <p className="text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400" role="alert">
                {proverbError}
              </p>
            )}

            {activeProverb && (
              <div className="rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>
                    {activeProverb.source === 'wikipedia'
                      ? isEn
                        ? 'Fetched live from Wikipedia Masri'
                        : 'تم الجلب مباشرة من ويكيبيديا مصرى'
                      : isEn
                      ? 'From Wikipedia Egyptian Proverbs archive'
                      : 'من أرشيف أمثال ويكيبيديا مصرى'}
                    {activeProverb.category ? ` · ${activeProverb.category}` : ''}
                  </span>
                  <a
                    href={activeProverb.wikiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-zinc-800 dark:text-zinc-200 hover:underline"
                  >
                    <span>
                      {isEn ? 'Read on Wikipedia' : 'اقرأ على ويكيبيديا'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <p className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white leading-relaxed">
                  «{activeProverb.proverb}»
                </p>

                <div className="pt-2.5 border-t border-zinc-200 dark:border-[#222222] space-y-2">
                  <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    <span className="font-bold text-zinc-950 dark:text-white">
                      {isEn ? 'Meaning: ' : 'معنى المثل: '}
                    </span>
                    {activeProverb.meaning}
                  </p>

                  {activeProverb.story && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowProverbStory((prev) => !prev)}
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>
                          {showProverbStory
                            ? isEn
                              ? 'Hide origin story'
                              : 'إخفاء قصة المثل'
                            : isEn
                            ? 'Show origin story'
                            : 'عرض قصة المثل'}
                        </span>
                        {showProverbStory ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {showProverbStory && (
                        <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                          {activeProverb.story}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyCode(
                        'active-proverb',
                        `${activeProverb.proverb}\n${isEn ? 'Meaning' : 'المعنى'}: ${activeProverb.meaning}`
                      )
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-zinc-100 dark:bg-[#1d1d1d] border border-zinc-200 dark:border-[#2e2e2e] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCodeId === 'active-proverb' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{isEn ? 'Copied' : 'تم النسخ'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Copy Proverb & Meaning' : 'نسخ المثل والمعنى'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {savedProverbs.length > 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowProverbHistory((prev) => !prev)}
                  className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {isEn
                      ? `Unlocked proverbs collection (${savedProverbs.length})`
                      : `الأمثال التي فتحتها (${savedProverbs.length})`}
                  </span>
                  {showProverbHistory ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {showProverbHistory && (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedProverbs.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveProverb(item);
                          setShowProverbStory(false);
                        }}
                        className="text-start p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] hover:border-zinc-500 dark:hover:border-zinc-400 transition-colors space-y-1 cursor-pointer"
                      >
                        <p className="text-xs sm:text-sm font-bold text-zinc-950 dark:text-white truncate">
                          «{item.proverb}»
                        </p>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                          {item.meaning}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Blue Verification Badge Spotlight */}
          {verifiedBlueItem && (
            <section className="rounded-2xl border border-sky-500/40 bg-gradient-to-l from-sky-500/10 via-white to-sky-500/5 dark:from-sky-500/15 dark:via-[#0d1117] dark:to-sky-950/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shrink-0">
                  <VerifiedCheckBadge variant="blue" lang={lang} />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-950 dark:text-white">
                      {isEn ? 'Official Blue Verification Badge' : 'علامة التوثيق الزرقاء الرسمية'}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[11px] font-bold">
                      {isEn ? 'Permanent' : 'مدى الحياة'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {isEn
                      ? 'Stand out with the blue verified checkmark next to your name everywhere across uwallet, friends, and community.'
                      : 'احصل على علامة التوثيق الزرقاء بجانب اسمك في المحفظة والأصدقاء والمجتمع بشكل دائم.'}
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <span
                  dir="ltr"
                  className="font-mono-num text-lg font-extrabold text-sky-700 dark:text-sky-300"
                >
                  {formatU(VERIFIED_BLUE_BADGE_PRICE)} uollar
                </span>
                {ownsVerifiedBlue ? (
                  <span className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-700 dark:text-sky-300 text-xs font-bold">
                    <Check className="w-4 h-4" />
                    <span>{isEn ? 'Verified' : 'حسابك موثّق'}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAffordVerifiedBlue}
                    onClick={() => handleBuyClick(verifiedBlueItem)}
                    className="min-h-[42px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <VerifiedCheckBadge variant="blue" compact lang={lang} />
                    <span>
                      {canAffordVerifiedBlue
                        ? isEn
                          ? 'Get Verified'
                          : 'شراء التوثيق'
                        : isEn
                        ? 'Need 5,000 uollar'
                        : 'الرصيد غير كافٍ'}
                    </span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Price Ladder & Category Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              {
                id: 'all',
                label: isEn
                  ? `All Items (${PUBLIC_STORE_CATALOG.length})`
                  : `كل العناصر (${PUBLIC_STORE_CATALOG.length})`,
              },
              { id: 'starter', label: isEn ? 'Starter (10-20 uollar)' : 'رخيصة (10-20 uollar)' },
              { id: 'mid', label: isEn ? 'Mid Tier (30-60 uollar)' : 'متوسطة (30-60 uollar)' },
              { id: 'rare', label: isEn ? 'Rare & Verified (67-5000 uollar)' : 'نادرة وتوثيق (67-5000 uollar)' },
              { id: 'limited', label: isEn ? 'Limited & Seasonal' : 'محدودة وموسمية' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setShopFilter(f.id as ShopFilter)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                  shopFilter === f.id
                    ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                    : 'bg-white dark:bg-[#121212] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#282828] hover:border-zinc-500'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Store Catalog Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
            {filteredShopItems.map((rawItem) => {
              const item = getStoreItemLocalized(rawItem, lang);
              const isOwnedPermanent =
                !item.consumable && cosmetics.ownedItems.includes(item.id);
              const claims = community.dropClaims[item.id] || [];
              const claimedCount = claims.length;
              const isSoldOut =
                typeof item.maxStock === 'number' &&
                claimedCount >= item.maxStock &&
                !isOwnedPermanent;
              const isSeasonalExpired =
                typeof item.seasonalEndsAtMs === 'number' &&
                nowMs > item.seasonalEndsAtMs &&
                !isOwnedPermanent;
              const canAfford = Boolean(user.isAdmin) || uollarBalance >= item.price;

              const remainingHours =
                typeof item.seasonalEndsAtMs === 'number' && item.seasonalEndsAtMs > nowMs
                  ? Math.max(1, Math.ceil((item.seasonalEndsAtMs - nowMs) / 3600000))
                  : 0;

              return (
                <div
                  key={item.id}
                  className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="truncate">
                        {getTierLabelLocalized(item.tier, lang)} ·{' '}
                        {item.consumable
                          ? isEn
                            ? 'Consumable'
                            : 'يُستهلك'
                          : isEn
                          ? 'Permanent'
                          : 'دائم'}
                      </span>
                      <span dir="ltr" className="font-mono-num text-sm font-bold text-zinc-950 dark:text-white shrink-0">
                        {formatU(item.price)} uollar
                      </span>
                    </div>

                    {/* Visual Item Preview Box */}
                    <div className="flex items-center justify-between gap-3 py-2 border-y border-zinc-200 dark:border-[#1b1b1b]">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-zinc-950 dark:text-white truncate">
                          {item.name}
                        </h3>
                        {item.maxStock && (
                          <p className="text-[11px] font-mono-num text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {isEn
                              ? `Limited drop: ${claimedCount} / ${item.maxStock}`
                              : `إصدار محدود: ${claimedCount} / ${item.maxStock}`}
                          </p>
                        )}
                        {item.seasonalEndsAtMs && (
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>
                              {isSeasonalExpired
                                ? isEn
                                  ? 'Seasonal event ended'
                                  : 'انتهى الحدث الموسمي'
                                : isEn
                                ? `Seasonal · ${remainingHours}h left`
                                : `موسمي · متبقي ${remainingHours} ساعة`}
                            </span>
                          </p>
                        )}
                      </div>

                      {/* Mini Preview Emblem */}
                      <div className="shrink-0">
                        {item.kind === 'badge' && (
                          <ProfileBadgeList badgeIds={[item.id]} compact lang={lang} />
                        )}
                        {item.kind === 'face' && item.faceValue && (
                          <span
                            dir="ltr"
                            className="font-mono-num text-base font-bold text-zinc-950 dark:text-white px-2.5 py-1 rounded-lg bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2d2d2d]"
                          >
                            {item.faceValue}
                          </span>
                        )}
                        {item.kind === 'frame' && (
                          <span className="inline-block w-9 h-7 rounded-md border-2 border-dashed border-zinc-800 dark:border-white/80 bg-white dark:bg-[#141414]" />
                        )}
                        {item.kind === 'accent' && (
                          <span className="inline-block w-9 h-7 rounded-md border border-red-500/70 bg-red-100 dark:bg-red-950/50" />
                        )}
                        {item.kind === 'font' && (
                          <span dir="ltr" className="font-pixel text-xs text-zinc-950 dark:text-white">
                            Abc
                          </span>
                        )}
                        {item.kind === 'game' && (
                          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black">
                            <Crosshair className="w-4 h-4" />
                          </span>
                        )}
                        {item.kind === 'collectible_3d' && (
                          <span
                            dir="ltr"
                            className="font-mono-num text-xs font-extrabold px-2 py-1 rounded-lg bg-sky-500 text-white"
                          >
                            67 3D
                          </span>
                        )}
                      </div>
                    </div>

                    {item.kind === 'collectible_3d' && (
                      <div className="rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#242424] py-3 px-2 flex justify-center">
                        <Figure67ThreeD
                          size={156}
                          lang={lang}
                          soundEnabled={soundEnabled}
                          showHint={false}
                          allowAction={isOwnedPermanent}
                        />
                      </div>
                    )}

                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>

                  {/* Action Button */}
                  <div>
                    {isOwnedPermanent ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (item.kind === 'game' && onOpenGames) {
                            onOpenGames();
                          } else {
                            setSection('locker');
                          }
                        }}
                        className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-50 dark:bg-[#161616] border border-emerald-400 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:border-emerald-600 dark:hover:border-emerald-500 transition-colors"
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {item.kind === 'game'
                            ? isEn
                              ? 'Owned · Play in Games Box'
                              : 'مملوك · العب في صندوق الألعاب'
                            : isEn
                            ? 'Owned · Equip in Locker'
                            : 'مملوك · خصّص من الخزانة'}
                        </span>
                      </button>
                    ) : isSoldOut ? (
                      <button
                        type="button"
                        disabled
                        className="w-full min-h-[44px] px-4 rounded-xl bg-zinc-200 dark:bg-[#151515] border border-zinc-300 dark:border-[#262626] text-zinc-500 text-xs font-bold cursor-not-allowed"
                      >
                        {isEn
                          ? `Sold Out (${item.maxStock}/${item.maxStock})`
                          : `نفذت الكمية (${item.maxStock}/${item.maxStock})`}
                      </button>
                    ) : isSeasonalExpired ? (
                      <button
                        type="button"
                        disabled
                        className="w-full min-h-[44px] px-4 rounded-xl bg-zinc-200 dark:bg-[#151515] border border-zinc-300 dark:border-[#262626] text-zinc-500 text-xs font-bold cursor-not-allowed"
                      >
                        {isEn ? 'Seasonal Window Ended' : 'انتهى وقت الحدث الموسمي'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBuyClick(item)}
                        disabled={!canAfford}
                        className="w-full min-h-[44px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:bg-zinc-200 dark:disabled:bg-[#1a1a1a] disabled:text-zinc-500 disabled:cursor-not-allowed text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                      >
                        {!canAfford
                          ? isEn
                            ? `Need ${formatU(roundU(item.price - uollarBalance))} more uollar`
                            : `تحتاج ${formatU(roundU(item.price - uollarBalance))} uollar إضافية`
                          : item.requiresInput
                          ? isEn
                            ? `Redeem & Submit (${formatU(item.price)} uollar)`
                            : `استبدال وإرسال (${formatU(item.price)} uollar)`
                          : isEn
                          ? `Buy Now (${formatU(item.price)} uollar)`
                          : `شراء الآن (${formatU(item.price)} uollar)`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* === SECTION 1B: DIGITAL PRODUCTS MARKETPLACE === */}
      {section === 'digital' &&
        onCreateDigitalProduct &&
        onToggleDigitalProductActive &&
        onDeleteDigitalProduct &&
        onPurchaseDigitalProduct &&
        onFetchDigitalProductSecret && (
          <DigitalProductsPanel
            currentMemberUid={currentMemberUid}
            uollarBalance={uollarBalance}
            isAdmin={Boolean(user.isAdmin)}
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
          />
        )}

      {/* === SECTION 2: PROFILE LOCKER === */}
      {section === 'locker' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Identity Preview */}
          <section className="lg:col-span-5 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Identity Card Preview' : 'معاينة بطاقة هويتك'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'How your profile appears in the wallet and community hub'
                  : 'هكذا يظهر بروفايلك في المحفظة وفي ساحة المجتمع'}
              </p>
            </div>

            <div
              className={`rounded-2xl p-5 space-y-4 transition-colors ${
                cosmetics.equippedAccent === 'crimson'
                  ? 'bg-red-50/70 dark:bg-[#120b0c]'
                  : 'bg-white dark:bg-[#090909]'
              } ${
                cosmetics.equippedFrame === 'dashed_white'
                  ? cosmetics.equippedAccent === 'crimson'
                    ? 'border-2 border-dashed border-red-500 dark:border-red-400/80'
                    : 'border-2 border-dashed border-zinc-950 dark:border-white/80'
                  : cosmetics.equippedAccent === 'crimson'
                  ? 'border border-red-300 dark:border-red-900/70'
                  : 'border border-zinc-200 dark:border-[#2b2b2b]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-lg font-bold text-zinc-950 dark:text-white ${
                        cosmetics.pixelNameEnabled ? 'font-pixel tracking-wider' : ''
                      }`}
                    >
                      {user.name}
                    </span>
                    <ProfileBadgeList
                      badgeIds={cosmetics.equippedBadges}
                      accent={cosmetics.equippedAccent}
                      lang={lang}
                    />
                  </div>
                  <p dir="ltr" className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 text-start">
                    @{user.username}
                  </p>
                  {equippedTitleText && (
                    <p
                      className={`text-xs ${
                        cosmetics.equippedTitleId === ADMIN_ELGAMED_TITLE_ID
                          ? 'font-extrabold text-amber-600 dark:text-amber-400 tracking-wide'
                          : cosmetics.equippedAccent === 'crimson'
                          ? 'font-semibold text-red-700 dark:text-red-300'
                          : 'font-semibold text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      {equippedTitleText}
                    </p>
                  )}
                </div>

                <span
                  dir="ltr"
                  className="font-mono-num text-xl font-bold text-zinc-950 dark:text-white px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] shrink-0"
                >
                  {cosmetics.equippedFace}
                </span>
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-[#1e1e1e] flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span>
                  {isEn
                    ? `Highlight Passes: ${cosmetics.highlightTransferPasses}`
                    : `بطاقات تمييز التحويل: ${cosmetics.highlightTransferPasses}`}
                </span>
                <span>
                  {isEn
                    ? `Vote Weight: ${cosmetics.hasVoteBoost2x ? '2x' : '1x'}`
                    : `وزن التصويت: ${cosmetics.hasVoteBoost2x ? '×2' : '×1'}`}
                </span>
              </div>
            </div>
          </section>

          {/* Customization Controls */}
          <section className="lg:col-span-7 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-6 transition-colors">
            {/* Faces */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Logo Face Style' : 'شكل وجه اللوجو'}
                </h4>
                <span className="text-xs text-zinc-500">
                  {isEn ? 'Shown in header and profile' : 'يظهر في الهيدر وبروفايلك'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {ownedFaces.map((face) => (
                  <button
                    key={face}
                    type="button"
                    dir="ltr"
                    onClick={() => onUpdateCosmetics({ equippedFace: face })}
                    className={`min-h-[44px] px-4 rounded-xl font-mono-num text-sm font-bold border transition-colors cursor-pointer ${
                      cosmetics.equippedFace === face
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#151515] text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-[#2a2a2a] hover:border-zinc-500'
                    }`}
                  >
                    {face}
                  </button>
                ))}
              </div>
            </div>

            {/* Badges */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Equipped Badges (up to 3)' : 'الشارات المجهزة (حتى 3 شارات)'}
                </h4>
                <span className="text-xs text-zinc-500">
                  {isEn
                    ? `Active: ${cosmetics.equippedBadges.length} / 3`
                    : `المفعّلة: ${cosmetics.equippedBadges.length} / 3`}
                </span>
              </div>
              {ownedBadges.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  {isEn
                    ? 'You do not own any badges yet. Purchase one in the store or open a Mystery Drop.'
                    : 'لم تقتنِ أي شارة بعد. يمكنك شراؤها من المتجر أو فتح صندوق الغموض.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {ownedBadges.map((b) => {
                    const active = cosmetics.equippedBadges.includes(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleToggleBadge(b.id)}
                        className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold border transition-colors flex items-center gap-2 cursor-pointer ${
                          active
                            ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                            : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a] hover:border-zinc-500'
                        }`}
                      >
                        {b.id === VERIFIED_GOLD_BADGE_ID ? (
                          <VerifiedCheckBadge variant="gold" compact lang={lang} />
                        ) : b.id === VERIFIED_BLUE_BADGE_ID ? (
                          <VerifiedCheckBadge variant="blue" compact lang={lang} />
                        ) : (
                          <span>{b.badgeSymbol}</span>
                        )}
                        <span>{b.badgeCode}</span>
                        {active && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Titles */}
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Title Below @username' : 'اللقب أسفل @username'}
              </h4>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateCosmetics({ equippedTitleId: null })}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    cosmetics.equippedTitleId === null
                      ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                  }`}
                >
                  {isEn ? 'No Title' : 'بدون لقب'}
                </button>
                {ownedTitles.map((t) => {
                  const localizedTitle = getTitleTextLocalized(t, lang) || t.titleText;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdateCosmetics({ equippedTitleId: t.id })}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        cosmetics.equippedTitleId === t.id
                          ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                          : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                      }`}
                    >
                      {localizedTitle}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Frames, Font & Accent Theme */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-zinc-200 dark:border-[#1e1e1e]">
              {/* Frame */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Profile Frame' : 'إطار البروفايل'}
                </p>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCosmetics({ equippedFrame: 'none' as ProfileFrameStyle })
                    }
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                      cosmetics.equippedFrame === 'none'
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                    }`}
                  >
                    {isEn ? 'Standard' : 'عادي'}
                  </button>
                  <button
                    type="button"
                    disabled={!cosmetics.ownedItems.includes('frame_dashed')}
                    onClick={() =>
                      onUpdateCosmetics({
                        equippedFrame: 'dashed_white' as ProfileFrameStyle,
                      })
                    }
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      cosmetics.equippedFrame === 'dashed_white'
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                    }`}
                  >
                    {isEn ? 'Dashed' : 'متقطع'}{' '}
                    {!cosmetics.ownedItems.includes('frame_dashed')
                      ? isEn
                        ? '(Locked)'
                        : '(مقفل)'
                      : ''}
                  </button>
                </div>
              </div>

              {/* Pixel Name Font */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Name Font' : 'خط الاسم'}
                </p>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateCosmetics({ pixelNameEnabled: false })}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                      !cosmetics.pixelNameEnabled
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                    }`}
                  >
                    {isEn ? 'Standard Font' : 'خط قياسي'}
                  </button>
                  <button
                    type="button"
                    disabled={!cosmetics.ownedItems.includes('font_pixel_name')}
                    onClick={() => onUpdateCosmetics({ pixelNameEnabled: true })}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      cosmetics.pixelNameEnabled
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                    }`}
                  >
                    {isEn ? 'Dotted Pixel' : 'منقط'}{' '}
                    {!cosmetics.ownedItems.includes('font_pixel_name')
                      ? isEn
                        ? '(Locked)'
                        : '(مقفل)'
                      : ''}
                  </button>
                </div>
              </div>

              {/* Sub-theme Accent */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Card Accent' : 'الثيم الفرعي'}
                </p>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCosmetics({ equippedAccent: 'mono' as ProfileAccentTheme })
                    }
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                      cosmetics.equippedAccent === 'mono'
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                    }`}
                  >
                    {isEn ? 'Monochrome' : 'أبيض وأسود'}
                  </button>
                  <button
                    type="button"
                    disabled={!cosmetics.ownedItems.includes('theme_crimson')}
                    onClick={() =>
                      onUpdateCosmetics({ equippedAccent: 'crimson' as ProfileAccentTheme })
                    }
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      cosmetics.equippedAccent === 'crimson'
                        ? 'bg-red-600 text-white border-red-500'
                        : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                    }`}
                  >
                    {isEn ? 'Crimson Touch' : 'لمسة حمراء'}{' '}
                    {!cosmetics.ownedItems.includes('theme_crimson')
                      ? isEn
                        ? '(Locked)'
                        : '(مقفل)'
                      : ''}
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive 3D 67 Buddy Toggle */}
            <div className="pt-4 border-t border-zinc-200 dark:border-[#1e1e1e] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                  {isEn ? '3D 67 Buddy on Home Screen' : 'مجسم 67 التفاعلي في الرئيسية'}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {cosmetics.ownedItems.includes(COLLECTIBLE_67_ID)
                    ? isEn
                      ? 'Tap it anytime on Home to perform the 67 motion & sound'
                      : 'اضغط عليه في أي وقت بالرئيسية لتشغيل حركة 67 والصوت'
                    : isEn
                    ? 'Unlock in Store for 67 uollar to pin it on your Home screen'
                    : 'متاح في المتجر مقابل 67 uollar لإظهاره في شاشتك الرئيسية'}
                </p>
              </div>

              {cosmetics.ownedItems.includes(COLLECTIBLE_67_ID) ? (
                <div className="flex items-center gap-3">
                  <Figure67ThreeD
                    size={96}
                    lang={lang}
                    soundEnabled={soundEnabled}
                    showHint={false}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCosmetics({
                        show67Companion: cosmetics.show67Companion === false,
                      })
                    }
                    className={`min-h-[42px] px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                      cosmetics.show67Companion !== false
                        ? 'bg-sky-600 text-white border-sky-500 hover:bg-sky-700'
                        : 'bg-white dark:bg-[#151515] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2a2a2a]'
                    }`}
                  >
                    {cosmetics.show67Companion !== false
                      ? isEn
                        ? 'Visible on Home'
                        : 'ظاهر بالرئيسية'
                      : isEn
                      ? 'Hidden on Home'
                      : 'مخفي بالرئيسية'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSection('shop')}
                  className="min-h-[42px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  {isEn ? 'Get for 67 uollar' : 'احصل عليه بـ 67 uollar'}
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* === SECTION 3: COMMUNITY FEED, POLLS & SUGGESTIONS === */}
      {section === 'community' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Pinned Notes + Polls */}
          <div className="lg:col-span-6 space-y-6">
            {/* Active 24h Pinned Notes */}
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Pin className="w-4 h-4 text-zinc-950 dark:text-white" />
                  <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Pinned Notes (24h)' : 'الملاحظات المثبتة (24 ساعة)'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const item = getStoreItemById('consumable_pinned_note');
                    if (item) handleBuyClick(item);
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
                >
                  {isEn ? 'Pin a Note (18 uollar)' : 'تثبيت رسالة (18 uollar)'}
                </button>
              </div>

              {activePinnedNotes.length === 0 ? (
                <div className="p-5 rounded-xl border border-dashed border-zinc-300 dark:border-[#282828] text-center space-y-1">
                  <p className="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'No active pinned notes right now' : 'لا توجد ملاحظة مثبتة حالياً'}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {isEn
                      ? 'Pin a short message at the top of the wallet for 24 hours (18 uollar)'
                      : 'ثبّت رسالتك القصيرة لتظهر أعلى المحفظة للجميع لمدة 24 ساعة مقابل 18 uollar'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activePinnedNotes.map((note) => {
                    const hrsLeft = note.expiresAtMs
                      ? Math.max(1, Math.ceil((note.expiresAtMs - nowMs) / 3600000))
                      : 24;
                    return (
                      <div
                        key={note.id}
                        className="p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2e2e2e] space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-zinc-950 dark:text-white">
                              {note.authorName}
                            </span>
                            {note.authorFace && (
                              <span dir="ltr" className="font-mono-num text-zinc-500 dark:text-zinc-400">
                                {note.authorFace}
                              </span>
                            )}
                            {note.authorBadges && note.authorBadges.length > 0 && (
                              <ProfileBadgeList
                                badgeIds={note.authorBadges}
                                compact
                                lang={lang}
                              />
                            )}
                          </div>
                          <span className="text-zinc-500 dark:text-zinc-400 font-mono-num">
                            {isEn ? `${hrsLeft}h left` : `متبقي ${hrsLeft} س`}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-800 dark:text-zinc-100 leading-relaxed">
                          {note.body}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Community Polls with 2x Vote Weight */}
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Vote className="w-4 h-4 text-zinc-950 dark:text-white" />
                  <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Community Polls' : 'استطلاعات المجتمع'}
                  </h3>
                </div>
                <span className="text-xs font-mono-num text-zinc-600 dark:text-zinc-300">
                  {isEn
                    ? `Vote Weight: ${cosmetics.hasVoteBoost2x ? '2x (Boosted)' : '1x'}`
                    : `وزن صوتك: ${cosmetics.hasVoteBoost2x ? '×2 (مضاعف)' : '×1'}`}
                </span>
              </div>

              <div className="space-y-5">
                {COMMUNITY_POLLS.map((rawPoll) => {
                  const poll = getCommunityPollLocalized(rawPoll, lang);
                  const pollVotes = community.pollVotes.filter((v) => v.pollId === poll.id);
                  const myVote = pollVotes.find(
                    (v) => v.voterKey === user.id || v.voterKey === user.username
                  );
                  const totalWeight = pollVotes.reduce((sum, v) => sum + v.weight, 0);

                  return (
                    <div
                      key={poll.id}
                      className="p-4 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#252525] space-y-3"
                    >
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                          {poll.question}
                        </h4>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {poll.description}
                        </p>
                      </div>

                      <div className="space-y-2">
                        {poll.options.map((opt) => {
                          const optWeight = pollVotes
                            .filter((v) => v.optionId === opt.id)
                            .reduce((s, v) => s + v.weight, 0);
                          const pct =
                            totalWeight > 0 ? Math.round((optWeight / totalWeight) * 100) : 0;
                          const isChosen = myVote?.optionId === opt.id;

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={Boolean(myVote)}
                              onClick={() => onCastPollVote(poll.id, opt.id)}
                              className={`w-full text-start p-3 rounded-xl border transition-colors relative overflow-hidden cursor-pointer disabled:cursor-default ${
                                isChosen
                                  ? 'border-zinc-950 bg-zinc-100 dark:border-white dark:bg-[#1a1a1a]'
                                  : 'border-zinc-200 bg-zinc-50 hover:border-zinc-500 dark:border-[#282828] dark:bg-[#0d0d0d] dark:hover:border-zinc-500'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3 relative z-10">
                                <span className="text-xs font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                                  {isChosen && <Check className="w-3.5 h-3.5" />}
                                  <span>{opt.label}</span>
                                </span>
                                <span className="font-mono-num text-xs text-zinc-600 dark:text-zinc-300 shrink-0">
                                  {isEn
                                    ? `${optWeight} votes (${pct}%)`
                                    : `${optWeight} صوت (${pct}%)`}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <p className="text-[11px] text-zinc-500">
                        {myVote
                          ? isEn
                            ? `Vote counted at ${myVote.weight}x weight · Total weighted votes: ${totalWeight}`
                            : `تم احتساب صوتك بوزن ×${myVote.weight} · إجمالي الأصوات المرجحة: ${totalWeight}`
                          : isEn
                          ? `Total weighted votes: ${totalWeight} · Pick an option to vote`
                          : `إجمالي الأصوات المرجحة: ${totalWeight} · اختر خياراً للتصويت`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Public Transfers Feed + Suggestions */}
          <div className="lg:col-span-6 space-y-6">
            {/* Public Transfers Feed */}
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-zinc-950 dark:text-white" />
                  <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Public Transfer Feed' : 'السجل العام للتحويلات'}
                  </h3>
                </div>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? `Highlight Passes: ${cosmetics.highlightTransferPasses}`
                    : `بطاقات التمييز لديك: ${cosmetics.highlightTransferPasses}`}
                </span>
              </div>

              {publicTransfers.length === 0 ? (
                <div className="p-5 rounded-xl border border-dashed border-zinc-300 dark:border-[#282828] text-center space-y-1">
                  <p className="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'No public transfers posted yet' : 'لا توجد تحويلات منشورة بعد'}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {isEn
                      ? 'Toggle "Highlight transfer" when sending U to stand out in this feed'
                      : 'فعّل خيار «تمييز التحويل» عند إرسال U ليظهر تحويلك هنا بشكل بارز'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {publicTransfers.slice(0, 12).map((tx) => (
                    <div
                      key={tx.id}
                      className={`p-3.5 rounded-xl border transition-colors ${
                        tx.highlighted
                          ? 'bg-amber-50/60 border-zinc-950 dark:bg-[#161616] dark:border-white/70'
                          : 'bg-white border-zinc-200 dark:bg-[#121212] dark:border-[#222222]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-bold text-zinc-950 dark:text-white">
                            {tx.authorName}
                          </span>
                          {tx.authorBadges && tx.authorBadges.length > 0 && (
                            <ProfileBadgeList
                              badgeIds={tx.authorBadges}
                              compact
                              lang={lang}
                            />
                          )}
                          {tx.highlighted && (
                            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-300 inline-flex items-center gap-1">
                              <Flame className="w-3 h-3" />
                              <span>{isEn ? 'Highlighted' : 'تحويل مميّز'}</span>
                            </span>
                          )}
                        </div>
                        {typeof tx.amount === 'number' && (
                          <span className="font-mono-num text-xs font-bold text-zinc-950 dark:text-white shrink-0">
                            {tx.amount.toLocaleString('en-US')} U
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-1.5">{tx.body}</p>
                      <p className="text-[11px] text-zinc-500 mt-1 font-mono-num">
                        {formatTimestampLocalized(tx.createdAt, lang)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Suggestions & Priority Ideas */}
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageSquarePlus className="w-4 h-4 text-zinc-950 dark:text-white" />
                  <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn ? 'Priority Ideas & Suggestions' : 'الاقتراحات والأفكار ذات الأولوية'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const item = getStoreItemById('consumable_suggestion');
                    if (item) handleBuyClick(item);
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#181818] border border-zinc-300 dark:border-[#343434] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {isEn ? 'Suggest Idea (20 uollar)' : 'اقترح فكرة (20 uollar)'}
                </button>
              </div>

              {communitySuggestions.length === 0 ? (
                <div className="p-5 rounded-xl border border-dashed border-zinc-300 dark:border-[#282828] text-center space-y-1">
                  <p className="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'No suggestions submitted yet' : 'لا توجد اقتراحات مرسلة حتى الآن'}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {isEn
                      ? 'Use a Priority Idea Ticket (20 uollar) to propose a challenge or feature for community upvotes'
                      : 'استخدم تذكرة اقتراح (20 uollar) لإرسال فكرة أو تحدٍ ليتم تصويت المجتمع عليها'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {communitySuggestions.map((post) => {
                    const upvoted = community.upvotedPostIds.includes(post.id);
                    const kindLabel =
                      post.kind === 'perk_topic'
                        ? isEn
                          ? 'Next Topic'
                          : 'موضوع قادم'
                        : post.kind === 'perk_shoutout'
                        ? 'Shoutout'
                        : isEn
                        ? 'Challenge Idea'
                        : 'اقتراح تحدٍ';
                    return (
                      <div
                        key={post.id}
                        className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#232323] flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                            <span className="font-bold text-zinc-950 dark:text-white">
                              {post.authorName}
                            </span>
                            <span>·</span>
                            <span>{kindLabel}</span>
                            {post.authorBadges && post.authorBadges.length > 0 && (
                              <ProfileBadgeList
                                badgeIds={post.authorBadges}
                                compact
                                lang={lang}
                              />
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                            {post.body}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleUpvotePost(post.id)}
                          className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-mono-num font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                            upvoted
                              ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                              : 'bg-zinc-100 dark:bg-[#181818] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2d2d2d] hover:border-zinc-500'
                          }`}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                          <span>{post.upvotes ?? 0}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* === SECTION 4: EXTERNAL PERKS & BACKSTAGE VAULT === */}
      {section === 'perks' && (
        <div className="space-y-6">
          {/* Redeemed Receipts */}
          {cosmetics.redeemedPerks.length > 0 && (
            <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Redeemed Perk Receipts' : 'إيصالات الامتيازات المستبدلة'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {cosmetics.redeemedPerks.map((receipt) => (
                  <div
                    key={receipt.id}
                    className="p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2b2b2b] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-zinc-950 dark:text-white">
                        {receipt.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(receipt.id, receipt.code)}
                        className="min-h-[32px] px-2.5 rounded-lg bg-zinc-100 dark:bg-[#1d1d1d] border border-zinc-300 dark:border-[#333333] hover:border-zinc-950 dark:hover:border-white text-xs font-mono-num text-zinc-950 dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedCodeId === receipt.id ? (
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{receipt.code}</span>
                      </button>
                    </div>
                    <p className="text-xs text-zinc-700 dark:text-zinc-300">{receipt.detail}</p>
                    <p className="text-[11px] text-zinc-500 font-mono-num">
                      {formatTimestampLocalized(receipt.createdAt, lang)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Backstage Exclusive Content Vault */}
          <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {cosmetics.backstageUnlocked ? (
                    <Unlock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Lock className="w-5 h-5 text-zinc-500 dark:text-zinc-400" />
                  )}
                  <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                    {isEn
                      ? 'Backstage Vault, Templates & Exclusive Assets'
                      : 'خزنة الكواليس والقوالب والملفات الحصرية'}
                  </h3>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'uwallet design assets, CSS color tokens, vector U emblem, and architecture notes'
                    : 'أصول تصميم uwallet، ملفات ألوان CSS، وشعار U المتجهي وملاحظات الكواليس'}
                </p>
              </div>

              {!cosmetics.backstageUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    const item = getStoreItemById('perk_backstage');
                    if (item) handleBuyClick(item);
                  }}
                  disabled={!user.isAdmin && uollarBalance < 70}
                  className="min-h-[44px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:bg-zinc-200 dark:disabled:bg-[#1a1a1a] disabled:text-zinc-500 text-xs sm:text-sm font-bold cursor-pointer disabled:cursor-not-allowed"
                >
                  {isEn ? 'Unlock Vault (70 uollar)' : 'فتح الخزنة (70 uollar)'}
                </button>
              )}
            </div>

            {cosmetics.backstageUnlocked ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {BACKSTAGE_PACK_ASSETS.map((rawAsset) => {
                  const asset = getBackstageAssetLocalized(rawAsset, lang);
                  return (
                    <div
                      key={asset.id}
                      className="p-4 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#2a2a2a] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <span className="text-[11px] font-mono-num text-zinc-500 dark:text-zinc-400">
                          {asset.format} · {asset.filename}
                        </span>
                        <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                          {asset.title}
                        </h4>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                          {asset.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadAsset(asset.filename, asset.content)}
                        className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Download File' : 'تنزيل الملف'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 rounded-xl border border-dashed border-zinc-300 dark:border-[#2a2a2a] text-center space-y-1.5">
                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Vault is currently locked' : 'المحتوى مقفل حالياً'}
                </p>
                <p className="text-xs text-zinc-500">
                  {isEn
                    ? 'Unlock for 70 uollar to immediately access downloadable templates and design files.'
                    : 'عند فتح الخزنة مقابل 70 uollar ستظهر لك روابط التنزيل المباشرة للملفات والقوالب فوراً.'}
                </p>
              </div>
            )}
          </section>
        </div>
      )}
      </>
      )}

      {/* === CONSUMABLE / PERK INPUT MODAL === */}
      {promptItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 dark:bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2d2d2d] rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                  {promptItem.name}
                </h3>
                <p dir="ltr" className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
                  {isEn ? `Cost: ${formatU(promptItem.price)} uollar` : `التكلفة: ${formatU(promptItem.price)} uollar`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPromptItem(null)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePromptSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {promptItem.inputLabel || (isEn ? 'Enter details' : 'أدخل التفاصيل')}
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={240}
                  value={promptInput}
                  onChange={(e) => {
                    setPromptInput(e.target.value);
                    setPromptError(null);
                  }}
                  placeholder={promptItem.inputPlaceholder}
                  className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>

              {promptError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {promptError}
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-xs sm:text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
                >
                  {isEn
                    ? `Confirm & Spend ${formatU(promptItem.price)} uollar`
                    : `تأكيد واستهلاك ${formatU(promptItem.price)} uollar`}
                </button>
                <button
                  type="button"
                  onClick={() => setPromptItem(null)}
                  className="min-h-[44px] px-4 rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] text-zinc-700 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
