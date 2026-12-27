import { BalanceTierInfo } from './storage';
import { BackstageAsset, CommunityPoll, PriceTier, StoreCatalogItem } from './storeCatalog';
import { AppLanguage, PrayerKey, TransactionType } from './types';

export function formatTimestampLocalized(iso: string, lang: AppLanguage): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return '';
  }
}

export function getPrayerMetaLocalized(
  lang: AppLanguage
): { key: PrayerKey; label: string; timeHint: string }[] {
  if (lang === 'en') {
    return [
      { key: 'fajr', label: 'Fajr Prayer', timeHint: 'Dawn' },
      { key: 'dhuhr', label: 'Dhuhr Prayer', timeHint: 'Midday' },
      { key: 'asr', label: 'Asr Prayer', timeHint: 'Afternoon' },
      { key: 'maghrib', label: 'Maghrib Prayer', timeHint: 'Sunset' },
      { key: 'isha', label: 'Isha Prayer', timeHint: 'Night' },
    ];
  }
  return [
    { key: 'fajr', label: 'صلاة الفجر', timeHint: 'الفجر' },
    { key: 'dhuhr', label: 'صلاة الظهر', timeHint: 'منتصف اليوم' },
    { key: 'asr', label: 'صلاة العصر', timeHint: 'بعد الظهر' },
    { key: 'maghrib', label: 'صلاة المغرب', timeHint: 'الغروب' },
    { key: 'isha', label: 'صلاة العشاء', timeHint: 'المساء' },
  ];
}

export function getTransactionLabel(type: TransactionType, lang: AppLanguage): string {
  if (lang === 'en') {
    const map: Record<TransactionType, string> = {
      prayer: 'Prayer',
      game: 'Mini-Game',
      task: 'Task',
      tasbih: 'Tasbih',
      penalty: 'Penalty',
      transfer_out: 'Sent Transfer',
      transfer_in: 'Received Transfer',
      conditional_out: 'Conditional Sent',
      conditional_in: 'Conditional Claimed',
      store_purchase: 'Store Purchase',
      convert_uollar: 'Convert to uollar',
      welcome: 'Welcome Bonus',
    };
    return map[type];
  }
  const map: Record<TransactionType, string> = {
    prayer: 'صلاة',
    game: 'لعبة',
    task: 'مهمة',
    tasbih: 'سبحة',
    penalty: 'خصم',
    transfer_out: 'تحويل صادر',
    transfer_in: 'تحويل وارد',
    conditional_out: 'تحويل مشروط صادر',
    conditional_in: 'استلام تحويل مشروط',
    store_purchase: 'شراء من المتجر',
    convert_uollar: 'تحويل إلى uollar',
    welcome: 'رصيد ترحيبي',
  };
  return map[type];
}

export function getBalanceTiersLocalized(lang: AppLanguage) {
  if (lang === 'en') {
    return [
      { min: 0, max: 100, label: 'Alhamdulillah', rangeText: '0 - 100 U' },
      { min: 1000, max: 10000, label: 'MashaAllah', rangeText: '1,000 - 10,000 U' },
      { min: 10000, max: 100000, label: 'No Envy Please', rangeText: '10,000 - 100,000 U' },
      { min: 1000000, max: Infinity, label: 'TabarakAllah · U Legend', rangeText: '1,000,000+ U' },
    ];
  }
  return [
    { min: 0, max: 100, label: 'الحمدلله', rangeText: '0 - 100 U' },
    { min: 1000, max: 10000, label: 'ما شاء الله', rangeText: '1,000 - 10,000 U' },
    { min: 10000, max: 100000, label: 'بلاش حسد بقى', rangeText: '10,000 - 100,000 U' },
    { min: 1000000, max: Infinity, label: 'تبارك الله · أسطورة U', rangeText: '1,000,000+ U' },
  ];
}

export function getBalanceTierInfoLocalized(
  balance: number,
  lang: AppLanguage
): BalanceTierInfo {
  const safe = Math.max(0, balance);
  const tiers = getBalanceTiersLocalized(lang);

  if (safe < 1000) {
    const percent =
      safe <= 100
        ? Math.min(25, (safe / 100) * 25)
        : 25 + ((safe - 100) / 900) * 10;
    return {
      label: tiers[0].label,
      rangeText: safe <= 100 ? '0 - 100 U' : '0 - 1,000 U',
      progressPercent: Math.round(percent),
      nextLabel: tiers[1].label,
      remainingToNext: 1000 - safe,
      activeIndex: 0,
    };
  }

  if (safe < 10000) {
    const seg = (safe - 1000) / 9000;
    return {
      label: tiers[1].label,
      rangeText: '1,000 - 10,000 U',
      progressPercent: Math.round(35 + seg * 25),
      nextLabel: tiers[2].label,
      remainingToNext: 10000 - safe,
      activeIndex: 1,
    };
  }

  if (safe < 1000000) {
    const seg =
      safe <= 100000
        ? ((safe - 10000) / 90000) * 20
        : 20 + ((safe - 100000) / 900000) * 10;
    return {
      label: tiers[2].label,
      rangeText: safe <= 100000 ? '10,000 - 100,000 U' : '10,000 - 1,000,000 U',
      progressPercent: Math.round(60 + seg),
      nextLabel: tiers[3].label,
      remainingToNext: 1000000 - safe,
      activeIndex: 2,
    };
  }

  return {
    label: tiers[3].label,
    rangeText: lang === 'en' ? '1,000,000 - Unlimited' : '1,000,000 - بلا حدود',
    progressPercent: 100,
    nextLabel: null,
    remainingToNext: 0,
    activeIndex: 3,
  };
}

