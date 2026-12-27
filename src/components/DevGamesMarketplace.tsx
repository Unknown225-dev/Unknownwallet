import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  ArrowLeftRight,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  ImagePlus,
  KeyRound,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { formatU, roundU } from '../storage';
import {
  AppLanguage,
  DevGameLanguage,
  DevGameOrderRecord,
  DevGameRecord,
  DevGameSecret,
  DevItemType,
  DevReleaseFormat,
} from '../types';
import { buildShareAppUrl } from '../shareLinks';
import { ShareLinkButton } from './ShareLinkButton';
import { UserAvatar } from './UserAvatar';

const MAX_COVER_IMAGE_CHARS = 47500;
const MAX_SOURCE_CODE_CHARS = 60000;
const MIN_SOURCE_CODE_CHARS = 10;

export interface DevGameLanguageMeta {
  id: DevGameLanguage;
  ar: string;
  en: string;
  shortLabel: string;
  ext: string;
  maxUollar: number;
  suggestedMin: number;
  suggestedMax: number;
  playableInBrowser: boolean;
  accentClass: string;
}

export const DEV_GAME_LANGUAGES: DevGameLanguageMeta[] = [
  {
    id: 'scratch',
    ar: 'Scratch (.sb3)',
    en: 'Scratch (.sb3)',
    shortLabel: 'SCRATCH',
    ext: '.txt',
    maxUollar: 40,
    suggestedMin: 5,
    suggestedMax: 15,
    playableInBrowser: false,
    accentClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'html_js',
    ar: 'HTML / CSS / JS',
    en: 'HTML / CSS / JS',
    shortLabel: 'HTML/JS',
    ext: '.html',
    maxUollar: 60,
    suggestedMin: 10,
    suggestedMax: 25,
    playableInBrowser: true,
    accentClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  {
    id: 'typescript',
    ar: 'TypeScript / Canvas',
    en: 'TypeScript / Canvas',
    shortLabel: 'TS',
    ext: '.html',
    maxUollar: 100,
    suggestedMin: 20,
    suggestedMax: 50,
    playableInBrowser: true,
    accentClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  {
    id: 'python',
    ar: 'Python / Pygame',
    en: 'Python / Pygame',
    shortLabel: 'PYTHON',
    ext: '.py',
    maxUollar: 120,
    suggestedMin: 25,
    suggestedMax: 60,
    playableInBrowser: false,
    accentClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  },
  {
    id: 'lua',
    ar: 'Lua / LÖVE2D / Roblox',
    en: 'Lua / LÖVE2D / Roblox',
    shortLabel: 'LUA',
    ext: '.lua',
    maxUollar: 150,
    suggestedMin: 30,
    suggestedMax: 75,
    playableInBrowser: false,
    accentClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
  },
  {
    id: 'gdscript',
    ar: 'GDScript / Godot',
    en: 'GDScript / Godot',
    shortLabel: 'GODOT',
    ext: '.gd',
    maxUollar: 180,
    suggestedMin: 40,
    suggestedMax: 90,
    playableInBrowser: false,
    accentClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  },
  {
    id: 'csharp',
    ar: 'C# / Unity',
    en: 'C# / Unity',
    shortLabel: 'C#',
    ext: '.cs',
    maxUollar: 250,
    suggestedMin: 50,
    suggestedMax: 120,
    playableInBrowser: false,
    accentClass: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/30',
  },
  {
    id: 'cpp',
    ar: 'C++ / Raylib / SDL',
    en: 'C++ / Raylib / SDL',
    shortLabel: 'C++',
    ext: '.cpp',
    maxUollar: 300,
    suggestedMin: 60,
    suggestedMax: 150,
    playableInBrowser: false,
    accentClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  },
  {
    id: 'other',
    ar: 'لغة أخرى',
    en: 'Other Language',
    shortLabel: 'OTHER',
    ext: '.txt',
    maxUollar: 100,
    suggestedMin: 15,
    suggestedMax: 40,
    playableInBrowser: false,
    accentClass: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
  },
];

export function getDevGameLanguageMeta(lang: DevGameLanguage): DevGameLanguageMeta {
  return DEV_GAME_LANGUAGES.find((l) => l.id === lang) ?? DEV_GAME_LANGUAGES[DEV_GAME_LANGUAGES.length - 1];
}

function isValidSafeHttpsUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return true;
  return /^https:\/\/.{3,392}$/.test(raw.trim());
}

function isPlayableHtmlSnippet(code: string): boolean {
  const trimmed = code.trim();
  if (!trimmed) return false;
  return /<html|<!doctype|<canvas|<script|<body|<style/i.test(trimmed);
}

function wrapPlayableSrcDoc(code: string): string {
  const trimmed = code.trim();
  if (/<!doctype|<html/i.test(trimmed)) return trimmed;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#09090b;color:#fff;font-family:system-ui,sans-serif;">${trimmed}</body></html>`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('read_error'));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('read_error'));
    reader.readAsText(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image_load_error'));
    img.src = src;
  });
}

async function compressCoverToDataUrl(file: File): Promise<string> {
  const raw = await readFileAsDataUrl(file);
  const img = await loadImage(raw);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  const widths = [720, 600, 480, 380, 300];
  const qualities = [0.76, 0.64, 0.52, 0.42];
  const aspect = img.height > 0 ? img.width / img.height : 16 / 9;

  for (const maxW of widths) {
    const targetW = Math.min(maxW, Math.max(240, img.width || maxW));
    const targetH = Math.max(135, Math.round(targetW / Math.max(1.1, Math.min(2.2, aspect))));
    canvas.width = targetW;
    canvas.height = targetH;

    const srcAspect = img.width / Math.max(1, img.height);
    const dstAspect = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;
    if (srcAspect > dstAspect) {
      sw = img.height * dstAspect;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / dstAspect;
      sy = (img.height - sh) / 2;
    }

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

    for (const q of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= MAX_COVER_IMAGE_CHARS) {
        return dataUrl;
      }
    }
  }
  throw new Error('image_too_large');
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFileSlug(title: string): string {
  const clean = title
    .trim()
    .replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return clean || 'game';
}

const MAX_APK_HASH_BYTES = 300 * 1024 * 1024; // 300 MB in-browser hashing cap
const APK_PACKAGE_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;

function formatApkSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyAndInspectApkFile(file: File): Promise<{
  fileName: string;
  sizeBytes: number;
  sha256?: string;
}> {
  if (!file.name.toLowerCase().endsWith('.apk')) {
    throw new Error('invalid_ext');
  }
  if (file.size < 22 || file.size > 2097152000) {
    throw new Error('invalid_size');
  }
  // Check ZIP/APK magic header (PK\x03\x04 or PK\x05\x06)
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const isZipHeader =
    head[0] === 0x50 &&
    head[1] === 0x4b &&
    ((head[2] === 0x03 && head[3] === 0x04) || (head[2] === 0x05 && head[3] === 0x06));
  if (!isZipHeader) {
    throw new Error('invalid_apk_header');
  }

  let sha256: string | undefined;
  if (
    file.size <= MAX_APK_HASH_BYTES &&
    typeof crypto !== 'undefined' &&
    crypto.subtle
  ) {
    const buffer = await file.arrayBuffer();
    sha256 = await computeSha256Hex(buffer);
  }
  return {
    fileName: file.name.trim().slice(0, 120),
    sizeBytes: file.size,
    sha256,
  };
}

async function verifyAndInspectExeFile(file: File): Promise<{
  fileName: string;
  sizeBytes: number;
  sha256?: string;
}> {
  if (!file.name.toLowerCase().endsWith('.exe')) {
    throw new Error('invalid_ext');
  }
  if (file.size < 64 || file.size > 2097152000) {
    throw new Error('invalid_size');
  }
  // Check Windows PE/MZ magic header (0x4D 0x5A)
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  const isMzHeader = head[0] === 0x4d && head[1] === 0x5a;
  if (!isMzHeader) {
    throw new Error('invalid_exe_header');
  }

  let sha256: string | undefined;
  if (
    file.size <= MAX_APK_HASH_BYTES &&
    typeof crypto !== 'undefined' &&
    crypto.subtle
  ) {
    const buffer = await file.arrayBuffer();
    sha256 = await computeSha256Hex(buffer);
  }
  return {
    fileName: file.name.trim().slice(0, 120),
    sizeBytes: file.size,
    sha256,
  };
}

export interface CreateDevGameInput {
  title: string;
  itemType?: DevItemType;
  releaseFormat?: DevReleaseFormat;
  language: DevGameLanguage;
  description: string;
  controlsNote?: string;
  priceUollar: number;
  coverImage?: string;
  demoUrl?: string;
  sourceCode?: string;
  downloadUrl?: string;
  apkUrl?: string;
  apkFileName?: string;
  apkSizeBytes?: number;
  apkVersion?: string;
  apkPackageName?: string;
  apkSha256?: string;
  exeUrl?: string;
  exeFileName?: string;
  exeSizeBytes?: number;
  exeVersion?: string;
  exeSha256?: string;
  accessNote?: string;
}

export interface DevGamesMarketplaceProps {
  currentMemberUid: string;
  uollarBalance: number;
  isAdmin: boolean;
  canModerate: boolean;
  lang: AppLanguage;
  games: DevGameRecord[];
  orders: DevGameOrderRecord[];
  onOpenConvertUollar?: () => void;
  onCreateGame: (input: CreateDevGameInput) => Promise<string | null> | string | null;
  onToggleGameActive: (
    game: DevGameRecord,
    active: boolean
  ) => Promise<string | null> | string | null;
  onDeleteGame: (game: DevGameRecord) => Promise<string | null> | string | null;
  onPurchaseGame: (game: DevGameRecord) => Promise<string | null> | string | null;
  onFetchSecret: (gameId: string) => Promise<DevGameSecret | null>;
  draftToOpen?: {
    nonce: number;
    title: string;
    language: DevGameLanguage;
    sourceCode: string;
  } | null;
  onConsumeDraft?: () => void;
  onOpenCodeStudio?: () => void;
  initialTypeFilter?: 'all' | DevItemType;
  filterNonce?: number;
  openCreateNonce?: number;
  defaultItemType?: DevItemType;
  focusGameId?: string | null;
  focusNonce?: number;
  onNotify?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}

