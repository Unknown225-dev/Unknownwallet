import React, { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  Package,
  Palette,
  RotateCcw,
  Store,
  Type,
  User,
  X,
} from 'lucide-react';
import {
  DEFAULT_STORE_THEME,
  getStoreTypeMeta,
  normalizeStoreTheme,
  normalizeStoreType,
  resolveStoreThemeStyles,
  STORE_BG_THEMES,
  STORE_BUTTON_COLORS,
  STORE_BUTTON_SHAPES,
  STORE_CARD_COLORS,
  STORE_CARD_SHAPES,
  STORE_FONTS,
  STORE_TYPES,
  StoreThemeConfig,
  StoreTypeId,
} from '../storeTheme';
import { AppLanguage, UserAccount } from '../types';
import { UserAvatar } from './UserAvatar';

export interface AccountAndStoreUpdateInput {
  name?: string;
  bio?: string;
  storeName?: string;
  storeHandle?: string;
  storeBio?: string;
  storeType?: StoreTypeId;
  storeTheme?: StoreThemeConfig;
}

export type StoreCustomizerTab = 'identity' | 'design';

interface StoreCustomizerModalProps {
  open: boolean;
  user: UserAccount;
  isAdmin?: boolean;
  lang: AppLanguage;
  initialTab?: StoreCustomizerTab;
  onClose: () => void;
  onSave: (
    updates: AccountAndStoreUpdateInput
  ) => Promise<string | null> | string | null;
}

export function sanitizeStoreHandleInput(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_.-]/g, '')
    .slice(0, 40);
}

