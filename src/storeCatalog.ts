export type StoreCategory =
  | 'profile'
  | 'community'
  | 'rare'
  | 'perks';

export type PriceTier = 'starter' | 'mid' | 'rare';

export type StoreItemKind =
  | 'badge'
  | 'title'
  | 'frame'
  | 'font'
  | 'accent'
  | 'face'
  | 'consumable_pinned_note'
  | 'consumable_highlight_tx'
  | 'consumable_suggestion'
  | 'vote_boost'
  | 'perk_role'
  | 'perk_shoutout'
  | 'perk_topic'
  | 'perk_backstage'
  | 'collectible_3d'
  | 'game';

export interface StoreCatalogItem {
  id: string;
  name: string;
  subtitle: string;
  category: StoreCategory;
  kind: StoreItemKind;
  tier: PriceTier;
  price: number;
  consumable: boolean;
  /** Visual preview token */
  badgeCode?: string;
  badgeSymbol?: string;
  titleText?: string;
  faceValue?: string;
  /** Limited edition stock or seasonal deadline */
  maxStock?: number;
  seasonalEndsAtMs?: number;
  seasonalLabel?: string;
  requiresInput?: boolean;
  inputPlaceholder?: string;
  inputLabel?: string;
  adminOnly?: boolean;
}

// Seasonal window: 48 hours from app build baseline or active event window
// Using a rolling 48h window anchored safely ahead so the event is live for demonstration and testing
export const SEASONAL_EVENT_DEADLINE_MS = Date.UTC(2026, 11, 10, 23, 59, 59);

export const MYSTERY_DROP_PRICE = 25;
export const KILLERMAN_GAME_ID = 'game_killerman';
export const COLLECTIBLE_67_ID = 'collectible_67_3d';
export const VERIFIED_BLUE_BADGE_ID = 'badge_verified_blue';
export const VERIFIED_BLUE_BADGE_PRICE = 5000;
export const VERIFIED_GOLD_BADGE_ID = 'badge_verified_gold';
export const ADMIN_ELGAMED_TITLE_ID = 'title_elgamed';
export const ADMIN_ROYAL_AVATAR_PRESET = 'preset:admin_royal';

