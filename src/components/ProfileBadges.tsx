import { getStoreItemLocalized } from '../i18n';
import { getStoreItemById } from '../storeCatalog';
import { AppLanguage, ProfileAccentTheme } from '../types';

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

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
      {badgeIds.map((id) => {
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