export function StoreCustomizerModal({
  open,
  user,
  isAdmin,
  lang,
  initialTab = 'identity',
  onClose,
  onSave,
}: StoreCustomizerModalProps) {
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<StoreCustomizerTab>(initialTab);
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio ?? '');
  const [storeName, setStoreName] = useState(user.storeName ?? '');
  const [storeHandle, setStoreHandle] = useState(user.storeHandle ?? '');
  const [storeBio, setStoreBio] = useState(user.storeBio ?? '');
  const [storeType, setStoreType] = useState<StoreTypeId>(() =>
    normalizeStoreType(user.storeType)
  );
  const [storeTheme, setStoreTheme] = useState<StoreThemeConfig>(() =>
    normalizeStoreTheme(user.storeTheme)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setName(user.name);
    setBio(user.bio ?? '');
    setStoreName(user.storeName ?? '');
    setStoreHandle(user.storeHandle ?? '');
    setStoreBio(user.storeBio ?? '');
    setStoreType(normalizeStoreType(user.storeType));
    setStoreTheme(normalizeStoreTheme(user.storeTheme));
    setError(null);
  }, [
    open,
    initialTab,
    user.id,
    user.name,
    user.bio,
    user.storeName,
    user.storeHandle,
    user.storeBio,
    user.storeType,
    user.storeTheme,
  ]);

  if (!open) return null;

  const previewStoreTitle =
    storeName.trim() ||
    (isEn ? `${name.trim() || user.name}'s Store` : `متجر ${name.trim() || user.name}`);
  const previewHandle = sanitizeStoreHandleInput(storeHandle) || user.username;
  const themeStyles = resolveStoreThemeStyles(storeTheme);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanName = name.trim().slice(0, 100);
    if (!cleanName) {
      setActiveTab('identity');
      setError(
        isEn ? 'Display name cannot be empty.' : 'يرجى إدخال الاسم المعروض لحسابك.'
      );
      return;
    }
    const cleanStoreName = storeName.trim().slice(0, 60);
    if (cleanStoreName && cleanStoreName.length < 2) {
      setActiveTab('identity');
      setError(
        isEn
          ? 'Store name must be at least 2 characters.'
          : 'اسم المتجر يجب أن لا يقل عن حرفين.'
      );
      return;
    }
    const cleanHandle = sanitizeStoreHandleInput(storeHandle);
    setBusy(true);
    setError(null);
    const err = await onSave({
      name: cleanName,
      bio: bio.trim().slice(0, 200),
      storeName: cleanStoreName,
      storeHandle: cleanHandle,
      storeBio: storeBio.trim().slice(0, 240),
      storeType: normalizeStoreType(storeType),
      storeTheme: normalizeStoreTheme(storeTheme),
    });
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-customizer-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#2a2a2a] rounded-2xl p-4 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="store-customizer-title"
                className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white truncate"
              >
                {isEn
                  ? 'Customize Account & Store Design'
                  : 'تخصيص حسابك وتصميم متجرك'}
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Name your store and customize background, buttons, cards & font.'
                  : 'سمِّ متجرك وخصّص الخلفية، الأزرار، شكل البطاقات والخط.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'إغلاق'}
            className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-zinc-100 dark:hover:bg-[#1e1e1e] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        {/* Live Interactive Storefront Mini-Preview */}
        <div
          className={`p-3.5 sm:p-4 rounded-2xl transition-all duration-200 space-y-3 ${themeStyles.wrapperClass} ${themeStyles.fontClass}`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar
                name={name.trim() || user.name}
                avatar={user.avatar}
                face={user.cosmetics?.equippedFace}
                size="md"
                isAdmin={isAdmin}
              />
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-bold inline-flex items-center gap-1 ${themeStyles.accentTextOnWrapper}`}
                >
                  <Store className="w-3 h-3 shrink-0" />
                  <span>{isEn ? 'Live Store Preview' : 'معاينة مباشرة لمتجرك'}</span>
                </p>
                <p className={`text-sm sm:text-base font-bold truncate ${themeStyles.wrapperTextPrimary}`}>
                  {previewStoreTitle}
                </p>
                <p
                  dir="ltr"
                  className={`text-[11px] font-mono-num truncate text-start ${themeStyles.wrapperTextSecondary}`}
                >
                  @{previewHandle}
                </p>
                {(() => {
                  const typeMeta = getStoreTypeMeta(storeType);
                  return (
                    <p className={`text-[11px] font-bold truncate mt-0.5 ${themeStyles.accentTextOnWrapper}`}>
                      <span>{typeMeta.emoji}</span>{' '}
                      <span>{isEn ? typeMeta.en : typeMeta.ar}</span>
                    </p>
                  );
                })()}
              </div>
            </div>
            <span
              className={`px-3 py-1.5 text-[11px] font-bold shrink-0 ${themeStyles.buttonRadiusClass} ${themeStyles.buttonClass}`}
            >
              {isEn ? 'Follow' : 'استكشف'}
            </span>
          </div>

          {/* Sample Product Card Preview */}
          <div
            className={`p-3 flex items-center justify-between gap-3 transition-all duration-200 ${themeStyles.cardRadiusClass} ${themeStyles.cardClass}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 flex items-center justify-center shrink-0 ${themeStyles.cardRadiusClass} ${
                  themeStyles.isLightCard ? 'bg-zinc-100 text-zinc-700' : 'bg-white/10 text-white'
                }`}
              >
                <Package className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className={`text-xs sm:text-sm font-bold truncate ${themeStyles.cardTextPrimary}`}>
                  {isEn ? 'Sample Digital Product' : 'نموذج منتج رقمي'}
                </p>
                <p
                  dir="ltr"
                  className={`text-xs font-mono-num font-bold text-start ${themeStyles.accentTextOnCard}`}
                >
                  15 uollar
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1.5 text-[11px] font-bold shrink-0 transition-all ${themeStyles.buttonRadiusClass} ${themeStyles.buttonClass}`}
            >
              {isEn ? 'Buy Now' : 'شراء الآن'}
            </span>
          </div>
        </div>

        {/* Modal Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-[#161616] border border-zinc-200 dark:border-[#262626]">
          <button
            type="button"
            onClick={() => setActiveTab('design')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'design'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            <Palette className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Design & Theme' : 'التصميم والمظهر'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('identity')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'identity'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Account & Store Name' : 'الاسم والبيانات'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'design' ? (
            <div className="space-y-4">
              {/* 1. Background Themes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'Background Theme' : 'خلفية المتجر (Theme)'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStoreTheme(DEFAULT_STORE_THEME)}
                    className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{isEn ? 'Reset' : 'إعادة الافتراضي'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STORE_BG_THEMES.map((preset) => {
                    const selected = storeTheme.bgTheme === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setStoreTheme((prev) => ({ ...prev, bgTheme: preset.id }))
                        }
                        className={`p-2 rounded-xl border text-start transition-all cursor-pointer flex items-center gap-2 ${
                          selected
                            ? 'border-red-500 ring-2 ring-red-500/25 bg-zinc-50 dark:bg-[#1a1a1a]'
                            : 'border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-400 dark:hover:border-zinc-500'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg shrink-0 ${preset.swatchClass}`}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                          {isEn ? preset.en : preset.ar}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Button Shape & Button Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'Button Shape' : 'شكل الأزرار'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {STORE_BUTTON_SHAPES.map((shape) => {
                      const selected = storeTheme.buttonShape === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() =>
                            setStoreTheme((prev) => ({ ...prev, buttonShape: shape.id }))
                          }
                          className={`min-h-[40px] px-3 text-xs font-bold border transition-all cursor-pointer ${shape.radiusClass} ${
                            selected
                              ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                              : 'bg-zinc-50 dark:bg-[#161616] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2c2c2c] hover:border-zinc-400'
                          }`}
                        >
                          {isEn ? shape.en : shape.ar}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'Button & Accent Color' : 'لون الأزرار والتفاصيل'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {STORE_BUTTON_COLORS.map((color) => {
                      const selected = storeTheme.buttonColor === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          title={isEn ? color.en : color.ar}
                          onClick={() =>
                            setStoreTheme((prev) => ({ ...prev, buttonColor: color.id }))
                          }
                          className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                            selected
                              ? 'border-zinc-950 dark:border-white ring-2 ring-zinc-950/20 dark:ring-white/25 bg-zinc-100 dark:bg-[#1f1f1f]'
                              : 'border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-400'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                            style={{ backgroundColor: color.swatchHex }}
                          />
                          <span className="text-zinc-800 dark:text-zinc-200">
                            {isEn ? color.en : color.ar}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Product Card Shape & Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'Product Card Shape' : 'شكل بطاقات المنتجات'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {STORE_CARD_SHAPES.map((shape) => {
                      const selected = storeTheme.cardShape === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() =>
                            setStoreTheme((prev) => ({ ...prev, cardShape: shape.id }))
                          }
                          className={`min-h-[40px] px-3 text-xs font-bold border transition-all cursor-pointer ${shape.radiusClass} ${
                            selected
                              ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                              : 'bg-zinc-50 dark:bg-[#161616] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2c2c2c] hover:border-zinc-400'
                          }`}
                        >
                          {isEn ? shape.en : shape.ar}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'Product Card Color / Style' : 'لون وستايل البطاقات'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {STORE_CARD_COLORS.map((cardStyle) => {
                      const selected = storeTheme.cardColor === cardStyle.id;
                      return (
                        <button
                          key={cardStyle.id}
                          type="button"
                          onClick={() =>
                            setStoreTheme((prev) => ({ ...prev, cardColor: cardStyle.id }))
                          }
                          className={`min-h-[38px] px-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            selected
                              ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                              : 'bg-zinc-50 dark:bg-[#161616] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2c2c2c] hover:border-zinc-400'
                          }`}
                        >
                          {isEn ? cardStyle.en : cardStyle.ar}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4. Font Type */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-zinc-900 dark:text-white inline-flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Store Font Type' : 'نوع خط المتجر'}</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STORE_FONTS.map((font) => {
                    const selected = storeTheme.font === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() =>
                          setStoreTheme((prev) => ({ ...prev, font: font.id }))
                        }
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer space-y-0.5 ${
                          selected
                            ? 'border-red-500 ring-2 ring-red-500/25 bg-zinc-50 dark:bg-[#1b1b1b]'
                            : 'border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-400 dark:hover:border-zinc-500'
                        }`}
                      >
                        <p
                          className={`text-sm font-bold text-zinc-950 dark:text-white truncate ${font.className}`}
                        >
                          {isEn ? font.sampleEn : font.sampleAr}
                        </p>
                        <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                          {isEn ? font.en : font.ar}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Store Section */}
              <div className="space-y-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-[#141414] border border-zinc-200 dark:border-[#262626]">
                <p className="text-xs font-bold text-zinc-900 dark:text-white inline-flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-red-500" />
                  <span>{isEn ? 'Store Identity' : 'هوية متجرك الرقمي'}</span>
                </p>

                <div>
                  <label
                    htmlFor="customizer-store-name"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    {isEn ? 'Store Name' : 'اسم متجرك'}
                  </label>
                  <input
                    id="customizer-store-name"
                    type="text"
                    maxLength={60}
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g., Pixel Studio, Ahmad Digital...'
                        : 'مثال: متجر إبداع، استوديو أحمد الرقمي...'
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2e2e2e] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-red-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Store Type / Specialty' : 'نوع المتجر / التخصص'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {STORE_TYPES.map((typeItem) => {
                      const selected = storeType === typeItem.id;
                      return (
                        <button
                          key={typeItem.id}
                          type="button"
                          onClick={() => setStoreType(typeItem.id)}
                          className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 text-start transition-all cursor-pointer ${
                            selected
                              ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                              : 'bg-white dark:bg-[#0e0e0e] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-400 dark:hover:border-zinc-500'
                          }`}
                        >
                          <span aria-hidden="true" className="shrink-0">
                            {typeItem.emoji}
                          </span>
                          <span className="truncate">
                            {isEn ? typeItem.en : typeItem.ar}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="customizer-store-handle"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    {isEn
                      ? 'Store Handle (optional, English letters/numbers)'
                      : 'معرّف المتجر @ (اختياري، إنجليزي وأرقام)'}
                  </label>
                  <div className="relative">
                    <span
                      dir="ltr"
                      className="absolute start-3 top-1/2 -translate-y-1/2 text-xs font-mono-num text-zinc-400 pointer-events-none"
                    >
                      @
                    </span>
                    <input
                      id="customizer-store-handle"
                      type="text"
                      dir="ltr"
                      maxLength={40}
                      value={storeHandle}
                      onChange={(e) =>
                        setStoreHandle(sanitizeStoreHandleInput(e.target.value))
                      }
                      placeholder={user.username}
                      className="w-full min-h-[42px] ps-7 pe-3 rounded-xl bg-white dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2e2e2e] text-xs sm:text-sm font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="customizer-store-bio"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    {isEn ? 'Store Description (optional)' : 'وصف متجرك (اختياري)'}
                  </label>
                  <textarea
                    id="customizer-store-bio"
                    rows={2}
                    maxLength={240}
                    value={storeBio}
                    onChange={(e) => setStoreBio(e.target.value)}
                    placeholder={
                      isEn
                        ? 'What digital products do you offer?'
                        : 'عرّف المشترين بما يقدمه متجرك من كتب أو قوالب أو ملفات...'
                    }
                    className="w-full p-2.5 rounded-xl bg-white dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2e2e2e] text-xs sm:text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-red-500 resize-none"
                  />
                </div>
              </div>

              {/* Account Section */}
              <div className="space-y-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-[#141414] border border-zinc-200 dark:border-[#262626]">
                <p className="text-xs font-bold text-zinc-900 dark:text-white inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                  <span>{isEn ? 'Account Profile' : 'بيانات حسابك'}</span>
                </p>

                <div>
                  <label
                    htmlFor="customizer-account-name"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    {isEn ? 'Display Name' : 'الاسم المعروض'} *
                  </label>
                  <input
                    id="customizer-account-name"
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2e2e2e] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customizer-account-bio"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    {isEn ? 'Account Bio (optional)' : 'نبذة عن حسابك (اختياري)'}
                  </label>
                  <textarea
                    id="customizer-account-bio"
                    rows={2}
                    maxLength={200}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={
                      isEn ? 'A short line about yourself...' : 'نبذة قصيرة تظهر عنك للأعضاء...'
                    }
                    className="w-full p-2.5 rounded-xl bg-white dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2e2e2e] text-xs sm:text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs font-bold text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-[#242424]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl border border-zinc-300 dark:border-[#303030] text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
            >
              {isEn ? 'Cancel' : 'إلغاء'}
            </button>
            <button
              type="submit"
              disabled={busy}
              className={`min-h-[42px] px-5 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-all ${themeStyles.buttonRadiusClass} ${themeStyles.buttonClass}`}
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>{isEn ? 'Save Store Design & Info' : 'حفظ تصميم المتجر والبيانات'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
