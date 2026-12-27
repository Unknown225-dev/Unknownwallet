import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpenText,
  Clock,
  ExternalLink,
  Eye,
  FilePenLine,
  Globe,
  ImagePlus,
  Link2,
  Lock,
  PenTool,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { formatU, roundU } from '../storage';
import {
  AppLanguage,
  ArticleCategory,
  ArticleRecord,
  ArticleSource,
  ArticleTitleFont,
  ArticleVisibility,
} from '../types';
import { buildShareArticleUrl } from '../shareLinks';
import { ShareLinkButton } from './ShareLinkButton';
import { UserAvatar } from './UserAvatar';

export const ARTICLE_MIN_WORDS = 30;
export const ARTICLE_MIN_UNIQUE_WORDS = 12;
export const ARTICLE_MAX_WORDS = 5000;
export const ARTICLE_MAX_REWARD = 500;
export const ARTICLE_RATE_PER_WORD = 0.5;
export const ARTICLE_MAX_COVER_LENGTH = 48000;
export const ARTICLE_MAX_BYLINE_LENGTH = 80;
export const ARTICLE_MAX_SOURCES = 8;
export const ARTICLE_MAX_SOURCE_TITLE = 80;
export const ARTICLE_MAX_SOURCE_URL = 400;

export function isValidArticleSourceUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > ARTICLE_MAX_SOURCE_URL || /\s/.test(trimmed)) return false;
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      Boolean(parsed.hostname) &&
      parsed.hostname.includes('.') &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function getSourceHostname(raw: string): string {
  try {
    return new URL(raw).hostname.replace(/^www\./i, '');
  } catch {
    return raw.slice(0, 40);
  }
}

export function detectArticleSourceLabel(raw: string, isEn: boolean): string {
  const host = getSourceHostname(raw).toLowerCase();
  if (host === 'bbc.com' || host.endsWith('.bbc.com') || host === 'bbc.co.uk' || host.endsWith('.bbc.co.uk')) {
    return 'BBC News';
  }
  if (host === 'aljazeera.net' || host.endsWith('.aljazeera.net') || host === 'aljazeera.com' || host.endsWith('.aljazeera.com')) {
    return isEn ? 'Al Jazeera' : 'الجزيرة';
  }
  if (host === 'wikipedia.org' || host.endsWith('.wikipedia.org')) {
    return isEn ? 'Wikipedia' : 'ويكيبيديا';
  }
  if (host === 'reuters.com' || host.endsWith('.reuters.com')) return 'Reuters';
  if (host === 'apnews.com' || host.endsWith('.apnews.com')) return 'AP News';
  if (host === 'nature.com' || host.endsWith('.nature.com')) return 'Nature';
  if (host === 'arxiv.org' || host.endsWith('.arxiv.org')) return 'arXiv';
  if (host === 'who.int' || host.endsWith('.who.int')) return 'WHO';
  if (host === 'nasa.gov' || host.endsWith('.nasa.gov')) return 'NASA';
  if (host === 'theguardian.com' || host.endsWith('.theguardian.com')) return 'The Guardian';
  if (host === 'nytimes.com' || host.endsWith('.nytimes.com')) return 'NY Times';
  if (host === 'cnn.com' || host.endsWith('.cnn.com')) return 'CNN';
  if (host === 'alarabiya.net' || host.endsWith('.alarabiya.net')) {
    return isEn ? 'Al Arabiya' : 'العربية';
  }
  if (host === 'skynewsarabia.com' || host.endsWith('.skynewsarabia.com')) {
    return isEn ? 'Sky News Arabia' : 'سكاي نيوز عربية';
  }
  if (host === 'github.com' || host.endsWith('.github.com')) return 'GitHub';
  if (host === 'developer.mozilla.org') return 'MDN';
  return host.slice(0, ARTICLE_MAX_SOURCE_TITLE);
}

export const ARTICLE_TITLE_FONTS: {
  id: ArticleTitleFont;
  ar: string;
  en: string;
  sampleAr: string;
  sampleEn: string;
  className: string;
}[] = [
  {
    id: 'default',
    ar: 'عادي أنيق',
    en: 'Classic Cairo',
    sampleAr: 'عنوان المقال',
    sampleEn: 'Headline',
    className: 'font-article-default',
  },
  {
    id: 'amiri',
    ar: 'أميري أدبي',
    en: 'Amiri Serif',
    sampleAr: 'عنوان المقال',
    sampleEn: 'Editorial',
    className: 'font-article-amiri',
  },
  {
    id: 'kufi',
    ar: 'ريم كوفي',
    en: 'Reem Kufi',
    sampleAr: 'عنوان المقال',
    sampleEn: 'Geometric',
    className: 'font-article-kufi',
  },
  {
    id: 'ruqaa',
    ar: 'رقعة فني',
    en: 'Aref Ruqaa',
    sampleAr: 'عنوان المقال',
    sampleEn: 'Calligraphy',
    className: 'font-article-ruqaa',
  },
  {
    id: 'changa',
    ar: 'شانجا عريض',
    en: 'Changa Bold',
    sampleAr: 'عنوان المقال',
    sampleEn: 'Bold Impact',
    className: 'font-article-changa',
  },
  {
    id: 'tajawal',
    ar: 'تجوال عصري',
    en: 'Tajawal Modern',
    sampleAr: 'عنوان المقال',
    sampleEn: 'Modern Sans',
    className: 'font-article-tajawal',
  },
  {
    id: 'pixel',
    ar: 'بكسل رقمي',
    en: 'Pixel Retro',
    sampleAr: 'عنوان رقمي',
    sampleEn: 'PIXEL',
    className: 'font-pixel',
  },
];

export function getArticleTitleFontClass(font?: ArticleTitleFont): string {
  const found = ARTICLE_TITLE_FONTS.find((f) => f.id === font);
  return found ? found.className : 'font-article-default';
}

export function isValidArticleCoverImage(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > ARTICLE_MAX_COVER_LENGTH) return false;
  if (trimmed.startsWith('data:image/')) {
    return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed);
  }
  if (trimmed.startsWith('https://')) {
    return trimmed.length <= 500;
  }
  return false;
}

