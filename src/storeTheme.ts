import { AppLanguage } from './types';

export type StoreBgThemeId =
  | 'obsidian'
  | 'crimson_night'
  | 'emerald_luxe'
  | 'midnight_ocean'
  | 'sunset_amber'
  | 'royal_violet'
  | 'pure_light'
  | 'grid_cyber';

export type StoreButtonShapeId = 'rounded' | 'pill' | 'sharp' | 'soft';

export type StoreButtonColorId =
  | 'crimson'
  | 'emerald'
  | 'royal_blue'
  | 'amber'
  | 'violet'
  | 'cyan'
  | 'mono';

export type StoreCardShapeId = 'rounded' | 'extra_round' | 'compact' | 'sharp';

export type StoreCardColorId =
  | 'auto'
  | 'obsidian'
  | 'glass'
  | 'tinted'
  | 'light'
  | 'outlined';

export type StoreFontId =
  | 'cairo'
  | 'tajawal'
  | 'changa'
  | 'kufi'
  | 'amiri'
  | 'ruqaa'
  | 'pixel';

export type StoreTypeId =
  | 'general'
  | 'stickers'
  | 'booklets'
  | 'books'
  | 'courses'
  | 'templates'
  | 'apps'
  | 'games'
  | 'software'
  | 'media'
  | 'resources'
  | 'other';

export interface StoreTypePreset {
  id: StoreTypeId;
  ar: string;
  en: string;
  emoji: string;
}

export const STORE_TYPES: StoreTypePreset[] = [
  { id: 'general', ar: 'متجر متنوع', en: 'General Store', emoji: '🛍️' },
  { id: 'stickers', ar: 'بيع استيكرات واتس', en: 'WhatsApp Stickers', emoji: '😊' },
  { id: 'booklets', ar: 'بيع ملازم دراسية', en: 'Study Booklets', emoji: '📝' },
  { id: 'books', ar: 'بيع كتب', en: 'Books & E-Books', emoji: '📚' },
  { id: 'courses', ar: 'كورسات وشروحات', en: 'Courses & Lessons', emoji: '🎓' },
  { id: 'templates', ar: 'قوالب وتصاميم', en: 'Templates & Design', emoji: '🎨' },
  { id: 'apps', ar: 'تطبيقات وأدوات', en: 'Apps & Tools', emoji: '📱' },
  { id: 'games', ar: 'ألعاب وملفات تطوير', en: 'Games & Dev', emoji: '🎮' },
  { id: 'software', ar: 'برمجيات وسكربتات', en: 'Software & Scripts', emoji: '💻' },
  { id: 'media', ar: 'صور وصوتيات', en: 'Media & Audio', emoji: '🎧' },
  { id: 'resources', ar: 'موارد وملخصات', en: 'Resources & Notes', emoji: '📂' },
  { id: 'other', ar: 'تخصص آخر', en: 'Other', emoji: '✨' },
];

const STORE_TYPE_IDS = new Set<string>(STORE_TYPES.map((t) => t.id));

export function normalizeStoreType(raw?: unknown): StoreTypeId {
  if (typeof raw === 'string' && STORE_TYPE_IDS.has(raw)) {
    return raw as StoreTypeId;
  }
  return 'general';
}

export function getStoreTypeMeta(raw?: StoreTypeId | string | null): StoreTypePreset {
  const id = normalizeStoreType(raw);
  return STORE_TYPES.find((t) => t.id === id) ?? STORE_TYPES[0];
}

export interface StoreThemeConfig {
  bgTheme: StoreBgThemeId;
  buttonShape: StoreButtonShapeId;
  buttonColor: StoreButtonColorId;
  cardShape: StoreCardShapeId;
  cardColor: StoreCardColorId;
  font: StoreFontId;
}

export const DEFAULT_STORE_THEME: StoreThemeConfig = {
  bgTheme: 'obsidian',
  buttonShape: 'rounded',
  buttonColor: 'crimson',
  cardShape: 'rounded',
  cardColor: 'auto',
  font: 'cairo',
};

export interface StoreBgThemePreset {
  id: StoreBgThemeId;
  ar: string;
  en: string;
  isLight: boolean;
  wrapperClass: string;
  headerBgClass: string;
  defaultCardClass: string;
  textPrimaryClass: string;
  textSecondaryClass: string;
  borderClass: string;
  swatchClass: string;
}