export function getTierLabelLocalized(tier: PriceTier, lang: AppLanguage): string {
  if (lang === 'en') {
    switch (tier) {
      case 'starter':
        return 'Starter · Quick Pick (10-20 uollar)';
      case 'mid':
        return 'Mid · Identity & Voice (30-60 uollar)';
      case 'rare':
        return 'Rare & Verified (67-5000 uollar)';
    }
  }
  switch (tier) {
    case 'starter':
      return 'رخيص · بداية سريعة (10-20 uollar)';
    case 'mid':
      return 'متوسط · تميّز وتفاعل (30-60 uollar)';
    case 'rare':
      return 'نادر · وتوثيق (67-5000 uollar)';
  }
}

const STORE_EN_COPY: Record<
  string,
  {
    name: string;
    subtitle: string;
    titleText?: string;
    inputLabel?: string;
    inputPlaceholder?: string;
    seasonalLabel?: string;
  }
> = {
  consumable_highlight_tx: {
    name: 'Transfer Highlight Pass',
    subtitle: 'Make your next transfer glow inside the Public Community Feed (1-time use)',
  },
  face_happy: {
    name: 'Logo Face •ᴗ•',
    subtitle: 'Swap the default ·‿· face in your profile and header with the calm •ᴗ• face',
  },
  title_explorer: {
    name: 'Title: uwallet Explorer',
    subtitle: 'Display a crisp badge line right below your @username on your profile',
    titleText: 'uwallet Explorer',
  },
  face_soft: {
    name: 'Logo Face °◡°',
    subtitle: 'Classic dotted expressive face matching the uwallet aesthetic',
  },
  consumable_pinned_note: {
    name: '24h Pinned Note',
    subtitle: 'Pin your short message to the top community banner for 24 hours',
    inputLabel: 'Pinned note text (max 120 chars)',
    inputPlaceholder: 'e.g., Ready for an XO match right now',
  },
  boost_vote_2x: {
    name: '2x Poll Vote Weight',
    subtitle: 'Count every community poll vote you cast as 2 votes instead of 1',
  },
  consumable_suggestion: {
    name: 'Priority Idea Ticket',
    subtitle: 'Submit a new challenge or feature idea for priority community voting',
    inputLabel: 'Write your idea or challenge',
    inputPlaceholder: 'e.g., Daily 100 tasbih streak or quick chess',
  },
  game_killerman: {
    name: 'Killerman (3D FPS Game)',
    subtitle: 'Counter-Strike-style 3D first-person shooter — permanently unlocks inside your Mini-Games box',
  },
  face_star: {
    name: 'Logo Face ★‿★',
    subtitle: 'High-contrast starry face displayed next to your name and header mark',
  },
  badge_early: {
    name: 'Dotted Early Badge',
    subtitle: 'An early-supporter badge displayed permanently beside your name',
  },
  title_creator: {
    name: 'Title: Challenge Maker',
    subtitle: 'Highlights your active role in tasks and conditional transfers',
    titleText: 'Challenge Maker',
  },
  face_wide: {
    name: 'Logo Face ◉‿◉',
    subtitle: 'Sharp-eyed face designed to match the 3D U coin style',
  },
  badge_helper: {
    name: 'Dotted Helper Badge',
    subtitle: 'Dedicated badge for members who support others with transfers and helpful tasks',
  },
  frame_dashed: {
    name: 'Dashed Profile Frame',
    subtitle: 'Geometric dashed border framing your main wallet identity card',
  },
  seasonal_winter_2026: {
    name: 'Winter 26 Event Badge',
    subtitle: 'Timed seasonal drop that disappears after the event window — proof you were here',
    seasonalLabel: 'Timed seasonal item',
  },
  font_pixel_name: {
    name: 'Pixel Display Name',
    subtitle: 'Render your display name in the dotted pixel font matching the uwallet logo',
  },
  title_trusted: {
    name: 'Title: Trusted Member',
    subtitle: 'Clean title shown below your handle reflecting consistent wallet honesty',
    titleText: 'Trusted Member',
  },
  perk_discord_role: {
    name: 'Community Special Role',
    subtitle: 'Redeem U for an official activation code to claim a special Discord/group role',
    inputLabel: 'Your Discord or Telegram handle',
    inputPlaceholder: 'e.g., @ahmed_dev',
  },
  theme_crimson: {
    name: 'Subtle Crimson Accent',
    subtitle: 'Refined sub-theme adding a soft crimson touch to your profile card',
  },
  perk_shoutout: {
    name: 'Featured Shoutout',
    subtitle: 'Pin your name and account mention in the official community appreciation feed',
    inputLabel: 'Message or link to feature with your name',
    inputPlaceholder: 'e.g., Follow my new project build',
  },
  perk_next_topic: {
    name: 'Next Topic Ticket',
    subtitle: 'Propose the next video or major community challenge topic for the roadmap',
    inputLabel: 'Proposed topic or challenge title',
    inputPlaceholder: 'e.g., Build a full mini-game in 1 hour',
  },
  limited_pioneer_10: {
    name: 'Face ^‿^ (Limited 10/10)',
    subtitle: 'Numbered edition — only the first 10 users can claim it before it locks forever',
  },
  collectible_67_3d: {
    name: 'Interactive 67 Buddy (3D)',
    subtitle: 'Tap the 3D 67 character anytime in the store or on your home screen to trigger the 67 motion and sound',
  },
  perk_backstage: {
    name: 'Unlock Backstage Vault',
    subtitle: 'Unlocks design tokens, dotted SVG logo files, palette specs, and exclusive notes',
  },
  badge_og: {
    name: 'Rare OG Badge',
    subtitle: 'Prestigious presence badge giving your name instant weight in the community',
  },
  limited_founders_15: {
    name: 'Founders 15/15 Badge',
    subtitle: 'Strict capped drop — only the first 15 owners keep it forever before it closes',
  },
  title_legend: {
    name: 'Title: ·‿· Legend',
    subtitle: 'Rarest permanent title displayed below your handle across wallet and community',
    titleText: '·‿· Legend',
  },
  badge_verified_blue: {
    name: 'Blue Verification Badge',
    subtitle: 'Official blue verified checkmark shown beside your name across wallet, friends, and community forever',
  },
  badge_verified_gold: {
    name: 'Gold Verification Badge (Admin)',
    subtitle: 'Exclusive gold verification seal reserved for platform leadership',
  },
  title_elgamed: {
    name: 'Title: Elgamed',
    subtitle: 'Exclusive admin title displayed below the name across wallet and community',
    titleText: 'Elgamed',
  },
};

