import { useState } from 'react';
import {
  BookOpen,
  Compass,
  Crown,
  Gamepad2,
  Gem,
  MoonStar,
  Rocket,
  Shield,
} from 'lucide-react';
import { AppLanguage } from '../types';

export const ADMIN_ROYAL_AVATAR_PRESET = 'preset:admin_royal';
export const ADMIN_ROYAL_AVATAR_SRC =
  '/assets/aistudio/567d1487867eae90e7d5c480c32d8be3_91f30f5a.jpg';

export interface AvatarPresetMeta {
  id: string;
  ar: string;
  en: string;
  bgClass: string;
  fgClass: string;
}

export const AVATAR_PRESETS: AvatarPresetMeta[] = [
  {
    id: 'preset:crescent',
    ar: 'هلال',
    en: 'Crescent',
    bgClass: 'bg-zinc-950 dark:bg-white',
    fgClass: 'text-white dark:text-black',
  },
  {
    id: 'preset:scholar',
    ar: 'طالب علم',
    en: 'Scholar',
    bgClass: 'bg-emerald-950 dark:bg-emerald-900/60',
    fgClass: 'text-emerald-200 dark:text-emerald-200',
  },
  {
    id: 'preset:astronaut',
    ar: 'رائد فضاء',
    en: 'Rocket',
    bgClass: 'bg-sky-950 dark:bg-sky-900/60',
    fgClass: 'text-sky-200 dark:text-sky-200',
  },
  {
    id: 'preset:gamer',
    ar: 'لاعب',
    en: 'Gamer',
    bgClass: 'bg-violet-950 dark:bg-violet-900/60',
    fgClass: 'text-violet-200 dark:text-violet-200',
  },
  {
    id: 'preset:gem',
    ar: 'جوهرة U',
    en: 'U Gem',
    bgClass: 'bg-amber-950 dark:bg-amber-900/60',
    fgClass: 'text-amber-200 dark:text-amber-200',
  },
  {
    id: 'preset:shield',
    ar: 'حارس',
    en: 'Guardian',
    bgClass: 'bg-zinc-800 dark:bg-zinc-800',
    fgClass: 'text-zinc-100',
  },
  {
    id: 'preset:crown',
    ar: 'قائد',
    en: 'Crown',
    bgClass: 'bg-rose-950 dark:bg-rose-900/60',
    fgClass: 'text-rose-200 dark:text-rose-200',
  },
  {
    id: 'preset:compass',
    ar: 'مستكشف',
    en: 'Explorer',
    bgClass: 'bg-teal-950 dark:bg-teal-900/60',
    fgClass: 'text-teal-200 dark:text-teal-200',
  },
];

function renderPresetIcon(presetId: string, iconClass: string) {
  switch (presetId) {
    case 'preset:crescent':
      return <MoonStar className={iconClass} />;
    case 'preset:scholar':
      return <BookOpen className={iconClass} />;
    case 'preset:astronaut':
      return <Rocket className={iconClass} />;
    case 'preset:gamer':
      return <Gamepad2 className={iconClass} />;
    case 'preset:gem':
      return <Gem className={iconClass} />;
    case 'preset:shield':
      return <Shield className={iconClass} />;
    case 'preset:crown':
      return <Crown className={iconClass} />;
    case 'preset:compass':
    default:
      return <Compass className={iconClass} />;
  }
}

export function isValidAvatarValue(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 32000) return false;
  if (trimmed === ADMIN_ROYAL_AVATAR_PRESET) {
    return true;
  }
  if (trimmed.startsWith('preset:')) {
    return AVATAR_PRESETS.some((p) => p.id === trimmed);
  }
  if (trimmed.startsWith('data:image/')) {
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed);
  }
  if (trimmed.startsWith('https://')) {
    return trimmed.length <= 500;
  }
  return false;
}

export function getPresetLabel(preset: AvatarPresetMeta, lang: AppLanguage): string {
  return lang === 'en' ? preset.en : preset.ar;
}

/**
 * Center-crops and compresses an uploaded image file to a compact square JPEG data URL
 * so it syncs cleanly across local storage and Firestore within strict document bounds.
 */
export function compressImageFileToAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('INVALID_TYPE'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('DECODE_ERROR'));
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('CANVAS_ERROR'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minSide) / 2);
        const sy = Math.max(0, (img.height - minSide) / 2);
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        let quality = 0.8;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 26000 && quality > 0.35) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (dataUrl.length > 30000) {
          canvas.width = 96;
          canvas.height = 96;
          const smallCtx = canvas.getContext('2d');
          if (smallCtx) {
            smallCtx.fillStyle = '#0a0a0a';
            smallCtx.fillRect(0, 0, 96, 96);
            smallCtx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 96, 96);
            dataUrl = canvas.toDataURL('image/jpeg', 0.68);
          }
        }

        if (dataUrl.length > 31500) {
          reject(new Error('TOO_LARGE'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface UserAvatarProps {
  avatar?: string | null;
  face?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  isAdmin?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-lg text-[10px]',
  sm: 'w-9 h-9 rounded-xl text-xs',
  md: 'w-11 h-11 rounded-xl text-sm',
  lg: 'w-14 h-14 rounded-2xl text-base',
  xl: 'w-20 h-20 rounded-2xl text-xl',
};

const ICON_SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
  xl: 'w-9 h-9',
};

export function UserAvatar({
  avatar,
  face = '·‿·',
  name = 'Member',
  size = 'md',
  className = '',
  isAdmin = false,
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeCls = SIZE_CLASSES[size];
  const iconCls = ICON_SIZE_CLASSES[size];
  const cleanAvatar = avatar?.trim() || '';

  if (cleanAvatar === ADMIN_ROYAL_AVATAR_PRESET || (isAdmin && !cleanAvatar)) {
    return (
      <div
        className={`${sizeCls} relative border-2 border-amber-400/90 bg-black overflow-hidden shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.4)] ring-1 ring-amber-200/50 ${className}`}
        aria-label={name}
        title="Elgamed"
      >
        <img
          src={ADMIN_ROYAL_AVATAR_SRC}
          alt={name}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  if (cleanAvatar && !imgFailed && (cleanAvatar.startsWith('data:image/') || cleanAvatar.startsWith('https://'))) {
    return (
      <div
        className={`${sizeCls} border border-zinc-300 dark:border-[#333333] bg-zinc-100 dark:bg-[#111111] overflow-hidden shrink-0 ${className}`}
      >
        <img
          src={cleanAvatar}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  if (cleanAvatar.startsWith('preset:')) {
    const preset = AVATAR_PRESETS.find((p) => p.id === cleanAvatar) ?? AVATAR_PRESETS[0];
    return (
      <div
        className={`${sizeCls} ${preset.bgClass} ${preset.fgClass} border border-zinc-300 dark:border-[#333333] flex items-center justify-center shrink-0 ${className}`}
        aria-label={name}
      >
        {renderPresetIcon(preset.id, iconCls)}
      </div>
    );
  }

  return (
    <div
      dir="ltr"
      className={`${sizeCls} border border-zinc-300 dark:border-[#333333] bg-white dark:bg-[#090909] text-zinc-950 dark:text-white flex items-center justify-center font-mono-num font-bold shrink-0 ${className}`}
      aria-label={name}
    >
      {face || '·‿·'}
    </div>
  );
}
