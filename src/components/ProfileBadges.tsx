import { getStoreItemLocalized } from '../i18n';
import {
  getStoreItemById,
  VERIFIED_BLUE_BADGE_ID,
  VERIFIED_GOLD_BADGE_ID,
} from '../storeCatalog';
import { AppLanguage, ProfileAccentTheme } from '../types';

interface VerifiedCheckBadgeProps {
  variant: 'blue' | 'gold';
  compact?: boolean;
  lang?: AppLanguage;
}

export function VerifiedCheckBadge({
  variant,
  compact = false,
  lang = 'ar',
}: VerifiedCheckBadgeProps) {
  const isGold = variant === 'gold';
  const title = isGold
    ? lang === 'en'
      ? 'Verified Admin (Official)'
      : 'حساب أدمن موثّق رسمياً'
    : lang === 'en'
    ? 'Verified Account'
    : 'حساب موثّق';
  const gradId = isGold ? 'uw-ver-gold' : 'uw-ver-blue';
  const sizeClass = compact ? 'w-4 h-4' : 'w-[18px] h-[18px]';

  return (
    <span
      title={title}
      aria-label={title}
      className={`inline-flex items-center justify-center shrink-0 align-middle ${
        isGold
          ? 'drop-shadow-[0_0_6px_rgba(245,158,11,0.55)]'
          : 'drop-shadow-[0_0_5px_rgba(14,165,233,0.45)]'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={sizeClass}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {isGold ? (
              <>
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="48%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="52%" stopColor="#0ea5e9" />
                <stop offset="100%" stopColor="#1d4ed8" />
              </>
            )}
          </linearGradient>
        </defs>
        <path
          d="M12 1.75L14.85 3.6L18.25 3.55L19.4 6.75L22.2 8.75L21.35 12L22.2 15.25L19.4 17.25L18.25 20.45L14.85 20.4L12 22.25L9.15 20.4L5.75 20.45L4.6 17.25L1.8 15.25L2.65 12L1.8 8.75L4.6 6.75L5.75 3.55L9.15 3.6L12 1.75Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M8.5 12.2L10.85 14.55L15.75 9.65"
          stroke={isGold ? '#1f1300' : '#ffffff'}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

interface ProfileBadgeListProps {
  badgeIds: string[];
  accent?: ProfileAccentTheme;
  compact?: boolean;
  lang?: AppLanguage;
}

export function ProfileBadgeList({
  badgeIds,
  accent = 'mono',
  compact = false,
  lang = 'ar',
}: ProfileBadgeListProps) {
  if (!badgeIds || badgeIds.length === 0) return null;

  // Render verified seals first for crisp visual hierarchy
  const ordered = [...badgeIds].sort((a, b) => {
    const rank = (id: string) =>
      id === VERIFIED_GOLD_BADGE_ID ? 0 : id === VERIFIED_BLUE_BADGE_ID ? 1 : 2;
    return rank(a) - rank(b);
  });

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
      {ordered.map((id) => {
        if (id === VERIFIED_GOLD_BADGE_ID) {
          return <VerifiedCheckBadge key={id} variant="gold" compact={compact} lang={lang} />;
        }
        if (id === VERIFIED_BLUE_BADGE_ID) {
          return <VerifiedCheckBadge key={id} variant="blue" compact={compact} lang={lang} />;
        }

        const rawItem = getStoreItemById(id);
        const item = rawItem ? getStoreItemLocalized(rawItem, lang) : undefined;
        const code = item?.badgeCode || id;
        const symbol = item?.badgeSymbol || '·';
        const isLimited = Boolean(item?.maxStock);
        const isRare = item?.tier === 'rare' || isLimited;

        return (
          <span
            key={id}
            dir="ltr"
            title={item?.name || code}
            className={`inline-flex items-center gap-1 font-pixel tracking-wide border whitespace-nowrap shrink-0 ${
              compact ? 'px-1.5 py-0.5 text-[10px] rounded' : 'px-2 py-0.5 text-[11px] rounded-md'
            } ${
              accent === 'crimson'
                ? 'bg-red-100 border-red-300 text-red-800 dark:bg-red-950/50 dark:border-red-500/60 dark:text-red-200'
                : isRare
                ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white font-bold'
                : 'bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-[#171717] dark:text-zinc-200 dark:border-[#383838]'
            }`}
          >
            <span aria-hidden="true" className="opacity-85">
              {symbol}
            </span>
            <span>{code}</span>
          </span>
        );
      })}
    </span>
  );
}