export function getStoreItemLocalized(
  item: StoreCatalogItem,
  lang: AppLanguage
): StoreCatalogItem {
  if (lang !== 'en') return item;
  const en = STORE_EN_COPY[item.id];
  if (!en) return item;
  return {
    ...item,
    name: en.name,
    subtitle: en.subtitle,
    titleText: en.titleText ?? item.titleText,
    inputLabel: en.inputLabel ?? item.inputLabel,
    inputPlaceholder: en.inputPlaceholder ?? item.inputPlaceholder,
    seasonalLabel: en.seasonalLabel ?? item.seasonalLabel,
  };
}

export function getTitleTextLocalized(
  item: StoreCatalogItem | undefined,
  lang: AppLanguage
): string | null {
  if (!item) return null;
  if (lang === 'en') {
    return STORE_EN_COPY[item.id]?.titleText ?? item.titleText ?? null;
  }
  return item.titleText ?? null;
}

export function getCommunityPollLocalized(
  poll: CommunityPoll,
  lang: AppLanguage
): CommunityPoll {
  if (lang !== 'en') return poll;
  if (poll.id === 'poll_next_challenge_2026') {
    return {
      ...poll,
      question: 'What should the next weekly challenge in uwallet be?',
      description: 'Pick your favorite idea. Holders of the 2x Vote Pass count as 2 votes.',
      options: [
        { id: 'opt_streak', label: '7-day daily prayers consistency streak' },
        { id: 'opt_tasbih', label: 'Community 500 Tasbih sprint' },
        { id: 'opt_chess', label: 'New mini brain game (Memory / 2048)' },
      ],
    };
  }
  if (poll.id === 'poll_next_drop_style') {
    return {
      ...poll,
      question: 'Which limited drop should arrive next in the store?',
      description: 'Community votes decide the next rare seasonal item.',
      options: [
        { id: 'opt_frame', label: 'Dotted Matrix Frame' },
        { id: 'opt_faces', label: 'New Dotted Face Pack' },
        { id: 'opt_badge', label: 'Exclusive Midnight 20/20 Badge' },
      ],
    };
  }
  return poll;
}

export function getBackstageAssetLocalized(
  asset: BackstageAsset,
  lang: AppLanguage
): BackstageAsset {
  if (lang !== 'en') return asset;
  if (asset.id === 'asset_tokens') {
    return {
      ...asset,
      title: 'uwallet Geometric Design Tokens (CSS)',
      description: 'Full color palette and high-contrast monochrome + crimson design variables.',
    };
  }
  if (asset.id === 'asset_svg_mark') {
    return {
      ...asset,
      title: 'Editable Dotted U Emblem (Vector SVG)',
      description: 'Clean vector export of the 3D currency emblem for personal templates and wallpapers.',
    };
  }
  if (asset.id === 'asset_wallpaper_prompt') {
    return {
      ...asset,
      title: 'uwallet Economy & Architecture Notes',
      description: 'Summary of anti-inflation mechanics and fair community design principles.',
    };
  }
  return asset;
}