export const STORE_BG_THEMES: StoreBgThemePreset[] = [
  {
    id: 'obsidian',
    ar: 'أسود فاخر',
    en: 'Obsidian',
    isLight: false,
    wrapperClass: 'bg-[#09090b] text-white border border-zinc-800',
    headerBgClass: 'bg-zinc-950/85 border border-zinc-800/90',
    defaultCardClass: 'bg-[#121215] border border-zinc-800 text-white',
    textPrimaryClass: 'text-white',
    textSecondaryClass: 'text-zinc-400',
    borderClass: 'border-zinc-800',
    swatchClass: 'bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-800',
  },
  {
    id: 'crimson_night',
    ar: 'ليل قرمزي',
    en: 'Crimson Night',
    isLight: false,
    wrapperClass:
      'bg-[radial-gradient(circle_at_top_right,#450a0a_0%,#140709_45%,#09090b_100%)] text-white border border-red-950/80',
    headerBgClass: 'bg-black/45 backdrop-blur-sm border border-red-900/50',
    defaultCardClass: 'bg-[#180c0e]/95 border border-red-900/45 text-white',
    textPrimaryClass: 'text-white',
    textSecondaryClass: 'text-red-200/75',
    borderClass: 'border-red-900/45',
    swatchClass: 'bg-gradient-to-br from-red-900 via-[#2a0a0d] to-zinc-950',
  },
  {
    id: 'emerald_luxe',
    ar: 'زمردي ملكي',
    en: 'Emerald Luxe',
    isLight: false,
    wrapperClass:
      'bg-[radial-gradient(circle_at_top_left,#064e3b_0%,#051b15_45%,#070b0a_100%)] text-white border border-emerald-950/80',
    headerBgClass: 'bg-black/40 backdrop-blur-sm border border-emerald-800/50',
    defaultCardClass: 'bg-[#0b1c17]/95 border border-emerald-900/55 text-white',
    textPrimaryClass: 'text-white',
    textSecondaryClass: 'text-emerald-200/75',
    borderClass: 'border-emerald-900/55',
    swatchClass: 'bg-gradient-to-br from-emerald-800 via-[#07261d] to-zinc-950',
  },
  {
    id: 'midnight_ocean',
    ar: 'أزرق ليلي',
    en: 'Midnight Ocean',
    isLight: false,
    wrapperClass:
      'bg-[radial-gradient(circle_at_top_right,#1e3a8a_0%,#0c1530_48%,#070a14_100%)] text-white border border-blue-950/80',
    headerBgClass: 'bg-slate-950/55 backdrop-blur-sm border border-blue-800/45',
    defaultCardClass: 'bg-[#0f172a]/95 border border-blue-900/50 text-white',
    textPrimaryClass: 'text-white',
    textSecondaryClass: 'text-blue-200/75',
    borderClass: 'border-blue-900/50',
    swatchClass: 'bg-gradient-to-br from-blue-800 via-slate-900 to-slate-950',
  },
  {
    id: 'sunset_amber',
    ar: 'غروب ذهبي',
    en: 'Golden Dusk',
    isLight: false,
    wrapperClass:
      'bg-[radial-gradient(circle_at_top_left,#78350f_0%,#211208_46%,#0b0908_100%)] text-white border border-amber-950/80',
    headerBgClass: 'bg-black/45 backdrop-blur-sm border border-amber-700/45',
    defaultCardClass: 'bg-[#1a130c]/95 border border-amber-900/50 text-white',
    textPrimaryClass: 'text-white',
    textSecondaryClass: 'text-amber-200/75',
    borderClass: 'border-amber-900/50',
    swatchClass: 'bg-gradient-to-br from-amber-700 via-stone-900 to-zinc-950',
  },
  {
    id: 'royal_violet',
    ar: 'بنفسجي ملكي',
    en: 'Royal Violet',
    isLight: false,
    wrapperClass:
      'bg-[radial-gradient(circle_at_top_right,#4c1d95_0%,#190d2e_48%,#09070f_100%)] text-white border border-violet-950/80',
    headerBgClass: 'bg-black/45 backdrop-blur-sm border border-violet-800/45',
    defaultCardClass: 'bg-[#171024]/95 border border-violet-900/50 text-white',
    textPrimaryClass: 'text-white',
    textSecondaryClass: 'text-violet-200/75',
    borderClass: 'border-violet-900/50',
    swatchClass: 'bg-gradient-to-br from-violet-800 via-[#1f1035] to-zinc-950',
  },
  {
    id: 'pure_light',
    ar: 'أبيض عصري',
    en: 'Crisp Light',
    isLight: true,
    wrapperClass:
      'bg-[radial-gradient(circle_at_top,#f4f4f5_0%,#ffffff_55%,#fafafa_100%)] text-zinc-950 border border-zinc-200',
    headerBgClass: 'bg-white/90 border border-zinc-200',
    defaultCardClass: 'bg-white border border-zinc-200 text-zinc-950 shadow-sm',
    textPrimaryClass: 'text-zinc-950',
    textSecondaryClass: 'text-zinc-600',
    borderClass: 'border-zinc-200',
    swatchClass: 'bg-gradient-to-br from-white via-zinc-100 to-zinc-200 border border-zinc-300',
  },
  {
    id: 'grid_cyber',
    ar: 'شبكة تقنية',
    en: 'Cyber Grid',
    isLight: false,
    wrapperClass:
      'bg-[#070b10] bg-dotted-grid text-white border border-cyan-950/80',
    headerBgClass: 'bg-[#0b1118]/90 backdrop-blur-sm border border-cyan-900/50',
    defaultCardClass: 'bg-[#0d151f]/95 border border-cyan-900/45 text-white',
    textPrimaryClass: 'text-white',
    textSecondaryClass: 'text-cyan-200/75',
    borderClass: 'border-cyan-900/45',
    swatchClass: 'bg-gradient-to-br from-cyan-900 via-slate-950 to-black',
  },
];

