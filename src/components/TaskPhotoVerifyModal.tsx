import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
} from 'lucide-react';
import { formatU, OATH_PENALTY } from '../storage';
import { AppLanguage, TaskItem } from '../types';

export type TaskVerifyMethod = 'questions' | 'photo';

interface TaskPhotoVerifyModalProps {
  task: TaskItem | null;
  reward: number;
  lang?: AppLanguage;
  onClose: () => void;
  onVerified: (task: TaskItem, method: TaskVerifyMethod) => void;
  onPenalty?: (task: TaskItem, method: TaskVerifyMethod) => number;
}

interface VerifyQuestion {
  id: string;
  question: string;
  placeholder: string;
}

interface PhotoVerificationResult {
  verified: boolean;
  dishonest: boolean;
  penaltyApplied?: number;
  confidence: number;
  reason: string;
  detectedSubject: string;
}

interface AnswerVerificationResult {
  verified: boolean;
  dishonest: boolean;
  penaltyApplied?: number;
  confidence: number;
  feedback: string;
}

const MAX_IMAGE_DIM = 720;
const JPEG_QUALITY = 0.7;

function isVideoVerificationTask(task: TaskItem | null): boolean {
  if (!task) return false;
  return task.kind === 'video' || Boolean(task.mediaUrl && task.mediaUrl.trim());
}

function captureVideoFrame(
  video: HTMLVideoElement
): { dataUrl: string; base64: string; mimeType: string } {
  const safeW = Math.max(1, video.videoWidth);
  const safeH = Math.max(1, video.videoHeight);
  const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(safeW, safeH));
  const outW = Math.max(1, Math.round(safeW * scale));
  const outH = Math.max(1, Math.round(safeH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(video, 0, 0, outW, outH);

  const mimeType = 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, JPEG_QUALITY);
  const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
  return { dataUrl, base64, mimeType };
}

