export const EGYPTIAN_PROVERBS_WIKI_URL =
  'https://arz.wikipedia.org/wiki/%D9%84%D8%B3%D8%AA%D8%A9_%D8%A7%D9%84%D8%A7%D9%85%D8%AB%D8%A7%D9%84_%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A%D9%87';

export const EGYPTIAN_PROVERBS_BOX_PRICE = 0.25;

const WIKI_API_BASE = 'https://arz.wikipedia.org/w/api.php';
const INDEX_CACHE_KEY = 'unknown_arz_proverbs_index_v1';
const INDEX_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const COLLECTION_STORAGE_PREFIX = 'unknown_proverbs_collection_';

export interface EgyptianProverbEntry {
  id: string;
  title: string;
  proverb: string;
  meaning: string;
  category?: string;
  story?: string;
  wikiUrl: string;
  source: 'wikipedia' | 'fallback';
  discoveredAt?: string;
}

const FALLBACK_PROVERBS: Omit<EgyptianProverbEntry, 'id' | 'source'>[] = [
  {
    title: 'باب النجار مخلع',
    proverb: 'باب النجار مخلع',
    category: 'بيعبر عن الشغلانات',
    meaning:
      'كل صاحب شغلانة مبيهتمش بيها عند نفسه؛ يعني الترزي تلاقي هدومه مقطعة، والنجار باب بيته مخلوع، ودكتور السنان سنانه مسوسة.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A8%D8%A7%D8%A8_%D8%A7%D9%84%D9%86%D8%AC%D8%A7%D8%B1_%D9%85%D8%AE%D9%84%D8%B9',
  },
  {
    title: 'سكتنا له دخل بحماره',
    proverb: 'سكتنا له دخل بحماره',
    category: 'صفة (الضعف)',
    meaning:
      'يعني سكتنا على دخوله وقبوله في بيتنا فراح دخل بحماره كمان. المثل بيتضرب في اللي بيطمع من اللين معاه فيتعدى حدوده.',
    story:
      'بيتقال إن التقاليد زمان إن الفقير لما يعدي على كبار البلد ينزل من على حماره احتراماً ليهم، لكن مرة اتساهلوا مع واحد وخلوه يعدي راكب فراح داخل بيهم في قعدتهم بالحمار.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%B3%D9%83%D8%AA%D9%86%D8%A7_%D9%84%D9%87_%D8%AF%D8%AE%D9%84_%D8%A8%D8%AD%D9%85%D8%A7%D8%B1%D9%87',
  },
  {
    title: 'رزق الهبل ع المجانين',
    proverb: 'رزق الهبل ع المجانين',
    category: 'مثل مصري عن الفلوس',
    meaning:
      'الهبل جمع أهبل، والمقصود إن المحتالين أو المستغلين بياخدوا فلوس الناس السُذّج اللي بيصدقوا أي كلام بسرعة ويدوهم فلوسهم.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%B1%D8%B2%D9%82_%D8%A7%D9%84%D9%87%D8%A8%D9%84_%D8%B9_%D8%A7%D9%84%D9%85%D8%AC%D8%A7%D9%86%D9%8A%D9%86',
  },
  {
    title: 'الابريق المليان ما يلقلقش',
    proverb: 'الإبريق المليان ما يلقلقش',
    category: 'التواضع والحكمة',
    meaning:
      'الإبريق المليان على آخره لما تهزه ما يطلعش صوت، عكس الفاضي أو النص نص. بيتضرب في الشخص العاقل المثقف اللي ما بيتكلمش كتير ولا يتباهى.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D9%84%D8%A7%D8%A8%D8%B1%D9%8A%D9%82_%D8%A7%D9%84%D9%85%D9%84%D9%8A%D8%A7%D9%86_%D9%85%D8%A7_%D9%8A%D9%84%D9%82%D9%84%D9%82%D8%B4',
  },
  {
    title: 'الباب اللى يجيلك منه الريح',
    proverb: 'الباب اللي يجيلك منه الريح سده واستريح',
    category: 'تجنب المشاكل',
    meaning:
      'أي علاقة أو طريق أو باب بيجيبلك وجع دماغ ومشاكل، اقفله وابعد عنه عشان تعيش مرتاح البال.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D9%84%D8%A8%D8%A7%D8%A8_%D8%A7%D9%84%D9%84%D9%89_%D9%8A%D8%AC%D9%8A%D9%84%D9%83_%D9%85%D9%86%D9%87_%D8%A7%D9%84%D8%B1%D9%8A%D8%AD',
  },
  {
    title: 'اللى بيته ازاز ما يحدفش الناس بطوب',
    proverb: 'اللي بيته قزاز ما يحدفش الناس بطوب',
    category: 'عيوب الناس',
    meaning:
      'اللي عنده عيوب أو نقط ضعف واضحة ما ينفعش ينتقد غيره ويهاجمهم، لأنهم بسهولة يقدروا يردوا له نفس النقد ويكشفوا عيوبه.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D9%84%D9%84%D9%89_%D8%A8%D9%8A%D8%AA%D9%87_%D8%A7%D8%B2%D8%A7%D8%B2_%D9%85%D8%A7_%D9%8A%D8%AD%D8%AF%D9%81%D8%B4_%D8%A7%D9%84%D9%86%D8%A7%D8%B3_%D8%A8%D8%B7%D9%88%D8%A8',
  },
  {
    title: 'اكل العيش مر',
    proverb: 'أكل العيش مر',
    category: 'الشغل والتعب',
    meaning:
      'معناه إن كسب الرزق والشغل بيحتاج تعب وصبر وتحمل مشقة ومواقف صعبة عشان الواحد يجيب لقمته بالحلال.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D9%83%D9%84_%D8%A7%D9%84%D8%B9%D9%8A%D8%B4_%D9%85%D8%B1',
  },
  {
    title: 'ابرد من مية طوبه',
    proverb: 'أبرد من مية طوبة',
    category: 'البرود وعدم الإحساس',
    meaning:
      'طوبة هو أبرد شهور السنة القبطية، والمية فيه بتكون متلجة جداً. المثل بيتقال على الشخص بارد الأعصاب اللي ما بيتأثرش بأي حاجة.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D8%A8%D8%B1%D8%AF_%D9%85%D9%86_%D9%85%D9%8A%D8%A9_%D8%B7%D9%88%D8%A8%D9%87',
  },
  {
    title: 'ابن الديب ما يترباش',
    proverb: 'ابن الديب ما يترباش',
    category: 'الطبع والأصل',
    meaning:
      'يعني اللي طبعه وحش أو غدار في الأصل صعب يتغير مهما حاولت تربيه وتعامله كويس، زي الديب اللي بيرجع لطبعه.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D8%A8%D9%86_%D8%A7%D9%84%D8%AF%D9%8A%D8%A8_%D9%85%D8%A7_%D9%8A%D8%AA%D8%B1%D8%A8%D8%A7%D8%B4',
  },
  {
    title: 'ادى السما و ادى الارض',
    proverb: 'أدي السما وأدي الأرض',
    category: 'التحدي والعند',
    meaning:
      'بيتقال لما تحاول تقنع حد بحاجة واضحة أو يطلب حاجة مستحيلة، أو كنوع من التحدي: قدّامك كل الدنيا اعمل اللي تقدر عليه.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D8%AF%D9%89_%D8%A7%D9%84%D8%B3%D9%85%D8%A7_%D9%88_%D8%A7%D8%AF%D9%89_%D8%A7%D9%84%D8%A7%D8%B1%D8%B6',
  },
  {
    title: 'الابره اللى فيها خيطين ماتخيطش',
    proverb: 'الإبرة اللي فيها خيطين ما تخيطش',
    category: 'التركيز في الشغل',
    meaning:
      'اللي يشتت نفسه في حاجتين أو يدخل شريكين متعارضين في شغل واحد ما بينجحش؛ كل حاجة محتاجة تركيز ونظام.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D9%84%D8%A7%D8%A8%D8%B1%D9%87_%D8%A7%D9%84%D9%84%D9%89_%D9%81%D9%8A%D9%87%D8%A7_%D8%AE%D9%8A%D8%B7%D9%8A%D9%86_%D9%85%D8%A7%D8%AA%D8%AE%D9%8A%D8%B7%D8%B4',
  },
  {
    title: 'ان كان لك عند الكلب حاجه',
    proverb: 'إن كان لك عند الكلب حاجة قوله يا سيدي',
    category: 'المداراة لقضاء المصلحة',
    meaning:
      'لما تكون مضطر تخلص مصلحة مهمة عند شخص متعب أو متعالي، سايسه باللطف لحد ما تاخد حقك أو تخلص شغلك.',
    wikiUrl:
      'https://arz.wikipedia.org/wiki/%D8%A7%D9%86_%D9%83%D8%A7%D9%86_%D9%84%D9%83_%D8%B9%D9%86%D8%AF_%D8%A7%D9%84%D9%83%D9%84%D8%A8_%D8%AD%D8%A7%D8%AC%D9%87',
  },
];