export const STORE_CATALOG: StoreCatalogItem[] = [
  // === TIER 1: رخيصة (10 - 20 uollar) - بداية سريعة ===
  {
    id: 'consumable_highlight_tx',
    name: 'بطاقة تمييز تحويل',
    subtitle: 'اجعل تحويلك القادم يظهر بإطار مضيء في السجل العام للمجتمع (يُستهلك مرة)',
    category: 'community',
    kind: 'consumable_highlight_tx',
    tier: 'starter',
    price: 10,
    consumable: true,
  },
  {
    id: 'face_happy',
    name: 'وجه اللوجو •ᴗ•',
    subtitle: 'استبدل وجه •‿• في حسابك وفي الشعار بوجه •ᴗ• الهادئ',
    category: 'profile',
    kind: 'face',
    tier: 'starter',
    price: 12,
    consumable: false,
    faceValue: '•ᴗ•',
  },
  {
    id: 'title_explorer',
    name: 'لقب: مستكشف uwallet',
    subtitle: 'سطر تعريف مميز يظهر مباشرة أسفل @username في بروفايلك',
    category: 'profile',
    kind: 'title',
    tier: 'starter',
    price: 14,
    consumable: false,
    titleText: 'مستكشف uwallet',
  },
  {
    id: 'face_soft',
    name: 'وجه اللوجو °◡°',
    subtitle: 'وجه تعبيري منقط بأسلوب uwallet الكلاسيكي',
    category: 'profile',
    kind: 'face',
    tier: 'starter',
    price: 15,
    consumable: false,
    faceValue: '°◡°',
  },
  {
    id: 'consumable_pinned_note',
    name: 'تثبيت رسالة 24 ساعة',
    subtitle: 'تثبيت ملاحظتك القصيرة في شريط المجتمع العلوي لمدة 24 ساعة كاملة',
    category: 'community',
    kind: 'consumable_pinned_note',
    tier: 'starter',
    price: 18,
    consumable: true,
    requiresInput: true,
    inputLabel: 'نص الرسالة المثبتة (حد أقصى 120 حرف)',
    inputPlaceholder: 'مثال: صلوا على النبي · متاح لتحدي XO الآن',
  },
  {
    id: 'boost_vote_2x',
    name: 'تصويت بوزن مضاعف ×2',
    subtitle: 'يُحسب تصويتك في استطلاعات المجتمع بصوتين (×2) بدلاً من صوت واحد',
    category: 'community',
    kind: 'vote_boost',
    tier: 'starter',
    price: 18,
    consumable: false,
  },
  {
    id: 'consumable_suggestion',
    name: 'تذكرة اقتراح فكرة أو تحدي',
    subtitle: 'أرسل فكرة تحدي أو ميزة جديدة لتظهر بأولوية في ساحة اقتراحات المجتمع',
    category: 'community',
    kind: 'consumable_suggestion',
    tier: 'starter',
    price: 20,
    consumable: true,
    requiresInput: true,
    inputLabel: 'اكتب فكرتك أو التحدي المقترح',
    inputPlaceholder: 'مثال: تحدي 100 تسبيحة يومياً أو لعبة شطرنج سريعة',
  },

  // === TIER 2: متوسطة (30 - 60 uollar) - تميّز وتفاعل ===
  {
    id: KILLERMAN_GAME_ID,
    name: 'لعبة Killerman (3D FPS)',
    subtitle: 'لعبة تصويب ثلاثية الأبعاد منظور أول بأسلوب Counter-Strike — تُضاف فوراً إلى صندوق الألعاب',
    category: 'perks',
    kind: 'game',
    tier: 'mid',
    price: 30,
    consumable: false,
  },
  {
    id: 'face_star',
    name: 'وجه اللوجو ★‿★',
    subtitle: 'وجه نجمي متباين يظهر بجانب اسمك وفي شريط الهوية',
    category: 'profile',
    kind: 'face',
    tier: 'mid',
    price: 32,
    consumable: false,
    faceValue: '★‿★',
  },
  {
    id: 'badge_early',
    name: 'شارة Early المنقطة',
    subtitle: 'شارة من أوائل المنضمين إلى uwallet تظهر بجانب اسمك دائماً',
    category: 'profile',
    kind: 'badge',
    tier: 'mid',
    price: 35,
    consumable: false,
    badgeCode: 'Early',
    badgeSymbol: '::',
  },
  {
    id: 'title_creator',
    name: 'لقب: صانع تحديات',
    subtitle: 'لقب يبرز مشاركتك النشطة في المهام والتحويلات المشروطة',
    category: 'profile',
    kind: 'title',
    tier: 'mid',
    price: 36,
    consumable: false,
    titleText: 'صانع تحديات',
  },
  {
    id: 'face_wide',
    name: 'وجه اللوجو ◉‿◉',
    subtitle: 'وجه حاد العيون متناغم مع أسلوب العملة ثلاثية الأبعاد',
    category: 'profile',
    kind: 'face',
    tier: 'mid',
    price: 38,
    consumable: false,
    faceValue: '◉‿◉',
  },
  {
    id: 'badge_helper',
    name: 'شارة Helper المنقطة',
    subtitle: 'شارة مخصصة لمن يدعم الأعضاء ويرسل تحويلات ومهام نافعة',
    category: 'profile',
    kind: 'badge',
    tier: 'mid',
    price: 42,
    consumable: false,
    badgeCode: 'Helper',
    badgeSymbol: '++',
  },
  {
    id: 'frame_dashed',
    name: 'إطار بروفايل أبيض متقطع',
    subtitle: 'إطار هندسي متقطع يحيط ببطاقة محفظتك الرئيسية لتمييز حضورك',
    category: 'profile',
    kind: 'frame',
    tier: 'mid',
    price: 44,
    consumable: false,
  },
  {
    id: 'seasonal_winter_2026',
    name: 'شارة حدث الشتاء 26',
    subtitle: 'إصدار موسمي مؤقت يختفي بعد انتهاء نافذة الحدث — علامة حضور تاريخية',
    category: 'rare',
    kind: 'badge',
    tier: 'mid',
    price: 46,
    consumable: false,
    badgeCode: 'Winter26',
    badgeSymbol: '❄',
    seasonalEndsAtMs: SEASONAL_EVENT_DEADLINE_MS,
    seasonalLabel: 'عنصر موسمي مؤقت',
  },
  {
    id: 'font_pixel_name',
    name: 'خط منقط لاسمك',
    subtitle: 'يحوّل عرض اسمك في المحفظة والمجتمع إلى الخط المنقط المطابق لشعار uwallet',
    category: 'profile',
    kind: 'font',
    tier: 'mid',
    price: 50,
    consumable: false,
  },
  {
    id: 'title_trusted',
    name: 'لقب: عضو موثوق',
    subtitle: 'لقب رصين يظهر أسفل اسم المستخدم ويعكس التزامك في المحفظة',
    category: 'profile',
    kind: 'title',
    tier: 'mid',
    price: 52,
    consumable: false,
    titleText: 'عضو موثوق',
  },
  {
    id: 'perk_discord_role',
    name: 'دور خاص في المجتمع (Role)',
    subtitle: 'استبدل رصيدك بكود تفعيل رسمي للحصول على رول خاص في الديسكورد أو الجروب',
    category: 'perks',
    kind: 'perk_role',
    tier: 'mid',
    price: 55,
    consumable: true,
    requiresInput: true,
    inputLabel: 'معرّفك في ديسكورد أو تيليجرام',
    inputPlaceholder: 'مثال: @ahmed_dev',
  },
  {
    id: 'theme_crimson',
    name: 'ثيم اللمسة الحمراء الهادئة',
    subtitle: 'ثيم فرعي راقٍ يضيف لمسة حمراء خفيفة على بطاقة البروفايل بدلاً من الأبيض المعتاد',
    category: 'profile',
    kind: 'accent',
    tier: 'mid',
    price: 56,
    consumable: false,
  },
  {
    id: 'perk_shoutout',
    name: 'ذكر اسم وحساب (Shoutout)',
    subtitle: 'تثبيت ذكر اسمك وحسابك في قائمة الشكر والتقدير الرسمية للمجتمع',
    category: 'perks',
    kind: 'perk_shoutout',
    tier: 'mid',
    price: 58,
    consumable: true,
    requiresInput: true,
    inputLabel: 'الرسالة أو الرابط المراد ذكره مع اسمك',
    inputPlaceholder: 'مثال: تابعوني أو ادعموا مشروعي الجديد',
  },
  {
    id: 'perk_next_topic',
    name: 'تذكرة اختيار موضوع قادم',
    subtitle: 'اقترح فكرة الفيديو أو التحدي الكبير القادم ليتم اعتماده في الخطة القادمة',
    category: 'perks',
    kind: 'perk_topic',
    tier: 'mid',
    price: 60,
    consumable: true,
    requiresInput: true,
    inputLabel: 'عنوان الموضوع أو التحدي المقترح',
    inputPlaceholder: 'مثال: حلقة بناء لعبة كاملة خلال ساعة',
  },
  {
    id: 'limited_pioneer_10',
    name: 'وجه ^‿^ (محدود 10/10)',
    subtitle: 'إصدار مرقّم — متاح لأول 10 مستخدمين فقط وبعدها يُغلق نهائياً',
    category: 'rare',
    kind: 'face',
    tier: 'mid',
    price: 60,
    consumable: false,
    faceValue: '^‿^',
    maxStock: 10,
  },

  // === TIER 3: نادرة (67 - 100 uollar) - أهداف بعيدة ===
  {
    id: COLLECTIBLE_67_ID,
    name: 'مجسم 67 التفاعلي (3D)',
    subtitle: 'شخصية 67 ثلاثية الأبعاد — اضغط عليها في المتجر أو الشاشة الرئيسية لتنفيذ حركة 67 والصوت الشهير',
    category: 'rare',
    kind: 'collectible_3d',
    tier: 'rare',
    price: 67,
    consumable: false,
  },
  {
    id: 'perk_backstage',
    name: 'فتح خزنة الكواليس والقوالب',
    subtitle: 'يفتح ملفات التصميم، أصول الشعار المنقط، لوحة الألوان الهندسية، وقوالب المحفظة الحصرية',
    category: 'perks',
    kind: 'perk_backstage',
    tier: 'rare',
    price: 70,
    consumable: false,
  },
  {
    id: 'badge_og',
    name: 'شارة OG النادرة',
    subtitle: 'أرفع شارة حضور في uwallet تمنح اسمك وزناً فورياً في المجتمع',
    category: 'profile',
    kind: 'badge',
    tier: 'rare',
    price: 80,
    consumable: false,
    badgeCode: 'OG',
    badgeSymbol: '◆',
  },
  {
    id: 'limited_founders_15',
    name: 'شارة المؤسسين 15/15',
    subtitle: 'إصدار محدود بالعدد — أول 15 مستخدماً فقط يمتلكونها ثم تُقفل للأبد',
    category: 'rare',
    kind: 'badge',
    tier: 'rare',
    price: 90,
    consumable: false,
    badgeCode: '15/15',
    badgeSymbol: '◈',
    maxStock: 15,
  },
  {
    id: 'title_legend',
    name: 'لقب: أسطورة ·‿·',
    subtitle: 'أندر لقب دائم يُعرض تحت معرفك في المحفظة وساحة المجتمع',
    category: 'profile',
    kind: 'title',
    tier: 'rare',
    price: 100,
    consumable: false,
    titleText: 'أسطورة ·‿·',
  },
  {
    id: VERIFIED_BLUE_BADGE_ID,
    name: 'علامة التوثيق الزرقاء',
    subtitle: 'علامة توثيق زرقاء رسمية تظهر بجانب اسمك في المحفظة والأصدقاء والمجتمع مدى الحياة',
    category: 'profile',
    kind: 'badge',
    tier: 'rare',
    price: VERIFIED_BLUE_BADGE_PRICE,
    consumable: false,
    badgeCode: 'Verified',
    badgeSymbol: '✓',
  },
  {
    id: VERIFIED_GOLD_BADGE_ID,
    name: 'علامة التوثيق الذهبية (الأدمن)',
    subtitle: 'علامة توثيق ذهبية حصرية لإدارة المنصة لا يمكن شراؤها من المتجر',
    category: 'profile',
    kind: 'badge',
    tier: 'rare',
    price: 0,
    consumable: false,
    badgeCode: 'ADMIN',
    badgeSymbol: '♛',
    adminOnly: true,
  },
  {
    id: ADMIN_ELGAMED_TITLE_ID,
    name: 'لقب: Elgamed',
    subtitle: 'لقب حصري خاص بالأدمن يظهر أسفل الاسم في المحفظة وساحة المجتمع',
    category: 'profile',
    kind: 'title',
    tier: 'rare',
    price: 0,
    consumable: false,
    titleText: 'Elgamed',
    adminOnly: true,
  },
];