export function TaskPhotoVerifyModal({
  task,
  reward,
  lang = 'ar',
  onClose,
  onVerified,
  onPenalty,
}: TaskPhotoVerifyModalProps) {
  const isEn = lang === 'en';
  const isVideoTask = isVideoVerificationTask(task);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const hasCreditedRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(false);
  const cameraSessionRef = useRef<number>(0);
  const questionsAbortRef = useRef<AbortController | null>(null);

  // Video-task questions state
  const [questions, setQuestions] = useState<VerifyQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [isCheckingAnswers, setIsCheckingAnswers] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [answerResult, setAnswerResult] = useState<AnswerVerificationResult | null>(null);

  // Normal-task live camera state (no gallery/storage upload)
  const [cameraActive, setCameraActive] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [isVerifyingPhoto, setIsVerifyingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoResult, setPhotoResult] = useState<PhotoVerificationResult | null>(null);

  const stopCamera = useCallback(() => {
    cameraSessionRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setIsStartingCamera(false);
  }, []);

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    void video.play().catch(() => {});
  }, [cameraActive]);

  const startLiveCamera = useCallback(
    async (camMode: 'environment' | 'user') => {
      setCameraError(null);
      setPhotoError(null);
      setPhotoResult(null);
      stopCamera();
      const sessionId = cameraSessionRef.current;

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          isEn
            ? 'Live camera is not available in this browser. Open the app in a camera-enabled browser to verify this task.'
            : 'الكاميرا المباشرة غير متاحة في هذا المتصفح. افتح التطبيق من متصفح يدعم الكاميرا لتأكيد هذه المهمة.'
        );
        return;
      }

      setIsStartingCamera(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: camMode },
            width: { ideal: 960 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (!mountedRef.current || cameraSessionRef.current !== sessionId) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        setCameraActive(true);
      } catch {
        if (!mountedRef.current || cameraSessionRef.current !== sessionId) return;
        setCameraError(
          isEn
            ? 'Camera permission is required. Please allow camera access and try again.'
            : 'يلزم السماح باستخدام الكاميرا المباشرة لتصوير الإثبات. فعّل إذن الكاميرا وحاول مرة أخرى.'
        );
      } finally {
        if (mountedRef.current && cameraSessionRef.current === sessionId) {
          setIsStartingCamera(false);
        }
      }
    },
    [isEn, stopCamera]
  );

  const loadQuestions = useCallback(
    async (targetTask: TaskItem, refresh = false) => {
      if (questionsAbortRef.current) {
        questionsAbortRef.current.abort();
      }
      const controller = new AbortController();
      questionsAbortRef.current = controller;

      setIsLoadingQuestions(true);
      setQuestionsError(null);
      setAnswerError(null);
      setAnswerResult(null);

      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 20000);

      try {
        const safeMediaUrl =
          targetTask.mediaUrl && /^https?:\/\//i.test(targetTask.mediaUrl)
            ? targetTask.mediaUrl
            : undefined;

        const response = await fetch('/api/task-verify-questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            taskTitle: targetTask.title,
            taskMessage: targetTask.message,
            taskKind: 'video',
            mediaUrl: safeMediaUrl,
            lang,
            refresh,
          }),
        });

        const payload = (await response.json().catch(() => ({}))) as {
          questions?: VerifyQuestion[];
          error?: string;
        };

        if (questionsAbortRef.current !== controller || !mountedRef.current) return;

        if (!response.ok || !Array.isArray(payload.questions) || payload.questions.length === 0) {
          setQuestionsError(
            payload.error ||
              (isEn
                ? 'Could not prepare questions right now. Please try again.'
                : 'تعذر تجهيز الأسئلة حالياً. يرجى المحاولة مجدداً.')
          );
          return;
        }

        setQuestions(payload.questions);
        setAnswers({});
      } catch (err) {
        if (questionsAbortRef.current !== controller || !mountedRef.current) return;
        const isAbort = err instanceof Error && err.name === 'AbortError';
        if (isAbort && !timedOut) return;
        setQuestionsError(
          timedOut
            ? isEn
              ? 'Loading questions took too long. Please retry.'
              : 'استغرق تجهيز الأسئلة وقتاً أطول من المعتاد. حاول مجدداً.'
            : isEn
            ? 'Could not reach the verification server. Check your connection and retry.'
            : 'تعذر الاتصال بخدمة التحقق. تأكد من الاتصال وحاول مجدداً.'
        );
      } finally {
        window.clearTimeout(timeoutId);
        if (questionsAbortRef.current === controller) {
          questionsAbortRef.current = null;
          if (mountedRef.current) {
            setIsLoadingQuestions(false);
          }
        }
      }
    },
    [isEn, lang]
  );

  useEffect(() => {
    mountedRef.current = true;
    if (!task) {
      if (questionsAbortRef.current) {
        questionsAbortRef.current.abort();
        questionsAbortRef.current = null;
      }
      stopCamera();
      return () => {
        mountedRef.current = false;
      };
    }

    hasCreditedRef.current = false;

    // Reset questions
    setQuestions([]);
    setAnswers({});
    setQuestionsError(null);
    setAnswerError(null);
    setAnswerResult(null);
    setIsCheckingAnswers(false);

    // Reset camera
    setPreviewDataUrl(null);
    setImageBase64(null);
    setPhotoError(null);
    setCameraError(null);
    setPhotoResult(null);
    setIsVerifyingPhoto(false);
    stopCamera();

    if (isVideoVerificationTask(task)) {
      void loadQuestions(task);
    } else {
      void startLiveCamera('environment');
    }

    return () => {
      mountedRef.current = false;
      if (questionsAbortRef.current) {
        questionsAbortRef.current.abort();
        questionsAbortRef.current = null;
      }
      stopCamera();
    };
  }, [task?.id, stopCamera, loadQuestions, startLiveCamera]);

  const handleCheckAnswers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || isCheckingAnswers || questions.length === 0) return;

    const qa = questions.map((q) => ({
      question: q.question,
      answer: (answers[q.id] ?? '').trim(),
    }));

    if (qa.some((item) => item.answer.length < 2)) {
      setAnswerError(
        isEn
          ? 'Please write a clear answer for every question first.'
          : 'اكتب إجابة واضحة على كل سؤال أولاً.'
      );
      return;
    }

    setIsCheckingAnswers(true);
    setAnswerError(null);
    setAnswerResult(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch('/api/verify-task-answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          taskTitle: task.title,
          taskMessage: task.message,
          qa,
          lang,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<AnswerVerificationResult> & {
        error?: string;
      };

      if (!response.ok) {
        setAnswerError(
          payload.error ||
            (isEn
              ? 'Could not verify your answers right now. Please try again.'
              : 'تعذر مراجعة الإجابات حالياً. يرجى المحاولة مجدداً.')
        );
        return;
      }

      const isVerified = Boolean(payload.verified);
      const isDishonest = !isVerified && Boolean(payload.dishonest);
      let penaltyApplied: number | undefined;
      if (isDishonest && onPenalty) {
        penaltyApplied = onPenalty(task, 'questions');
      }

      const outcome: AnswerVerificationResult = {
        verified: isVerified,
        dishonest: isDishonest,
        penaltyApplied,
        confidence:
          typeof payload.confidence === 'number'
            ? Math.max(0, Math.min(100, Math.round(payload.confidence)))
            : 0,
        feedback:
          typeof payload.feedback === 'string' && payload.feedback.trim()
            ? payload.feedback.trim()
            : isVerified
            ? isEn
              ? 'Great job! Your answers confirm you watched and understood the video.'
              : 'أحسنت! إجاباتك تثبت إنك شاهدت الفيديو واستفدت منه فعلاً.'
            : isDishonest
            ? isEn
              ? 'Dishonest or filler explanation detected.'
              : 'تم رصد شرح غير صادق أو إجابة عشوائية.'
            : isEn
            ? 'Please provide clearer details about what you watched or learned.'
            : 'اكتب تفاصيل أوضح شوية عن اللي شفته أو استفدته من الفيديو.',
      };

      setAnswerResult(outcome);

      if (outcome.verified && !hasCreditedRef.current) {
        hasCreditedRef.current = true;
        onVerified(task, 'questions');
      }
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      setAnswerError(
        isTimeout
          ? isEn
            ? 'Verification took too long. Please try again.'
            : 'استغرقت المراجعة وقتاً أطول من المعتاد. حاول مجدداً.'
          : isEn
          ? 'Could not reach the verification server. Check your connection and try again.'
          : 'تعذر الاتصال بخدمة التحقق. تأكد من الاتصال وحاول مجدداً.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsCheckingAnswers(false);
    }
  };

  const handleFlipCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    void startLiveCamera(next);
  };

  const handleCaptureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    try {
      const compressed = captureVideoFrame(video);
      setPreviewDataUrl(compressed.dataUrl);
      setImageBase64(compressed.base64);
      setMimeType(compressed.mimeType);
      setPhotoResult(null);
      setPhotoError(null);
      stopCamera();
    } catch {
      setPhotoError(
        isEn ? 'Failed to capture photo. Please try again.' : 'تعذر التقاط الصورة. حاول مرة أخرى.'
      );
    }
  };

  const handleRetakeLive = () => {
    setPreviewDataUrl(null);
    setImageBase64(null);
    setPhotoResult(null);
    setPhotoError(null);
    setCameraError(null);
    void startLiveCamera(facingMode);
  };

  const handleVerifyPhoto = async () => {
    if (!task || !imageBase64 || isVerifyingPhoto) return;
    setIsVerifyingPhoto(true);
    setPhotoError(null);
    setPhotoResult(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch('/api/verify-task-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64,
          mimeType,
          taskTitle: task.title,
          taskMessage: task.message,
          lang,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<PhotoVerificationResult> & {
        error?: string;
      };

      if (!response.ok) {
        setPhotoError(
          payload.error ||
            (isEn
              ? 'Verification failed. Please try again.'
              : 'فشل التحقق من الصورة. حاول مرة أخرى.')
        );
        return;
      }

      const isVerified = Boolean(payload.verified);
      const isDishonest = !isVerified && Boolean(payload.dishonest);
      let penaltyApplied: number | undefined;
      if (isDishonest && onPenalty) {
        penaltyApplied = onPenalty(task, 'photo');
      }

      const outcome: PhotoVerificationResult = {
        verified: isVerified,
        dishonest: isDishonest,
        penaltyApplied,
        confidence:
          typeof payload.confidence === 'number'
            ? Math.max(0, Math.min(100, Math.round(payload.confidence)))
            : 0,
        reason:
          typeof payload.reason === 'string' && payload.reason.trim()
            ? payload.reason.trim()
            : isVerified
            ? isEn
              ? 'Your photo matches this task!'
              : 'الصورة تثبت إتمام المهمة!'
            : isDishonest
            ? isEn
              ? 'Fake or unrelated proof photo detected.'
              : 'تم رصد صورة مزيفة أو غير مرتبطة بالمهمة.'
            : isEn
            ? 'The photo does not clearly match this task.'
            : 'الصورة لا تطابق المهمة بشكل واضح.',
        detectedSubject:
          typeof payload.detectedSubject === 'string' && payload.detectedSubject.trim()
            ? payload.detectedSubject.trim()
            : isEn
            ? 'Live capture'
            : 'لقطة مباشرة',
      };

      setPhotoResult(outcome);

      if (outcome.verified && !hasCreditedRef.current) {
        hasCreditedRef.current = true;
        onVerified(task, 'photo');
      }
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      setPhotoError(
        isTimeout
          ? isEn
            ? 'Verification took too long. Please try again with a clearer photo.'
            : 'استغرق التحقق وقتاً أطول من المعتاد. يرجى المحاولة مرة أخرى.'
          : isEn
          ? 'Could not reach the verification server. Check your connection and try again.'
          : 'تعذر الاتصال بخدمة التحقق. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsVerifyingPhoto(false);
    }
  };

  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 dark:bg-black/85 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-verify-modal-title"
    >
      <div className="w-full max-w-lg my-auto bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#303030] rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
              {isVideoTask ? (
                <MessageSquareText className="w-5 h-5" />
              ) : (
                <Camera className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-0.5 min-w-0">
              <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                {isVideoTask
                  ? isEn
                    ? 'Mandatory Video Check · Required to Complete'
                    : 'تحقق إجباري لفيديو الدرس · لا يمكن التخطي'
                  : isEn
                  ? 'Mandatory Live Camera Proof · Required to Complete'
                  : 'تحقق إجباري بالكاميرا المباشرة · لا يمكن التخطي'}
              </p>
              <h2
                id="task-verify-modal-title"
                className="text-lg font-bold text-zinc-950 dark:text-white leading-snug"
              >
                {isVideoTask
                  ? isEn
                    ? 'Answer 2 questions about the video'
                    : 'أجب عن سؤالين حول الفيديو'
                  : isEn
                  ? 'Take a live photo proof'
                  : 'التقط صورة مباشرة لإثبات الإنجاز'}
              </h2>
            </div>
          </div>
        </div>

        {/* Task Summary */}
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-200 dark:border-[#262626] flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-bold text-zinc-950 dark:text-white leading-snug break-words">
              {task.message}
            </p>
            {task.title && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{task.title}</p>
            )}
          </div>
          <span
            dir="ltr"
            className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black whitespace-nowrap shrink-0"
          >
            +{formatU(reward)} U
          </span>
        </div>

        {/* VIDEO TASK: QUESTIONS ONLY */}
        {isVideoTask ? (
          <form onSubmit={(e) => void handleCheckAnswers(e)} className="space-y-4">
            {isLoadingQuestions ? (
              <div className="py-10 px-4 rounded-xl border border-dashed border-zinc-300 dark:border-[#2e2e2e] bg-zinc-50/70 dark:bg-[#151515] flex flex-col items-center justify-center gap-2.5 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-zinc-700 dark:text-zinc-300" />
                <p className="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                  {isEn
                    ? 'Preparing questions about this video...'
                    : 'جاري تجهيز أسئلة عن الفيديو...'}
                </p>
              </div>
            ) : questionsError ? (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{questionsError}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadQuestions(task)}
                    className="min-h-[38px] px-3.5 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Retry' : 'إعادة المحاولة'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[38px] px-3.5 rounded-lg bg-white dark:bg-[#1a1a1a] border border-zinc-300 dark:border-[#333333] text-zinc-700 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                  >
                    {isEn ? 'Cancel (no reward)' : 'إلغاء (بدون مكافأة)'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                {questions.map((q, idx) => (
                  <div key={q.id} className="space-y-1.5">
                    <label
                      htmlFor={`verify-q-${q.id}`}
                      className="block text-xs sm:text-sm font-bold text-zinc-900 dark:text-white leading-snug"
                    >
                      <span className="text-zinc-400 dark:text-zinc-500 font-mono-num me-1.5">
                        {idx + 1}.
                      </span>
                      {q.question}
                    </label>
                    <textarea
                      id={`verify-q-${q.id}`}
                      rows={2}
                      disabled={isCheckingAnswers || Boolean(answerResult?.verified)}
                      value={answers[q.id] ?? ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        setAnswers((prev) => ({ ...prev, [q.id]: value }));
                        if (answerError) setAnswerError(null);
                      }}
                      placeholder={q.placeholder}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#0d0d0d] border border-zinc-300 dark:border-[#2c2c2c] text-zinc-950 dark:text-white text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white disabled:opacity-60 resize-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {answerError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{answerError}</span>
              </div>
            )}

            {answerResult && (
              <div
                className={`p-4 rounded-xl border space-y-2 ${
                  answerResult.verified
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                    : answerResult.dishonest
                    ? 'bg-red-50 dark:bg-red-950/35 border-red-300 dark:border-red-800/80'
                    : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-2 text-sm font-bold ${
                      answerResult.verified
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : answerResult.dishonest
                        ? 'text-red-800 dark:text-red-300'
                        : 'text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {answerResult.verified ? (
                      <ShieldCheck className="w-5 h-5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 shrink-0" />
                    )}
                    <span>
                      {answerResult.verified
                        ? isEn
                          ? `Task completed! (+${formatU(reward)} U)`
                          : `تم التحقق وإتمام المهمة! (+${formatU(reward)} U)`
                        : answerResult.dishonest
                        ? answerResult.penaltyApplied === 0
                          ? isEn
                            ? 'Dishonest explanation (Admin ∞ unaffected)'
                            : 'شرح غير صادق (رصيد الأدمن ∞ لا ينقص)'
                          : isEn
                          ? `Dishonest explanation · -${OATH_PENALTY} U deducted`
                          : `شرح غير صادق · تم خصم -${OATH_PENALTY} U`
                        : isEn
                        ? 'Add a bit more detail'
                        : 'أضف تفاصيل أوضح قليلاً'}
                    </span>
                  </div>
                  <span
                    dir="ltr"
                    className={`font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                      answerResult.verified
                        ? 'bg-emerald-200/70 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : answerResult.dishonest
                        ? 'bg-red-200/80 text-red-900 dark:bg-red-900/60 dark:text-red-200'
                        : 'bg-amber-200/70 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                    }`}
                  >
                    {answerResult.dishonest && answerResult.penaltyApplied !== 0
                      ? `-${OATH_PENALTY} U`
                      : `${answerResult.confidence}%`}
                  </span>
                </div>
                <p className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed">
                  {answerResult.feedback}
                </p>
              </div>
            )}

            {answerResult?.verified ? (
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {isEn ? 'Done — Back to Tasks' : 'تم — العودة إلى المهام'}
              </button>
            ) : !isLoadingQuestions && !questionsError && questions.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5">
                <button
                  type="submit"
                  disabled={isCheckingAnswers}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isCheckingAnswers ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isEn ? 'Checking answers...' : 'جاري مراجعة إجاباتك...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {answerResult && !answerResult.verified
                          ? isEn
                            ? 'Submit Updated Answers'
                            : 'إعادة التحقق'
                          : isEn
                          ? 'Verify & Complete Task'
                          : 'تحقق وأتمّ المهمة'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void loadQuestions(task, true)}
                  disabled={isCheckingAnswers}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] border border-zinc-300 dark:border-[#2e2e2e] text-zinc-900 dark:text-white text-xs font-bold hover:border-zinc-950 dark:hover:border-white/50 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isEn ? 'New Questions' : 'أسئلة أخرى'}</span>
                </button>
              </div>
            ) : null}

            {!answerResult?.verified && !isLoadingQuestions && !questionsError && (
              <p className="text-[11px] text-center text-red-600/85 dark:text-red-400/85 font-medium">
                {isEn
                  ? `Warning: dishonest or filler answers incur a -${OATH_PENALTY} U penalty.`
                  : `تنبيه: كتابة شرح كاذب أو إجابة تسليك يؤدي لخصم -${OATH_PENALTY} U من رصيدك.`}
              </p>
            )}
          </form>
        ) : (
          /* NORMAL TASK: LIVE CAMERA ONLY (NO STORAGE/GALLERY UPLOAD) */
          <div className="space-y-4">
            {previewDataUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-zinc-200 dark:border-[#2b2b2b] bg-black aspect-[4/3] max-h-[320px] w-full flex items-center justify-center">
                <img
                  src={previewDataUrl}
                  alt={isEn ? 'Live task proof' : 'لقطة إثبات المهمة'}
                  className="w-full h-full object-contain"
                />
                {isVerifyingPhoto && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2.5 text-white p-4 text-center">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <p className="text-sm font-bold">
                      {isEn ? 'Inspecting your photo...' : 'جاري فحص اللقطة ومطابقتها مع المهمة...'}
                    </p>
                  </div>
                )}
                {photoResult?.verified && (
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Verified' : 'تم التحقق'}</span>
                  </div>
                )}
              </div>
            ) : cameraActive ? (
              <div className="relative rounded-xl overflow-hidden border border-zinc-300 dark:border-[#2f2f2f] bg-black aspect-[4/3] max-h-[320px] w-full">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    className="min-h-[42px] px-3 rounded-xl bg-black/65 text-white border border-white/25 text-xs font-semibold flex items-center gap-1.5 backdrop-blur-sm cursor-pointer"
                  >
                    <SwitchCamera className="w-4 h-4" />
                    <span>{isEn ? 'Flip' : 'تبديل'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCaptureFromVideo}
                    className="min-h-[48px] px-6 rounded-xl bg-white text-black font-bold text-sm shadow-lg hover:bg-zinc-200 active:scale-[0.97] transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{isEn ? 'Capture' : 'التقاط'}</span>
                  </button>
                  <div className="w-[62px]" aria-hidden="true" />
                </div>
              </div>
            ) : (
              <div className="py-8 px-4 rounded-xl border border-dashed border-zinc-300 dark:border-[#323232] bg-zinc-50/70 dark:bg-[#151515] space-y-3 text-center">
                {isStartingCamera ? (
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <Loader2 className="w-6 h-6 animate-spin text-zinc-700 dark:text-zinc-300" />
                    <p className="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                      {isEn ? 'Opening live camera...' : 'جاري فتح الكاميرا المباشرة...'}
                    </p>
                  </div>
                ) : (
                  <>
                    <Camera className="w-8 h-8 mx-auto text-zinc-400 dark:text-zinc-500" />
                    <p className="text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-200 leading-relaxed">
                      {cameraError ||
                        (isEn
                          ? 'Point your live camera at proof of completing this task.'
                          : 'وجّه الكاميرا المباشرة نحو إثبات إتمام المهمة.')}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => void startLiveCamera(facingMode)}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>{isEn ? 'Open Live Camera' : 'تشغيل الكاميرا المباشرة'}</span>
                      </button>
                      {cameraError && (
                        <button
                          type="button"
                          onClick={() => {
                            stopCamera();
                            onClose();
                          }}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#1a1a1a] border border-zinc-300 dark:border-[#333333] text-zinc-700 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                        >
                          {isEn ? 'Cancel (no reward)' : 'إلغاء (بدون مكافأة)'}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {photoError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{photoError}</span>
              </div>
            )}

            {photoResult && (
              <div
                className={`p-4 rounded-xl border space-y-2 ${
                  photoResult.verified
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                    : photoResult.dishonest
                    ? 'bg-red-50 dark:bg-red-950/35 border-red-300 dark:border-red-800/80'
                    : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-2 text-sm font-bold ${
                      photoResult.verified
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : photoResult.dishonest
                        ? 'text-red-800 dark:text-red-300'
                        : 'text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {photoResult.verified ? (
                      <ShieldCheck className="w-5 h-5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 shrink-0" />
                    )}
                    <span>
                      {photoResult.verified
                        ? isEn
                          ? `Task completed! (+${formatU(reward)} U)`
                          : `تم التحقق وإتمام المهمة! (+${formatU(reward)} U)`
                        : photoResult.dishonest
                        ? photoResult.penaltyApplied === 0
                          ? isEn
                            ? 'Fake photo flagged (Admin ∞ unaffected)'
                            : 'صورة مزيفة (رصيد الأدمن ∞ لا ينقص)'
                          : isEn
                          ? `Fake photo · -${OATH_PENALTY} U deducted`
                          : `صورة غير صادقة · تم خصم -${OATH_PENALTY} U`
                        : isEn
                        ? 'Proof did not match clearly'
                        : 'الصورة لا تكفي لإثبات المهمة'}
                    </span>
                  </div>
                  <span
                    dir="ltr"
                    className={`font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                      photoResult.verified
                        ? 'bg-emerald-200/70 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : photoResult.dishonest
                        ? 'bg-red-200/80 text-red-900 dark:bg-red-900/60 dark:text-red-200'
                        : 'bg-amber-200/70 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                    }`}
                  >
                    {photoResult.dishonest && photoResult.penaltyApplied !== 0
                      ? `-${OATH_PENALTY} U`
                      : `${photoResult.confidence}%`}
                  </span>
                </div>

                <p className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed">
                  {photoResult.reason}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? `Detected: ${photoResult.detectedSubject}`
                    : `تم رصد: ${photoResult.detectedSubject}`}
                </p>
              </div>
            )}

            {photoResult?.verified ? (
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {isEn ? 'Done — Back to Tasks' : 'تم — العودة إلى المهام'}
              </button>
            ) : previewDataUrl ? (
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleVerifyPhoto()}
                  disabled={isVerifyingPhoto}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isVerifyingPhoto ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isEn ? 'Verifying...' : 'جاري التحقق...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {photoResult && !photoResult.verified
                          ? isEn
                            ? 'Re-check Capture'
                            : 'إعادة فحص اللقطة'
                          : isEn
                          ? 'Verify & Complete Task'
                          : 'تحقق وأتمّ المهمة'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleRetakeLive}
                  disabled={isVerifyingPhoto}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] border border-zinc-300 dark:border-[#2e2e2e] text-zinc-900 dark:text-white text-xs font-bold hover:border-zinc-950 dark:hover:border-white/50 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{isEn ? 'Retake' : 'إعادة التصوير'}</span>
                </button>
              </div>
            ) : null}

            {!photoResult?.verified && (
              <div className="space-y-1 text-center">
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  {isEn
                    ? 'Live camera only (no gallery uploads). Photo is not stored.'
                    : 'تصوير مباشر بالكاميرا فقط (بدون رفع من التخزين). لا يتم حفظ الصورة.'}
                </p>
                <p className="text-[11px] text-red-600/85 dark:text-red-400/85 font-medium">
                  {isEn
                    ? `Warning: fake or unrelated photos incur a -${OATH_PENALTY} U penalty.`
                    : `تنبيه: تصوير صورة مزيفة أو غير مرتبطة بالمهمة يؤدي لخصم -${OATH_PENALTY} U.`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
