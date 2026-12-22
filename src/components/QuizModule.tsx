import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  FileText,
  Globe,
  Link2,
  ListChecks,
  PenLine,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  buildQuizShareUrl,
  decodeQuizShareCode,
  encodeQuizShareCode,
  getMcqCorrectIndices,
  getQuestionType,
  gradeAllQuizQuestions,
  isQuizAnswerProvided,
  QuestionGradeResult,
} from '../quizUtils';
import { formatU, roundU } from '../storage';
import {
  AppLanguage,
  MemberProfile,
  QuizQuestion,
  QuizQuestionType,
  QuizRecord,
  QuizUserAnswer,
} from '../types';
import { UserAvatar } from './UserAvatar';

export interface CreateQuizInput {
  recipientUid: string; // memberUid OR 'all'
  recipientUsername: string; // username OR 'all'
  recipientName: string;
  title: string;
  description: string;
  reward: number;
  shareEnabled?: boolean;
  questions: QuizQuestion[];
}

export interface QuizSubmitOutcome {
  error?: string;
  score: number;
  totalQuestions: number;
  earnedPoints: number;
  results?: QuestionGradeResult[];
}

interface QuizModuleProps {
  currentMemberUid: string;
  currentUsername: string;
  userBalance: number;
  isAdmin: boolean;
  canBroadcast: boolean;
  allMembers: MemberProfile[];
  quizzes: QuizRecord[];
  lang: AppLanguage;
  externalQuizToOpen?: QuizRecord | null;
  onClearExternalQuiz?: () => void;
  onCreateQuiz: (input: CreateQuizInput) => Promise<string | null> | string | null;
  onSubmitQuiz: (
    quiz: QuizRecord,
    answers: QuizUserAnswer[]
  ) => Promise<QuizSubmitOutcome> | QuizSubmitOutcome;
  onDeleteQuiz: (quiz: QuizRecord) => Promise<string | null> | string | null;
  onToggleShareQuiz?: (
    quiz: QuizRecord,
    shareEnabled: boolean
  ) => Promise<string | null> | string | null;
  onLookupQuizById?: (quizId: string) => Promise<QuizRecord | null>;
}

interface DraftQuestion {
  id: string;
  type: QuizQuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  correctIndices: number[];
  allowMultiple: boolean;
  expectedAnswer: string;
  acceptedKeywordsText: string;
}

function makeEmptyQuestion(
  index: number,
  type: QuizQuestionType = 'mcq'
): DraftQuestion {
  return {
    id: `q-${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    type,
    prompt: '',
    options: ['', ''],
    correctIndex: 0,
    correctIndices: [0],
    allowMultiple: false,
    expectedAnswer: '',
    acceptedKeywordsText: '',
  };
}

function parseKeywords(raw: string): string[] {
  return raw
    .split(/[,،\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function draftFromQuizQuestion(q: QuizQuestion, idx: number): DraftQuestion {
  const qType = getQuestionType(q);
  const mcqs = qType === 'mcq' ? getMcqCorrectIndices(q) : [0];
  return {
    id: `q-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    type: qType,
    prompt: q.prompt,
    options: qType === 'mcq' && q.options.length >= 2 ? [...q.options] : ['', ''],
    correctIndex: mcqs[0] ?? 0,
    correctIndices: mcqs,
    allowMultiple: Boolean(q.allowMultiple),
    expectedAnswer: q.expectedAnswer ?? '',
    acceptedKeywordsText: (q.acceptedKeywords ?? []).join(', '),
  };
}

function getQuestionTypeLabel(q: QuizQuestion, isEn: boolean): string {
  const t = getQuestionType(q);
  if (t === 'essay') return isEn ? 'Essay' : 'مقالي';
  if (t === 'fill_blank') return isEn ? 'Fill in the blank' : 'أكمل';
  return q.allowMultiple
    ? isEn
      ? 'Multi-Select'
      : 'اختيارات متعددة'
    : isEn
    ? 'Multiple Choice'
    : 'اختيارات';
}

function summarizeQuizTypes(quiz: QuizRecord, isEn: boolean): string {
  const types = new Set(quiz.questions.map((q) => getQuestionType(q)));
  const labels: string[] = [];
  if (types.has('mcq')) labels.push(isEn ? 'MCQ' : 'اختيارات');
  if (types.has('fill_blank')) labels.push(isEn ? 'Fill' : 'أكمل');
  if (types.has('essay')) labels.push(isEn ? 'Essay' : 'مقالي');
  return labels.join(' · ');
}