export const PUBLIC_STORE_CATALOG: StoreCatalogItem[] = STORE_CATALOG.filter(
  (item) => !item.adminOnly
);

export const MYSTERY_DROP_POOL_IDS = [
  'title_explorer',
  'title_creator',
  'title_trusted',
  'badge_early',
  'badge_helper',
  'face_happy',
  'face_soft',
  'face_star',
  'face_wide',
  'frame_dashed',
  'font_pixel_name',
  'boost_vote_2x',
];

export interface CommunityPollOption {
  id: string;
  label: string;
}

export interface CommunityPoll {
  id: string;
  question: string;
  description: string;
  options: CommunityPollOption[];
}

export const COMMUNITY_POLLS: CommunityPoll[] = [
  {
    id: 'poll_next_challenge_2026',
    question: 'ما التحدي الأسبوعي القادم في uwallet؟',
    description: 'اختر الفكرة التي تفضل إضافتها. حاملو بطاقة التصويت ×2 يُحسب صوتهم بصوتين.',
    options: [
      { id: 'opt_streak', label: 'تحدي الالتزام بالصلوات 7 أيام متتالية' },
      { id: 'opt_tasbih', label: 'سباق 500 تسبيحة جماعي' },
      { id: 'opt_chess', label: 'لعبة ذكاء مصغرة جديدة (Memory / 2048)' },
    ],
  },
  {
    id: 'poll_next_drop_style',
    question: 'ما نوع الإصدار المحدود القادم في المتجر؟',
    description: 'تصويت المجتمع يحدد العنصر النادر القادم في الموسم.',
    options: [
      { id: 'opt_frame', label: 'إطار نقاط متوهج (Dotted Matrix)' },
      { id: 'opt_faces', label: 'حزمة وجوه منقطة جديدة' },
      { id: 'opt_badge', label: 'شارة ليلية حصرية (Midnight 20/20)' },
    ],
  },
];

