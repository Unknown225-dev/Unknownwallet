export type AppButtonShape = 'rounded' | 'pill' | 'soft' | 'sharp';
export type AppCardShape = 'rounded' | 'extra_round' | 'soft' | 'sharp';
export type AppAccentColor =
  | 'default'
  | 'crimson'
  | 'emerald'
  | 'blue'
  | 'amber'
  | 'violet'
  | 'cyan';
export type AppFontFamily =
  | 'cairo'
  | 'tajawal'
  | 'changa'
  | 'kufi'
  | 'amiri'
  | 'ruqaa';
export type AppBgStyle = 'solid' | 'dotted' | 'grid' | 'glow';

export interface AppAppearancePrefs {
  buttonShape: AppButtonShape;
  cardShape: AppCardShape;
  accentColor: AppAccentColor;
  fontFamily: AppFontFamily;
  bgStyle: AppBgStyle;
  reduceMotion: boolean;
}

export const DEFAULT_APP_APPEARANCE: AppAppearancePrefs = {
  buttonShape: 'rounded',
  cardShape: 'rounded',
  accentColor: 'default',
  fontFamily: 'cairo',
  bgStyle: 'solid',
  reduceMotion: false,
};

export const APP_BUTTON_SHAPES: {
  id: AppButtonShape;
  ar: string;
  en: string;
  radiusClass: string;
}[] = [
  { id: 'rounded', ar: 'ناعم', en: 'Rounded', radiusClass: 'rounded-xl' },
  { id: 'pill', ar: 'دائري', en: 'Pill', radiusClass: 'rounded-full' },
  { id: 'soft', ar: 'كلاسيكي', en: 'Soft', radiusClass: 'rounded-md' },
  { id: 'sharp', ar: 'حاد', en: 'Sharp', radiusClass: 'rounded-none' },
];

export const APP_CARD_SHAPES: {
  id: AppCardShape;
  ar: string;
  en: string;
  radiusClass: string;
}[] = [
  { id: 'rounded', ar: 'ناعم', en: 'Rounded', radiusClass: 'rounded-2xl' },
  { id: 'extra_round', ar: 'انسيابي', en: 'Extra Round', radiusClass: 'rounded-3xl' },
  { id: 'soft', ar: 'كلاسيكي', en: 'Classic', radiusClass: 'rounded-lg' },
  { id: 'sharp', ar: 'حاد', en: 'Sharp', radiusClass: 'rounded-none' },
];

export const APP_ACCENT_COLORS: {
  id: AppAccentColor;
  ar: string;
  en: string;
  swatchHex: string;
  hoverHex: string;
  fgHex: string;
}[] = [
  {
    id: 'default',
    ar: 'افتراضي',
    en: 'Default',
    swatchHex: '#dc2626',
    hoverHex: '#b91c1c',
    fgHex: '#ffffff',
  },
  {
    id: 'emerald',
    ar: 'أخضر',
    en: 'Emerald',
    swatchHex: '#16a34a',
    hoverHex: '#15803d',
    fgHex: '#ffffff',
  },
  {
    id: 'blue',
    ar: 'أزرق',
    en: 'Blue',
    swatchHex: '#2563eb',
    hoverHex: '#1d4ed8',
    fgHex: '#ffffff',
  },
  {
    id: 'amber',
    ar: 'ذهبي',
    en: 'Amber',
    swatchHex: '#f59e0b',
    hoverHex: '#d97706',
    fgHex: '#09090b',
  },
  {
    id: 'violet',
    ar: 'بنفسجي',
    en: 'Violet',
    swatchHex: '#7c3aed',
    hoverHex: '#6d28d9',
    fgHex: '#ffffff',
  },
  {
    id: 'cyan',
    ar: 'سماوي',
    en: 'Cyan',
    swatchHex: '#0891b2',
    hoverHex: '#0e7490',
    fgHex: '#ffffff',
  },
  {
    id: 'crimson',
    ar: 'قرمزي',
    en: 'Crimson',
    swatchHex: '#e11d48',
    hoverHex: '#be123c',
    fgHex: '#ffffff',
  },
];