export function QuizModule({
  currentMemberUid,
  currentUsername,
  userBalance,
  isAdmin,
  canBroadcast,
  allMembers,
  quizzes,
  lang,
  externalQuizToOpen,
  onClearExternalQuiz,
  onCreateQuiz,
  onSubmitQuiz,
  onDeleteQuiz,
  onToggleShareQuiz,
  onLookupQuizById,
}: QuizModuleProps) {
  const isEn = lang === 'en';
  const [subTab, setSubTab] = useState<'incoming' | 'create' | 'history'>('incoming');

  // Runner state
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [customActiveQuiz, setCustomActiveQuiz] = useState<QuizRecord | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<QuizUserAnswer[]>([]);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [finishedReview, setFinishedReview] = useState<{
    quiz: QuizRecord;
    answers: QuizUserAnswer[];
    score: number;
    earnedPoints: number;
    results: QuestionGradeResult[];
  } | null>(null);

  // Import / Open shared quiz state
  const [showImportBox, setShowImportBox] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Share modal state
  const [shareModalQuiz, setShareModalQuiz] = useState<QuizRecord | null>(null);
  const [copiedKey, setCopiedKey] = useState<'link' | 'code' | 'full' | null>(null);
  const [shareToggleBusy, setShareToggleBusy] = useState(false);

  // Builder state
  const [recipientMode, setRecipientMode] = useState<'member' | 'all'>(
    canBroadcast ? 'all' : 'member'
  );
  const [selectedRecipientUid, setSelectedRecipientUid] = useState<string>('');
  const [manualUsername, setManualUsername] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rewardStr, setRewardStr] = useState('50');
  const [shareEnabledDraft, setShareEnabledDraft] = useState(true);
  const [draftQuestions, setDraftQuestions] = useState<DraftQuestion[]>([
    makeEmptyQuestion(1, 'mcq'),
  ]);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Delete inline confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const otherMembers = useMemo(() => {
    const cleanSelf = currentUsername.trim().toLowerCase();
    return allMembers.filter(
      (m) => m.uid !== currentMemberUid && m.username.toLowerCase() !== cleanSelf
    );
  }, [allMembers, currentMemberUid, currentUsername]);

  const incomingQuizzes = useMemo(() => {
    return quizzes.filter((q) => {
      if (q.fromUid === currentMemberUid) return false;
      const alreadyDone = q.completedByUids.includes(currentMemberUid);
      if (q.toUid === 'all') return !alreadyDone;
      return q.toUid === currentMemberUid && q.status === 'pending' && !alreadyDone;
    });
  }, [quizzes, currentMemberUid]);

  const sentQuizzes = useMemo(() => {
    return quizzes.filter((q) => q.fromUid === currentMemberUid);
  }, [quizzes, currentMemberUid]);

  const solvedQuizzes = useMemo(() => {
    return quizzes.filter((q) => {
      if (q.fromUid === currentMemberUid) return false;
      return (
        q.completedByUids.includes(currentMemberUid) ||
        (q.toUid === currentMemberUid && q.status === 'completed')
      );
    });
  }, [quizzes, currentMemberUid]);

  const totalEarnedFromQuizzes = useMemo(() => {
    return roundU(
      solvedQuizzes.reduce(
        (sum, q) => sum + (q.toUid === 'all' ? 0 : q.earnedPoints ?? 0),
        0
      )
    );
  }, [solvedQuizzes]);

  const startQuiz = (quiz: QuizRecord, isCustom = false) => {
    setFinishedReview(null);
    setSubmitError(null);
    if (isCustom) {
      setCustomActiveQuiz(quiz);
      setActiveQuizId(null);
    } else {
      setActiveQuizId(quiz.id);
      setCustomActiveQuiz(null);
    }
    setCurrentStep(0);
    setAnswers(
      quiz.questions.map((q) =>
        getQuestionType(q) === 'mcq' ? { selectedIndices: [] } : { text: '' }
      )
    );
  };

  useEffect(() => {
    if (!externalQuizToOpen) return;
    const isDirectIncoming = incomingQuizzes.some((q) => q.id === externalQuizToOpen.id);
    if (isDirectIncoming) {
      startQuiz(externalQuizToOpen, false);
    } else {
      const canEarn =
        externalQuizToOpen.toUid === 'all' &&
        externalQuizToOpen.fromUid !== currentMemberUid &&
        !externalQuizToOpen.completedByUids.includes(currentMemberUid);
      startQuiz(
        canEarn
          ? externalQuizToOpen
          : { ...externalQuizToOpen, isSharedPractice: true },
        true
      );
    }
    onClearExternalQuiz?.();
  }, [externalQuizToOpen]);

  const activeQuiz =
    customActiveQuiz ??
    (activeQuizId ? incomingQuizzes.find((q) => q.id === activeQuizId) ?? null : null);

  const exitRunner = () => {
    setActiveQuizId(null);
    setCustomActiveQuiz(null);
    setFinishedReview(null);
    setSubmitError(null);
    setAnswers([]);
    setCurrentStep(0);
  };

  const handleToggleMcqOption = (
    questionIndex: number,
    optionIndex: number,
    allowMultiple: boolean
  ) => {
    setAnswers((prev) => {
      const next = [...prev];
      const existing = next[questionIndex]?.selectedIndices ?? [];
      if (allowMultiple) {
        const updated = existing.includes(optionIndex)
          ? existing.filter((i) => i !== optionIndex)
          : [...existing, optionIndex].sort((a, b) => a - b);
        next[questionIndex] = { selectedIndices: updated };
      } else {
        next[questionIndex] = { selectedIndices: [optionIndex] };
      }
      return next;
    });
    setSubmitError(null);
  };

  const handleTextAnswerChange = (questionIndex: number, text: string) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[questionIndex] = { text };
      return next;
    });
    setSubmitError(null);
  };

  const handleFinishQuiz = async () => {
    if (!activeQuiz) return;
    const missingIdx = activeQuiz.questions.findIndex(
      (q, idx) => !isQuizAnswerProvided(q, answers[idx])
    );
    if (missingIdx >= 0) {
      setCurrentStep(missingIdx);
      setSubmitError(
        isEn
          ? `Please answer question #${missingIdx + 1} before submitting.`
          : `يرجى الإجابة على السؤال رقم ${missingIdx + 1} قبل التسليم.`
      );
      return;
    }

    setIsSubmittingQuiz(true);
    setSubmitError(null);
    try {
      const localGrade = gradeAllQuizQuestions(activeQuiz.questions, answers);

      if (activeQuiz.isSharedPractice) {
        setFinishedReview({
          quiz: activeQuiz,
          answers: [...answers],
          score: localGrade.correctCount,
          earnedPoints: 0,
          results: localGrade.results,
        });
        setActiveQuizId(null);
        setCustomActiveQuiz(null);
        return;
      }

      const res = await onSubmitQuiz(activeQuiz, answers);
      if (res.error) {
        setSubmitError(res.error);
      } else {
        setFinishedReview({
          quiz: activeQuiz,
          answers: [...answers],
          score: res.score,
          earnedPoints: res.earnedPoints,
          results: res.results ?? localGrade.results,
        });
        setActiveQuizId(null);
        setCustomActiveQuiz(null);
      }
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  // Import shared quiz by code or link/ID
  const handleImportSharedQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportError(null);
    const raw = importInput.trim();
    if (!raw) {
      setImportError(
        isEn ? 'Paste a quiz share code or link.' : 'الصق كود الكويز أو رابطه.'
      );
      return;
    }

    if (raw.startsWith('UWQ:')) {
      const decoded = decodeQuizShareCode(raw);
      if (!decoded) {
        setImportError(
          isEn
            ? 'Invalid or corrupted quiz code.'
            : 'كود الكويز غير صالح أو غير مكتمل.'
        );
        return;
      }
      setImportInput('');
      setShowImportBox(false);
      startQuiz(decoded, true);
      return;
    }

    // Try extracting quiz ID from URL or raw ID
    let candidateId = raw;
    try {
      if (raw.includes('://') || raw.includes('quiz=')) {
        const parsed = new URL(
          raw.startsWith('http') ? raw : `https://example.com/${raw.replace(/^\//, '')}`
        );
        const qParam = parsed.searchParams.get('quiz');
        if (qParam) candidateId = qParam.trim();
      }
    } catch {
      // keep raw
    }

    if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(candidateId)) {
      setImportError(
        isEn
          ? 'Could not recognize that quiz code or link.'
          : 'تعذر التعرف على كود أو رابط الكويز.'
      );
      return;
    }

    setIsImporting(true);
    try {
      const localMatch = quizzes.find((q) => q.id === candidateId) ?? null;
      const found =
        localMatch ?? (onLookupQuizById ? await onLookupQuizById(candidateId) : null);

      if (!found) {
        setImportError(
          isEn
            ? 'Quiz not found or sharing is disabled for this quiz.'
            : 'لم يُعثر على الكويز أو أن مشاركته غير مفعّلة.'
        );
        return;
      }

      setImportInput('');
      setShowImportBox(false);
      const isDirectIncoming =
        found.fromUid !== currentMemberUid &&
        !found.completedByUids.includes(currentMemberUid) &&
        (found.toUid === 'all' ||
          (found.toUid === currentMemberUid && found.status === 'pending'));

      startQuiz(
        isDirectIncoming ? found : { ...found, isSharedPractice: true },
        !isDirectIncoming
      );
    } finally {
      setIsImporting(false);
    }
  };

  // Duplicate / Clone a shared quiz into the creator tab to send with own U reward
  const cloneQuizToBuilder = (quiz: QuizRecord) => {
    exitRunner();
    setTitle(quiz.title);
    setDescription(quiz.description);
    setRewardStr(String(Math.max(1, quiz.reward || 50)));
    setDraftQuestions(
      quiz.questions.slice(0, 10).map((q, idx) => draftFromQuizQuestion(q, idx))
    );
    setSubTab('create');
    setCreateError(null);
    setCreateSuccess(null);
  };

  // Share helpers
  const copyText = async (text: string, key: 'link' | 'code' | 'full') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2000);
  };

  const handleNativeShare = async (quiz: QuizRecord) => {
    const shareUrl = buildQuizShareUrl(quiz.id);
    const shareCode = encodeQuizShareCode(quiz);
    const typeSummary = summarizeQuizTypes(quiz, isEn);
    const shareText = isEn
      ? `Try my uwallet Quiz "${quiz.title}" (${quiz.totalQuestions} questions · ${typeSummary})!\n${shareUrl ? `Link: ${shareUrl}\n` : ''}Code: ${shareCode}`
      : `جرّب كويز uwallet «${quiz.title}» (${quiz.totalQuestions} أسئلة · ${typeSummary})!\n${shareUrl ? `الرابط: ${shareUrl}\n` : ''}الكود: ${shareCode}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: quiz.title,
          text: shareText,
          ...(shareUrl ? { url: shareUrl } : {}),
        });
        return;
      } catch {
        // User canceled or share unsupported — fall through to copy
      }
    }
    await copyText(shareText, 'full');
  };

  const handleToggleShareFlag = async (quiz: QuizRecord) => {
    if (!onToggleShareQuiz) return;
    setShareToggleBusy(true);
    try {
      const nextState = !(quiz.shareEnabled ?? quiz.toUid === 'all');
      const err = await onToggleShareQuiz(quiz, nextState);
      if (!err) {
        setShareModalQuiz((prev) =>
          prev && prev.id === quiz.id ? { ...prev, shareEnabled: nextState } : prev
        );
      }
    } finally {
      setShareToggleBusy(false);
    }
  };

  // Builder helpers
  const changeQuestionType = (idx: number, nextType: QuizQuestionType) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx || q.type === nextType) return q;
        return {
          ...q,
          type: nextType,
          options:
            nextType === 'mcq' && q.options.length < 2 ? ['', ''] : q.options,
          correctIndex: 0,
          correctIndices: [0],
          allowMultiple: false,
        };
      })
    );
  };

  const updateQuestionPrompt = (idx: number, value: string) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, prompt: value } : q))
    );
  };

  const insertBlankMarker = (idx: number) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx) return q;
        const suffix = q.prompt.endsWith(' ') || !q.prompt ? '_____ ' : ' _____ ';
        return { ...q, prompt: `${q.prompt}${suffix}`.slice(0, 240) };
      })
    );
  };

  const toggleAllowMultiple = (idx: number) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx) return q;
        const nextMulti = !q.allowMultiple;
        return {
          ...q,
          allowMultiple: nextMulti,
          correctIndices: nextMulti ? [q.correctIndex] : [q.correctIndex],
        };
      })
    );
  };

  const updateOptionText = (qIdx: number, optIdx: number, value: string) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx
          ? {
              ...q,
              options: q.options.map((opt, j) => (j === optIdx ? value : opt)),
            }
          : q
      )
    );
  };

  const setCorrectOption = (qIdx: number, optIdx: number) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        if (q.allowMultiple) {
          const exists = q.correctIndices.includes(optIdx);
          if (exists && q.correctIndices.length <= 1) return q;
          const next = exists
            ? q.correctIndices.filter((c) => c !== optIdx)
            : [...q.correctIndices, optIdx].sort((a, b) => a - b);
          return { ...q, correctIndices: next, correctIndex: next[0] ?? 0 };
        }
        return { ...q, correctIndex: optIdx, correctIndices: [optIdx] };
      })
    );
  };

  const addOption = (qIdx: number) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length >= 4) return q;
        return { ...q, options: [...q.options, ''] };
      })
    );
  };

  const removeOption = (qIdx: number, optIdx: number) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length <= 2) return q;
        const nextOptions = q.options.filter((_, j) => j !== optIdx);
        let nextCorrect = q.correctIndex;
        if (optIdx === q.correctIndex) nextCorrect = 0;
        else if (optIdx < q.correctIndex) nextCorrect -= 1;
        const nextMulti = q.correctIndices
          .filter((c) => c !== optIdx)
          .map((c) => (c > optIdx ? c - 1 : c));
        return {
          ...q,
          options: nextOptions,
          correctIndex: nextCorrect,
          correctIndices: nextMulti.length > 0 ? nextMulti : [0],
        };
      })
    );
  };

  const addQuestion = (type: QuizQuestionType = 'mcq') => {
    if (draftQuestions.length >= 10) return;
    setDraftQuestions((prev) => [...prev, makeEmptyQuestion(prev.length + 1, type)]);
  };

  const removeQuestion = (qIdx: number) => {
    if (draftQuestions.length <= 1) return;
    setDraftQuestions((prev) => prev.filter((_, i) => i !== qIdx));
  };

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateSuccess(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setCreateError(isEn ? 'Enter a quiz title.' : 'اكتب عنوان الكويز.');
      return;
    }

    const parsedReward = roundU(Number(rewardStr));
    if (!Number.isFinite(parsedReward) || parsedReward < 1 || parsedReward > 100000) {
      setCreateError(
        isEn
          ? 'Reward must be between 1 and 100,000 U.'
          : 'يجب أن تكون المكافأة بين 1 و 100,000 U.'
      );
      return;
    }

    let recipientUid = '';
    let recipientUsername = '';
    let recipientName = '';

    if (canBroadcast && recipientMode === 'all') {
      recipientUid = 'all';
      recipientUsername = 'all';
      recipientName = isEn ? 'All Users' : 'جميع المستخدمين';
    } else {
      const cleanManual = manualUsername.trim().replace(/^@/, '').toLowerCase();
      const target = selectedRecipientUid
        ? otherMembers.find((m) => m.uid === selectedRecipientUid)
        : cleanManual
        ? otherMembers.find((m) => m.username.toLowerCase() === cleanManual)
        : undefined;

      if (!target) {
        setCreateError(
          isEn
            ? 'Please choose a valid recipient from the list or type their exact @username.'
            : 'اختر مستخدماً من القائمة أو اكتب اسم المستخدم @username بدقة.'
        );
        return;
      }
      recipientUid = target.uid;
      recipientUsername = target.username;
      recipientName = target.name;
    }

    if (!isAdmin && recipientUid !== 'all' && userBalance < parsedReward) {
      setCreateError(
        isEn
          ? `Insufficient balance. You need ${formatU(parsedReward)} U to fund this quiz.`
          : `رصيدك غير كافٍ. تحتاج ${formatU(parsedReward)} U لتمويل هذا الكويز.`
      );
      return;
    }

    const cleanedQuestions: QuizQuestion[] = [];
    for (let i = 0; i < draftQuestions.length; i++) {
      const dq = draftQuestions[i];
      const prompt = dq.prompt.trim();
      if (!prompt) {
        setCreateError(
          isEn
            ? `Question #${i + 1} is missing its text.`
            : `السؤال رقم ${i + 1} فارغ.`
        );
        return;
      }

      if (dq.type === 'mcq') {
        const opts = dq.options.map((o) => o.trim());
        if (opts.length < 2 || opts.some((o) => !o)) {
          setCreateError(
            isEn
              ? `Fill in all options for question #${i + 1}.`
              : `املأ جميع الاختيارات في السؤال رقم ${i + 1}.`
          );
          return;
        }
        const safeCorrectIndices = dq.allowMultiple
          ? Array.from(
              new Set(dq.correctIndices.filter((c) => c >= 0 && c < opts.length))
            ).sort((a, b) => a - b)
          : undefined;
        cleanedQuestions.push({
          id: dq.id,
          type: 'mcq',
          prompt: prompt.slice(0, 240),
          options: opts.map((o) => o.slice(0, 140)),
          correctIndex:
            dq.allowMultiple && safeCorrectIndices?.length
              ? safeCorrectIndices[0]
              : dq.correctIndex >= 0 && dq.correctIndex < opts.length
              ? dq.correctIndex
              : 0,
          ...(dq.allowMultiple && safeCorrectIndices?.length
            ? { allowMultiple: true, correctIndices: safeCorrectIndices }
            : {}),
        });
      } else if (dq.type === 'fill_blank') {
        const expected = dq.expectedAnswer.trim();
        if (!expected) {
          setCreateError(
            isEn
              ? `Enter the correct answer for fill-in-the-blank question #${i + 1}.`
              : `اكتب الإجابة الصحيحة لسؤال أكمل رقم ${i + 1}.`
          );
          return;
        }
        const keywords = parseKeywords(dq.acceptedKeywordsText);
        cleanedQuestions.push({
          id: dq.id,
          type: 'fill_blank',
          prompt: prompt.slice(0, 240),
          options: [],
          correctIndex: 0,
          expectedAnswer: expected.slice(0, 300),
          ...(keywords.length > 0 ? { acceptedKeywords: keywords } : {}),
        });
      } else {
        const expected = dq.expectedAnswer.trim();
        const keywords = parseKeywords(dq.acceptedKeywordsText);
        cleanedQuestions.push({
          id: dq.id,
          type: 'essay',
          prompt: prompt.slice(0, 240),
          options: [],
          correctIndex: 0,
          ...(expected ? { expectedAnswer: expected.slice(0, 300) } : {}),
          ...(keywords.length > 0 ? { acceptedKeywords: keywords } : {}),
        });
      }
    }

    setIsCreating(true);
    try {
      const err = await onCreateQuiz({
        recipientUid,
        recipientUsername,
        recipientName,
        title: cleanTitle.slice(0, 100),
        description: description.trim().slice(0, 300),
        reward: parsedReward,
        shareEnabled: shareEnabledDraft || recipientUid === 'all',
        questions: cleanedQuestions,
      });
      if (err) {
        setCreateError(err);
      } else {
        setCreateSuccess(
          isEn
            ? `Quiz sent to ${recipientUid === 'all' ? 'all users' : `@${recipientUsername}`}!`
            : `تم إرسال الكويز إلى ${recipientUid === 'all' ? 'جميع المستخدمين' : `@${recipientUsername}`} بنجاح!`
        );
        setTitle('');
        setDescription('');
        setRewardStr('50');
        setDraftQuestions([makeEmptyQuestion(1, 'mcq')]);
        setSelectedRecipientUid('');
        setManualUsername('');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmDelete = async (quiz: QuizRecord) => {
    setIsDeletingId(quiz.id);
    try {
      await onDeleteQuiz(quiz);
      setConfirmDeleteId(null);
    } finally {
      setIsDeletingId(null);
    }
  };

  // Share Modal Overlay
  const shareModal = shareModalQuiz ? (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setShareModalQuiz(null)}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2a2a2a] rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white flex items-center gap-2">
              <Share2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span className="truncate">
                {isEn ? 'Share Quiz' : 'مشاركة الكويز'}
              </span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {shareModalQuiz.title} · {shareModalQuiz.totalQuestions}{' '}
              {isEn ? 'questions' : 'أسئلة'} · {summarizeQuizTypes(shareModalQuiz, isEn)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShareModalQuiz(null)}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
            aria-label={isEn ? 'Close' : 'إغلاق'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toggle cloud link sharing for owner/sender */}
        {onToggleShareQuiz &&
          (shareModalQuiz.fromUid === currentMemberUid || isAdmin || canBroadcast) &&
          !shareModalQuiz.isSharedPractice && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-[#171717] border border-zinc-200 dark:border-[#262626]">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-zinc-900 dark:text-white">
                  {isEn ? 'Allow opening via link' : 'السماح بالفتح عبر الرابط'}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'Anyone signed in with the link can view and solve it.'
                    : 'أي شخص يملك الرابط يمكنه فتح الكويز وحله.'}
                </p>
              </div>
              <button
                type="button"
                disabled={shareToggleBusy}
                onClick={() => handleToggleShareFlag(shareModalQuiz)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  shareModalQuiz.shareEnabled ?? shareModalQuiz.toUid === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-200 dark:bg-[#2a2a2a] text-zinc-700 dark:text-zinc-300'
                }`}
              >
                {shareModalQuiz.shareEnabled ?? shareModalQuiz.toUid === 'all'
                  ? isEn
                    ? 'Enabled'
                    : 'مفعّل'
                  : isEn
                  ? 'Disabled'
                  : 'معطّل'}
              </button>
            </div>
          )}

        {/* Direct Link */}
        {!shareModalQuiz.isSharedPractice && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              <span>{isEn ? 'Quiz Link' : 'رابط الكويز'}</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={buildQuizShareUrl(shareModalQuiz.id)}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#171717] border border-zinc-200 dark:border-[#2a2a2a] text-xs font-mono-num text-zinc-700 dark:text-zinc-200"
              />
              <button
                type="button"
                onClick={() =>
                  copyText(buildQuizShareUrl(shareModalQuiz.id), 'link')
                }
                className="min-h-[42px] px-3.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copiedKey === 'link' ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>
                  {copiedKey === 'link'
                    ? isEn
                      ? 'Copied'
                      : 'تم النسخ'
                    : isEn
                    ? 'Copy'
                    : 'نسخ'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Portable Share Code */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
            <Copy className="w-3.5 h-3.5" />
            <span>
              {isEn
                ? 'Portable Quiz Code (works on any device/account)'
                : 'كود الكويز (يعمل على أي جهاز أو حساب)'}
            </span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              dir="ltr"
              value={encodeQuizShareCode(shareModalQuiz)}
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#171717] border border-zinc-200 dark:border-[#2a2a2a] text-xs font-mono-num text-zinc-700 dark:text-zinc-200"
            />
            <button
              type="button"
              onClick={() => copyText(encodeQuizShareCode(shareModalQuiz), 'code')}
              className="min-h-[42px] px-3.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedKey === 'code' ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>
                {copiedKey === 'code'
                  ? isEn
                    ? 'Copied'
                    : 'تم النسخ'
                  : isEn
                  ? 'Copy'
                  : 'نسخ'}
              </span>
            </button>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {isEn
              ? 'Anyone can paste this code in Quizzes → "Have a Quiz Code?" to solve it immediately.'
              : 'يمكن لأي شخص لصق هذا الكود في قسم الكويزات ← «لديك كود كويز؟» وحلّه فوراً.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNativeShare(shareModalQuiz)}
          className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>
            {copiedKey === 'full'
              ? isEn
                ? 'Share message copied!'
                : 'تم نسخ رسالة المشاركة!'
              : isEn
              ? 'Share via Apps / Copy All'
              : 'مشاركة عبر التطبيقات / نسخ الكل'}
          </span>
        </button>
      </div>
    </div>
  ) : null;

  // Interactive Quiz Runner View
  if (activeQuiz) {
    const q = activeQuiz.questions[currentStep];
    const qType = getQuestionType(q);
    const total = activeQuiz.questions.length;
    const answeredCount = activeQuiz.questions.filter((item, idx) =>
      isQuizAnswerProvided(item, answers[idx])
    ).length;
    const progressPct = Math.round(((currentStep + 1) / total) * 100);
    const curAnswer = answers[currentStep] ?? {};
    const selectedIndices = curAnswer.selectedIndices ?? [];

    return (
      <div className="space-y-5">
        {shareModal}
        <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={exitRunner}
              className="min-h-[40px] px-3 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:border-zinc-950 dark:hover:border-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isEn ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              <span>{isEn ? 'Back to Quizzes' : 'العودة للكويزات'}</span>
            </button>
            <div className="flex items-center gap-2">
              {activeQuiz.isSharedPractice ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300 text-xs font-bold">
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Shared Practice' : 'نسخة مشتركة للتجربة'}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold font-mono-num">
                  <Award className="w-4 h-4" />
                  <span>
                    {isEn ? 'Up to' : 'حتى'} +{formatU(activeQuiz.reward)} U
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShareModalQuiz(activeQuiz)}
                className="min-h-[36px] px-3 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:border-zinc-950 dark:hover:border-white inline-flex items-center gap-1.5 cursor-pointer"
                aria-label={isEn ? 'Share quiz' : 'مشاركة الكويز'}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{isEn ? 'Share' : 'مشاركة'}</span>
              </button>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                {activeQuiz.title}
              </h3>
              {activeQuiz.isAdminQuiz && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950 text-white dark:bg-white dark:text-black text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  {isEn ? 'Admin' : 'أدمن'}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {isEn ? 'From' : 'من'} {activeQuiz.fromName} (@{activeQuiz.fromUsername}) ·{' '}
              {isEn
                ? `Question ${currentStep + 1} of ${total}`
                : `السؤال ${currentStep + 1} من ${total}`}
            </p>
          </div>

          <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-[#1f1f1f] overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-[#1b1b1b] text-zinc-700 dark:text-zinc-300 text-[11px] font-bold">
              {qType === 'mcq' && <ListChecks className="w-3.5 h-3.5" />}
              {qType === 'fill_blank' && <PenLine className="w-3.5 h-3.5" />}
              {qType === 'essay' && <FileText className="w-3.5 h-3.5" />}
              <span>{getQuestionTypeLabel(q, isEn)}</span>
            </span>
            {qType === 'mcq' && q.allowMultiple && (
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                {isEn ? 'Select all correct answers' : 'اختر جميع الإجابات الصحيحة'}
              </span>
            )}
          </div>

          <h4 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white leading-relaxed">
            {q.prompt}
          </h4>

          {qType === 'mcq' && (
            <div className="space-y-2.5">
              {q.options.map((opt, optIdx) => {
                const isSelected = selectedIndices.includes(optIdx);
                return (
                  <button
                    key={`${q.id}-opt-${optIdx}`}
                    type="button"
                    onClick={() =>
                      handleToggleMcqOption(
                        currentStep,
                        optIdx,
                        Boolean(q.allowMultiple)
                      )
                    }
                    className={`w-full min-h-[50px] px-4 py-3 rounded-xl border text-start text-sm font-medium transition-colors flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-500/10 text-zinc-950 dark:text-white'
                        : 'border-zinc-200 dark:border-[#262626] bg-zinc-50 dark:bg-[#161616] text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-500'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 ${
                        q.allowMultiple ? 'rounded-md' : 'rounded-full'
                      } border-2 flex items-center justify-center shrink-0 text-[11px] font-bold ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-zinc-400 dark:border-zinc-600 text-zinc-500'
                      }`}
                    >
                      {isSelected ? <Check className="w-3.5 h-3.5" /> : optIdx + 1}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>
          )}

          {qType === 'fill_blank' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Write the missing word or phrase:'
                  : 'اكتب الكلمة أو العبارة المناسبة لإكمال الفراغ:'}
              </label>
              <input
                type="text"
                maxLength={200}
                value={curAnswer.text ?? ''}
                onChange={(e) => handleTextAnswerChange(currentStep, e.target.value)}
                placeholder={isEn ? 'Your answer...' : 'اكتب إجابتك هنا...'}
                className="w-full min-h-[48px] px-4 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2e2e2e] text-sm font-medium text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          )}

          {qType === 'essay' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Write your detailed answer:'
                  : 'اكتب إجابتك المقالية بوضوح:'}
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                value={curAnswer.text ?? ''}
                onChange={(e) => handleTextAnswerChange(currentStep, e.target.value)}
                placeholder={
                  isEn
                    ? 'Explain your answer here...'
                    : 'اشرح إجابتك هنا بالتفصيل...'
                }
                className="w-full p-4 rounded-xl bg-zinc-50 dark:bg-[#161616] border border-zinc-300 dark:border-[#2e2e2e] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500 resize-y"
              />
              <p className="text-[11px] font-mono-num text-zinc-500 dark:text-zinc-400 text-end">
                {(curAnswer.text ?? '').length} / 1000
              </p>
            </div>
          )}

          {submitError && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              {submitError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-200 dark:border-[#222222]">
            <button
              type="button"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
              className="min-h-[44px] px-4 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              {isEn ? 'Previous' : 'السابق'}
            </button>

            <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
              {answeredCount} / {total} {isEn ? 'answered' : 'تمت الإجابة'}
            </span>

            {currentStep < total - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((s) => Math.min(total - 1, s + 1))}
                className="min-h-[44px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 cursor-pointer"
              >
                {isEn ? 'Next' : 'التالي'}
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmittingQuiz}
                onClick={handleFinishQuiz}
                className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {isSubmittingQuiz
                  ? isEn
                    ? 'Submitting...'
                    : 'جارٍ التسليم...'
                  : isEn
                  ? 'Submit Answers'
                  : 'تسليم الإجابات'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Post-Submission Result & Review Card
  if (finishedReview) {
    const { quiz, answers: userAnswers, score, earnedPoints, results } = finishedReview;
    const total = quiz.questions.length;
    const pct = Math.round((score / Math.max(total, 1)) * 100);
    return (
      <div className="space-y-5">
        {shareModal}
        <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-6 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Award className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-zinc-950 dark:text-white">
            {quiz.isSharedPractice
              ? isEn
                ? 'Practice Completed!'
                : 'تم إنهاء التجربة!'
              : isEn
              ? 'Quiz Completed!'
              : 'تم إنهاء الكويز!'}
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            {quiz.title} ·{' '}
            <span className="font-mono-num font-bold">
              {score} / {total} ({pct}%)
            </span>
          </p>
          {quiz.isSharedPractice ? (
            <p className="text-xs text-sky-600 dark:text-sky-400 font-semibold">
              {isEn
                ? 'Shared practice quiz — no U balance awarded.'
                : 'نسخة مشتركة للتجربة — بدون إضافة نقاط U.'}
            </p>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white font-mono-num text-sm font-bold">
              <span>+{formatU(earnedPoints)} U</span>
            </div>
          )}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={exitRunner}
              className="min-h-[44px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 cursor-pointer"
            >
              {isEn ? 'Back to Quizzes' : 'العودة إلى الكويزات'}
            </button>
            <button
              type="button"
              onClick={() => setShareModalQuiz(quiz)}
              className="min-h-[44px] px-4 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>{isEn ? 'Share' : 'مشاركة'}</span>
            </button>
            <button
              type="button"
              onClick={() => cloneQuizToBuilder(quiz)}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{isEn ? 'Send to a Friend' : 'إرساله لصديق'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
            {isEn ? 'Answer Review' : 'مراجعة الإجابات'}
          </h4>
          {quiz.questions.map((q, idx) => {
            const qType = getQuestionType(q);
            const ans = userAnswers[idx] ?? {};
            const grade = results[idx] ?? { isCorrect: false, ratio: 0 };
            const isPartial = !grade.isCorrect && grade.ratio > 0;
            const correctMcqIndices = qType === 'mcq' ? getMcqCorrectIndices(q) : [];

            return (
              <div
                key={q.id}
                className="bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#242424] rounded-xl p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
                      {getQuestionTypeLabel(q, isEn)}
                    </span>
                    <p className="text-sm font-bold text-zinc-950 dark:text-white">
                      {idx + 1}. {q.prompt}
                    </p>
                  </div>
                  {grade.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : isPartial ? (
                    <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                  )}
                </div>

                {qType === 'mcq' ? (
                  <>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">
                      {isEn ? 'Your answer:' : 'إجابتك:'}{' '}
                      <span
                        className={`font-semibold ${
                          grade.isCorrect
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {(ans.selectedIndices ?? [])
                          .map((i) => q.options[i])
                          .filter(Boolean)
                          .join('، ') || '—'}
                      </span>
                    </p>
                    {!grade.isCorrect && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                        {isEn ? 'Correct answer:' : 'الإجابة الصحيحة:'}{' '}
                        {correctMcqIndices.map((i) => q.options[i]).join('، ')}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap">
                      {isEn ? 'Your answer:' : 'إجابتك:'}{' '}
                      <span
                        className={`font-semibold ${
                          grade.isCorrect
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isPartial
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {ans.text || '—'}
                      </span>
                    </p>
                    {q.expectedAnswer && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold whitespace-pre-wrap">
                        {qType === 'essay'
                          ? isEn
                            ? 'Model answer:'
                            : 'الإجابة النموذجية:'
                          : isEn
                          ? 'Accepted answer:'
                          : 'الإجابة الصحيحة:'}{' '}
                        {q.expectedAnswer}
                      </p>
                    )}
                    {q.acceptedKeywords && q.acceptedKeywords.length > 0 && (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {qType === 'essay'
                          ? isEn
                            ? 'Key points:'
                            : 'كلمات مفتاحية:'
                          : isEn
                          ? 'Also accepted:'
                          : 'إجابات بديلة مقبولة:'}{' '}
                        {q.acceptedKeywords.join('، ')}
                      </p>
                    )}
                    {isPartial && (
                      <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                        {isEn
                          ? `Partial credit: ${Math.round(grade.ratio * 100)}%`
                          : `درجة جزئية: ${Math.round(grade.ratio * 100)}%`}
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {shareModal}

      {/* Header Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
          <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Waiting to Solve' : 'بانتظار الحل'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-zinc-950 dark:text-white mt-0.5">
            {incomingQuizzes.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
          <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Quizzes Solved' : 'كويزات تم حلها'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-zinc-950 dark:text-white mt-0.5">
            {solvedQuizzes.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
          <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Sent by You' : 'كويزات أرسلتها'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-zinc-950 dark:text-white mt-0.5">
            {sentQuizzes.length}
          </p>
        </div>
      </section>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2 bg-zinc-100 dark:bg-[#111111] border border-zinc-200 dark:border-[#242424] rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => setSubTab('incoming')}
          className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'incoming'
              ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
              : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>{isEn ? 'Incoming' : 'كويزات وصلتك'}</span>
          {incomingQuizzes.length > 0 && (
            <span className="font-mono-num px-1.5 py-0.5 rounded-md bg-emerald-500 text-white text-[10px]">
              {incomingQuizzes.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('create');
            setCreateError(null);
            setCreateSuccess(null);
          }}
          className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'create'
              ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
              : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>{isEn ? 'Create & Send' : 'إنشاء وإرسال كويز'}</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('history')}
          className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            subTab === 'history'
              ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
              : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>{isEn ? 'Sent & History' : 'المرسلة والمكتملة'}</span>
        </button>
      </div>

      {/* Incoming Tab */}
      {subTab === 'incoming' && (
        <div className="space-y-3">
          {/* Open Shared Quiz by Code / Link */}
          <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-white">
                <Download className="w-4 h-4 text-emerald-500" />
                <span>
                  {isEn
                    ? 'Have a shared quiz code or link?'
                    : 'لديك كود أو رابط كويز مشارَك؟'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowImportBox((v) => !v);
                  setImportError(null);
                }}
                className="min-h-[34px] px-3 rounded-lg bg-zinc-200 dark:bg-[#1e1e1e] text-xs font-bold text-zinc-900 dark:text-white cursor-pointer"
              >
                {showImportBox
                  ? isEn
                    ? 'Hide'
                    : 'إخفاء'
                  : isEn
                  ? 'Open Code'
                  : 'فتح كود'}
              </button>
            </div>

            {showImportBox && (
              <form onSubmit={handleImportSharedQuiz} className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={importInput}
                    onChange={(e) => {
                      setImportInput(e.target.value);
                      setImportError(null);
                    }}
                    placeholder={
                      isEn ? 'Paste UWQ:... code or quiz link' : 'الصق كود UWQ:... أو رابط الكويز'
                    }
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-xs font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={isImporting}
                    className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {isImporting
                      ? isEn
                        ? 'Opening...'
                        : 'جارٍ الفتح...'
                      : isEn
                      ? 'Open Quiz'
                      : 'فتح الكويز'}
                  </button>
                </div>
                {importError && (
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                    {importError}
                  </p>
                )}
              </form>
            )}
          </div>

          {incomingQuizzes.length === 0 ? (
            <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-8 text-center space-y-2">
              <ClipboardCheck className="w-8 h-8 mx-auto text-zinc-400" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {isEn ? 'No pending quizzes right now' : 'لا توجد كويزات جديدة حالياً'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'When an admin or user sends you a quiz, it will appear here.'
                  : 'عندما يرسل لك الأدمن أو أي مستخدم كويز ستجده هنا جاهزاً للحل.'}
              </p>
            </div>
          ) : (
            incomingQuizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                      {quiz.title}
                    </h3>
                    {quiz.isAdminQuiz && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950 text-white dark:bg-white dark:text-black text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3" />
                        {isEn ? 'Admin' : 'أدمن'}
                      </span>
                    )}
                    {quiz.toUid === 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                        <Globe className="w-3 h-3" />
                        {isEn ? 'Everyone' : 'للجميع'}
                      </span>
                    )}
                  </div>
                  {quiz.description && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">
                      {quiz.description}
                    </p>
                  )}
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isEn ? 'From' : 'من'} {quiz.fromName} (@{quiz.fromUsername}) ·{' '}
                    <span className="font-mono-num">
                      {quiz.totalQuestions} {isEn ? 'questions' : 'أسئلة'}
                    </span>{' '}
                    · {summarizeQuizTypes(quiz, isEn)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    +{formatU(quiz.reward)} U
                  </span>
                  <button
                    type="button"
                    onClick={() => setShareModalQuiz(quiz)}
                    className="min-h-[44px] px-3 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-200 hover:border-zinc-950 dark:hover:border-white cursor-pointer"
                    aria-label={isEn ? 'Share quiz' : 'مشاركة الكويز'}
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startQuiz(quiz)}
                    className="min-h-[44px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? 'Start Quiz' : 'ابدأ الحل الآن'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create & Send Tab */}
      {subTab === 'create' && (
        <form onSubmit={handleSubmitCreate} className="space-y-5">
          <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Quiz Details & Recipient' : 'بيانات الكويز والمستلم'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Quiz Title' : 'عنوان الكويز'}
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isEn ? 'e.g. Quick Science Check' : 'مثال: اختبار معلومات عامة'}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Max Reward (U)' : 'المكافأة القصوى (U)'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  step="any"
                  value={rewardStr}
                  onChange={(e) => setRewardStr(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[25, 50, 100, 250].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRewardStr(String(preset))}
                      className="px-2.5 py-1 rounded-lg bg-zinc-200 dark:bg-[#1d1d1d] text-[11px] font-mono-num font-bold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-[#2a2a2a] cursor-pointer"
                    >
                      {preset} U
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Short Description (optional)' : 'وصف قصير (اختياري)'}
              </label>
              <input
                type="text"
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isEn
                    ? 'Explain what the quiz covers...'
                    : 'اشرح باختصار فكرة الكويز...'
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Recipient selection */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Send To' : 'إرسال إلى'}
              </label>

              {canBroadcast && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setRecipientMode('all')}
                    className={`min-h-[42px] px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                      recipientMode === 'all'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-zinc-300 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    <span>{isEn ? 'Everyone (Broadcast)' : 'الجميع (إرسال عام)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecipientMode('member')}
                    className={`min-h-[42px] px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                      recipientMode === 'member'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-zinc-300 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{isEn ? 'Specific User' : 'مستخدم محدد'}</span>
                  </button>
                </div>
              )}

              {(!canBroadcast || recipientMode === 'member') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={selectedRecipientUid}
                    onChange={(e) => {
                      setSelectedRecipientUid(e.target.value);
                      if (e.target.value) setManualUsername('');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">
                      {isEn ? '— Select a member —' : '— اختر من الأعضاء —'}
                    </option>
                    {otherMembers.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.name} (@{m.username})
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    dir="ltr"
                    value={manualUsername}
                    onChange={(e) => {
                      setManualUsername(e.target.value);
                      if (e.target.value.trim()) setSelectedRecipientUid('');
                    }}
                    placeholder="@username"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <label className="flex items-center gap-2.5 pt-1 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shareEnabledDraft || (canBroadcast && recipientMode === 'all')}
                  disabled={canBroadcast && recipientMode === 'all'}
                  onChange={(e) => setShareEnabledDraft(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>
                  {isEn
                    ? 'Enable share link so others can open & practice this quiz'
                    : 'تفعيل رابط المشاركة ليتمكن الآخرون من فتح الكويز وتجربته'}
                </span>
              </label>

              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isAdmin
                  ? isEn
                    ? 'Admin uses unlimited ∞ U supply — nothing is deducted from your balance.'
                    : 'حساب الأدمن يمتلك رصيداً لا نهائياً ∞ — لن يُخصم أي مبلغ عند الإرسال.'
                  : canBroadcast && recipientMode === 'all'
                  ? isEn
                    ? 'Broadcast quiz reward is funded directly without locking escrow.'
                    : 'الكويز العام لجميع المستخدمين يُرسل بدون حجز مبلغ ضمان.'
                  : isEn
                  ? `Escrow: ${rewardStr || 0} U is reserved from your balance (${formatU(userBalance)} U available). Refunded if you delete before it is solved.`
                  : `الضمان: يُحجز ${rewardStr || 0} U من رصيدك (المتاح ${formatU(userBalance)} U). يُسترد إذا حذفت الكويز قبل حله.`}
              </p>
            </div>
          </div>

          {/* Questions Builder */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                {isEn
                  ? `Questions (${draftQuestions.length}/10)`
                  : `الأسئلة (${draftQuestions.length}/10)`}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={draftQuestions.length >= 10}
                  onClick={() => addQuestion('mcq')}
                  className="min-h-[38px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  <span>{isEn ? '+ MCQ' : '+ اختيارات'}</span>
                </button>
                <button
                  type="button"
                  disabled={draftQuestions.length >= 10}
                  onClick={() => addQuestion('fill_blank')}
                  className="min-h-[38px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <PenLine className="w-3.5 h-3.5" />
                  <span>{isEn ? '+ Fill' : '+ أكمل'}</span>
                </button>
                <button
                  type="button"
                  disabled={draftQuestions.length >= 10}
                  onClick={() => addQuestion('essay')}
                  className="min-h-[38px] px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{isEn ? '+ Essay' : '+ مقالي'}</span>
                </button>
              </div>
            </div>

            {draftQuestions.map((dq, qIdx) => (
              <div
                key={dq.id}
                className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? `Question #${qIdx + 1}` : `السؤال رقم ${qIdx + 1}`}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['mcq', 'fill_blank', 'essay'] as QuizQuestionType[]).map((t) => {
                      const active = dq.type === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => changeQuestionType(qIdx, t)}
                          className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : 'bg-zinc-200 dark:bg-[#1c1c1c] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-[#2a2a2a]'
                          }`}
                        >
                          {t === 'mcq'
                            ? isEn
                              ? 'MCQ'
                              : 'اختيارات'
                            : t === 'fill_blank'
                            ? isEn
                              ? 'Fill Blank'
                              : 'أكمل'
                            : isEn
                            ? 'Essay'
                            : 'مقالي'}
                        </button>
                      );
                    })}
                    {draftQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(qIdx)}
                        className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        aria-label={isEn ? 'Remove question' : 'حذف السؤال'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {dq.type === 'fill_blank'
                        ? isEn
                          ? 'Use _____ where the blank goes.'
                          : 'استخدم _____ مكان الفراغ.'
                        : dq.type === 'essay'
                        ? isEn
                          ? 'Write an open-ended essay question.'
                          : 'اكتب سؤالاً مقالياً مفتوحاً.'
                        : isEn
                        ? 'Write your question.'
                        : 'اكتب نص السؤال.'}
                    </span>
                    {dq.type === 'fill_blank' && (
                      <button
                        type="button"
                        onClick={() => insertBlankMarker(qIdx)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold cursor-pointer"
                      >
                        {isEn ? '+ Insert _____' : '+ إدراج فراغ _____'}
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={240}
                    value={dq.prompt}
                    onChange={(e) => updateQuestionPrompt(qIdx, e.target.value)}
                    placeholder={
                      dq.type === 'fill_blank'
                        ? isEn
                          ? 'e.g. The capital of Egypt is _____'
                          : 'مثال: عاصمة مصر هي _____'
                        : dq.type === 'essay'
                        ? isEn
                          ? 'e.g. Explain how photosynthesis works...'
                          : 'مثال: اشرح باختصار كيف تحدث عملية البناء الضوئي...'
                        : isEn
                        ? 'Write your question...'
                        : 'اكتب نص السؤال...'
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* MCQ Editor */}
                {dq.type === 'mcq' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                        {dq.allowMultiple
                          ? isEn
                            ? 'Mark ALL correct answers:'
                            : 'حدّد جميع الإجابات الصحيحة:'
                          : isEn
                          ? 'Tap the circle to mark the correct answer:'
                          : 'اضغط على الدائرة لتحديد الإجابة الصحيحة:'}
                      </p>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={dq.allowMultiple}
                          onChange={() => toggleAllowMultiple(qIdx)}
                          className="w-3.5 h-3.5 accent-emerald-600 rounded"
                        />
                        <span>
                          {isEn ? 'Multiple correct' : 'أكثر من إجابة صحيحة'}
                        </span>
                      </label>
                    </div>
                    {dq.options.map((opt, optIdx) => {
                      const isRight = dq.allowMultiple
                        ? dq.correctIndices.includes(optIdx)
                        : dq.correctIndex === optIdx;
                      return (
                        <div
                          key={`${dq.id}-draft-opt-${optIdx}`}
                          className="flex items-center gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => setCorrectOption(qIdx, optIdx)}
                            className={`w-9 h-9 ${
                              dq.allowMultiple ? 'rounded-lg' : 'rounded-full'
                            } border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              isRight
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-zinc-300 dark:border-zinc-600 text-zinc-400 hover:border-emerald-400'
                            }`}
                            aria-label={
                              isEn ? 'Mark as correct answer' : 'تحديد كإجابة صحيحة'
                            }
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <input
                            type="text"
                            maxLength={140}
                            value={opt}
                            onChange={(e) =>
                              updateOptionText(qIdx, optIdx, e.target.value)
                            }
                            placeholder={
                              isEn ? `Option ${optIdx + 1}` : `اختيار ${optIdx + 1}`
                            }
                            className={`flex-1 min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border text-sm text-zinc-950 dark:text-white focus:outline-none ${
                              isRight
                                ? 'border-emerald-500'
                                : 'border-zinc-300 dark:border-[#2c2c2c]'
                            }`}
                          />
                          {dq.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeOption(qIdx, optIdx)}
                              className="p-2 rounded-lg text-zinc-500 hover:text-red-500 cursor-pointer"
                              aria-label={isEn ? 'Remove option' : 'حذف الاختيار'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {dq.options.length < 4 && (
                      <button
                        type="button"
                        onClick={() => addOption(qIdx)}
                        className="min-h-[36px] px-3 rounded-lg border border-dashed border-zinc-300 dark:border-[#333333] text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:border-zinc-950 dark:hover:border-white cursor-pointer"
                      >
                        + {isEn ? 'Add Option' : 'إضافة اختيار'}
                      </button>
                    )}
                  </div>
                )}

                {/* Fill in the Blank Editor */}
                {dq.type === 'fill_blank' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                        {isEn ? 'Correct Answer *' : 'الإجابة الصحيحة *'}
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={dq.expectedAnswer}
                        onChange={(e) =>
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx
                                ? { ...item, expectedAnswer: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder={isEn ? 'e.g. Cairo' : 'مثال: القاهرة'}
                        className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-emerald-500/70 text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                        {isEn
                          ? 'Alternative Answers (comma-separated, optional)'
                          : 'إجابات بديلة مقبولة (افصل بفاصلة، اختياري)'}
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={dq.acceptedKeywordsText}
                        onChange={(e) =>
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx
                                ? { ...item, acceptedKeywordsText: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder={isEn ? 'e.g. Al-Qahira, Cairo city' : 'مثال: القاهره، cairo'}
                        className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                )}

                {/* Essay Editor */}
                {dq.type === 'essay' && (
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                        {isEn
                          ? 'Model / Reference Answer (optional)'
                          : 'الإجابة النموذجية (اختياري)'}
                      </label>
                      <textarea
                        rows={2}
                        maxLength={300}
                        value={dq.expectedAnswer}
                        onChange={(e) =>
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx
                                ? { ...item, expectedAnswer: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder={
                          isEn
                            ? 'Shown after submission and used for smart matching...'
                            : 'تُعرض بعد التسليم وتُستخدم في التصحيح التلقائي...'
                        }
                        className="w-full p-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500 resize-y"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                        {isEn
                          ? 'Key Grading Words (comma-separated, optional)'
                          : 'كلمات مفتاحية للتصحيح (افصل بفاصلة، اختياري)'}
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={dq.acceptedKeywordsText}
                        onChange={(e) =>
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx
                                ? { ...item, acceptedKeywordsText: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder={
                          isEn ? 'e.g. sunlight, water, oxygen' : 'مثال: الشمس، الماء، الأكسجين'
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {isEn
                        ? 'Tip: If both fields are left empty, any written answer (10+ characters) receives full credit.'
                        : 'ملاحظة: إذا تُرك الحقلان فارغين يُحتسب السؤال صحيحاً عند كتابة إجابة واضحة (10 أحرف فأكثر).'}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {createError && (
            <p className="text-xs font-bold text-red-600 dark:text-red-400">
              {createError}
            </p>
          )}
          {createSuccess && (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {createSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={isCreating}
            className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {isCreating
                ? isEn
                  ? 'Sending Quiz...'
                  : 'جارٍ إرسال الكويز...'
                : isEn
                ? 'Send Quiz'
                : 'إرسال الكويز'}
            </span>
          </button>
        </form>
      )}

      {/* Sent & Completed Tab */}
      {subTab === 'history' && (
        <div className="space-y-6">
          {/* Sent by me */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Sent Quizzes' : 'الكويزات التي أرسلتها'}
            </h3>
            {sentQuizzes.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-xl p-4">
                {isEn
                  ? 'You have not sent any quizzes yet.'
                  : 'لم ترسل أي كويز بعد.'}
              </p>
            ) : (
              sentQuizzes.map((quiz) => {
                const canDelete =
                  isAdmin || canBroadcast || quiz.status === 'pending';
                return (
                  <div
                    key={quiz.id}
                    className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-zinc-950 dark:text-white">
                          {quiz.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            quiz.toUid === 'all'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : quiz.status === 'completed'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {quiz.toUid === 'all'
                            ? isEn
                              ? `${quiz.completedByUids.length} solved`
                              : `حلّه ${quiz.completedByUids.length}`
                            : quiz.status === 'completed'
                            ? isEn
                              ? `Solved (${quiz.score ?? 0}/${quiz.totalQuestions})`
                              : `تم الحل (${quiz.score ?? 0}/${quiz.totalQuestions})`
                            : isEn
                            ? 'Pending'
                            : 'قيد الانتظار'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {isEn ? 'To' : 'إلى'}{' '}
                        {quiz.toUid === 'all'
                          ? isEn
                            ? 'Everyone'
                            : 'جميع المستخدمين'
                          : `${quiz.toName} (@${quiz.toUsername})`}{' '}
                        · <span className="font-mono-num">{formatU(quiz.reward)} U</span> ·{' '}
                        {summarizeQuizTypes(quiz, isEn)}
                        {quiz.status === 'completed' &&
                          quiz.toUid !== 'all' &&
                          typeof quiz.earnedPoints === 'number' && (
                            <span className="font-mono-num">
                              {' '}
                              · {isEn ? 'Paid' : 'المصروف'}: {formatU(quiz.earnedPoints)} U
                            </span>
                          )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShareModalQuiz(quiz)}
                        className="min-h-[36px] px-3 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-emerald-500 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Share' : 'مشاركة'}</span>
                      </button>

                      {canDelete &&
                        (confirmDeleteId === quiz.id ? (
                          <>
                            <button
                              type="button"
                              disabled={isDeletingId === quiz.id}
                              onClick={() => handleConfirmDelete(quiz)}
                              className="min-h-[36px] px-3 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                            >
                              {isEn ? 'Confirm Delete' : 'تأكيد الحذف'}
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
                            onClick={() => setConfirmDeleteId(quiz.id)}
                            className="min-h-[36px] px-3 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-red-600 dark:text-red-400 hover:border-red-500 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Delete' : 'حذف'}</span>
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Solved by me */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Quizzes You Solved' : 'الكويزات التي حللتها'}
              </h3>
              {totalEarnedFromQuizzes > 0 && (
                <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {isEn ? 'Total Earned' : 'إجمالي المكتسب'}: +
                  {formatU(totalEarnedFromQuizzes)} U
                </span>
              )}
            </div>
            {solvedQuizzes.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-xl p-4">
                {isEn
                  ? 'You have not solved any quizzes yet.'
                  : 'لم تحل أي كويز بعد.'}
              </p>
            ) : (
              solvedQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={quiz.fromName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                        {quiz.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {isEn ? 'From' : 'من'} {quiz.fromName} (@{quiz.fromUsername})
                        {typeof quiz.score === 'number' && quiz.toUid !== 'all'
                          ? ` · ${quiz.score}/${quiz.totalQuestions}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShareModalQuiz(quiz)}
                      className="min-h-[34px] px-2.5 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-200 hover:border-emerald-500 cursor-pointer"
                      aria-label={isEn ? 'Share quiz' : 'مشاركة الكويز'}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-mono-num text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {quiz.toUid === 'all'
                          ? isEn
                            ? 'Completed'
                            : 'مكتمل'
                          : `+${formatU(quiz.earnedPoints ?? 0)} U`}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