type DevGameSubTab = 'browse' | 'library' | 'studio';
type SortMode = 'newest' | 'popular' | 'price_asc' | 'price_desc';

export function DevGamesMarketplace({
  currentMemberUid,
  uollarBalance,
  isAdmin,
  canModerate,
  lang,
  games,
  orders,
  onOpenConvertUollar,
  onCreateGame,
  onToggleGameActive,
  onDeleteGame,
  onPurchaseGame,
  onFetchSecret,
  draftToOpen,
  onConsumeDraft,
  onOpenCodeStudio,
  initialTypeFilter,
  filterNonce,
  openCreateNonce,
  defaultItemType,
  focusGameId,
  focusNonce,
  onNotify,
}: DevGamesMarketplaceProps) {
  const isEn = lang === 'en';
  const [subTab, setSubTab] = useState<DevGameSubTab>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [langFilter, setLangFilter] = useState<DevGameLanguage | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | DevItemType>(
    initialTypeFilter ?? 'all'
  );
  const [formatFilter, setFormatFilter] = useState<'all' | 'apk' | 'exe'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [showPricingGuide, setShowPricingGuide] = useState(false);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [buyingGame, setBuyingGame] = useState<DevGameRecord | null>(null);
  const [buyBusy, setBuyBusy] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);
  const [deletingGame, setDeletingGame] = useState<DevGameRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Active sandboxed live player modal
  const [playingModal, setPlayingModal] = useState<{
    game: DevGameRecord;
    code: string;
    fullscreen: boolean;
  } | null>(null);
  const [playerReloadKey, setPlayerReloadKey] = useState(0);

  // Secret cache (lazy-fetched only by seller or verified buyer)
  const [unlockedSecrets, setUnlockedSecrets] = useState<Record<string, DevGameSecret>>({});
  const [loadingSecretId, setLoadingSecretId] = useState<string | null>(null);
  const [secretErrorId, setSecretErrorId] = useState<string | null>(null);
  const [expandedCodeIds, setExpandedCodeIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Create form state
  const [itemType, setItemType] = useState<DevItemType>('game');
  const [releaseFormat, setReleaseFormat] = useState<DevReleaseFormat>('apk');
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState<DevGameLanguage>('other');
  const [description, setDescription] = useState('');
  const [controlsNote, setControlsNote] = useState('');
  const [priceInput, setPriceInput] = useState('15');
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [coverBusy, setCoverBusy] = useState(false);
  const [demoUrl, setDemoUrl] = useState('');
  const [sourceCode, setSourceCode] = useState('');
  const [showCodeSection, setShowCodeSection] = useState(false);
  const [showStudioPreview, setShowStudioPreview] = useState(false);
  const [studioPreviewKey, setStudioPreviewKey] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [apkUrl, setApkUrl] = useState('');
  const [apkFileName, setApkFileName] = useState('');
  const [apkSizeBytes, setApkSizeBytes] = useState<number | undefined>(undefined);
  const [apkVersion, setApkVersion] = useState('');
  const [apkPackageName, setApkPackageName] = useState('');
  const [apkSha256, setApkSha256] = useState<string | undefined>(undefined);
  const [apkBusy, setApkBusy] = useState(false);
  const [apkError, setApkError] = useState<string | null>(null);
  const [exeUrl, setExeUrl] = useState('');
  const [exeFileName, setExeFileName] = useState('');
  const [exeSizeBytes, setExeSizeBytes] = useState<number | undefined>(undefined);
  const [exeVersion, setExeVersion] = useState('');
  const [exeSha256, setExeSha256] = useState<string | undefined>(undefined);
  const [exeBusy, setExeBusy] = useState(false);
  const [exeError, setExeError] = useState<string | null>(null);
  const [accessNote, setAccessNote] = useState('');
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const codeFileInputRef = useRef<HTMLInputElement | null>(null);
  const apkFileInputRef = useRef<HTMLInputElement | null>(null);
  const exeFileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedLangMeta = getDevGameLanguageMeta(language);

  useEffect(() => {
    if (!draftToOpen) return;
    resetCreateForm();
    setItemType('game');
    setReleaseFormat('source');
    setShowCodeSection(true);
    setTitle(draftToOpen.title.slice(0, 100));
    setLanguage(draftToOpen.language);
    const meta = getDevGameLanguageMeta(draftToOpen.language);
    setPriceInput(String(meta.suggestedMin));
    setSourceCode(draftToOpen.sourceCode.slice(0, MAX_SOURCE_CODE_CHARS));
    setShowCreateModal(true);
    onConsumeDraft?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftToOpen?.nonce]);

  useEffect(() => {
    if (initialTypeFilter !== undefined) {
      setTypeFilter(initialTypeFilter);
      setSubTab('browse');
    }
  }, [initialTypeFilter, filterNonce]);

  useEffect(() => {
    if (openCreateNonce && openCreateNonce > 0) {
      if (defaultItemType) {
        setItemType(defaultItemType);
      } else if (initialTypeFilter && initialTypeFilter !== 'all') {
        setItemType(initialTypeFilter);
      }
      setShowCreateModal(true);
    }
  }, [openCreateNonce, defaultItemType, initialTypeFilter]);

  const purchasedOrders = useMemo(
    () => orders.filter((o) => o.buyerUid === currentMemberUid),
    [orders, currentMemberUid]
  );
  const purchasedGameIds = useMemo(
    () => new Set(purchasedOrders.map((o) => o.gameId)),
    [purchasedOrders]
  );
  const lastFocusNonceRef = useRef<number>(0);

  useEffect(() => {
    if (!focusGameId || !focusNonce) return;
    if (lastFocusNonceRef.current === focusNonce) return;
    const match = games.find((g) => g.id === focusGameId);
    if (!match) return;
    lastFocusNonceRef.current = focusNonce;
    if (match.sellerUid === currentMemberUid) {
      setSubTab('studio');
    } else if (purchasedGameIds.has(match.id)) {
      setSubTab('library');
      if (!unlockedSecrets[match.id]) {
        setLoadingSecretId(match.id);
        setSecretErrorId(null);
        void onFetchSecret(match.id)
          .then((sec) => {
            if (sec) {
              setUnlockedSecrets((prev) => ({ ...prev, [match.id]: sec }));
            } else {
              setSecretErrorId(match.id);
            }
          })
          .catch(() => setSecretErrorId(match.id))
          .finally(() => setLoadingSecretId(null));
      }
    } else {
      setTypeFilter('all');
      setSubTab('browse');
      setBuyError(null);
      setBuyingGame(match);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusGameId, focusNonce, games, purchasedGameIds, currentMemberUid]);
  const myGames = useMemo(
    () => games.filter((g) => g.sellerUid === currentMemberUid),
    [games, currentMemberUid]
  );
  const mySales = useMemo(
    () => orders.filter((o) => o.sellerUid === currentMemberUid),
    [orders, currentMemberUid]
  );
  const totalEarnedUollar = useMemo(
    () => roundU(mySales.reduce((acc, s) => acc + s.priceUollar, 0)),
    [mySales]
  );
  const totalSalesCount = useMemo(
    () => myGames.reduce((acc, g) => acc + g.salesCount, 0),
    [myGames]
  );

  const languageCounts = useMemo(() => {
    const counts: Partial<Record<DevGameLanguage, number>> = {};
    for (const g of games) {
      if (!g.active && g.sellerUid !== currentMemberUid && !isAdmin && !canModerate) continue;
      counts[g.language] = (counts[g.language] ?? 0) + 1;
    }
    return counts;
  }, [games, currentMemberUid, isAdmin, canModerate]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = games.filter((g) => {
      if (!g.active && g.sellerUid !== currentMemberUid && !isAdmin && !canModerate) {
        return false;
      }
      if (langFilter !== 'all' && g.language !== langFilter) return false;
      if (typeFilter !== 'all' && (g.itemType ?? 'game') !== typeFilter) return false;
      if (formatFilter === 'apk' && !g.hasApk) return false;
      if (formatFilter === 'exe' && !g.hasExe) return false;
      if (q) {
        const meta = getDevGameLanguageMeta(g.language);
        const typeLabel = g.itemType === 'app' ? 'app تطبيق' : 'game لعبة';
        const hay = `${g.title} ${g.description} ${g.sellerName} ${g.sellerUsername} ${meta.ar} ${meta.en} ${typeLabel} ${g.apkPackageName ?? ''} ${g.apkFileName ?? ''} ${g.exeFileName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'popular') {
      list.sort((a, b) => b.salesCount - a.salesCount || b.createdAt.localeCompare(a.createdAt));
    } else if (sortMode === 'price_asc') {
      list.sort((a, b) => a.priceUollar - b.priceUollar);
    } else if (sortMode === 'price_desc') {
      list.sort((a, b) => b.priceUollar - a.priceUollar);
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return list;
  }, [games, searchQuery, langFilter, typeFilter, formatFilter, sortMode, currentMemberUid, isAdmin, canModerate]);

  const handleLanguageChange = (nextLang: DevGameLanguage) => {
    setLanguage(nextLang);
    const meta = getDevGameLanguageMeta(nextLang);
    const currentPrice = Number(priceInput);
    if (!Number.isFinite(currentPrice) || currentPrice > meta.maxUollar || currentPrice < 1) {
      setPriceInput(String(meta.suggestedMin));
    }
    if (!meta.playableInBrowser) {
      setShowStudioPreview(false);
    }
  };

  const resetCreateForm = () => {
    setItemType('game');
    setReleaseFormat('apk');
    setTitle('');
    setLanguage('other');
    setDescription('');
    setControlsNote('');
    setPriceInput('15');
    setCoverImage(undefined);
    setDemoUrl('');
    setSourceCode('');
    setShowCodeSection(false);
    setShowStudioPreview(false);
    setDownloadUrl('');
    setApkUrl('');
    setApkFileName('');
    setApkSizeBytes(undefined);
    setApkVersion('');
    setApkPackageName('');
    setApkSha256(undefined);
    setApkError(null);
    setExeUrl('');
    setExeFileName('');
    setExeSizeBytes(undefined);
    setExeVersion('');
    setExeSha256(undefined);
    setExeError(null);
    setAccessNote('');
    setCreateError(null);
  };

  const handlePickApkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setApkBusy(true);
    setApkError(null);
    try {
      const info = await verifyAndInspectApkFile(file);
      setApkFileName(info.fileName);
      setApkSizeBytes(info.sizeBytes);
      setApkSha256(info.sha256);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'unknown';
      if (code === 'invalid_ext') {
        setApkError(
          isEn
            ? 'Please choose a file ending with .apk'
            : 'يرجى اختيار ملف بامتداد .apk فقط.'
        );
      } else if (code === 'invalid_apk_header') {
        setApkError(
          isEn
            ? 'This file does not look like a valid Android APK package.'
            : 'هذا الملف لا يبدو كحزمة Android APK صالحة.'
        );
      } else if (code === 'invalid_size') {
        setApkError(
          isEn
            ? 'APK size must be between 22 bytes and 2 GB.'
            : 'حجم ملف APK غير صالح (الحد الأقصى 2 جيجابايت).'
        );
      } else {
        setApkError(
          isEn
            ? 'Could not inspect the selected APK file.'
            : 'تعذر فحص ملف APK المحدد.'
        );
      }
    } finally {
      setApkBusy(false);
    }
  };

  const handlePickExeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setExeBusy(true);
    setExeError(null);
    try {
      const info = await verifyAndInspectExeFile(file);
      setExeFileName(info.fileName);
      setExeSizeBytes(info.sizeBytes);
      setExeSha256(info.sha256);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'unknown';
      if (code === 'invalid_ext') {
        setExeError(
          isEn
            ? 'Please choose a file ending with .exe'
            : 'يرجى اختيار ملف بامتداد .exe فقط.'
        );
      } else if (code === 'invalid_exe_header') {
        setExeError(
          isEn
            ? 'This file does not look like a valid Windows .exe executable.'
            : 'هذا الملف لا يبدو كملف تشغيل ويندوز (.exe) صالح.'
        );
      } else if (code === 'invalid_size') {
        setExeError(
          isEn
            ? 'EXE size must be between 64 bytes and 2 GB.'
            : 'حجم ملف EXE غير صالح (الحد الأقصى 2 جيجابايت).'
        );
      } else {
        setExeError(
          isEn
            ? 'Could not inspect the selected EXE file.'
            : 'تعذر فحص ملف EXE المحدد.'
        );
      }
    } finally {
      setExeBusy(false);
    }
  };

  const handlePickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCreateError(isEn ? 'Please select an image file.' : 'يرجى اختيار ملف صورة صالح.');
      return;
    }
    setCoverBusy(true);
    setCreateError(null);
    try {
      const compressed = await compressCoverToDataUrl(file);
      setCoverImage(compressed);
    } catch {
      setCreateError(
        isEn
          ? 'Could not compress image. Try a smaller photo.'
          : 'تعذر ضغط الصورة. جرب صورة أصغر حجماً.'
      );
    } finally {
      setCoverBusy(false);
    }
  };

  const handlePickCodeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      if (text.length > MAX_SOURCE_CODE_CHARS) {
        setCreateError(
          isEn
            ? `Code file exceeds ${MAX_SOURCE_CODE_CHARS.toLocaleString()} characters. Upload it externally and use the protected download link instead.`
            : `حجم ملف الكود يتجاوز ${MAX_SOURCE_CODE_CHARS.toLocaleString()} حرفاً. ارفعه خارجياً وضع رابط التحميل المحمي بدلاً من ذلك.`
        );
        return;
      }
      setSourceCode(text);
      setCreateError(null);
    } catch {
      setCreateError(isEn ? 'Could not read code file.' : 'تعذر قراءة ملف الكود.');
    }
  };

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanCode = sourceCode.trim();
    const cleanDownload = downloadUrl.trim();
    const cleanApkUrl = apkUrl.trim();
    const cleanApkPkg = apkPackageName.trim();
    const cleanExeUrl = exeUrl.trim();
    const cleanDemo = demoUrl.trim();
    const price = roundU(Number(priceInput));
    const isApp = itemType === 'app';

    if (cleanTitle.length < 3 || cleanTitle.length > 100) {
      setCreateError(
        isApp
          ? isEn
            ? 'App name must be between 3 and 100 characters.'
            : 'اسم التطبيق يجب أن يكون بين 3 و 100 حرف.'
          : isEn
          ? 'Game name must be between 3 and 100 characters.'
          : 'اسم اللعبة يجب أن يكون بين 3 و 100 حرف.'
      );
      return;
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 1000) {
      setCreateError(
        isEn
          ? 'Description must be between 10 and 1000 characters.'
          : 'الوصف يجب أن يكون بين 10 و 1000 حرف.'
      );
      return;
    }
    if (!Number.isFinite(price) || price < 1 || price > selectedLangMeta.maxUollar) {
      setCreateError(
        isEn
          ? `Price for ${selectedLangMeta.en} must be between 1 and ${selectedLangMeta.maxUollar} uollar.`
          : `السعر للمستوى ${selectedLangMeta.ar} يجب أن يكون بين 1 و ${selectedLangMeta.maxUollar} uollar.`
      );
      return;
    }
    if (cleanDemo && !isValidSafeHttpsUrl(cleanDemo)) {
      setCreateError(
        isEn
          ? 'Demo link must start with https://'
          : 'رابط التجربة يجب أن يبدأ بـ https://'
      );
      return;
    }
    if (cleanDownload && !isValidSafeHttpsUrl(cleanDownload)) {
      setCreateError(
        isEn
          ? 'Protected download link must start with https://'
          : 'رابط التحميل المحمي يجب أن يبدأ بـ https://'
      );
      return;
    }
    if (cleanApkUrl && !isValidSafeHttpsUrl(cleanApkUrl)) {
      setCreateError(
        isEn
          ? 'Protected APK download link must start with https://'
          : 'رابط تحميل ملف APK يجب أن يبدأ بـ https://'
      );
      return;
    }
    if (cleanExeUrl && !isValidSafeHttpsUrl(cleanExeUrl)) {
      setCreateError(
        isEn
          ? 'Protected EXE download link must start with https://'
          : 'رابط تحميل ملف EXE يجب أن يبدأ بـ https://'
      );
      return;
    }
    if ((apkFileName || apkVersion.trim() || cleanApkPkg) && !cleanApkUrl) {
      setCreateError(
        isEn
          ? 'Add the protected https:// download link for your APK file so buyers can download it after purchase.'
          : 'أضف رابط التحميل المحمي (https://) الخاص بملف APK ليتمكن المشتري من تنزيله بعد الدفع.'
      );
      return;
    }
    if ((exeFileName || exeVersion.trim()) && !cleanExeUrl) {
      setCreateError(
        isEn
          ? 'Add the protected https:// download link for your EXE file so buyers can download it after purchase.'
          : 'أضف رابط التحميل المحمي (https://) الخاص بملف EXE ليتمكن المشتري من تنزيله بعد الدفع.'
      );
      return;
    }
    if (cleanApkPkg && !APK_PACKAGE_REGEX.test(cleanApkPkg)) {
      setCreateError(
        isEn
          ? 'Invalid Android package ID (example: com.studio.mygame).'
          : 'معرّف الحزمة غير صالح (مثال: com.studio.mygame).'
      );
      return;
    }
    if (!cleanCode && !cleanDownload && !cleanApkUrl && !cleanExeUrl) {
      setCreateError(
        isEn
          ? 'Provide an APK link, an EXE link, source code, or a protected download link.'
          : 'يرجى إضافة رابط APK أو رابط EXE أو كود مصدري أو رابط تحميل محمي.'
      );
      return;
    }
    if (cleanCode && cleanCode.length < MIN_SOURCE_CODE_CHARS) {
      setCreateError(
        isEn
          ? `Source code must be at least ${MIN_SOURCE_CODE_CHARS} characters.`
          : `الكود المصدري قصير جداً (الحد الأدنى ${MIN_SOURCE_CODE_CHARS} أحرف).`
      );
      return;
    }
    if (cleanCode.length > MAX_SOURCE_CODE_CHARS) {
      setCreateError(
        isEn
          ? `Source code cannot exceed ${MAX_SOURCE_CODE_CHARS.toLocaleString()} characters.`
          : `الكود المصدري لا يمكن أن يتجاوز ${MAX_SOURCE_CODE_CHARS.toLocaleString()} حرفاً.`
      );
      return;
    }

    const effectiveFormat: DevReleaseFormat =
      cleanApkUrl && cleanExeUrl
        ? 'both'
        : cleanApkUrl
        ? 'apk'
        : cleanExeUrl
        ? 'exe'
        : 'source';

    setCreateBusy(true);
    try {
      const err = await onCreateGame({
        title: cleanTitle,
        itemType,
        releaseFormat: effectiveFormat,
        language,
        description: cleanDesc,
        controlsNote: controlsNote.trim() || undefined,
        priceUollar: price,
        coverImage,
        demoUrl: cleanDemo || undefined,
        sourceCode: cleanCode || undefined,
        downloadUrl: cleanDownload || undefined,
        apkUrl: cleanApkUrl || undefined,
        apkFileName: cleanApkUrl ? apkFileName.trim() || undefined : undefined,
        apkSizeBytes: cleanApkUrl ? apkSizeBytes : undefined,
        apkVersion: cleanApkUrl ? apkVersion.trim() || undefined : undefined,
        apkPackageName: cleanApkUrl ? cleanApkPkg || undefined : undefined,
        apkSha256: cleanApkUrl ? apkSha256 : undefined,
        exeUrl: cleanExeUrl || undefined,
        exeFileName: cleanExeUrl ? exeFileName.trim() || undefined : undefined,
        exeSizeBytes: cleanExeUrl ? exeSizeBytes : undefined,
        exeVersion: cleanExeUrl ? exeVersion.trim() || undefined : undefined,
        exeSha256: cleanExeUrl ? exeSha256 : undefined,
        accessNote: accessNote.trim() || undefined,
      });
      if (err) {
        setCreateError(err);
      } else {
        resetCreateForm();
        setShowCreateModal(false);
        setSubTab('studio');
      }
    } finally {
      setCreateBusy(false);
    }
  };

  const ensureSecretLoaded = async (gameId: string): Promise<DevGameSecret | null> => {
    if (unlockedSecrets[gameId]) return unlockedSecrets[gameId];
    setLoadingSecretId(gameId);
    setSecretErrorId(null);
    try {
      const sec = await onFetchSecret(gameId);
      if (sec) {
        setUnlockedSecrets((prev) => ({ ...prev, [gameId]: sec }));
        return sec;
      }
      setSecretErrorId(gameId);
      return null;
    } catch {
      setSecretErrorId(gameId);
      return null;
    } finally {
      setLoadingSecretId(null);
    }
  };

  const handleOpenPlayGame = async (game: DevGameRecord) => {
    const sec = await ensureSecretLoaded(game.id);
    if (!sec?.sourceCode) return;
    setPlayerReloadKey((k) => k + 1);
    setPlayingModal({ game, code: sec.sourceCode, fullscreen: false });
  };

  const handleConfirmPurchase = async () => {
    if (!buyingGame) return;
    setBuyBusy(true);
    setBuyError(null);
    try {
      const err = await onPurchaseGame(buyingGame);
      if (err) {
        setBuyError(err);
        return;
      }
      const targetId = buyingGame.id;
      setBuyingGame(null);
      setSubTab('library');
      void ensureSecretLoaded(targetId);
    } finally {
      setBuyBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingGame) return;
    setDeleteBusy(true);
    try {
      await onDeleteGame(deletingGame);
      setDeletingGame(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Header & CTA */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Code2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Apps & Games Store' : 'متجر التطبيقات والألعاب'}
            </h2>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-2xl">
            {isEn
              ? 'Upload your Android (.apk) or Windows (.exe) app or game with name, icon, description, and price in uollar.'
              : 'ارفع تطبيقك أو لعبتك بصيغة APK أو EXE مع الاسم والوصف وصورة البروفايل وسعر uollar.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenCodeStudio && (
            <button
              type="button"
              onClick={onOpenCodeStudio}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#0e639c] hover:bg-[#1177bb] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Code2 className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Open Code Studio' : 'فتح محرر الأكواد'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPricingGuide((v) => !v)}
            className="min-h-[40px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#141414] text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1d1d1d] transition-colors cursor-pointer"
          >
            {isEn ? 'Pricing by Language' : 'أسعار اللغات'}
          </button>
          <button
            type="button"
            onClick={() => {
              resetCreateForm();
              setShowCreateModal(true);
            }}
            className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Upload App / Game' : 'رفع تطبيق أو لعبة'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Pricing by Language Guide */}
      {showPricingGuide && (
        <div className="rounded-2xl border border-zinc-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                {isEn
                  ? 'Maximum price caps per programming language (uollar)'
                  : 'الحد الأقصى والسعر المقترح لكل لغة برمجة (uollar)'}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setShowPricingGuide(false)}
              className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
              aria-label={isEn ? 'Close' : 'إغلاق'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {DEV_GAME_LANGUAGES.map((meta) => (
              <div
                key={meta.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-[#242424] bg-zinc-50 dark:bg-[#0e0e0e] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                      {isEn ? meta.en : meta.ar}
                    </span>
                    {meta.playableInBrowser && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                        {isEn ? 'LIVE' : 'فوري'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-num">
                    {isEn ? 'Suggested' : 'مقترح'}: {meta.suggestedMin}–{meta.suggestedMax} uollar
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold px-2 py-1 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black shrink-0">
                  ≤ {meta.maxUollar}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Balance Bar + Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-200/80 dark:bg-[#171717] border border-zinc-200 dark:border-[#262626]">
          <button
            type="button"
            onClick={() => setSubTab('browse')}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              subTab === 'browse'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Browse Games' : 'تصفح الألعاب'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('library')}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              subTab === 'library'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'My Purchases' : 'ألعابي المشتراة'}</span>
            {purchasedOrders.length > 0 && (
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                {purchasedOrders.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('studio')}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              subTab === 'studio'
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'My Games & Sales' : 'ألعابي ومبيعاتي'}</span>
            {myGames.length > 0 && (
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-zinc-500/20 text-zinc-700 dark:text-zinc-300">
                {myGames.length}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-[#262626] bg-white dark:bg-[#141414] px-3 py-2">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Balance:' : 'رصيدك:'}
          </span>
          <span dir="ltr" className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
            {isAdmin ? '∞ uollar' : `${formatU(uollarBalance)} uollar`}
          </span>
          {!isAdmin && onOpenConvertUollar && (
            <button
              type="button"
              onClick={onOpenConvertUollar}
              className="text-[11px] font-bold text-zinc-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 border-s border-zinc-200 dark:border-[#2a2a2a] ps-2 ms-1 cursor-pointer"
            >
              <ArrowLeftRight className="w-3 h-3" />
              <span>{isEn ? 'Convert' : 'تحويل'}</span>
            </button>
          )}
        </div>
      </div>

      {/* === BROWSE TAB === */}
      {subTab === 'browse' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search games, creators, or languages...'
                    : 'ابحث عن لعبة أو مبرمج أو لغة...'
                }
                className="w-full min-h-[40px] ps-9 pe-3 rounded-xl border border-zinc-200 dark:border-[#262626] bg-white dark:bg-[#141414] text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="min-h-[40px] px-3 rounded-xl border border-zinc-200 dark:border-[#262626] bg-white dark:bg-[#141414] text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="newest">{isEn ? 'Newest' : 'الأحدث'}</option>
              <option value="popular">{isEn ? 'Best Selling' : 'الأكثر مبيعاً'}</option>
              <option value="price_asc">{isEn ? 'Lowest Price' : 'الأقل سعراً'}</option>
              <option value="price_desc">{isEn ? 'Highest Price' : 'الأعلى سعراً'}</option>
            </select>
          </div>

          {/* Language Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLangFilter('all')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                langFilter === 'all'
                  ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                  : 'bg-white dark:bg-[#141414] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-[#262626] hover:border-zinc-400'
              }`}
            >
              {isEn ? 'All' : 'الكل'} ({games.filter((g) => g.active || g.sellerUid === currentMemberUid || isAdmin || canModerate).length})
            </button>
            {DEV_GAME_LANGUAGES.map((meta) => {
              const count = languageCounts[meta.id] ?? 0;
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => setLangFilter(meta.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                    langFilter === meta.id
                      ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                      : 'bg-white dark:bg-[#141414] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-[#262626] hover:border-zinc-400'
                  }`}
                >
                  <span>{isEn ? meta.en : meta.shortLabel}</span>
                  <span className="font-mono-num opacity-70">≤{meta.maxUollar}</span>
                  {count > 0 && <span className="font-mono-num opacity-90">· {count}</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setTypeFilter(typeFilter === 'game' ? 'all' : 'game')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                typeFilter === 'game'
                  ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                  : 'bg-white dark:bg-[#141414] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#262626] hover:border-zinc-400'
              }`}
            >
              <Gamepad2 className="w-3 h-3 shrink-0" />
              <span>{isEn ? 'Games' : 'ألعاب'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter(typeFilter === 'app' ? 'all' : 'app')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                typeFilter === 'app'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white dark:bg-[#141414] text-sky-700 dark:text-sky-400 border-sky-500/35 hover:bg-sky-500/10'
              }`}
            >
              <AppWindow className="w-3 h-3 shrink-0" />
              <span>{isEn ? 'Apps' : 'تطبيقات'}</span>
            </button>
            <button
              type="button"
              onClick={() => setFormatFilter(formatFilter === 'apk' ? 'all' : 'apk')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                formatFilter === 'apk'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-[#141414] text-emerald-700 dark:text-emerald-400 border-emerald-500/35 hover:bg-emerald-500/10'
              }`}
            >
              <Smartphone className="w-3 h-3 shrink-0" />
              <span>APK</span>
              <span className="font-mono-num opacity-90">
                · {games.filter((g) => g.hasApk && (g.active || g.sellerUid === currentMemberUid || isAdmin || canModerate)).length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFormatFilter(formatFilter === 'exe' ? 'all' : 'exe')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                formatFilter === 'exe'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-[#141414] text-indigo-700 dark:text-indigo-400 border-indigo-500/35 hover:bg-indigo-500/10'
              }`}
            >
              <Monitor className="w-3 h-3 shrink-0" />
              <span>EXE</span>
              <span className="font-mono-num opacity-90">
                · {games.filter((g) => g.hasExe && (g.active || g.sellerUid === currentMemberUid || isAdmin || canModerate)).length}
              </span>
            </button>
          </div>

          {/* Cards Grid */}
          {filteredGames.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-[#2a2a2a] bg-white/60 dark:bg-[#111111] p-10 text-center space-y-3">
              <Gamepad2 className="w-10 h-10 text-zinc-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  {isEn ? 'No developer games found yet' : 'لا توجد ألعاب مبرمجين مطابقة حالياً'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                  {isEn
                    ? 'Be the first to code a lightweight HTML/JS, Python, Lua, Godot, or Unity game and sell it for uollar!'
                    : 'كن أول من يبرمج لعبة خفيفة ويبيعها بعملة uollar مع حماية كاملة للكود المصدري.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetCreateForm();
                  setShowCreateModal(true);
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isEn ? 'Publish First Game' : 'برمج أول لعبة الآن'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
              {filteredGames.map((game) => {
                const meta = getDevGameLanguageMeta(game.language);
                const isMine = game.sellerUid === currentMemberUid;
                const isOwned = purchasedGameIds.has(game.id);
                const canDelete = isMine || isAdmin || canModerate;

                return (
                  <article
                    key={game.id}
                    className={`group rounded-2xl border bg-white dark:bg-[#121212] overflow-hidden flex flex-col transition-colors ${
                      game.active
                        ? 'border-zinc-200 dark:border-[#242424] hover:border-zinc-400 dark:hover:border-[#3a3a3a]'
                        : 'border-amber-500/40 opacity-85'
                    }`}
                  >
                    {/* Cover */}
                    <div className="relative aspect-video bg-zinc-950 overflow-hidden">
                      {game.coverImage ? (
                        <img
                          src={game.coverImage}
                          alt={game.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-900 via-zinc-950 to-emerald-950/60 text-zinc-300 p-4">
                          <Gamepad2 className="w-9 h-9 text-emerald-400/80" />
                          <span className="font-mono-num text-[11px] font-bold tracking-widest text-zinc-400">
                            {meta.shortLabel}
                          </span>
                        </div>
                      )}

                      <div className="absolute top-2 start-2 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border backdrop-blur-sm flex items-center gap-1 ${
                            game.itemType === 'app'
                              ? 'bg-sky-600/90 text-white border-sky-400/50'
                              : 'bg-zinc-900/85 text-white border-white/15'
                          }`}
                        >
                          {game.itemType === 'app' ? (
                            <AppWindow className="w-2.5 h-2.5 shrink-0" />
                          ) : (
                            <Gamepad2 className="w-2.5 h-2.5 shrink-0" />
                          )}
                          <span>
                            {game.itemType === 'app'
                              ? isEn
                                ? 'App'
                                : 'تطبيق'
                              : isEn
                              ? 'Game'
                              : 'لعبة'}
                          </span>
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border backdrop-blur-sm ${meta.accentClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                        {meta.playableInBrowser && game.hasInlineCode && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-600/90 text-white flex items-center gap-1">
                            <Play className="w-2.5 h-2.5 fill-current" />
                            <span>{isEn ? 'Playable' : 'لعب فوري'}</span>
                          </span>
                        )}
                      </div>

                      {!game.active && (
                        <span className="absolute top-2 end-2 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500 text-black">
                          {isEn ? 'Paused' : 'متوقفة'}
                        </span>
                      )}

                      <div className="absolute bottom-2 end-2 px-2 py-1 rounded-lg bg-black/80 backdrop-blur-sm text-white font-mono-num text-xs font-bold">
                        {formatU(game.priceUollar)} uollar
                      </div>
                    </div>

                    {/* Body */}
                    <div className="p-4 flex-1 flex flex-col gap-3">
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-zinc-950 dark:text-white line-clamp-1">
                          {game.title}
                        </h3>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 min-h-[32px]">
                          {game.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-500 dark:text-zinc-400">
                        {game.hasApk && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold inline-flex items-center gap-1">
                            <Smartphone className="w-2.5 h-2.5 shrink-0" />
                            <span>
                              APK
                              {game.apkSizeBytes ? ` · ${formatApkSize(game.apkSizeBytes)}` : ''}
                              {game.apkVersion ? ` · v${game.apkVersion}` : ''}
                            </span>
                          </span>
                        )}
                        {game.hasExe && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold inline-flex items-center gap-1">
                            <Monitor className="w-2.5 h-2.5 shrink-0" />
                            <span>
                              EXE
                              {game.exeSizeBytes ? ` · ${formatApkSize(game.exeSizeBytes)}` : ''}
                              {game.exeVersion ? ` · v${game.exeVersion}` : ''}
                            </span>
                          </span>
                        )}
                        {game.hasInlineCode && (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#1c1c1c] font-semibold">
                            {isEn ? 'Source Code' : 'كود مصدري'}
                          </span>
                        )}
                        {game.hasDownloadLink && (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#1c1c1c] font-semibold">
                            {isEn ? 'Download Pack' : 'ملف تحميل'}
                          </span>
                        )}
                        <span className="font-mono-num ms-auto">
                          {game.salesCount} {isEn ? 'sales' : 'مبيعة'}
                        </span>
                      </div>

                      {/* Seller */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-[#1f1f1f]">
                        <div className="flex items-center gap-2 min-w-0">
                          <UserAvatar
                            name={game.sellerName}
                            avatar={game.sellerAvatar}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-zinc-900 dark:text-white truncate">
                              {game.sellerName}
                            </p>
                            <p dir="ltr" className="text-[10px] text-zinc-500 truncate">
                              @{game.sellerUsername}
                            </p>
                          </div>
                        </div>

                        {game.demoUrl && (
                          <a
                            href={game.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 shrink-0"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>{isEn ? 'Demo' : 'تجربة'}</span>
                          </a>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 mt-auto pt-1">
                        <ShareLinkButton
                          url={buildShareAppUrl(game.id)}
                          isEn={isEn}
                          iconOnly
                          compact
                          label={isEn ? 'Share link' : 'مشاركة الرابط'}
                          onCopied={onNotify}
                        />
                        {isMine ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setSubTab('studio')}
                              className="flex-1 min-h-[38px] px-3 rounded-xl border border-zinc-300 dark:border-[#2e2e2e] text-xs font-bold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-[#1b1b1b] transition-colors cursor-pointer"
                            >
                              {isEn ? 'Manage' : 'إدارة لعبتي'}
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeletingGame(game)}
                                className="min-h-[38px] px-3 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                                aria-label={isEn ? 'Delete' : 'حذف'}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        ) : isOwned ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSubTab('library');
                              void ensureSecretLoaded(game.id);
                            }}
                            className="flex-1 min-h-[38px] px-3 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-600/25 transition-colors cursor-pointer"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Open in Library' : 'افتح في مكتبتي'}</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setBuyError(null);
                                setBuyingGame(game);
                              }}
                              disabled={!game.active}
                              className="flex-1 min-h-[38px] px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>
                                {isEn ? 'Buy' : 'شراء'} · {formatU(game.priceUollar)} uollar
                              </span>
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeletingGame(game)}
                                className="min-h-[38px] px-3 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                                aria-label={isEn ? 'Delete' : 'حذف'}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* === LIBRARY (PURCHASED) TAB === */}
      {subTab === 'library' && (
        <div className="space-y-4">
          {purchasedOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-[#2a2a2a] bg-white/60 dark:bg-[#111111] p-10 text-center space-y-2">
              <ShoppingBag className="w-9 h-9 text-zinc-400 mx-auto" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn ? 'You have not purchased any games yet' : 'لم تشترِ أي لعبة مبرمجين بعد'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Purchased games unlock their protected source code, live browser player, and download files here.'
                  : 'بعد الشراء يظهر لك الكود المصدري المحمي والتشغيل الفوري ورابط التحميل هنا.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {purchasedOrders.map((order) => {
                const game = games.find((g) => g.id === order.gameId);
                const meta = getDevGameLanguageMeta(order.language);
                const secret = unlockedSecrets[order.gameId];
                const isLoading = loadingSecretId === order.gameId;
                const hasError = secretErrorId === order.gameId;
                const codeExpanded = Boolean(expandedCodeIds[order.gameId]);

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#121212] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${meta.accentClass}`}
                          >
                            {meta.shortLabel}
                          </span>
                          <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                            {order.title}
                          </h3>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {isEn ? 'Creator:' : 'المبرمج:'} {order.sellerName} (@
                          {order.sellerUsername}) · {formatTimestampLocalized(order.createdAt, lang)}
                        </p>
                      </div>
                      <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        {formatU(order.priceUollar)} uollar
                      </span>
                    </div>

                    {!secret ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void ensureSecretLoaded(order.gameId)}
                          disabled={isLoading}
                          className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <KeyRound className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isEn ? 'Unlock Source & Downloads' : 'فتح الكود ورابط التحميل'}
                          </span>
                        </button>
                        {hasError && (
                          <span className="text-[11px] text-red-500">
                            {isEn
                              ? 'Could not load files (game may have been removed).'
                              : 'تعذر تحميل الملفات (ربما حُذفت اللعبة).'}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {secret.sourceCode &&
                            (meta.playableInBrowser || isPlayableHtmlSnippet(secret.sourceCode)) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const targetGame: DevGameRecord = game ?? {
                                    id: order.gameId,
                                    sellerUid: order.sellerUid,
                                    sellerName: order.sellerName,
                                    sellerUsername: order.sellerUsername,
                                    title: order.title,
                                    language: order.language,
                                    description: '',
                                    priceUollar: order.priceUollar,
                                    hasInlineCode: true,
                                    hasDownloadLink: Boolean(secret.downloadUrl),
                                    active: true,
                                    salesCount: 1,
                                    createdAt: order.createdAt,
                                    updatedAt: order.updatedAt,
                                  };
                                  setPlayerReloadKey((k) => k + 1);
                                  setPlayingModal({
                                    game: targetGame,
                                    code: secret.sourceCode!,
                                    fullscreen: false,
                                  });
                                }}
                                className="min-h-[36px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>{isEn ? 'Play Live' : 'تشغيل الآن'}</span>
                              </button>
                            )}

                          {secret.sourceCode && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadTextFile(
                                    `${safeFileSlug(order.title)}${meta.ext}`,
                                    secret.sourceCode!
                                  )
                                }
                                className="min-h-[36px] px-3 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>
                                  {isEn ? `Download (${meta.ext})` : `تنزيل (${meta.ext})`}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleCopy(`code-${order.id}`, secret.sourceCode!)}
                                className="min-h-[36px] px-3 rounded-xl border border-zinc-300 dark:border-[#333] bg-white dark:bg-[#171717] text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5 cursor-pointer"
                              >
                                {copiedKey === `code-${order.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {copiedKey === `code-${order.id}`
                                    ? isEn
                                      ? 'Copied'
                                      : 'تم النسخ'
                                    : isEn
                                    ? 'Copy Code'
                                    : 'نسخ الكود'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCodeIds((prev) => ({
                                    ...prev,
                                    [order.gameId]: !prev[order.gameId],
                                  }))
                                }
                                className="min-h-[36px] px-3 rounded-xl border border-zinc-300 dark:border-[#333] bg-white dark:bg-[#171717] text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5 cursor-pointer"
                              >
                                {codeExpanded ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {codeExpanded
                                    ? isEn
                                      ? 'Hide Code'
                                      : 'إخفاء الكود'
                                    : isEn
                                    ? 'View Code'
                                    : 'عرض الكود'}
                                </span>
                              </button>
                            </>
                          )}

                          {secret.apkUrl && isValidSafeHttpsUrl(secret.apkUrl) && (
                            <a
                              href={secret.apkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[36px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                              <span>
                                {isEn ? 'Download Android APK' : 'تحميل ملف APK للأندرويد'}
                                {game?.apkSizeBytes ? ` (${formatApkSize(game.apkSizeBytes)})` : ''}
                              </span>
                            </a>
                          )}

                          {secret.exeUrl && isValidSafeHttpsUrl(secret.exeUrl) && (
                            <a
                              href={secret.exeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[36px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                            >
                              <Monitor className="w-3.5 h-3.5" />
                              <span>
                                {isEn ? 'Download Windows EXE' : 'تحميل ملف EXE للكمبيوتر'}
                                {game?.exeSizeBytes ? ` (${formatApkSize(game.exeSizeBytes)})` : ''}
                              </span>
                            </a>
                          )}

                          {secret.downloadUrl && isValidSafeHttpsUrl(secret.downloadUrl) && (
                            <a
                              href={secret.downloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[36px] px-3 rounded-xl border border-emerald-500/40 bg-white dark:bg-[#141414] text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-500/10"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>{isEn ? 'External Download' : 'رابط التحميل الكامل'}</span>
                            </a>
                          )}
                        </div>

                        {secret.apkUrl && (game?.apkFileName || game?.apkVersion || game?.apkPackageName || game?.apkSha256) && (
                          <div className="rounded-xl bg-white/90 dark:bg-[#0e0e0e] border border-emerald-500/25 p-3 space-y-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-2 font-bold text-zinc-900 dark:text-white">
                              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span>{isEn ? 'Android APK Details & Integrity' : 'تفاصيل ملف APK وبصمة التحقق'}</span>
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-zinc-600 dark:text-zinc-300">
                              {game.apkFileName && (
                                <span dir="ltr" className="font-mono">{game.apkFileName}</span>
                              )}
                              {game.apkVersion && (
                                <span className="font-mono-num">v{game.apkVersion}</span>
                              )}
                              {game.apkSizeBytes && (
                                <span className="font-mono-num">{formatApkSize(game.apkSizeBytes)}</span>
                              )}
                              {game.apkPackageName && (
                                <span dir="ltr" className="font-mono">{game.apkPackageName}</span>
                              )}
                            </div>
                            {game.apkSha256 && (
                              <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-100 dark:bg-[#171717] px-2.5 py-1.5">
                                <span dir="ltr" className="font-mono text-[10px] text-zinc-600 dark:text-zinc-300 truncate">
                                  SHA-256: {game.apkSha256}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(`sha-${order.id}`, game.apkSha256!)}
                                  className="shrink-0 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  {copiedKey === `sha-${order.id}` ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{copiedKey === `sha-${order.id}` ? (isEn ? 'Copied' : 'تم النسخ') : isEn ? 'Copy' : 'نسخ'}</span>
                                </button>
                              </div>
                            )}
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              {isEn
                                ? 'Safety tip: verify the SHA-256 hash and scan the APK before installing on your Android device.'
                                : 'نصيحة أمان: تأكد من مطابقة بصمة SHA-256 وفحص ملف APK قبل تثبيته على هاتفك.'}
                            </p>
                          </div>
                        )}

                        {secret.exeUrl && (game?.exeFileName || game?.exeVersion || game?.exeSha256) && (
                          <div className="rounded-xl bg-white/90 dark:bg-[#0e0e0e] border border-indigo-500/25 p-3 space-y-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-2 font-bold text-zinc-900 dark:text-white">
                              <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                              <span>{isEn ? 'Windows EXE Details & Integrity' : 'تفاصيل ملف EXE وبصمة التحقق'}</span>
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-zinc-600 dark:text-zinc-300">
                              {game.exeFileName && (
                                <span dir="ltr" className="font-mono">{game.exeFileName}</span>
                              )}
                              {game.exeVersion && (
                                <span className="font-mono-num">v{game.exeVersion}</span>
                              )}
                              {game.exeSizeBytes && (
                                <span className="font-mono-num">{formatApkSize(game.exeSizeBytes)}</span>
                              )}
                            </div>
                            {game.exeSha256 && (
                              <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-100 dark:bg-[#171717] px-2.5 py-1.5">
                                <span dir="ltr" className="font-mono text-[10px] text-zinc-600 dark:text-zinc-300 truncate">
                                  SHA-256: {game.exeSha256}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(`exesha-${order.id}`, game.exeSha256!)}
                                  className="shrink-0 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  {copiedKey === `exesha-${order.id}` ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{copiedKey === `exesha-${order.id}` ? (isEn ? 'Copied' : 'تم النسخ') : isEn ? 'Copy' : 'نسخ'}</span>
                                </button>
                              </div>
                            )}
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              {isEn
                                ? 'Safety tip: verify the SHA-256 hash and scan the EXE with antivirus before running it on Windows.'
                                : 'نصيحة أمان: تأكد من مطابقة بصمة SHA-256 وفحص ملف EXE بمضاد الفيروسات قبل تشغيله.'}
                            </p>
                          </div>
                        )}

                        {secret.accessNote && (
                          <div className="rounded-lg bg-white/80 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                            <span className="font-bold block mb-0.5 text-zinc-900 dark:text-white">
                              {isEn ? 'Setup Instructions:' : 'تعليمات التشغيل:'}
                            </span>
                            {secret.accessNote}
                          </div>
                        )}

                        {game?.controlsNote && (
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                            <span className="font-bold">{isEn ? 'Controls:' : 'التحكم:'}</span>{' '}
                            {game.controlsNote}
                          </p>
                        )}

                        {secret.sourceCode && codeExpanded && (
                          <pre
                            dir="ltr"
                            className="max-h-72 overflow-auto rounded-xl bg-zinc-950 text-zinc-100 p-3 text-[11px] leading-relaxed font-mono border border-zinc-800"
                          >
                            {secret.sourceCode}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* === STUDIO (MY GAMES & SALES) TAB === */}
      {subTab === 'studio' && (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#121212] p-4">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Published Games' : 'الألعاب المنشورة'}
              </p>
              <p className="font-mono-num text-2xl font-bold text-zinc-950 dark:text-white mt-1">
                {myGames.length}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#121212] p-4">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Total Sales' : 'إجمالي المبيعات'}
              </p>
              <p className="font-mono-num text-2xl font-bold text-zinc-950 dark:text-white mt-1">
                {totalSalesCount}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#121212] p-4">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Earned Revenue' : 'الأرباح المكتسبة'}
              </p>
              <p dir="ltr" className="font-mono-num text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {formatU(totalEarnedUollar)} uollar
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
              {isEn ? 'My Listed Games' : 'ألعابي المعروضة'}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetCreateForm();
                setShowCreateModal(true);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isEn ? 'New Game' : 'لعبة جديدة'}</span>
            </button>
          </div>

          {myGames.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-[#2a2a2a] bg-white/60 dark:bg-[#111111] p-8 text-center space-y-2">
              <Code2 className="w-8 h-8 text-zinc-400 mx-auto" />
              <p className="text-xs font-bold text-zinc-900 dark:text-white">
                {isEn
                  ? 'You have not published any games yet.'
                  : 'لم تنشر أي لعبة بعد.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {myGames.map((game) => {
                const meta = getDevGameLanguageMeta(game.language);
                return (
                  <div
                    key={game.id}
                    className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#121212] p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-900 shrink-0 flex items-center justify-center">
                        {game.coverImage ? (
                          <img
                            src={game.coverImage}
                            alt={game.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Gamepad2 className="w-5 h-5 text-emerald-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${meta.accentClass}`}
                          >
                            {meta.shortLabel}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              game.itemType === 'app'
                                ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                : 'bg-zinc-200 dark:bg-[#222] text-zinc-800 dark:text-zinc-200'
                            }`}
                          >
                            {game.itemType === 'app'
                              ? isEn
                                ? 'App'
                                : 'تطبيق'
                              : isEn
                              ? 'Game'
                              : 'لعبة'}
                          </span>
                          <p className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                            {game.title}
                          </p>
                          {game.hasApk && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                              <Smartphone className="w-2.5 h-2.5" />
                              <span>APK</span>
                            </span>
                          )}
                          {game.hasExe && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                              <Monitor className="w-2.5 h-2.5" />
                              <span>EXE</span>
                            </span>
                          )}
                          {!game.active && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                              {isEn ? 'Paused' : 'متوقفة'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-num">
                          {formatU(game.priceUollar)} uollar · {game.salesCount}{' '}
                          {isEn ? 'sales' : 'مبيعة'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {game.hasInlineCode && (
                        <button
                          type="button"
                          onClick={() => void handleOpenPlayGame(game)}
                          disabled={loadingSecretId === game.id}
                          className="min-h-[34px] px-2.5 rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          {loadingSecretId === game.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Play className="w-3 h-3 fill-current" />
                          )}
                          <span>{isEn ? 'Play / Inspect' : 'تجربة'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void onToggleGameActive(game, !game.active)}
                        className="min-h-[34px] px-2.5 rounded-lg border border-zinc-200 dark:border-[#2e2e2e] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1d1d1d] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {game.active ? (
                          <ToggleRight className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-zinc-400" />
                        )}
                        <span>
                          {game.active
                            ? isEn
                              ? 'Active'
                              : 'معروضة'
                            : isEn
                            ? 'Paused'
                            : 'متوقفة'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingGame(game)}
                        className="min-h-[34px] px-2.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                        aria-label={isEn ? 'Delete' : 'حذف'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Recent Sales */}
          {mySales.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Recent Sales' : 'أحدث المبيعات'}
              </h3>
              <div className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#121212] overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-[#242424] text-zinc-500 dark:text-zinc-400">
                      <th className="text-start font-semibold px-3 py-2.5">
                        {isEn ? 'Game' : 'اللعبة'}
                      </th>
                      <th className="text-start font-semibold px-3 py-2.5">
                        {isEn ? 'Buyer' : 'المشتري'}
                      </th>
                      <th className="text-start font-semibold px-3 py-2.5">
                        {isEn ? 'Amount' : 'المبلغ'}
                      </th>
                      <th className="text-start font-semibold px-3 py-2.5">
                        {isEn ? 'Date' : 'التاريخ'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {mySales.map((sale) => (
                      <tr
                        key={sale.id}
                        className="border-b last:border-b-0 border-zinc-100 dark:border-[#1c1c1c]"
                      >
                        <td className="px-3 py-2.5 font-bold text-zinc-950 dark:text-white">
                          {sale.title}
                        </td>
                        <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-300">
                          @{sale.buyerUsername}
                        </td>
                        <td className="px-3 py-2.5 font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                          +{formatU(sale.priceUollar)} uollar
                        </td>
                        <td className="px-3 py-2.5 text-zinc-500 dark:text-zinc-400">
                          {formatTimestampLocalized(sale.createdAt, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* === UPLOAD APP OR GAME MODAL === */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#111111] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-5 py-4 border-b border-zinc-200 dark:border-[#242424] bg-white/95 dark:bg-[#111111]/95 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                {itemType === 'app' ? (
                  <AppWindow className="w-5 h-5 text-sky-500" />
                ) : (
                  <Gamepad2 className="w-5 h-5 text-emerald-500" />
                )}
                <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Upload App or Game' : 'رفع تطبيق أو لعبة'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1f1f1f] cursor-pointer"
                aria-label={isEn ? 'Close' : 'إغلاق'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitCreate(e)} className="p-5 space-y-5">
              {createError && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                  {createError}
                </div>
              )}

              {/* 1. APK or EXE */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-zinc-900 dark:text-white block">
                  {isEn ? '1. File Format (APK or EXE) *' : '1. نوع الملف (APK أو EXE) *'}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setReleaseFormat('apk')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      releaseFormat === 'apk'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-zinc-50 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2a2a2a] hover:border-emerald-500/50'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>APK</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReleaseFormat('exe')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      releaseFormat === 'exe'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-zinc-50 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2a2a2a] hover:border-indigo-500/50'
                    }`}
                  >
                    <Monitor className="w-4 h-4 shrink-0" />
                    <span>EXE</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReleaseFormat('both')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      releaseFormat === 'both'
                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-black border-zinc-950 dark:border-white'
                        : 'bg-zinc-50 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-400'
                    }`}
                  >
                    <span>{isEn ? 'APK + EXE' : 'APK + EXE معاً'}</span>
                  </button>
                </div>
              </div>

              {/* 2. Game or App */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-zinc-900 dark:text-white block">
                  {isEn ? '2. Type (Game or App) *' : '2. التصنيف (لعبة أو تطبيق) *'}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setItemType('game')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      itemType === 'game'
                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-black border-zinc-950 dark:border-white'
                        : 'bg-zinc-50 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-400'
                    }`}
                  >
                    <Gamepad2 className="w-4 h-4 shrink-0" />
                    <span>{isEn ? 'Game' : 'لعبة (Game)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemType('app')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      itemType === 'app'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-zinc-50 dark:bg-[#171717] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#2a2a2a] hover:border-sky-500/50'
                    }`}
                  >
                    <AppWindow className="w-4 h-4 shrink-0" />
                    <span>{isEn ? 'App' : 'تطبيق (App)'}</span>
                  </button>
                </div>
              </div>

              {/* 4. App or Game Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    {itemType === 'app'
                      ? isEn
                        ? '4. App Name *'
                        : '4. اسم التطبيق *'
                      : isEn
                      ? '4. Game Name *'
                      : '4. اسم اللعبة *'}
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      itemType === 'app'
                        ? isEn
                          ? 'e.g. Fast PDF Scanner'
                          : 'مثال: ماسح المستندات السريع'
                        : isEn
                        ? 'e.g. Neon Coin Catcher'
                        : 'مثال: صائد العملات السريع'
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#171717] text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </label>

                {/* 6. Price in uollar */}
                <label className="space-y-1">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    {isEn ? '6. Price (uollar) *' : '6. السعر (uollar) *'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={selectedLangMeta.maxUollar}
                    step="0.5"
                    required
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/5 font-mono-num text-sm font-bold text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </label>
              </div>

              {/* 3. Description */}
              <label className="block space-y-1">
                <span className="text-xs font-bold text-zinc-900 dark:text-white">
                  {itemType === 'app'
                    ? isEn
                      ? '3. App Description *'
                      : '3. وصف التطبيق *'
                    : isEn
                    ? '3. Game Description *'
                    : '3. وصف اللعبة *'}
                </span>
                <textarea
                  rows={3}
                  required
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    itemType === 'app'
                      ? isEn
                        ? 'Describe what your app does, key features, and requirements...'
                        : 'اشرح وظيفة التطبيق ومميزاته ومتطلبات التشغيل...'
                      : isEn
                      ? 'Explain the objective, features, and what the buyer gets...'
                      : 'اشرح فكرة اللعبة ومميزاتها وما يحصل عليه المشتري...'
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#171717] text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </label>

              {/* 5. Profile Image (Icon / Cover) */}
              <div className="space-y-2 rounded-2xl border border-zinc-200 dark:border-[#262626] bg-zinc-50/70 dark:bg-[#151515] p-3.5">
                <span className="text-xs font-bold text-zinc-900 dark:text-white block">
                  {itemType === 'app'
                    ? isEn
                      ? '5. App Profile Image / Icon'
                      : '5. صورة بروفايل التطبيق (الأيقونة / الغلاف)'
                    : isEn
                    ? '5. Game Profile Image / Cover'
                    : '5. صورة بروفايل اللعبة (الأيقونة / الغلاف)'}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden border border-zinc-200 dark:border-[#2d2d2d] bg-zinc-900 flex items-center justify-center shrink-0">
                    {coverImage ? (
                      <img
                        src={coverImage}
                        alt="profile preview"
                        className="w-full h-full object-cover"
                      />
                    ) : itemType === 'app' ? (
                      <AppWindow className="w-7 h-7 text-sky-400" />
                    ) : (
                      <Gamepad2 className="w-7 h-7 text-emerald-400" />
                    )}
                  </div>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handlePickCover(e)}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={coverBusy}
                      className="min-h-[40px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                    >
                      {coverBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {coverImage
                          ? isEn
                            ? 'Change Profile Image'
                            : 'تغيير صورة البروفايل'
                          : isEn
                          ? 'Upload Profile Image'
                          : 'رفع صورة البروفايل'}
                      </span>
                    </button>
                    {coverImage && (
                      <button
                        type="button"
                        onClick={() => setCoverImage(undefined)}
                        className="text-xs font-bold text-red-500 hover:underline cursor-pointer"
                      >
                        {isEn ? 'Remove' : 'حذف'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Price Cap / Programming Stack */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {isEn ? 'Max Price Tier (uollar)' : 'المستوى / اللغة (يحدد الحد الأقصى للسعر)'}
                  </span>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 font-mono-num">
                    {isEn ? 'Allowed:' : 'المسموح:'} 1–{selectedLangMeta.maxUollar} uollar
                  </p>
                </div>
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value as DevGameLanguage)}
                  className="w-full min-h-[38px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#141414] text-xs font-semibold text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {DEV_GAME_LANGUAGES.map((meta) => (
                    <option key={meta.id} value={meta.id}>
                      {isEn ? meta.en : meta.ar} — {isEn ? 'Max' : 'حد أقصى'} {meta.maxUollar} uollar
                    </option>
                  ))}
                </select>
              </div>

              {/* APK Upload & Protected Link */}
              {(releaseFormat === 'apk' || releaseFormat === 'both') && (
                <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold text-zinc-950 dark:text-white">
                        {isEn ? 'Android APK File & Protected Link' : 'ملف APK للأندرويد والرابط المحمي'}
                      </span>
                    </div>
                    <input
                      ref={apkFileInputRef}
                      type="file"
                      accept=".apk,application/vnd.android.package-archive"
                      onChange={(e) => void handlePickApkFile(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => apkFileInputRef.current?.click()}
                      disabled={apkBusy}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {apkBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{isEn ? 'Select .APK File' : 'اختيار ملف .APK'}</span>
                    </button>
                  </div>

                  {apkError && (
                    <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
                      {apkError}
                    </div>
                  )}

                  {apkFileName && (
                    <div className="rounded-xl border border-emerald-500/30 bg-white dark:bg-[#121212] p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span dir="ltr" className="truncate font-mono">{apkFileName}</span>
                          {apkSizeBytes && (
                            <span className="font-mono-num shrink-0">({formatApkSize(apkSizeBytes)})</span>
                          )}
                        </div>
                        {apkSha256 && (
                          <p dir="ltr" className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400 truncate max-w-md">
                            SHA-256: {apkSha256}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setApkFileName('');
                          setApkSizeBytes(undefined);
                          setApkSha256(undefined);
                        }}
                        className="text-[11px] font-bold text-red-500 hover:underline cursor-pointer shrink-0"
                      >
                        {isEn ? 'Remove' : 'إزالة'}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-[11px] font-bold text-zinc-900 dark:text-white">
                        {isEn
                          ? 'Protected APK Download URL (https://) *'
                          : 'رابط تحميل APK المحمي (https://) *'}
                      </span>
                      <input
                        type="url"
                        dir="ltr"
                        value={apkUrl}
                        onChange={(e) => setApkUrl(e.target.value)}
                        placeholder="https://github.com/.../app.apk  |  https://drive.google.com/..."
                        className="w-full min-h-[40px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#141414] text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-bold text-zinc-900 dark:text-white">
                        {isEn ? 'Version (optional)' : 'رقم الإصدار (اختياري)'}
                      </span>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={32}
                        value={apkVersion}
                        onChange={(e) => setApkVersion(e.target.value)}
                        placeholder="1.0.0"
                        className="w-full min-h-[38px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#141414] font-mono-num text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-bold text-zinc-900 dark:text-white">
                        {isEn ? 'Package ID (optional)' : 'معرّف الحزمة Package ID (اختياري)'}
                      </span>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={120}
                        value={apkPackageName}
                        onChange={(e) => setApkPackageName(e.target.value)}
                        placeholder="com.myname.myapp"
                        className="w-full min-h-[38px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#141414] font-mono text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* EXE Upload & Protected Link */}
              {(releaseFormat === 'exe' || releaseFormat === 'both') && (
                <div className="space-y-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Monitor className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span className="text-xs font-bold text-zinc-950 dark:text-white">
                        {isEn ? 'Windows EXE File & Protected Link' : 'ملف EXE للكمبيوتر (ويندوز) والرابط المحمي'}
                      </span>
                    </div>
                    <input
                      ref={exeFileInputRef}
                      type="file"
                      accept=".exe,application/octet-stream,application/x-msdownload"
                      onChange={(e) => void handlePickExeFile(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => exeFileInputRef.current?.click()}
                      disabled={exeBusy}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {exeBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{isEn ? 'Select .EXE File' : 'اختيار ملف .EXE'}</span>
                    </button>
                  </div>

                  {exeError && (
                    <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
                      {exeError}
                    </div>
                  )}

                  {exeFileName && (
                    <div className="rounded-xl border border-indigo-500/30 bg-white dark:bg-[#121212] p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span dir="ltr" className="truncate font-mono">{exeFileName}</span>
                          {exeSizeBytes && (
                            <span className="font-mono-num shrink-0">({formatApkSize(exeSizeBytes)})</span>
                          )}
                        </div>
                        {exeSha256 && (
                          <p dir="ltr" className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400 truncate max-w-md">
                            SHA-256: {exeSha256}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setExeFileName('');
                          setExeSizeBytes(undefined);
                          setExeSha256(undefined);
                        }}
                        className="text-[11px] font-bold text-red-500 hover:underline cursor-pointer shrink-0"
                      >
                        {isEn ? 'Remove' : 'إزالة'}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-[11px] font-bold text-zinc-900 dark:text-white">
                        {isEn
                          ? 'Protected EXE Download URL (https://) *'
                          : 'رابط تحميل EXE المحمي (https://) *'}
                      </span>
                      <input
                        type="url"
                        dir="ltr"
                        value={exeUrl}
                        onChange={(e) => setExeUrl(e.target.value)}
                        placeholder="https://github.com/.../setup.exe  |  https://drive.google.com/..."
                        className="w-full min-h-[40px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#141414] text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-bold text-zinc-900 dark:text-white">
                        {isEn ? 'Version (optional)' : 'رقم الإصدار (اختياري)'}
                      </span>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={32}
                        value={exeVersion}
                        onChange={(e) => setExeVersion(e.target.value)}
                        placeholder="1.0.0"
                        className="w-full min-h-[38px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#141414] font-mono-num text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Optional Source Code Toggle */}
              <div className="rounded-2xl border border-zinc-200 dark:border-[#262626] bg-zinc-50 dark:bg-[#0d0d0d] p-3.5 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowCodeSection((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-xs font-bold text-zinc-900 dark:text-white cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-500" />
                    <span>
                      {isEn
                        ? 'Optional: Attach Protected Source Code'
                        : 'اختياري: إرفاق كود مصدري محمي'}
                    </span>
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {showCodeSection ? (isEn ? 'Hide' : 'إخفاء') : isEn ? 'Add' : 'إضافة'}
                  </span>
                </button>

                {showCodeSection && (
                  <div className="space-y-2 pt-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        ref={codeFileInputRef}
                        type="file"
                        accept=".html,.htm,.js,.ts,.py,.lua,.gd,.cs,.cpp,.c,.txt"
                        onChange={(e) => void handlePickCodeFile(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => codeFileInputRef.current?.click()}
                        className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-[#303030] bg-white dark:bg-[#171717] text-[11px] font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>{isEn ? 'Load File' : 'رفع ملف كود'}</span>
                      </button>
                      {selectedLangMeta.playableInBrowser && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowStudioPreview((v) => !v);
                            setStudioPreviewKey((k) => k + 1);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>
                            {showStudioPreview
                              ? isEn
                                ? 'Hide Preview'
                                : 'إخفاء المعاينة'
                              : isEn
                              ? 'Live Preview'
                              : 'معاينة حية'}
                          </span>
                        </button>
                      )}
                    </div>

                    <textarea
                      dir="ltr"
                      rows={6}
                      maxLength={MAX_SOURCE_CODE_CHARS}
                      value={sourceCode}
                      onChange={(e) => setSourceCode(e.target.value)}
                      placeholder={
                        selectedLangMeta.playableInBrowser
                          ? '<!DOCTYPE html>...'
                          : isEn
                          ? 'Paste source code here...'
                          : 'الصق الكود المصدري هنا...'
                      }
                      className="w-full rounded-xl bg-zinc-950 text-zinc-100 border border-zinc-800 p-3 font-mono text-[11px] leading-relaxed focus:outline-none focus:border-emerald-500"
                    />

                    {showStudioPreview && sourceCode.trim() && (
                      <iframe
                        key={studioPreviewKey}
                        title="Game Studio Sandbox Preview"
                        sandbox="allow-scripts"
                        referrerPolicy="no-referrer"
                        srcDoc={wrapPlayableSrcDoc(sourceCode)}
                        className="w-full h-64 rounded-xl border border-zinc-300 dark:border-[#303030] bg-black"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Optional Extras */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'Public Demo URL (optional)' : 'رابط تجربة عام (اختياري)'}
                  </span>
                  <input
                    type="url"
                    dir="ltr"
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full min-h-[40px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#171717] text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'Setup Instructions (optional)' : 'تعليمات التثبيت للمشتري (اختياري)'}
                  </span>
                  <input
                    type="text"
                    maxLength={500}
                    value={accessNote}
                    onChange={(e) => setAccessNote(e.target.value)}
                    placeholder={
                      releaseFormat === 'exe'
                        ? isEn
                          ? 'e.g. Windows 10/11 64-bit'
                          : 'مثال: Windows 10/11 64-bit'
                        : isEn
                        ? 'e.g. Android 8.0+ / Allow unknown apps'
                        : 'مثال: Android 8.0+ / تفعيل التثبيت من مصادر غير معروفة'
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#171717] text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-[#242424]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  disabled={createBusy}
                  className="min-h-[40px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {createBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {itemType === 'app'
                      ? isEn
                        ? 'Publish App'
                        : 'نشر التطبيق'
                      : isEn
                      ? 'Publish Game'
                      : 'نشر اللعبة'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === PURCHASE MODAL === */}
      {buyingGame && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#121212] p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                  {isEn ? 'Confirm Purchase' : 'تأكيد شراء اللعبة'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {buyingGame.title} · {getDevGameLanguageMeta(buyingGame.language).shortLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuyingGame(null)}
                className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-[#242424] bg-zinc-50 dark:bg-[#0e0e0e] p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'Game price' : 'سعر اللعبة'}
                </span>
                <span className="font-mono-num font-bold text-zinc-950 dark:text-white">
                  {formatU(buyingGame.priceUollar)} uollar
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {isEn ? 'Your balance' : 'رصيدك الحالي'}
                </span>
                <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                  {isAdmin ? '∞ uollar' : `${formatU(uollarBalance)} uollar`}
                </span>
              </div>
            </div>

            {!isAdmin && uollarBalance < buyingGame.priceUollar && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-amber-800 dark:text-amber-300">
                  {isEn ? 'Insufficient uollar balance.' : 'رصيدك من uollar غير كافٍ.'}
                </span>
                {onOpenConvertUollar && (
                  <button
                    type="button"
                    onClick={() => {
                      setBuyingGame(null);
                      onOpenConvertUollar();
                    }}
                    className="font-bold underline text-amber-900 dark:text-amber-200 cursor-pointer"
                  >
                    {isEn ? 'Convert U to uollar' : 'حوّل U إلى uollar'}
                  </button>
                )}
              </div>
            )}

            {buyError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
                {buyError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <ShareLinkButton
                url={buildShareAppUrl(buyingGame.id)}
                isEn={isEn}
                label={isEn ? 'Copy Link' : 'نسخ الرابط'}
                onCopied={onNotify}
              />
              <div className="flex items-center gap-2 ms-auto">
                <button
                  type="button"
                  onClick={() => setBuyingGame(null)}
                  className="min-h-[40px] px-4 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmPurchase()}
                  disabled={buyBusy || (!isAdmin && uollarBalance < buyingGame.priceUollar)}
                  className="min-h-[40px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {buyBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isEn ? 'Confirm & Unlock' : 'تأكيد الشراء وفتح اللعبة'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === DELETE CONFIRM MODAL === */}
      {deletingGame && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#121212] p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Remove Game?' : 'حذف اللعبة؟'}
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {isEn
                ? `Remove "${deletingGame.title}" and its protected code from the store?`
                : `هل تريد حذف "${deletingGame.title}" والكود المحمي الخاص بها من السوق؟`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingGame(null)}
                className="min-h-[38px] px-4 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleteBusy}
                className="min-h-[38px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {deleteBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isEn ? 'Delete' : 'تأكيد الحذف'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === SANDBOXED LIVE PLAYER MODAL === */}
      {playingModal && (
        <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div
            className={`rounded-2xl border border-zinc-700 bg-zinc-950 flex flex-col overflow-hidden shadow-2xl ${
              playingModal.fullscreen ? 'w-full h-full' : 'w-full max-w-4xl h-[82vh]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800 bg-zinc-900">
              <div className="flex items-center gap-2 min-w-0">
                <Gamepad2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                  {playingModal.game.title}
                </h3>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">
                  {isEn ? 'Sandboxed' : 'معزولة وآمنة'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPlayerReloadKey((k) => k + 1)}
                  className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer"
                  aria-label={isEn ? 'Reload' : 'إعادة تشغيل'}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPlayingModal((prev) =>
                      prev ? { ...prev, fullscreen: !prev.fullscreen } : null
                    )
                  }
                  className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer"
                  aria-label={isEn ? 'Toggle fullscreen' : 'ملء الشاشة'}
                >
                  {playingModal.fullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPlayingModal(null)}
                  className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer"
                  aria-label={isEn ? 'Close' : 'إغلاق'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              key={playerReloadKey}
              title={playingModal.game.title}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              srcDoc={wrapPlayableSrcDoc(playingModal.code)}
              className="w-full flex-1 bg-black border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