/**
 * Center-crops an uploaded cover image into a crisp 16:9 JPEG data URL
 * compressed to fit safely inside localStorage and Firestore document bounds.
 */
export function compressArticleCoverImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type.toLowerCase())) {
      reject(new Error('INVALID_TYPE'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('DECODE_ERROR'));
      img.onload = () => {
        const targetRatio = 16 / 9;
        const srcRatio = img.width / Math.max(1, img.height);
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;

        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = Math.max(0, (img.width - sw) / 2);
        } else {
          sh = img.width / targetRatio;
          sy = Math.max(0, (img.height - sh) / 2);
        }

        const attemptEncode = (width: number, height: number, startQ: number) => {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return null;
          ctx.fillStyle = '#0a0a0a';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);

          let q = startQ;
          let url = canvas.toDataURL('image/jpeg', q);
          while (url.length > 45000 && q > 0.36) {
            q -= 0.1;
            url = canvas.toDataURL('image/jpeg', q);
          }
          return url;
        };

        let dataUrl = attemptEncode(560, 315, 0.78);
        if (!dataUrl) {
          reject(new Error('CANVAS_ERROR'));
          return;
        }
        if (dataUrl.length > 46500) {
          const smaller = attemptEncode(420, 236, 0.72);
          if (smaller) dataUrl = smaller;
        }
        if (dataUrl.length > ARTICLE_MAX_COVER_LENGTH - 500) {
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

export function analyzeArticleText(raw: string): {
  wordCount: number;
  uniqueWordCount: number;
  readingMinutes: number;
  reward: number;
} {
  const words = raw
    .trim()
    .split(/\s+/)
    .map((w) =>
      w
        .toLowerCase()
        .replace(/[.,،؛:!؟?"'()[\]{}\-_/\\]+/g, '')
        .trim()
    )
    .filter((w) => w.length >= 2);

  const wordCount = Math.min(ARTICLE_MAX_WORDS, words.length);
  const uniqueWordCount = new Set(words).size;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 180));
  const qualifies =
    wordCount >= ARTICLE_MIN_WORDS && uniqueWordCount >= ARTICLE_MIN_UNIQUE_WORDS;
  const reward = qualifies
    ? Math.max(15, Math.min(ARTICLE_MAX_REWARD, roundU(wordCount * ARTICLE_RATE_PER_WORD)))
    : 0;

  return { wordCount, uniqueWordCount, readingMinutes, reward };
}

export const ARTICLE_CATEGORIES: {
  id: ArticleCategory;
  ar: string;
  en: string;
  badgeClass: string;
}[] = [
  {
    id: 'satirical',
    ar: 'ساخر',
    en: 'Satirical',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/40',
  },
  {
    id: 'science',
    ar: 'علمي',
    en: 'Science',
    badgeClass: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-400/40',
  },
  {
    id: 'news',
    ar: 'إخباري وتقارير',
    en: 'News',
    badgeClass: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-400/40',
  },
  {
    id: 'opinion',
    ar: 'رأي وتحليل',
    en: 'Opinion',
    badgeClass: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-400/40',
  },
  {
    id: 'literary',
    ar: 'أدبي وقصص',
    en: 'Literary',
    badgeClass: 'bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-400/40',
  },
  {
    id: 'educational',
    ar: 'تعليمي ودروس',
    en: 'Educational',
    badgeClass: 'bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-400/40',
  },
  {
    id: 'programming',
    ar: 'برمجة وتقنية',
    en: 'Tech & Code',
    badgeClass: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-400/40',
  },
  {
    id: 'math',
    ar: 'رياضيات',
    en: 'Math',
    badgeClass: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-400/40',
  },
  {
    id: 'physics',
    ar: 'فيزياء',
    en: 'Physics',
    badgeClass: 'bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-400/40',
  },
  {
    id: 'history',
    ar: 'تاريخ',
    en: 'History',
    badgeClass: 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-400/40',
  },
  {
    id: 'culture',
    ar: 'ثقافة وفنون',
    en: 'Culture',
    badgeClass: 'bg-pink-500/15 text-pink-800 dark:text-pink-300 border-pink-400/40',
  },
  {
    id: 'sports',
    ar: 'رياضة',
    en: 'Sports',
    badgeClass: 'bg-lime-500/15 text-lime-800 dark:text-lime-300 border-lime-400/40',
  },
  {
    id: 'economy',
    ar: 'اقتصاد وأعمال',
    en: 'Economy',
    badgeClass: 'bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 border-yellow-400/40',
  },
  {
    id: 'religion',
    ar: 'دين ومعرفة',
    en: 'Faith & Knowledge',
    badgeClass: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-400/40',
  },
  {
    id: 'self_dev',
    ar: 'تطوير ذات',
    en: 'Self-Dev',
    badgeClass: 'bg-violet-500/15 text-violet-800 dark:text-violet-300 border-violet-400/40',
  },
  {
    id: 'other',
    ar: 'عام / أخرى',
    en: 'General',
    badgeClass: 'bg-zinc-200 dark:bg-[#1e1e1e] text-zinc-800 dark:text-zinc-200 border-zinc-300/70 dark:border-[#2e2e2e]',
  },
];

export function getArticleCategoryLabel(
  category: ArticleCategory,
  isEn: boolean
): string {
  const found = ARTICLE_CATEGORIES.find((c) => c.id === category);
  return found ? (isEn ? found.en : found.ar) : isEn ? 'General' : 'عام';
}

export function getArticleCategoryBadgeClass(category: ArticleCategory): string {
  const found = ARTICLE_CATEGORIES.find((c) => c.id === category);
  return (
    found?.badgeClass ??
    'bg-zinc-200 dark:bg-[#1e1e1e] text-zinc-800 dark:text-zinc-200 border-zinc-300/70 dark:border-[#2e2e2e]'
  );
}

export interface CreateArticleInput {
  title: string;
  titleFont?: ArticleTitleFont;
  byline?: string;
  coverImage?: string;
  category: ArticleCategory;
  content: string;
  visibility: ArticleVisibility;
  sources?: ArticleSource[];
  wordCount: number;
  reward: number;
}

interface ArticlesModuleProps {
  currentMemberUid: string;
  defaultAuthorName?: string;
  isAdmin: boolean;
  canModerate: boolean;
  articles: ArticleRecord[];
  lang: AppLanguage;
  onCreateArticle: (input: CreateArticleInput) => Promise<string | null> | string | null;
  onToggleVisibility: (
    article: ArticleRecord,
    nextVisibility: ArticleVisibility
  ) => Promise<string | null> | string | null;
  onDeleteArticle: (article: ArticleRecord) => Promise<string | null> | string | null;
  initialArticleId?: string | null;
  openArticleNonce?: number;
  onNotify?: (msg: string, tone?: 'positive' | 'negative' | 'neutral') => void;
}

export function ArticlesModule({
  currentMemberUid,
  defaultAuthorName,
  isAdmin,
  canModerate,
  articles,
  lang,
  onCreateArticle,
  onToggleVisibility,
  onDeleteArticle,
  initialArticleId,
  openArticleNonce,
  onNotify,
}: ArticlesModuleProps) {
  const isEn = lang === 'en';
  const [subTab, setSubTab] = useState<'explore' | 'mine' | 'write'>('explore');
  const [categoryFilter, setCategoryFilter] = useState<ArticleCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingArticleId, setReadingArticleId] = useState<string | null>(null);
  const lastHandledArticleNonceRef = useRef<number>(0);

  useEffect(() => {
    if (!initialArticleId || !openArticleNonce) return;
    if (lastHandledArticleNonceRef.current === openArticleNonce) return;
    const exists = articles.some((a) => a.id === initialArticleId);
    if (exists) {
      lastHandledArticleNonceRef.current = openArticleNonce;
      setReadingArticleId(initialArticleId);
    }
  }, [initialArticleId, openArticleNonce, articles]);

  // Composer state
  const [title, setTitle] = useState('');
  const [titleFont, setTitleFont] = useState<ArticleTitleFont>('amiri');
  const [byline, setByline] = useState('');
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [isCompressingCover, setIsCompressingCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [category, setCategory] = useState<ArticleCategory>('science');
  const [visibility, setVisibility] = useState<ArticleVisibility>('public');
  const [content, setContent] = useState('');
  const [sources, setSources] = useState<ArticleSource[]>([]);
  const [sourceUrlInput, setSourceUrlInput] = useState('');
  const [sourceTitleInput, setSourceTitleInput] = useState('');
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Action states
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => analyzeArticleText(content), [content]);
  const qualifiesForReward =
    stats.wordCount >= ARTICLE_MIN_WORDS &&
    stats.uniqueWordCount >= ARTICLE_MIN_UNIQUE_WORDS;
  const wordProgressPct = Math.min(
    100,
    Math.round((stats.wordCount / ARTICLE_MIN_WORDS) * 100)
  );

  const publicArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (a.visibility !== 'public') return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (q) {
        const catAr = getArticleCategoryLabel(a.category, false).toLowerCase();
        const catEn = getArticleCategoryLabel(a.category, true).toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q) ||
          (a.byline ?? '').toLowerCase().includes(q) ||
          a.authorName.toLowerCase().includes(q) ||
          a.authorUsername.toLowerCase().includes(q) ||
          catAr.includes(q) ||
          catEn.includes(q)
        );
      }
      return true;
    });
  }, [articles, categoryFilter, searchQuery]);

  const myArticles = useMemo(() => {
    return articles.filter((a) => a.authorUid === currentMemberUid);
  }, [articles, currentMemberUid]);

  const myTotalWords = useMemo(
    () => myArticles.reduce((sum, a) => sum + a.wordCount, 0),
    [myArticles]
  );
  const myTotalPoints = useMemo(
    () => roundU(myArticles.reduce((sum, a) => sum + a.reward, 0)),
    [myArticles]
  );

  const readingArticle = readingArticleId
    ? articles.find((a) => a.id === readingArticleId) ?? null
    : null;

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCoverError(null);
    setIsCompressingCover(true);
    try {
      const compressed = await compressArticleCoverImage(file);
      setCoverImage(compressed);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'INVALID_TYPE') {
        setCoverError(
          isEn
            ? 'Please choose a JPG, PNG, or WebP image.'
            : 'يرجى اختيار صورة بصيغة JPG أو PNG أو WebP فقط.'
        );
      } else if (code === 'TOO_LARGE') {
        setCoverError(
          isEn
            ? 'Image is still too large after compression. Try a simpler image.'
            : 'الصورة كبيرة جداً حتى بعد الضغط، جرّب صورة أخرى أصغر.'
        );
      } else {
        setCoverError(
          isEn
            ? 'Could not process this image. Please try another one.'
            : 'تعذر قراءة هذه الصورة، يرجى اختيار صورة أخرى.'
        );
      }
    } finally {
      setIsCompressingCover(false);
    }
  };

  const handleAddSource = () => {
    setSourceError(null);
    if (sources.length >= ARTICLE_MAX_SOURCES) {
      setSourceError(
        isEn
          ? `You can attach up to ${ARTICLE_MAX_SOURCES} sources per article.`
          : `الحد الأقصى للمصادر هو ${ARTICLE_MAX_SOURCES} روابط لكل مقال.`
      );
      return;
    }

    const rawUrl = sourceUrlInput.trim();
    if (!isValidArticleSourceUrl(rawUrl)) {
      setSourceError(
        isEn
          ? 'Enter a valid https:// link (e.g. https://www.bbc.com/...).'
          : 'أدخل رابطاً صحيحاً يبدأ بـ https:// (مثل رابط BBC أو الجزيرة أو ويكيبيديا).'
      );
      return;
    }

    const normalizedUrl = rawUrl.toLowerCase();
    if (sources.some((s) => s.url.toLowerCase() === normalizedUrl)) {
      setSourceError(
        isEn ? 'This source link is already added.' : 'تمت إضافة رابط المصدر هذا بالفعل.'
      );
      return;
    }

    const label = (
      sourceTitleInput.trim() || detectArticleSourceLabel(rawUrl, isEn)
    ).slice(0, ARTICLE_MAX_SOURCE_TITLE);

    setSources((prev) => [...prev, { title: label, url: rawUrl }]);
    setSourceUrlInput('');
    setSourceTitleInput('');
  };

  const handleRemoveSource = (index: number) => {
    setSources((prev) => prev.filter((_, i) => i !== index));
    setSourceError(null);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError(isEn ? 'Enter a title for your article.' : 'اكتب عنواناً للمقال أولاً.');
      return;
    }

    const cleanContent = content.trim();
    if (stats.wordCount < ARTICLE_MIN_WORDS) {
      setError(
        isEn
          ? `Write at least ${ARTICLE_MIN_WORDS} words to publish and earn points (${stats.wordCount}/${ARTICLE_MIN_WORDS}).`
          : `اكتب ${ARTICLE_MIN_WORDS} كلمة على الأقل للنشر والحصول على البوينتس (${stats.wordCount}/${ARTICLE_MIN_WORDS}).`
      );
      return;
    }

    if (stats.uniqueWordCount < ARTICLE_MIN_UNIQUE_WORDS) {
      setError(
        isEn
          ? `Use more varied words (at least ${ARTICLE_MIN_UNIQUE_WORDS} distinct words).`
          : `استخدم كلمات متنوعة ومفيدة (${ARTICLE_MIN_UNIQUE_WORDS} كلمة مختلفة على الأقل).`
      );
      return;
    }

    const cleanByline = byline.trim().slice(0, ARTICLE_MAX_BYLINE_LENGTH);
    const safeCover =
      coverImage && isValidArticleCoverImage(coverImage) ? coverImage : undefined;

    const slicedContent = cleanContent.slice(0, 20000);
    const finalStats = analyzeArticleText(slicedContent);

    setIsPublishing(true);
    try {
      const err = await onCreateArticle({
        title: cleanTitle.slice(0, 120),
        titleFont,
        byline: cleanByline || undefined,
        coverImage: safeCover,
        category,
        content: slicedContent,
        visibility,
        sources: sources.length > 0 ? sources : undefined,
        wordCount: finalStats.wordCount,
        reward: finalStats.reward,
      });
      if (err) {
        setError(err);
      } else {
        setSuccess(
          isEn
            ? `Article saved (${visibility}) — earned +${formatU(stats.reward)} U!`
            : `تم نشر المقال (${visibility === 'public' ? 'عام للجميع' : 'خاص بك'}) وكسبت +${formatU(stats.reward)} U!`
        );
        setTitle('');
        setByline('');
        setCoverImage(undefined);
        setCoverError(null);
        setContent('');
        setSources([]);
        setSourceUrlInput('');
        setSourceTitleInput('');
        setSourceError(null);
        setVisibility('public');
        setSubTab('mine');
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const handleToggle = async (article: ArticleRecord) => {
    setBusyId(article.id);
    try {
      const nextVis: ArticleVisibility =
        article.visibility === 'public' ? 'private' : 'public';
      await onToggleVisibility(article, nextVis);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (article: ArticleRecord) => {
    setBusyId(article.id);
    try {
      await onDeleteArticle(article);
      setConfirmDeleteId(null);
      if (readingArticleId === article.id) {
        setReadingArticleId(null);
      }
    } finally {
      setBusyId(null);
    }
  };

  // Full Article Reader View
  if (readingArticle) {
    const canManage =
      readingArticle.authorUid === currentMemberUid || isAdmin || canModerate;
    const isAuthor = readingArticle.authorUid === currentMemberUid;
    const fontCls = getArticleTitleFontClass(readingArticle.titleFont);
    const hasCover = isValidArticleCoverImage(readingArticle.coverImage);
    const cleanByline = readingArticle.byline?.trim();

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setReadingArticleId(null)}
            className="min-h-[40px] px-3.5 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-zinc-950 dark:hover:border-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isEn ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            <span>{isEn ? 'Back to Articles' : 'العودة إلى المقالات'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {readingArticle.visibility === 'public' && (
              <ShareLinkButton
                url={buildShareArticleUrl(readingArticle.id)}
                isEn={isEn}
                label={isEn ? 'Share Link' : 'مشاركة الرابط'}
                compact
                onCopied={onNotify}
              />
            )}
            {isAuthor && (
              <button
                type="button"
                disabled={busyId === readingArticle.id}
                onClick={() => handleToggle(readingArticle)}
                className="min-h-[38px] px-3 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {readingArticle.visibility === 'public' ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Make Private' : 'تحويل لخاص'}</span>
                  </>
                ) : (
                  <>
                    <Globe className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Publish to Everyone' : 'نشر للجميع'}</span>
                  </>
                )}
              </button>
            )}
            {canManage && (
              <button
                type="button"
                disabled={busyId === readingArticle.id}
                onClick={() => handleDelete(readingArticle)}
                className="min-h-[38px] px-3 rounded-xl border border-red-300 dark:border-red-900/50 text-xs font-bold text-red-600 dark:text-red-400 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isEn ? 'Delete' : 'حذف'}</span>
              </button>
            )}
          </div>
        </div>

        <article className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl overflow-hidden">
          {hasCover && (
            <div className="relative w-full aspect-[16/9] max-h-[380px] bg-zinc-200 dark:bg-[#171717] overflow-hidden border-b border-zinc-200 dark:border-[#222222]">
              <img
                src={readingArticle.coverImage}
                alt={readingArticle.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              <div className="absolute bottom-4 inset-x-5 sm:inset-x-8 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-white/90 text-zinc-950 text-[11px] font-bold">
                    {getArticleCategoryLabel(readingArticle.category, isEn)}
                  </span>
                  {cleanByline && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px] font-bold backdrop-blur-sm">
                      <PenTool className="w-3 h-3 text-emerald-400" />
                      <span>
                        {isEn ? 'By' : 'بقلم'} {cleanByline}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="p-6 sm:p-8 space-y-5">
            <div className="space-y-3 border-b border-zinc-200 dark:border-[#222222] pb-5">
              <div className="flex flex-wrap items-center gap-2">
                {!hasCover && (
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${getArticleCategoryBadgeClass(
                      readingArticle.category
                    )}`}
                  >
                    {getArticleCategoryLabel(readingArticle.category, isEn)}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    readingArticle.visibility === 'public'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'bg-zinc-200 dark:bg-[#222222] text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {readingArticle.visibility === 'public' ? (
                    <Globe className="w-3 h-3" />
                  ) : (
                    <Lock className="w-3 h-3" />
                  )}
                  <span>
                    {readingArticle.visibility === 'public'
                      ? isEn
                        ? 'Public'
                        : 'عام للجميع'
                      : isEn
                      ? 'Private'
                      : 'خاص'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-mono-num font-bold">
                  <Sparkles className="w-3 h-3" />
                  +{formatU(readingArticle.reward)} U
                </span>
              </div>

              <h2
                className={`text-2xl sm:text-4xl font-extrabold text-zinc-950 dark:text-white tracking-tight ${fontCls}`}
              >
                {readingArticle.title}
              </h2>

              {cleanByline && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-200/70 dark:bg-[#181818] border border-zinc-300/70 dark:border-[#2a2a2a] text-sm font-bold text-zinc-900 dark:text-white">
                  <PenTool className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
                    {isEn ? 'Written by:' : 'بقلم:'}
                  </span>
                  <span>{cleanByline}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 pt-1">
                <div className="flex items-center gap-2">
                  <UserAvatar
                    avatar={readingArticle.authorAvatar}
                    name={readingArticle.authorName}
                    size="xs"
                  />
                  <span className="font-bold text-zinc-900 dark:text-white">
                    {readingArticle.authorName}
                  </span>
                  <span dir="ltr" className="font-mono-num">
                    @{readingArticle.authorUsername}
                  </span>
                </div>
                <span>·</span>
                <span className="font-mono-num">
                  {readingArticle.wordCount} {isEn ? 'words' : 'كلمة'}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {Math.max(1, Math.ceil(readingArticle.wordCount / 180))}{' '}
                  {isEn ? 'min read' : 'د قراءة'}
                </span>
                <span>·</span>
                <span>{formatTimestampLocalized(readingArticle.createdAt, lang)}</span>
              </div>
            </div>

            <div className="text-sm sm:text-base text-zinc-800 dark:text-zinc-200 leading-8 whitespace-pre-wrap break-words">
              {readingArticle.content}
            </div>

            {readingArticle.sources && readingArticle.sources.length > 0 && (
              <section className="pt-5 border-t border-zinc-200 dark:border-[#222222] space-y-3">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <h3 className="text-sm font-extrabold text-zinc-950 dark:text-white">
                    {isEn ? 'Sources & References' : 'المصادر والمراجع'}
                  </h3>
                  <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-zinc-200 dark:bg-[#1e1e1e] text-zinc-700 dark:text-zinc-300">
                    {readingArticle.sources.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {readingArticle.sources.map((src, idx) => {
                    if (!isValidArticleSourceUrl(src.url)) return null;
                    const host = getSourceHostname(src.url);
                    return (
                      <a
                        key={`${src.url}-${idx}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] hover:border-emerald-500/70 transition-colors flex items-center justify-between gap-3 min-w-0"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-mono-num text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-950 dark:text-white truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                              {src.title}
                            </p>
                            <p
                              dir="ltr"
                              className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate text-start"
                            >
                              {host}
                            </p>
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-zinc-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
          <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            {isEn ? 'My Articles' : 'مقالاتي'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-zinc-950 dark:text-white mt-0.5">
            {myArticles.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
          <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Total Words Written' : 'إجمالي الكلمات المكتوبة'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-zinc-950 dark:text-white mt-0.5">
            {myTotalWords}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
          <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Points Earned' : 'بوينتس المقالات'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            +{formatU(myTotalPoints)} U
          </p>
        </div>
      </section>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 bg-zinc-100 dark:bg-[#111111] border border-zinc-200 dark:border-[#242424] rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => setSubTab('explore')}
          className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'explore'
              ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
              : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>{isEn ? 'Public Feed' : 'للجميع'}</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('mine')}
          className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'mine'
              ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
              : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
          }`}
        >
          <BookOpenText className="w-4 h-4" />
          <span>{isEn ? 'My Articles' : 'مقالاتي'}</span>
          {myArticles.length > 0 && (
            <span className="font-mono-num px-1.5 py-0.5 rounded-md bg-zinc-200 dark:bg-[#2a2a2a] text-zinc-900 dark:text-white text-[10px]">
              {myArticles.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('write');
            setError(null);
            setSuccess(null);
          }}
          className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'write'
              ? 'bg-emerald-600 text-white'
              : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
          }`}
        >
          <FilePenLine className="w-4 h-4" />
          <span>{isEn ? 'Write Article' : 'كتابة مقال'}</span>
        </button>
      </div>

      {/* Explore Public Feed */}
      {subTab === 'explore' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search articles, topics, or authors...'
                    : 'ابحث في المقالات أو المجالات أو الكتّاب...'
                }
                className="w-full min-h-[42px] ps-10 pe-3.5 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as ArticleCategory | 'all')
              }
              className="min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">{isEn ? 'All Types & Fields' : 'جميع الأنواع والمجالات'}</option>
              {ARTICLE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {isEn ? c.en : c.ar}
                </option>
              ))}
            </select>
          </div>

          {publicArticles.length === 0 ? (
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-8 text-center space-y-2">
              <BookOpenText className="w-8 h-8 mx-auto text-zinc-400" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn ? 'No public articles yet' : 'لا توجد مقالات عامة بعد'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Be the first to share what you learned and earn U points!'
                  : 'كن أول من يشارك ملخصاً مما تعلّمه ويكسب نقاط U!'}
              </p>
              <button
                type="button"
                onClick={() => setSubTab('write')}
                className="mt-2 min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Write First Article' : 'اكتب أول مقال'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {publicArticles.map((article) => {
                const hasCover = isValidArticleCoverImage(article.coverImage);
                const fontCls = getArticleTitleFontClass(article.titleFont);
                const cleanByline = article.byline?.trim();
                return (
                  <div
                    key={article.id}
                    className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    {hasCover && (
                      <div className="relative w-full aspect-[16/9] bg-zinc-200 dark:bg-[#171717] overflow-hidden border-b border-zinc-200 dark:border-[#222222]">
                        <img
                          src={article.coverImage}
                          alt={article.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-3 start-3 px-2.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold backdrop-blur-sm">
                          {getArticleCategoryLabel(article.category, isEn)}
                        </span>
                      </div>
                    )}

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {!hasCover ? (
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getArticleCategoryBadgeClass(
                                article.category
                              )}`}
                            >
                              {getArticleCategoryLabel(article.category, isEn)}
                            </span>
                          ) : (
                            <span />
                          )}
                          <span className="font-mono-num text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            {article.wordCount} {isEn ? 'words' : 'كلمة'} · +
                            {formatU(article.reward)} U
                          </span>
                        </div>

                        <h3
                          className={`text-lg sm:text-xl font-extrabold text-zinc-950 dark:text-white line-clamp-2 ${fontCls}`}
                        >
                          {article.title}
                        </h3>

                        {cleanByline && (
                          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            <PenTool className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
                              {isEn ? 'By' : 'بقلم'}
                            </span>
                            <span className="truncate">{cleanByline}</span>
                          </p>
                        )}

                        <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                          {article.content}
                        </p>

                        {article.sources && article.sources.length > 0 && (
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                            <Link2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="font-mono-num">
                              {article.sources.length}{' '}
                              {isEn
                                ? article.sources.length === 1
                                  ? 'source'
                                  : 'sources'
                                : article.sources.length === 1
                                ? 'مصدر'
                                : 'مصادر'}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-200 dark:border-[#222222]">
                        <div className="flex items-center gap-2 min-w-0">
                          <UserAvatar
                            avatar={article.authorAvatar}
                            name={article.authorName}
                            size="xs"
                          />
                          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 truncate">
                            {article.authorName}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <ShareLinkButton
                            url={buildShareArticleUrl(article.id)}
                            isEn={isEn}
                            iconOnly
                            compact
                            label={isEn ? 'Copy article link' : 'نسخ رابط المقال'}
                            onCopied={onNotify}
                          />
                          <button
                            type="button"
                            onClick={() => setReadingArticleId(article.id)}
                            className="min-h-[36px] px-3 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Read' : 'قراءة'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* My Articles Tab */}
      {subTab === 'mine' && (
        <div className="space-y-3">
          {success && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {success}
            </div>
          )}

          {myArticles.length === 0 ? (
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-8 text-center space-y-2">
              <FilePenLine className="w-8 h-8 mx-auto text-zinc-400" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn ? 'You have not written any articles yet' : 'لم تكتب أي مقال بعد'}
              </p>
              <button
                type="button"
                onClick={() => setSubTab('write')}
                className="mt-2 min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Start Writing' : 'ابدأ الكتابة الآن'}
              </button>
            </div>
          ) : (
            myArticles.map((article) => {
              const hasCover = isValidArticleCoverImage(article.coverImage);
              const fontCls = getArticleTitleFontClass(article.titleFont);
              const cleanByline = article.byline?.trim();
              return (
                <div
                  key={article.id}
                  className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {hasCover && (
                      <div className="w-24 sm:w-28 aspect-[16/9] rounded-xl overflow-hidden bg-zinc-200 dark:bg-[#171717] border border-zinc-200 dark:border-[#2a2a2a] shrink-0">
                        <img
                          src={article.coverImage}
                          alt={article.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-base sm:text-lg font-extrabold text-zinc-950 dark:text-white truncate ${fontCls}`}
                        >
                          {article.title}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            article.visibility === 'public'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-zinc-200 dark:bg-[#222222] text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {article.visibility === 'public' ? (
                            <Globe className="w-3 h-3" />
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                          <span>
                            {article.visibility === 'public'
                              ? isEn
                                ? 'Public'
                                : 'للجميع'
                              : isEn
                              ? 'Private'
                              : 'خاص'}
                          </span>
                        </span>
                      </div>

                      {cleanByline && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          <PenTool className="w-3 h-3 shrink-0" />
                          <span>
                            {isEn ? 'By' : 'بقلم'} {cleanByline}
                          </span>
                        </p>
                      )}

                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {getArticleCategoryLabel(article.category, isEn)} ·{' '}
                        <span className="font-mono-num">
                          {article.wordCount} {isEn ? 'words' : 'كلمة'}
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono-num text-emerald-600 dark:text-emerald-400 font-bold">
                          +{formatU(article.reward)} U
                        </span>{' '}
                        {article.sources && article.sources.length > 0 && (
                          <>
                            ·{' '}
                            <span className="inline-flex items-center gap-1 font-semibold text-zinc-600 dark:text-zinc-300">
                              <Link2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span className="font-mono-num">{article.sources.length}</span>{' '}
                              {isEn
                                ? article.sources.length === 1
                                  ? 'source'
                                  : 'sources'
                                : article.sources.length === 1
                                ? 'مصدر'
                                : 'مصادر'}
                            </span>{' '}
                          </>
                        )}
                        · {formatTimestampLocalized(article.createdAt, lang)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {article.visibility === 'public' && (
                      <ShareLinkButton
                        url={buildShareArticleUrl(article.id)}
                        isEn={isEn}
                        iconOnly
                        compact
                        label={isEn ? 'Copy article link' : 'نسخ رابط المقال'}
                        onCopied={onNotify}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setReadingArticleId(article.id)}
                      className="min-h-[36px] px-3 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Read' : 'قراءة'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === article.id}
                      onClick={() => handleToggle(article)}
                      className="min-h-[36px] px-3 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-emerald-500 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {article.visibility === 'public' ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Private' : 'تحويل لخاص'}</span>
                        </>
                      ) : (
                        <>
                          <Globe className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Publish' : 'نشر للجميع'}</span>
                        </>
                      )}
                    </button>

                    {confirmDeleteId === article.id ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId === article.id}
                          onClick={() => handleDelete(article)}
                          className="min-h-[36px] px-3 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                        >
                          {isEn ? 'Confirm' : 'تأكيد'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] px-3 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                        >
                          {isEn ? 'Cancel' : 'إلغاء'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(article.id)}
                        className="min-h-[36px] px-3 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-red-600 dark:text-red-400 hover:border-red-500 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Delete' : 'حذف'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Write New Article Tab */}
      {subTab === 'write' && (
        <form onSubmit={handlePublish} className="space-y-5">
          <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                {isEn
                  ? 'Write What You Learned or Understood'
                  : 'اكتب ما ذاكرته أو فهمته في أي علم'}
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold font-mono-num">
                <Award className="w-3.5 h-3.5" />
                {isEn
                  ? '0.5 U / word (min 30, max 500 U)'
                  : '0.5 U لكل كلمة (الأقل 30 كلمة، الحد الأقصى 500 U)'}
              </span>
            </div>

            {/* Cover Thumbnail Uploader */}
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                <ImagePlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {isEn
                    ? 'Article Thumbnail / Cover Image (optional)'
                    : 'صورة مصغّرة للمقال (اختياري)'}
                </span>
              </label>

              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverFileChange}
                className="hidden"
              />

              {coverImage ? (
                <div className="relative w-full aspect-[16/9] max-h-[280px] rounded-2xl overflow-hidden border border-zinc-300 dark:border-[#2c2c2c] bg-zinc-200 dark:bg-[#171717]">
                  <img
                    src={coverImage}
                    alt={title || (isEn ? 'Cover preview' : 'معاينة الصورة المصغّرة')}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />
                  <div className="absolute top-3 end-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      className="min-h-[34px] px-3 rounded-lg bg-black/75 hover:bg-black text-white text-xs font-bold backdrop-blur-sm cursor-pointer"
                    >
                      {isEn ? 'Change' : 'تغيير الصورة'}
                    </button>
                    <button
                      type="button"
                      aria-label={isEn ? 'Remove thumbnail' : 'إزالة الصورة'}
                      onClick={() => {
                        setCoverImage(undefined);
                        setCoverError(null);
                      }}
                      className="w-[34px] h-[34px] rounded-lg bg-red-600/90 hover:bg-red-600 text-white inline-flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="absolute bottom-3 inset-x-4 space-y-1 pointer-events-none">
                    <p
                      className={`text-lg sm:text-2xl font-extrabold text-white drop-shadow line-clamp-2 ${getArticleTitleFontClass(
                        titleFont
                      )}`}
                    >
                      {title.trim() ||
                        (isEn
                          ? 'Your eye-catching headline appears here'
                          : 'عنوان مقالك الجاذب سيظهر هنا')}
                    </p>
                    {byline.trim() && (
                      <p className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                        <PenTool className="w-3 h-3" />
                        <span>
                          {isEn ? 'By' : 'بقلم'} {byline.trim()}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isCompressingCover}
                  onClick={() => coverInputRef.current?.click()}
                  className="w-full min-h-[120px] rounded-2xl border-2 border-dashed border-zinc-300 dark:border-[#303030] hover:border-emerald-500 dark:hover:border-emerald-500 bg-white dark:bg-[#141414] px-4 py-6 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer disabled:opacity-60"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white">
                    {isCompressingCover
                      ? isEn
                        ? 'Processing image...'
                        : 'جارٍ تجهيز وضغط الصورة...'
                      : isEn
                      ? 'Click to upload a thumbnail image (16:9)'
                      : 'اضغط لرفع صورة مصغّرة للمقال (JPG / PNG / WebP)'}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Automatically cropped & compressed for fast loading'
                      : 'يتم قصها وضغطها تلقائياً لتظهر بشكل جذاب وسريع التحميل'}
                  </p>
                </button>
              )}

              {coverError && (
                <p className="text-xs font-bold text-red-600 dark:text-red-400">
                  {coverError}
                </p>
              )}
            </div>

            {/* Title & Field */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Eye-Catching Article Title' : 'عنوان المقال الجاذب'}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g. How Newton’s Laws Explain Motion'
                      : 'مثال: ملخص فهمي لقوانين نيوتن للحركة'
                  }
                  className={`w-full min-h-[48px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-base sm:text-lg font-bold text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500 ${getArticleTitleFontClass(
                    titleFont
                  )}`}
                />
              </div>

              <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Article Type / Category' : 'نوع المقال / المجال'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {ARTICLE_CATEGORIES.slice(0, 8).map((c) => {
                    const selected = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCategory(c.id)}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors truncate cursor-pointer ${
                          selected
                            ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                            : 'bg-white dark:bg-[#141414] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white/60'
                        }`}
                      >
                        {isEn ? c.en : c.ar}
                      </button>
                    );
                  })}
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ArticleCategory)}
                  aria-label={isEn ? 'More article categories' : 'كل أنواع المقالات والمجالات'}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-xs font-semibold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                >
                  {ARTICLE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isEn ? c.en : c.ar}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Title Font Selector */}
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                <Type className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{isEn ? 'Headline Font Style' : 'اختر خط العنوان'}</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {ARTICLE_TITLE_FONTS.map((f) => {
                  const selected = titleFont === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTitleFont(f.id)}
                      className={`p-2.5 rounded-xl border text-center transition-colors cursor-pointer space-y-0.5 ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#141414] text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600'
                      }`}
                    >
                      <span className={`block text-sm font-bold ${f.className}`}>
                        {isEn ? f.sampleEn : f.sampleAr}
                      </span>
                      <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                        {isEn ? f.en : f.ar}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Byline ("بقلم") Field */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  <PenTool className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {isEn
                      ? 'Written by / Pen Name (optional)'
                      : 'بقلم / اسم الكاتب (اختياري)'}
                  </span>
                </label>
                {defaultAuthorName && byline.trim() !== defaultAuthorName && (
                  <button
                    type="button"
                    onClick={() =>
                      setByline(defaultAuthorName.slice(0, ARTICLE_MAX_BYLINE_LENGTH))
                    }
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    {isEn
                      ? `Use "${defaultAuthorName}"`
                      : `استخدام اسمي: ${defaultAuthorName}`}
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {isEn ? 'By:' : 'بقلم:'}
                </span>
                <input
                  type="text"
                  maxLength={ARTICLE_MAX_BYLINE_LENGTH}
                  value={byline}
                  onChange={(e) => setByline(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Enter the author name to display on the article...'
                      : 'اكتب اسم الشخص الذي سيظهر أسفل العنوان...'
                  }
                  className="w-full min-h-[44px] ps-14 pe-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm font-semibold text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Privacy Toggle */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Visibility' : 'خصوصية المقال'}
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`min-h-[42px] px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    visibility === 'public'
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-zinc-300 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>{isEn ? 'Public (Everyone can read)' : 'عام (يظهر للجميع)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`min-h-[42px] px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    visibility === 'private'
                      ? 'border-zinc-950 dark:border-white bg-zinc-950 text-white dark:bg-white dark:text-black'
                      : 'border-zinc-300 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                  <span>{isEn ? 'Private (Only me)' : 'خاص (لي فقط)'}</span>
                </button>
              </div>
            </div>

            {/* Editor */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Article Content' : 'محتوى المقال'}
              </label>
              <textarea
                rows={10}
                maxLength={20000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  isEn
                    ? 'Explain what you studied or understood in your own words...'
                    : 'اشرح بأسلوبك ما ذاكرته أو فهمته من الدرس أو الكتاب أو العلم...'
                }
                className="w-full p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white leading-7 focus:outline-none focus:border-emerald-500 resize-y"
              />
            </div>

            {/* Sources & References Editor */}
            <div className="p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  <Link2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {isEn
                      ? 'Sources & References (optional)'
                      : 'المصادر والمراجع (اختياري)'}
                  </span>
                </label>
                <span className="font-mono-num text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                  {sources.length}/{ARTICLE_MAX_SOURCES}
                </span>
              </div>

              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Add credible https:// links such as BBC News, Al Jazeera, Wikipedia, Reuters, Nature, etc.'
                  : 'أضف روابط مصادر موثوقة تبدأ بـ https:// مثل BBC News أو الجزيرة أو ويكيبيديا أو غيرها.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="url"
                  dir="ltr"
                  maxLength={ARTICLE_MAX_SOURCE_URL}
                  value={sourceUrlInput}
                  onChange={(e) => {
                    setSourceUrlInput(e.target.value);
                    if (sourceError) setSourceError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSource();
                    }
                  }}
                  placeholder="https://www.bbc.com/..."
                  className="sm:col-span-6 min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2c2c2c] text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  maxLength={ARTICLE_MAX_SOURCE_TITLE}
                  value={sourceTitleInput}
                  onChange={(e) => setSourceTitleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSource();
                    }
                  }}
                  placeholder={
                    isEn
                      ? 'Label (optional, auto-detected)'
                      : 'اسم المصدر (اختياري — يُكتشف تلقائياً)'
                  }
                  className="sm:col-span-4 min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2c2c2c] text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  disabled={sources.length >= ARTICLE_MAX_SOURCES}
                  onClick={handleAddSource}
                  className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Add' : 'إضافة'}</span>
                </button>
              </div>

              {sourceError && (
                <p className="text-[11px] font-bold text-red-600 dark:text-red-400">
                  {sourceError}
                </p>
              )}

              {sources.length > 0 && (
                <div className="space-y-2 pt-1">
                  {sources.map((src, idx) => (
                    <div
                      key={`${src.url}-${idx}`}
                      className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-mono-num text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                            {src.title}
                          </p>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline truncate max-w-full"
                          >
                            <span className="truncate">{getSourceHostname(src.url)}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={isEn ? 'Remove source' : 'حذف المصدر'}
                        onClick={() => handleRemoveSource(idx)}
                        className="w-7 h-7 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-zinc-500 hover:text-red-600 hover:border-red-400 dark:hover:text-red-400 inline-flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Word Counter & Reward Preview */}
            <div className="p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono-num font-bold text-zinc-950 dark:text-white">
                    {stats.wordCount} {isEn ? 'words' : 'كلمة'}
                  </span>
                  <span className="font-mono-num text-zinc-500 dark:text-zinc-400">
                    ({stats.uniqueWordCount} {isEn ? 'unique' : 'مختلفة'})
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    ~{stats.readingMinutes} {isEn ? 'min read' : 'د قراءة'}
                  </span>
                </div>

                <span
                  className={`font-mono-num font-extrabold ${
                    qualifiesForReward
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {qualifiesForReward
                    ? `+${formatU(stats.reward)} U`
                    : `${stats.wordCount}/${ARTICLE_MIN_WORDS} ${isEn ? 'min' : 'الحد الأدنى'}`}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-[#222222] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    qualifiesForReward ? 'bg-emerald-500' : 'bg-zinc-500'
                  }`}
                  style={{ width: `${wordProgressPct}%` }}
                />
              </div>

              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {qualifiesForReward
                  ? isEn
                    ? 'Ready to publish! Longer articles earn more U (up to 500 U per article).'
                    : 'جاهز للنشر! كلما زادت كلمات مقالك زادت نقاط U (حتى 500 U للمقال).'
                  : isEn
                  ? `Write ${Math.max(0, ARTICLE_MIN_WORDS - stats.wordCount)} more word(s) with at least ${ARTICLE_MIN_UNIQUE_WORDS} distinct words to earn points.`
                  : `تبقّى ${Math.max(0, ARTICLE_MIN_WORDS - stats.wordCount)} كلمة (مع ${ARTICLE_MIN_UNIQUE_WORDS} كلمة مختلفة على الأقل) للحصول على البوينتس.`}
              </p>
            </div>

            {error && (
              <p className="text-xs font-bold text-red-600 dark:text-red-400">{error}</p>
            )}

            <button
              type="submit"
              disabled={isPublishing || isCompressingCover}
              className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {visibility === 'public' ? (
                <Globe className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>
                {isPublishing
                  ? isEn
                    ? 'Publishing...'
                    : 'جارٍ الحفظ...'
                  : visibility === 'public'
                  ? isEn
                    ? 'Publish to Everyone'
                    : 'نشر المقال للجميع'
                  : isEn
                  ? 'Save Privately'
                  : 'حفظ المقال كخاص'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