export interface BackstageAsset {
  id: string;
  title: string;
  description: string;
  format: string;
  content: string;
  filename: string;
}

export const BACKSTAGE_PACK_ASSETS: BackstageAsset[] = [
  {
    id: 'asset_tokens',
    title: 'ملف ألوان وخطوط uwallet الهندسي (CSS Tokens)',
    description: 'المتغيرات اللونية الكاملة والتباين المعتمد في تصميم المحفظة الأسود والأبيض واللمسة الحمراء.',
    format: 'CSS',
    filename: 'uwallet-design-tokens.css',
    content: `:root {
  --uwallet-canvas: #000000;
  --uwallet-surface: #0e0e0e;
  --uwallet-elevated: #141414;
  --uwallet-border: #242424;
  --uwallet-ink: #ffffff;
  --uwallet-muted: #a1a1aa;
  --uwallet-crimson-accent: #ef4444;
  --uwallet-font-pixel: 'Silkscreen', monospace;
  --uwallet-font-mono: 'IBM Plex Mono', monospace;
  --uwallet-font-ar: 'Cairo', sans-serif;
}`,
  },
  {
    id: 'asset_svg_mark',
    title: 'شعار U المنقط القابل للتعديل (Vector SVG)',
    description: 'نسخة متجهة نظيفة لشعار العملة ثلاثي الأبعاد للاستخدام في الخلفيات أو القوالب الشخصية.',
    format: 'SVG',
    filename: 'uwallet-u-emblem.svg',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none">
  <rect width="256" height="256" rx="48" fill="#000000"/>
  <rect x="8" y="8" width="240" height="240" rx="42" stroke="#262626" stroke-width="2" stroke-dasharray="8 6"/>
  <circle cx="90" cy="64" r="14" fill="#FFFFFF"/>
  <circle cx="166" cy="64" r="14" fill="#FFFFFF"/>
  <path d="M84 102V156C84 180.301 103.699 200 128 200C152.301 200 172 180.301 172 156V102H144V156C144 164.837 136.837 172 128 172C119.163 172 112 164.837 112 156V102H84Z" fill="#FFFFFF"/>
</svg>`,
  },
  {
    id: 'asset_wallpaper_prompt',
    title: 'كواليس بناء اقتصاد uwallet ومواصفات المنظومة',
    description: 'ملخص المبادئ التصميمية لمنع التضخم وحفظ قيمة U بين الأعضاء.',
    format: 'TXT',
    filename: 'uwallet-architecture-notes.txt',
    content: `uwallet ·‿· — كواليس التصميم والاقتصاد
1. القوة الشرائية تمنح التميّز البصري والصوت المجتمعي فقط (لا تأثير على اللعب أو التفوق القسري).
2. التوازن بين العناصر الدائمة (شارات، ألقاب، إطارات، وجوه) والمستهلكات (تثبيت 24 ساعة، تمييز تحويل، تذاكر اقتراح).
3. استهلاك العملة في المزايا الزمنية يحافظ على ندرة U وقيمتها الحقيقية بين المستخدمين.`,
  },
];

export const DEFAULT_FACE = '·‿·';

export function getStoreItemById(id: string): StoreCatalogItem | undefined {
  return STORE_CATALOG.find((item) => item.id === id);
}

export function getTierLabelArabic(tier: PriceTier): string {
  switch (tier) {
    case 'starter':
      return 'رخيص · بداية سريعة (10-20 uollar)';
    case 'mid':
      return 'متوسط · تميّز وتفاعل (30-60 uollar)';
    case 'rare':
      return 'نادر · وتوثيق (67-5000 uollar)';
  }
}