export const APP_FONT_FAMILIES: {
  id: AppFontFamily;
  ar: string;
  en: string;
  className: string;
  sampleAr: string;
  sampleEn: string;
}[] = [
  {
    id: 'cairo',
    ar: 'Cairo عصري',
    en: 'Cairo',
    className: 'font-article-default',
    sampleAr: 'محفظتك',
    sampleEn: 'uwallet',
  },
  {
    id: 'tajawal',
    ar: 'Tajawal ناعم',
    en: 'Tajawal',
    className: 'font-article-tajawal',
    sampleAr: 'محفظتك',
    sampleEn: 'uwallet',
  },
  {
    id: 'changa',
    ar: 'Changa عريض',
    en: 'Changa',
    className: 'font-article-changa',
    sampleAr: 'محفظتك',
    sampleEn: 'uwallet',
  },
  {
    id: 'kufi',
    ar: 'Reem Kufi كوفي',
    en: 'Reem Kufi',
    className: 'font-article-kufi',
    sampleAr: 'محفظتك',
    sampleEn: 'uwallet',
  },
  {
    id: 'amiri',
    ar: 'Amiri كلاسيكي',
    en: 'Amiri',
    className: 'font-article-amiri',
    sampleAr: 'محفظتك',
    sampleEn: 'uwallet',
  },
  {
    id: 'ruqaa',
    ar: 'Aref Ruqaa رقعة',
    en: 'Aref Ruqaa',
    className: 'font-article-ruqaa',
    sampleAr: 'محفظتك',
    sampleEn: 'uwallet',
  },
];

export const APP_BG_STYLES: {
  id: AppBgStyle;
  ar: string;
  en: string;
}[] = [
  { id: 'solid', ar: 'سادة نظيف', en: 'Solid' },
  { id: 'dotted', ar: 'نقاط خفيفة', en: 'Dotted' },
  { id: 'grid', ar: 'شبكة تقنية', en: 'Grid' },
  { id: 'glow', ar: 'إضاءة هادئة', en: 'Soft Glow' },
];

const BTN_SET = new Set<string>(APP_BUTTON_SHAPES.map((x) => x.id));
const CARD_SET = new Set<string>(APP_CARD_SHAPES.map((x) => x.id));
const ACCENT_SET = new Set<string>(APP_ACCENT_COLORS.map((x) => x.id));
const FONT_SET = new Set<string>(APP_FONT_FAMILIES.map((x) => x.id));
const BG_SET = new Set<string>(APP_BG_STYLES.map((x) => x.id));

export function normalizeAppAppearance(
  raw?: Partial<AppAppearancePrefs> | Record<string, unknown> | null
): AppAppearancePrefs {
  const src =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    buttonShape:
      typeof src.buttonShape === 'string' && BTN_SET.has(src.buttonShape)
        ? (src.buttonShape as AppButtonShape)
        : DEFAULT_APP_APPEARANCE.buttonShape,
    cardShape:
      typeof src.cardShape === 'string' && CARD_SET.has(src.cardShape)
        ? (src.cardShape as AppCardShape)
        : DEFAULT_APP_APPEARANCE.cardShape,
    accentColor:
      typeof src.accentColor === 'string' && ACCENT_SET.has(src.accentColor)
        ? (src.accentColor as AppAccentColor)
        : DEFAULT_APP_APPEARANCE.accentColor,
    fontFamily:
      typeof src.fontFamily === 'string' && FONT_SET.has(src.fontFamily)
        ? (src.fontFamily as AppFontFamily)
        : DEFAULT_APP_APPEARANCE.fontFamily,
    bgStyle:
      typeof src.bgStyle === 'string' && BG_SET.has(src.bgStyle)
        ? (src.bgStyle as AppBgStyle)
        : DEFAULT_APP_APPEARANCE.bgStyle,
    reduceMotion: Boolean(src.reduceMotion),
  };
}

export function applyAppAppearanceToDocument(prefs: AppAppearancePrefs): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.btnShape = prefs.buttonShape;
  root.dataset.cardShape = prefs.cardShape;
  root.dataset.accent = prefs.accentColor;
  root.dataset.fontFamily = prefs.fontFamily;
  root.dataset.bgStyle = prefs.bgStyle;
  root.dataset.motion = prefs.reduceMotion ? 'reduced' : 'normal';

  const accent = APP_ACCENT_COLORS.find((a) => a.id === prefs.accentColor);
  if (accent && accent.id !== 'default') {
    root.style.setProperty('--app-accent', accent.swatchHex);
    root.style.setProperty('--app-accent-hover', accent.hoverHex);
    root.style.setProperty('--app-accent-fg', accent.fgHex);
  } else {
    root.style.removeProperty('--app-accent');
    root.style.removeProperty('--app-accent-hover');
    root.style.removeProperty('--app-accent-fg');
  }
}