export interface StoreButtonShapePreset {
  id: StoreButtonShapeId;
  ar: string;
  en: string;
  radiusClass: string;
}

export const STORE_BUTTON_SHAPES: StoreButtonShapePreset[] = [
  { id: 'rounded', ar: 'ناعم', en: 'Rounded', radiusClass: 'rounded-xl' },
  { id: 'pill', ar: 'دائري', en: 'Pill', radiusClass: 'rounded-full' },
  { id: 'soft', ar: 'كلاسيكي', en: 'Soft', radiusClass: 'rounded-md' },
  { id: 'sharp', ar: 'حاد', en: 'Sharp', radiusClass: 'rounded-none' },
];

export interface StoreButtonColorPreset {
  id: StoreButtonColorId;
  ar: string;
  en: string;
  btnClassDark: string;
  btnClassLight: string;
  accentTextDark: string;
  accentTextLight: string;
  accentBorderClass: string;
  tintCardDark: string;
  tintCardLight: string;
  swatchHex: string;
}

export const STORE_BUTTON_COLORS: StoreButtonColorPreset[] = [
  {
    id: 'crimson',
    ar: 'أحمر',
    en: 'Crimson',
    btnClassDark: 'bg-red-600 hover:bg-red-700 text-white',
    btnClassLight: 'bg-red-600 hover:bg-red-700 text-white',
    accentTextDark: 'text-red-400',
    accentTextLight: 'text-red-600',
    accentBorderClass: 'border-red-500/70',
    tintCardDark: 'bg-red-950/35 border border-red-800/60 text-white',
    tintCardLight: 'bg-red-50 border border-red-200 text-zinc-950',
    swatchHex: '#dc2626',
  },
  {
    id: 'emerald',
    ar: 'أخضر',
    en: 'Emerald',
    btnClassDark: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    btnClassLight: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    accentTextDark: 'text-emerald-400',
    accentTextLight: 'text-emerald-700',
    accentBorderClass: 'border-emerald-500/70',
    tintCardDark: 'bg-emerald-950/35 border border-emerald-800/60 text-white',
    tintCardLight: 'bg-emerald-50 border border-emerald-200 text-zinc-950',
    swatchHex: '#059669',
  },
  {
    id: 'royal_blue',
    ar: 'أزرق',
    en: 'Blue',
    btnClassDark: 'bg-blue-600 hover:bg-blue-700 text-white',
    btnClassLight: 'bg-blue-600 hover:bg-blue-700 text-white',
    accentTextDark: 'text-blue-400',
    accentTextLight: 'text-blue-700',
    accentBorderClass: 'border-blue-500/70',
    tintCardDark: 'bg-blue-950/35 border border-blue-800/60 text-white',
    tintCardLight: 'bg-blue-50 border border-blue-200 text-zinc-950',
    swatchHex: '#2563eb',
  },
  {
    id: 'amber',
    ar: 'ذهبي',
    en: 'Amber',
    btnClassDark: 'bg-amber-500 hover:bg-amber-400 text-zinc-950',
    btnClassLight: 'bg-amber-500 hover:bg-amber-400 text-zinc-950',
    accentTextDark: 'text-amber-400',
    accentTextLight: 'text-amber-700',
    accentBorderClass: 'border-amber-500/75',
    tintCardDark: 'bg-amber-950/30 border border-amber-700/55 text-white',
    tintCardLight: 'bg-amber-50 border border-amber-200 text-zinc-950',
    swatchHex: '#f59e0b',
  },
  {
    id: 'violet',
    ar: 'بنفسجي',
    en: 'Violet',
    btnClassDark: 'bg-violet-600 hover:bg-violet-700 text-white',
    btnClassLight: 'bg-violet-600 hover:bg-violet-700 text-white',
    accentTextDark: 'text-violet-400',
    accentTextLight: 'text-violet-700',
    accentBorderClass: 'border-violet-500/70',
    tintCardDark: 'bg-violet-950/35 border border-violet-800/60 text-white',
    tintCardLight: 'bg-violet-50 border border-violet-200 text-zinc-950',
    swatchHex: '#7c3aed',
  },
  {
    id: 'cyan',
    ar: 'سماوي',
    en: 'Cyan',
    btnClassDark: 'bg-cyan-500 hover:bg-cyan-400 text-zinc-950',
    btnClassLight: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    accentTextDark: 'text-cyan-400',
    accentTextLight: 'text-cyan-700',
    accentBorderClass: 'border-cyan-500/70',
    tintCardDark: 'bg-cyan-950/35 border border-cyan-800/60 text-white',
    tintCardLight: 'bg-cyan-50 border border-cyan-200 text-zinc-950',
    swatchHex: '#06b6d4',
  },
  {
    id: 'mono',
    ar: 'أبيض/أسود',
    en: 'Mono',
    btnClassDark: 'bg-white hover:bg-zinc-200 text-zinc-950',
    btnClassLight: 'bg-zinc-950 hover:bg-zinc-800 text-white',
    accentTextDark: 'text-white',
    accentTextLight: 'text-zinc-950',
    accentBorderClass: 'border-zinc-400/80',
    tintCardDark: 'bg-zinc-900 border border-zinc-600 text-white',
    tintCardLight: 'bg-zinc-100 border border-zinc-300 text-zinc-950',
    swatchHex: '#71717a',
  },
];