let memoryTitleIndex: string[] | null = null;

function normalizeArabicForSearch(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

function buildWikiUrl(title: string): string {
  return `https://arz.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
}

export function cleanWikitext(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, ' ')
    .replace(/<ref[^>]*\/>/gi, ' ')
    .replace(/\[\[(?:تصنيف|ملف|File|Image|Category):[^\]]+\]\]/gi, ' ')
    .replace(/\{\{[^{}]*\}\}/g, ' ')
    .replace(/\{\{[^{}]*\}\}/g, ' ')
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<\/?[^>]+>/g, ' ')
    .replace(/^\s*[*#:;]+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractWikiSection(wikitext: string, headingRegex: RegExp): string | undefined {
  const normalized = wikitext.replace(/(={2,4})\s*([^=\n]+?)\s*\1/g, '\n$1 $2 $1\n');
  const lines = normalized.split('\n');
  let capturing = false;
  const collected: string[] = [];

  for (const line of lines) {
    const headingMatch = line.trim().match(/^(={2,4})\s*(.*?)\s*\1$/);
    if (headingMatch) {
      if (capturing) break;
      if (headingRegex.test(headingMatch[2].trim())) {
        capturing = true;
      }
      continue;
    }

    if (capturing) {
      collected.push(line);
    }
  }

  if (!capturing) return undefined;
  const cleaned = cleanWikitext(collected.join(' '));
  return cleaned || undefined;
}

export function parseProverbFromWikitext(
  title: string,
  wikitext: string
): EgyptianProverbEntry | null {
  if (!wikitext || !wikitext.trim()) return null;

  const meaning = extractWikiSection(
    wikitext,
    /^(معن[ىا]\s*المثل|معناه|المعنى|الشرح)$/
  );
  if (!meaning || meaning.length < 8) {
    return null;
  }

  const proverbText =
    extractWikiSection(wikitext, /^(المثل|نص\s*المثل)$/) || title;
  const category = extractWikiSection(wikitext, /^(نوع\s*المثل|التصنيف)$/);
  const story = extractWikiSection(wikitext, /^(قص[ةه]\s*المثل|اصل\s*المثل|أصل\s*المثل)$/);

  return {
    id: `wiki-${title}`,
    title,
    proverb: proverbText,
    meaning,
    category,
    story,
    wikiUrl: buildWikiUrl(title),
    source: 'wikipedia',
  };
}

function extractLinksFromListWikitext(wikitext: string): string[] {
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const line of wikitext.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('*')) continue;
    const match = trimmed.match(/^\*\s*\[\[([^\]|#]+)/);
    if (!match) continue;
    const title = match[1].trim();
    if (
      !title ||
      title.startsWith('تصنيف:') ||
      title.startsWith('ملف:') ||
      title.startsWith('ويكيبيديا:') ||
      title.startsWith('File:') ||
      title.startsWith('Image:') ||
      title.startsWith('Category:')
    ) {
      continue;
    }
    if (!seen.has(title)) {
      seen.add(title);
      titles.push(title);
    }
  }
  return titles;
}

function readCachedIndex(): string[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(INDEX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: number; titles?: string[] };
    if (
      parsed &&
      typeof parsed.savedAt === 'number' &&
      Date.now() - parsed.savedAt < INDEX_CACHE_TTL_MS &&
      Array.isArray(parsed.titles) &&
      parsed.titles.length > 0
    ) {
      return parsed.titles;
    }
  } catch {
    return null;
  }
  return null;
}

function writeCachedIndex(titles: string[]) {
  if (typeof window === 'undefined' || titles.length === 0) return;
  try {
    window.localStorage.setItem(
      INDEX_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), titles })
    );
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchEgyptianProverbTitles(): Promise<string[]> {
  if (memoryTitleIndex && memoryTitleIndex.length > 0) {
    return memoryTitleIndex;
  }

  const cached = readCachedIndex();
  if (cached) {
    memoryTitleIndex = cached;
    return cached;
  }

  const params = new URLSearchParams({
    action: 'parse',
    page: 'لستة_الامثال_المصريه',
    prop: 'wikitext',
    format: 'json',
    origin: '*',
  });

  const res = await fetch(`${WIKI_API_BASE}?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Wikipedia list fetch failed (${res.status})`);
  }
  const data = (await res.json()) as {
    parse?: { wikitext?: { '*': string } };
  };
  const wikitext = data.parse?.wikitext?.['*'];
  if (!wikitext) {
    throw new Error('Wikipedia list returned empty wikitext');
  }

  const titles = extractLinksFromListWikitext(wikitext);
  if (titles.length === 0) {
    throw new Error('No linked proverb titles found');
  }

  memoryTitleIndex = titles;
  writeCachedIndex(titles);
  return titles;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function fetchProverbsBatch(titles: string[]): Promise<EgyptianProverbEntry[]> {
  if (titles.length === 0) return [];
  const params = new URLSearchParams({
    action: 'query',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main',
    redirects: '1',
    titles: titles.join('|'),
    format: 'json',
    origin: '*',
  });

  const res = await fetch(`${WIKI_API_BASE}?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Wikipedia query failed (${res.status})`);
  }
  const json = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          missing?: string;
          revisions?: Array<{
            slots?: { main?: { '*'?: string } };
            '*'?: string;
          }>;
        }
      >;
    };
  };

  const pages = Object.values(json.query?.pages ?? {});
  const results: EgyptianProverbEntry[] = [];
  for (const page of pages) {
    if (!page.title || typeof page.missing === 'string') continue;
    const wikitext =
      page.revisions?.[0]?.slots?.main?.['*'] ?? page.revisions?.[0]?.['*'] ?? '';
    const parsed = parseProverbFromWikitext(page.title, wikitext);
    if (parsed) {
      results.push(parsed);
    }
  }
  return results;
}

function pickFallbackProverb(options?: {
  query?: string;
  excludeTitles?: string[];
}): EgyptianProverbEntry {
  const excluded = new Set(
    (options?.excludeTitles ?? []).map((t) => normalizeArabicForSearch(t))
  );
  const queryNorm = options?.query ? normalizeArabicForSearch(options.query) : '';

  let pool = FALLBACK_PROVERBS;
  if (queryNorm) {
    const queryMatches = pool.filter(
      (item) =>
        normalizeArabicForSearch(item.proverb).includes(queryNorm) ||
        normalizeArabicForSearch(item.meaning).includes(queryNorm)
    );
    if (queryMatches.length > 0) {
      pool = queryMatches;
    }
  }

  const unseen = pool.filter((item) => !excluded.has(normalizeArabicForSearch(item.title)));
  const finalPool = unseen.length > 0 ? unseen : pool;
  const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
  return {
    id: `fallback-${chosen.title}`,
    ...chosen,
    source: 'fallback',
    discoveredAt: new Date().toISOString(),
  };
}

export async function fetchRandomEgyptianProverb(options?: {
  query?: string;
  excludeTitles?: string[];
}): Promise<EgyptianProverbEntry> {
  const queryNorm = options?.query ? normalizeArabicForSearch(options.query) : '';
  const excluded = new Set(
    (options?.excludeTitles ?? []).map((t) => normalizeArabicForSearch(t))
  );

  try {
    const allTitles = await fetchEgyptianProverbTitles();
    let candidatePool = allTitles;

    if (queryNorm) {
      const matched = allTitles.filter((title) =>
        normalizeArabicForSearch(title).includes(queryNorm)
      );
      if (matched.length > 0) {
        candidatePool = matched;
      } else {
        // Check fallback entries if keyword matches meaning or proverb not in linked titles
        const fallbackHit = FALLBACK_PROVERBS.find(
          (item) =>
            normalizeArabicForSearch(item.proverb).includes(queryNorm) ||
            normalizeArabicForSearch(item.meaning).includes(queryNorm)
        );
        if (fallbackHit) {
          return {
            id: `fallback-${fallbackHit.title}`,
            ...fallbackHit,
            source: 'fallback',
            discoveredAt: new Date().toISOString(),
          };
        }
      }
    }

    const unseen = candidatePool.filter(
      (t) => !excluded.has(normalizeArabicForSearch(t))
    );
    const orderedPool = shuffleArray(unseen.length > 0 ? unseen : candidatePool);

    // Fetch up to 8 candidates in one batched Wikipedia API request to stay rate-limit safe
    const firstBatch = orderedPool.slice(0, 8);
    const parsedFirst = await fetchProverbsBatch(firstBatch);
    if (parsedFirst.length > 0) {
      const picked = parsedFirst[Math.floor(Math.random() * parsedFirst.length)];
      return { ...picked, discoveredAt: new Date().toISOString() };
    }

    // One fallback batch if the first 8 were missing/non-proverb pages
    const secondBatch = orderedPool.slice(8, 16);
    if (secondBatch.length > 0) {
      const parsedSecond = await fetchProverbsBatch(secondBatch);
      if (parsedSecond.length > 0) {
        const picked = parsedSecond[Math.floor(Math.random() * parsedSecond.length)];
        return { ...picked, discoveredAt: new Date().toISOString() };
      }
    }
  } catch (err) {
    console.warn('Falling back to offline Egyptian proverb cache:', err);
  }

  return pickFallbackProverb(options);
}

export function loadSavedProverbs(userId: string): EgyptianProverbEntry[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(`${COLLECTION_STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EgyptianProverbEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveDiscoveredProverb(
  userId: string,
  entry: EgyptianProverbEntry
): EgyptianProverbEntry[] {
  const existing = loadSavedProverbs(userId);
  const filtered = existing.filter((p) => p.title !== entry.title);
  const next = [entry, ...filtered].slice(0, 50);
  if (typeof window !== 'undefined' && userId) {
    try {
      window.localStorage.setItem(
        `${COLLECTION_STORAGE_PREFIX}${userId}`,
        JSON.stringify(next)
      );
    } catch {
      // ignore storage errors
    }
  }
  return next;
}
