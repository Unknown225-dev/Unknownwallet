import { roundU } from './storage';
import { QuizQuestion, QuizQuestionType, QuizRecord, QuizUserAnswer } from './types';

export const QUIZ_SHARE_PREFIX = 'UWQ:';

export function getQuestionType(q: QuizQuestion): QuizQuestionType {
  if (q.type === 'essay' || q.type === 'fill_blank' || q.type === 'mcq') {
    return q.type;
  }
  return 'mcq';
}

export function getMcqCorrectIndices(q: QuizQuestion): number[] {
  if (q.allowMultiple && Array.isArray(q.correctIndices) && q.correctIndices.length > 0) {
    return Array.from(
      new Set(
        q.correctIndices.filter(
          (idx) => Number.isInteger(idx) && idx >= 0 && idx < q.options.length
        )
      )
    ).sort((a, b) => a - b);
  }
  if (Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < q.options.length) {
    return [q.correctIndex];
  }
  return [0];
}

export function normalizeQuizText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    // Strip Arabic diacritics (tashkeel) and tatweel
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Normalize Arabic letters
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    // Replace common punctuation with spaces
    .replace(/[.,،؛:!؟?"'()[\]{}\-_/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface QuestionGradeResult {
  isCorrect: boolean;
  ratio: number; // 0..1
  note?: 'open_essay' | 'partial_keywords' | 'missing_answer';
}

export function isQuizAnswerProvided(q: QuizQuestion, answer?: QuizUserAnswer): boolean {
  if (!answer) return false;
  const type = getQuestionType(q);
  if (type === 'mcq') {
    return Array.isArray(answer.selectedIndices) && answer.selectedIndices.length > 0;
  }
  return typeof answer.text === 'string' && answer.text.trim().length > 0;
}

export function gradeQuizQuestion(
  q: QuizQuestion,
  answer?: QuizUserAnswer
): QuestionGradeResult {
  if (!answer) {
    return { isCorrect: false, ratio: 0, note: 'missing_answer' };
  }

  const type = getQuestionType(q);

  if (type === 'mcq') {
    const expected = getMcqCorrectIndices(q);
    const chosen = Array.from(new Set(answer.selectedIndices ?? [])).sort((a, b) => a - b);
    const match =
      chosen.length === expected.length && chosen.every((val, i) => val === expected[i]);
    return { isCorrect: match, ratio: match ? 1 : 0 };
  }

  const normalizedUser = normalizeQuizText(answer.text ?? '');
  if (!normalizedUser) {
    return { isCorrect: false, ratio: 0, note: 'missing_answer' };
  }

  if (type === 'fill_blank') {
    const acceptedRaw = [
      q.expectedAnswer ?? '',
      ...(Array.isArray(q.acceptedKeywords) ? q.acceptedKeywords : []),
    ]
      .map((s) => normalizeQuizText(s))
      .filter(Boolean);

    if (acceptedRaw.length === 0) {
      return { isCorrect: true, ratio: 1, note: 'open_essay' };
    }
    const matched = acceptedRaw.includes(normalizedUser);
    return { isCorrect: matched, ratio: matched ? 1 : 0 };
  }

  // Essay grading
  const keywords = (Array.isArray(q.acceptedKeywords) ? q.acceptedKeywords : [])
    .map((k) => normalizeQuizText(k))
    .filter(Boolean);

  if (keywords.length > 0) {
    let hitCount = 0;
    for (const kw of keywords) {
      if (normalizedUser.includes(kw)) {
        hitCount += 1;
      }
    }
    if (hitCount === keywords.length) {
      return { isCorrect: true, ratio: 1 };
    }
    if (hitCount > 0) {
      return {
        isCorrect: false,
        ratio: Math.round((hitCount / keywords.length) * 100) / 100,
        note: 'partial_keywords',
      };
    }
    return { isCorrect: false, ratio: 0 };
  }

  const modelNorm = normalizeQuizText(q.expectedAnswer ?? '');
  if (modelNorm) {
    if (normalizedUser === modelNorm || normalizedUser.includes(modelNorm)) {
      return { isCorrect: true, ratio: 1 };
    }
    const modelWords = Array.from(
      new Set(modelNorm.split(' ').filter((w) => w.length >= 2))
    );
    if (modelWords.length === 0) {
      return { isCorrect: false, ratio: 0 };
    }
    const userWordSet = new Set(normalizedUser.split(' '));
    let overlap = 0;
    for (const w of modelWords) {
      if (userWordSet.has(w) || normalizedUser.includes(w)) {
        overlap += 1;
      }
    }
    const coverage = overlap / modelWords.length;
    if (coverage >= 0.6) {
      return { isCorrect: true, ratio: 1 };
    }
    if (coverage >= 0.3) {
      return {
        isCorrect: false,
        ratio: Math.round(coverage * 100) / 100,
        note: 'partial_keywords',
      };
    }
    return { isCorrect: false, ratio: 0 };
  }

  // Open essay without reference answer/keywords: credit when substantive answer written
  const passed = normalizedUser.length >= 10;
  return { isCorrect: passed, ratio: passed ? 1 : 0, note: 'open_essay' };
}

export function gradeAllQuizQuestions(
  questions: QuizQuestion[],
  answers: QuizUserAnswer[]
): {
  results: QuestionGradeResult[];
  correctCount: number;
  weightedScore: number;
} {
  const results = questions.map((q, idx) => gradeQuizQuestion(q, answers[idx]));
  const correctCount = results.filter((r) => r.isCorrect).length;
  const weightedScore = results.reduce((sum, r) => sum + r.ratio, 0);
  return { results, correctCount, weightedScore };
}

export function calculateQuizEarnedPoints(
  totalQuestions: number,
  weightedScore: number,
  maxReward: number
): number {
  if (totalQuestions <= 0 || weightedScore <= 0) return 0;
  const clampedRatio = Math.min(1, Math.max(0, weightedScore / totalQuestions));
  if (clampedRatio >= 0.999) return roundU(maxReward);
  return roundU(clampedRatio * maxReward);
}

// --- Share Code & Link Helpers (UTF-8 safe Base64URL) ---

function utf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

interface CompactSharedQuizPayload {
  v: 1;
  t: string; // title
  d: string; // description
  f: string; // creator name
  u: string; // creator username
  r: number; // reward reference
  q: QuizQuestion[];
}

export function encodeQuizShareCode(quiz: QuizRecord): string {
  const payload: CompactSharedQuizPayload = {
    v: 1,
    t: quiz.title.slice(0, 100),
    d: quiz.description.slice(0, 300),
    f: quiz.fromName.slice(0, 100),
    u: quiz.fromUsername.slice(0, 64),
    r: roundU(quiz.reward),
    q: quiz.questions.slice(0, 10).map((q, idx) => {
      const type = getQuestionType(q);
      const base: QuizQuestion = {
        id: q.id || `q-${idx + 1}`,
        type,
        prompt: q.prompt.trim().slice(0, 240),
        options:
          type === 'mcq'
            ? q.options.slice(0, 4).map((o) => o.trim().slice(0, 140))
            : [],
        correctIndex: type === 'mcq' ? q.correctIndex : 0,
      };
      if (type === 'mcq' && q.allowMultiple) {
        base.allowMultiple = true;
        base.correctIndices = getMcqCorrectIndices(q);
      }
      if (type !== 'mcq') {
        if (q.expectedAnswer?.trim()) {
          base.expectedAnswer = q.expectedAnswer.trim().slice(0, 300);
        }
        if (Array.isArray(q.acceptedKeywords) && q.acceptedKeywords.length > 0) {
          base.acceptedKeywords = q.acceptedKeywords
            .map((k) => k.trim().slice(0, 60))
            .filter(Boolean)
            .slice(0, 12);
        }
      }
      return base;
    }),
  };
  return `${QUIZ_SHARE_PREFIX}${utf8ToBase64Url(JSON.stringify(payload))}`;
}

export function decodeQuizShareCode(raw: string): QuizRecord | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith(QUIZ_SHARE_PREFIX)) return null;
  const encoded = trimmed.slice(QUIZ_SHARE_PREFIX.length).trim();
  if (!encoded || encoded.length > 24000) return null;

  try {
    const parsed = JSON.parse(base64UrlToUtf8(encoded)) as Partial<CompactSharedQuizPayload>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.q)) return null;
    const title = String(parsed.t ?? '').trim().slice(0, 100);
    if (!title) return null;

    const questions: QuizQuestion[] = parsed.q
      .slice(0, 10)
      .map((item, idx) => {
        const obj = (item && typeof item === 'object' ? item : {}) as Partial<QuizQuestion>;
        const type: QuizQuestionType =
          obj.type === 'essay' || obj.type === 'fill_blank' ? obj.type : 'mcq';
        const prompt = String(obj.prompt ?? '').trim().slice(0, 240);
        if (!prompt) return null;
        if (type === 'mcq') {
          const options = Array.isArray(obj.options)
            ? obj.options
                .map((o) => String(o ?? '').trim().slice(0, 140))
                .filter(Boolean)
                .slice(0, 4)
            : [];
          if (options.length < 2) return null;
          const safeIndex =
            typeof obj.correctIndex === 'number' &&
            Number.isInteger(obj.correctIndex) &&
            obj.correctIndex >= 0 &&
            obj.correctIndex < options.length
              ? obj.correctIndex
              : 0;
          const allowMultiple = Boolean(obj.allowMultiple);
          const correctIndices = allowMultiple
            ? Array.from(
                new Set(
                  (Array.isArray(obj.correctIndices) ? obj.correctIndices : [safeIndex]).filter(
                    (i) => typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < options.length
                  )
                )
              ).sort((a, b) => a - b)
            : undefined;
          return {
            id: String(obj.id || `q-${idx + 1}`).slice(0, 48),
            type: 'mcq',
            prompt,
            options,
            correctIndex: allowMultiple && correctIndices?.length ? correctIndices[0] : safeIndex,
            ...(allowMultiple ? { allowMultiple: true, correctIndices } : {}),
          } as QuizQuestion;
        }
        return {
          id: String(obj.id || `q-${idx + 1}`).slice(0, 48),
          type,
          prompt,
          options: [],
          correctIndex: 0,
          ...(typeof obj.expectedAnswer === 'string' && obj.expectedAnswer.trim()
            ? { expectedAnswer: obj.expectedAnswer.trim().slice(0, 300) }
            : {}),
          ...(Array.isArray(obj.acceptedKeywords) && obj.acceptedKeywords.length > 0
            ? {
                acceptedKeywords: obj.acceptedKeywords
                  .map((k) => String(k ?? '').trim().slice(0, 60))
                  .filter(Boolean)
                  .slice(0, 12),
              }
            : {}),
        } as QuizQuestion;
      })
      .filter((q): q is QuizQuestion => Boolean(q));

    if (questions.length === 0) return null;

    const nowIso = new Date().toISOString();
    const reward =
      typeof parsed.r === 'number' && Number.isFinite(parsed.r)
        ? Math.max(1, Math.min(100000, roundU(parsed.r)))
        : 50;

    return {
      id: `shared-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      fromUid: 'shared-external',
      fromName: String(parsed.f ?? 'Member').trim().slice(0, 100) || 'Member',
      fromUsername: String(parsed.u ?? 'member').trim().slice(0, 64) || 'member',
      toUid: 'shared',
      toUsername: 'shared',
      toName: 'Shared',
      participantUids: [],
      title,
      description: String(parsed.d ?? '').trim().slice(0, 300),
      questions,
      totalQuestions: questions.length,
      reward,
      status: 'pending',
      completedByUids: [],
      shareEnabled: true,
      isSharedPractice: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch {
    return null;
  }
}

export function buildQuizShareUrl(quizId: string): string {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('quiz', quizId);
    return url.toString();
  } catch {
    return '';
  }
}

export function getIncomingQuizParamFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get('quiz');
    if (!val) return null;
    const cleaned = val.trim();
    if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(cleaned)) return null;
    return cleaned;
  } catch {
    return null;
  }
}

export function clearIncomingQuizParamFromUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('quiz')) return;
    url.searchParams.delete('quiz');
    const next = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState({}, '', next);
  } catch {
    // Ignore history restrictions gracefully
  }
}