export interface StoreCardShapePreset {
  id: StoreCardShapeId;
  ar: string;
  en: string;
  radiusClass: string;
}

export const STORE_CARD_SHAPES: StoreCardShapePreset[] = [
  { id: 'rounded', ar: 'ناعم', en: 'Rounded', radiusClass: 'rounded-2xl' },
  { id: 'extra_round', ar: 'انسيابي', en: 'Extra Round', radiusClass: 'rounded-3xl' },
  { id: 'compact', ar: 'كلاسيكي', en: 'Classic', radiusClass: 'rounded-lg' },
  { id: 'sharp', ar: 'حاد', en: 'Sharp', radiusClass: 'rounded-none' },
];

export interface StoreCardColorPreset {
  id: StoreCardColorId;
  ar: string;
  en: string;
}

export const STORE_CARD_COLORS: StoreCardColorPreset[] = [
  { id: 'auto', ar: 'تلقائي', en: 'Match Theme' },
  { id: 'obsidian', ar: 'أسود داكن', en: 'Dark' },
  { id: 'glass', ar: 'زجاجي', en: 'Glass' },
  { id: 'tinted', ar: 'ملوّن متناغم', en: 'Tinted' },
  { id: 'light', ar: 'أبيض ناصع', en: 'Light' },
  { id: 'outlined', ar: 'إطار بارز', en: 'Outlined' },
];

export interface StoreFontPreset {
  id: StoreFontId;
  ar: string;
  en: string;
  className: string;
  sampleAr: string;
  sampleEn: string;
}

export const STORE_FONTS: StoreFontPreset[] = [
  {
    id: 'cairo',
    ar: 'Cairo عصري',
    en: 'Cairo Modern',
    className: 'font-article-default',
    sampleAr: 'متجر إبداع',
    sampleEn: 'Creative Store',
  },
  {
    id: 'tajawal',
    ar: 'Tajawal ناعم',
    en: 'Tajawal Soft',
    className: 'font-article-tajawal',
    sampleAr: 'متجر إبداع',
    sampleEn: 'Creative Store',
  },
  {
    id: 'changa',
    ar: 'Changa عريض',
    en: 'Changa Bold',
    className: 'font-article-changa',
    sampleAr: 'متجر إبداع',
    sampleEn: 'Creative Store',
  },
  {
    id: 'kufi',
    ar: 'Reem Kufi كوفي',
    en: 'Reem Kufi',
    className: 'font-article-kufi',
    sampleAr: 'متجر إبداع',
    sampleEn: 'Creative Store',
  },
  {
    id: 'amiri',
    ar: 'Amiri كلاسيكي',
    en: 'Amiri Classic',
    className: 'font-article-amiri',
    sampleAr: 'متجر إبداع',
    sampleEn: 'Creative Store',
  },
  {
    id: 'ruqaa',
    ar: 'Aref Ruqaa رقعة',
    en: 'Aref Ruqaa',
    className: 'font-article-ruqaa',
    sampleAr: 'متجر إبداع',
    sampleEn: 'Creative Store',
  },
  {
    id: 'pixel',
    ar: 'Pixel تقني',
    en: 'Pixel Tech',
    className: 'font-pixel',
    sampleAr: 'USTORE',
    sampleEn: 'USTORE',
  },
];

const BG_IDS = new Set<string>(STORE_BG_THEMES.map((x) => x.id));
const BTN_SHAPE_IDS = new Set<string>(STORE_BUTTON_SHAPES.map((x) => x.id));
const BTN_COLOR_IDS = new Set<string>(STORE_BUTTON_COLORS.map((x) => x.id));
const CARD_SHAPE_IDS = new Set<string>(STORE_CARD_SHAPES.map((x) => x.id));
const CARD_COLOR_IDS = new Set<string>(STORE_CARD_COLORS.map((x) => x.id));
const FONT_IDS = new Set<string>(STORE_FONTS.map((x) => x.id));

export function normalizeStoreTheme(
  raw?: Partial<StoreThemeConfig> | Record<string, unknown> | null
): StoreThemeConfig {
  const src: Record<string, unknown> =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    bgTheme:
      typeof src.bgTheme === 'string' && BG_IDS.has(src.bgTheme)
        ? (src.bgTheme as StoreBgThemeId)
        : DEFAULT_STORE_THEME.bgTheme,
    buttonShape:
      typeof src.buttonShape === 'string' && BTN_SHAPE_IDS.has(src.buttonShape)
        ? (src.buttonShape as StoreButtonShapeId)
        : DEFAULT_STORE_THEME.buttonShape,
    buttonColor:
      typeof src.buttonColor === 'string' && BTN_COLOR_IDS.has(src.buttonColor)
        ? (src.buttonColor as StoreButtonColorId)
        : DEFAULT_STORE_THEME.buttonColor,
    cardShape:
      typeof src.cardShape === 'string' && CARD_SHAPE_IDS.has(src.cardShape)
        ? (src.cardShape as StoreCardShapeId)
        : DEFAULT_STORE_THEME.cardShape,
    cardColor:
      typeof src.cardColor === 'string' && CARD_COLOR_IDS.has(src.cardColor)
        ? (src.cardColor as StoreCardColorId)
        : DEFAULT_STORE_THEME.cardColor,
    font:
      typeof src.font === 'string' && FONT_IDS.has(src.font)
        ? (src.font as StoreFontId)
        : DEFAULT_STORE_THEME.font,
  };
}

export interface ResolvedStoreThemeStyles {
  config: StoreThemeConfig;
  isLightBg: boolean;
  isLightCard: boolean;
  wrapperClass: string;
  headerBgClass: string;
  wrapperTextPrimary: string;
  wrapperTextSecondary: string;
  fontClass: string;
  buttonRadiusClass: string;
  buttonClass: string;
  secondaryButtonClass: string;
  accentTextOnWrapper: string;
  accentTextOnCard: string;
  cardRadiusClass: string;
  cardClass: string;
  cardTextPrimary: string;
  cardTextSecondary: string;
  cardDividerClass: string;
  kpiBoxClass: string;
  swatchHex: string;
}

export function resolveStoreThemeStyles(
  rawTheme?: Partial<StoreThemeConfig> | null
): ResolvedStoreThemeStyles {
  const config = normalizeStoreTheme(rawTheme);
  const bg = STORE_BG_THEMES.find((x) => x.id === config.bgTheme) ?? STORE_BG_THEMES[0];
  const btnShape =
    STORE_BUTTON_SHAPES.find((x) => x.id === config.buttonShape) ?? STORE_BUTTON_SHAPES[0];
  const btnColor =
    STORE_BUTTON_COLORS.find((x) => x.id === config.buttonColor) ?? STORE_BUTTON_COLORS[0];
  const cardShape =
    STORE_CARD_SHAPES.find((x) => x.id === config.cardShape) ?? STORE_CARD_SHAPES[0];
  const font = STORE_FONTS.find((x) => x.id === config.font) ?? STORE_FONTS[0];

  let cardClass = bg.defaultCardClass;
  let isLightCard = bg.isLight;

  switch (config.cardColor) {
    case 'obsidian':
      cardClass = 'bg-[#101012] border border-zinc-800 text-white';
      isLightCard = false;
      break;
    case 'light':
      cardClass = 'bg-white border border-zinc-200 text-zinc-950 shadow-sm';
      isLightCard = true;
      break;
    case 'glass':
      cardClass = bg.isLight
        ? 'bg-white/65 backdrop-blur-md border border-zinc-300/80 text-zinc-950'
        : 'bg-white/10 backdrop-blur-md border border-white/20 text-white';
      isLightCard = bg.isLight;
      break;
    case 'tinted':
      cardClass = bg.isLight ? btnColor.tintCardLight : btnColor.tintCardDark;
      isLightCard = bg.isLight;
      break;
    case 'outlined':
      cardClass = bg.isLight
        ? `bg-white/80 border-2 ${btnColor.accentBorderClass} text-zinc-950`
        : `bg-black/45 border-2 ${btnColor.accentBorderClass} text-white`;
      isLightCard = bg.isLight;
      break;
    case 'auto':
    default:
      cardClass = bg.defaultCardClass;
      isLightCard = bg.isLight;
      break;
  }

  return {
    config,
    isLightBg: bg.isLight,
    isLightCard,
    wrapperClass: bg.wrapperClass,
    headerBgClass: bg.headerBgClass,
    wrapperTextPrimary: bg.textPrimaryClass,
    wrapperTextSecondary: bg.textSecondaryClass,
    fontClass: font.className,
    buttonRadiusClass: btnShape.radiusClass,
    buttonClass: bg.isLight ? btnColor.btnClassLight : btnColor.btnClassDark,
    secondaryButtonClass: bg.isLight
      ? 'bg-zinc-900/5 hover:bg-zinc-900/10 border border-zinc-300 text-zinc-950'
      : 'bg-white/10 hover:bg-white/20 border border-white/15 text-white',
    accentTextOnWrapper: bg.isLight ? btnColor.accentTextLight : btnColor.accentTextDark,
    accentTextOnCard: isLightCard ? btnColor.accentTextLight : btnColor.accentTextDark,
    cardRadiusClass: cardShape.radiusClass,
    cardClass,
    cardTextPrimary: isLightCard ? 'text-zinc-950' : 'text-white',
    cardTextSecondary: isLightCard ? 'text-zinc-600' : 'text-zinc-300',
    cardDividerClass: isLightCard ? 'border-zinc-200' : 'border-white/10',
    kpiBoxClass: bg.isLight
      ? 'bg-zinc-950/5 border border-zinc-200'
      : 'bg-white/5 border border-white/10',
    swatchHex: btnColor.swatchHex,
  };
}

export function getStoreThemeSummaryLabel(
  rawTheme: Partial<StoreThemeConfig> | null | undefined,
  lang: AppLanguage
): string {
  const cfg = normalizeStoreTheme(rawTheme);
  const bg = STORE_BG_THEMES.find((x) => x.id === cfg.bgTheme) ?? STORE_BG_THEMES[0];
  const color = STORE_BUTTON_COLORS.find((x) => x.id === cfg.buttonColor) ?? STORE_BUTTON_COLORS[0];
  const font = STORE_FONTS.find((x) => x.id === cfg.font) ?? STORE_FONTS[0];
  return lang === 'en'
    ? `${bg.en} · ${color.en} · ${font.en}`
    : `${bg.ar} · ${color.ar} · ${font.ar}`;
}
