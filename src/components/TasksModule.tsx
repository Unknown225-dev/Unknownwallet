import React, { useState } from 'react';
import {
  Camera,
  Check,
  ExternalLink,
  Film,
  Link2,
  MessageSquare,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  detectMediaPlatform,
  extractYouTubeEmbedUrl,
  formatU,
  TASK_REWARD,
  TASKS_MILESTONE_REWARD,
  TASKS_MILESTONE_STEP,
} from '../storage';
import { AdminChallenge, AppLanguage, TaskItem, TaskKind } from '../types';

interface TasksModuleProps {
  tasks: TaskItem[];
  currentUserId: string;
  isAdmin?: boolean;
  completedTasksTotal: number;
  taskReward: number;
  tierMultiplier: number;
  adminChallenges: AdminChallenge[];
  lang?: AppLanguage;
  onCreateTask: (input: {
    title: string;
    message: string;
    kind: TaskKind;
    mediaUrl?: string;
    localFileName?: string;
  }) => void;
  onRequestCompleteTask: (task: TaskItem) => void;
  onRequestVerifyTaskWithPhoto?: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onRequestCompleteChallenge: (challenge: AdminChallenge) => void;
}

export function TasksModule({
  tasks,
  currentUserId,
  isAdmin = false,
  completedTasksTotal,
  taskReward,
  tierMultiplier,
  adminChallenges,
  lang = 'ar',
  onCreateTask,
  onRequestCompleteTask,
  onRequestVerifyTaskWithPhoto,
  onDeleteTask,
  onRequestCompleteChallenge,
}: TasksModuleProps) {
  const isEn = lang === 'en';
  const [showCreator, setShowCreator] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [previewTaskId, setPreviewTaskId] = useState<string | null>(null);

  const [kind, setKind] = useState<TaskKind>('message');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [localFileName, setLocalFileName] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

  const milestoneRemainder = completedTasksTotal % TASKS_MILESTONE_STEP;
  const tasksLeftForBonus =
    milestoneRemainder === 0 && completedTasksTotal > 0
      ? TASKS_MILESTONE_STEP
      : TASKS_MILESTONE_STEP - milestoneRemainder;
  const activeChallenges = adminChallenges.filter((c) => c.active);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (mediaUrl.startsWith('blob:')) {
      URL.revokeObjectURL(mediaUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setMediaUrl(objectUrl);
    setLocalFileName(file.name);
    setKind('video');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!message.trim()) {
      setFormError(
        isEn ? 'Please enter a task description or message.' : 'يرجى كتابة نص المهمة أو الرسالة.'
      );
      return;
    }
    if (kind === 'video' && !mediaUrl.trim()) {
      setFormError(
        isEn
          ? 'Please enter a video URL (YouTube / TikTok / X / mp4) or upload an mp4 file.'
          : 'يرجى إدخال رابط فيديو (YouTube / TikTok / X / mp4) أو رفع ملف mp4.'
      );
      return;
    }

    onCreateTask({
      title:
        title.trim() ||
        (kind === 'message'
          ? isEn
            ? 'Personal Message Task'
            : 'مهمة رسالة شخصية'
          : isEn
          ? 'Video / Link Task'
          : 'مهمة فيديو / رابط'),
      message: message.trim(),
      kind,
      mediaUrl: kind === 'video' ? mediaUrl.trim() : undefined,
      localFileName: kind === 'video' ? localFileName : undefined,
    });

    setTitle('');
    setMessage('');
    setMediaUrl('');
    setLocalFileName(undefined);
    setShowCreator(false);
  };

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const activePreviewTask = tasks.find((t) => t.id === previewTaskId) ?? null;

  const renderMediaPreview = (task: TaskItem) => {
    if (!task.mediaUrl) return null;
    const platform = detectMediaPlatform(task.mediaUrl);
    const ytEmbed = platform === 'youtube' ? extractYouTubeEmbedUrl(task.mediaUrl) : null;

    return (
      <div className="bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#282828] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 font-semibold min-w-0">
            <Film className="w-4 h-4 shrink-0 text-zinc-950 dark:text-white" />
            <span className="truncate">
              {isEn ? 'Preview: ' : 'معاينة: '}
              {task.localFileName || task.title}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPreviewTaskId(null)}
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1e1e1e] transition-colors cursor-pointer"
            aria-label={isEn ? 'Close Preview' : 'إغلاق المعاينة'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {platform === 'mp4' ? (
          <video
            src={task.mediaUrl}
            controls
            playsInline
            className="w-full max-h-72 rounded-xl bg-black border border-zinc-300 dark:border-[#242424]"
          />
        ) : platform === 'youtube' && ytEmbed ? (
          <div className="space-y-2">
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-zinc-300 dark:border-[#242424]">
              <iframe
                src={ytEmbed}
                title={task.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="flex justify-end">
              <a
                href={task.mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
              >
                <span>{isEn ? 'Open on YouTube' : 'فتح على YouTube'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#0a0a0a] border border-zinc-200 dark:border-[#242424] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {platform === 'tiktok'
                  ? isEn
                    ? 'TikTok Clip'
                    : 'مقطع TikTok'
                  : platform === 'x'
                  ? isEn
                    ? 'X (Twitter) Post / Video'
                    : 'منشور / فيديو X (Twitter)'
                  : isEn
                  ? 'External Media Link'
                  : 'رابط وسائط خارجي'}
              </p>
              <p dir="ltr" className="text-xs font-mono-num text-zinc-700 dark:text-zinc-300 truncate text-left">
                {task.mediaUrl}
              </p>
            </div>
            <a
              href={task.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isEn ? 'Watch Link' : 'مشاهدة الرابط'}</span>
            </a>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Personal Tasks & Challenges' : 'مهامي الشخصية والتحديات'}
            </h2>
            {tierMultiplier > 1 && (
              <span
                dir="ltr"
                className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-zinc-200 dark:bg-[#1e1e1e] text-zinc-950 dark:text-white"
              >
                ×{tierMultiplier}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn
              ? `Add your own tasks · Fixed site reward: +${taskReward} U per task (base ${TASK_REWARD} U) + ${TASKS_MILESTONE_REWARD} U every ${TASKS_MILESTONE_STEP} tasks`
              : `أضف مهامك بنفسك · مكافأة ثابتة: +${taskReward} U لكل مهمة (تبدأ من ${TASK_REWARD} U وتتضاعف مع الشريط) + ${TASKS_MILESTONE_REWARD} U كل ${TASKS_MILESTONE_STEP} مهمات`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreator((prev) => !prev)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          {showCreator ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>
            {showCreator
              ? isEn
                ? 'Close Form'
                : 'إغلاق النموذج'
              : isEn
              ? 'Add Task'
              : 'إضافة مهمة'}
          </span>
        </button>
      </div>

      {/* 10-Task = 0.3 U Milestone Card */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-zinc-950 dark:text-white">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              {isEn
                ? `Every ${TASKS_MILESTONE_STEP} completed tasks = +${TASKS_MILESTONE_REWARD} U bonus`
                : `كل ${TASKS_MILESTONE_STEP} مهمات مكتملة = +${TASKS_MILESTONE_REWARD} عملة U إضافية`}
            </span>
          </div>
          <span className="font-mono-num text-zinc-600 dark:text-zinc-300 font-semibold">
            {milestoneRemainder}/{TASKS_MILESTONE_STEP} ·{' '}
            {isEn ? `Total: ${completedTasksTotal}` : `الإجمالي: ${completedTasksTotal}`}
          </span>
        </div>
        <div className="w-full h-1.5 bg-zinc-200 dark:bg-[#1e1e1e] rounded-full overflow-hidden">
          <div
            className="h-full bg-zinc-950 dark:bg-white transition-all duration-300"
            style={{ width: `${(milestoneRemainder / TASKS_MILESTONE_STEP) * 100}%` }}
          />
        </div>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          {isEn
            ? `${tasksLeftForBonus} more task(s) until your next +${TASKS_MILESTONE_REWARD} U milestone bonus.`
            : `متبقي ${tasksLeftForBonus} مهمة للحصول على مكافأة +${TASKS_MILESTONE_REWARD} U التالية.`}
        </p>
      </div>

      {/* Admin Challenges Section */}
      {activeChallenges.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-950 dark:text-white">
              <Trophy className="w-4 h-4" />
              <span>{isEn ? 'Admin Challenges' : 'تحديات الأدمن'}</span>
            </div>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn ? `${activeChallenges.length} active` : `${activeChallenges.length} متاحة`}
            </span>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-[#1f1f1f] border border-zinc-200 dark:border-[#262626] rounded-xl bg-white dark:bg-[#121212] overflow-hidden">
            {activeChallenges.map((ch) => {
              const isCompleted = ch.completedByUserIds.includes(currentUserId);
              return (
                <div
                  key={ch.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-[#171717] transition-colors"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="px-2 py-0.5 rounded bg-zinc-950 text-white dark:bg-white dark:text-black text-[10px] font-bold">
                        {isEn ? 'Admin' : 'الأدمن'}
                      </span>
                      <span>{ch.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-zinc-950 dark:text-white font-bold">
                        +{formatU(ch.reward)} U
                      </span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white leading-snug">
                      {ch.title}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{ch.description}</p>
                  </div>

                  {isAdmin ? (
                    <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
                      {isEn
                        ? `${ch.completedByUserIds.length} completed`
                        : `أتمّه ${ch.completedByUserIds.length}`}
                    </span>
                  ) : isCompleted ? (
                    <span className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
                      <Check className="w-4 h-4" />
                      <span>
                        {isEn
                          ? `Completed (+${formatU(ch.reward)} U)`
                          : `تم الإتمام (+${formatU(ch.reward)} U)`}
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestCompleteChallenge(ch)}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isEn ? 'Complete Challenge' : 'إتمام التحدي'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showCreator && (
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#131313] border border-zinc-200 dark:border-[#2b2b2b] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Create Personal Task' : 'إنشاء مهمة شخصية'}
            </span>
            <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-[#1b1b1b] rounded-xl border border-zinc-200 dark:border-[#2a2a2a]">
              <button
                type="button"
                onClick={() => setKind('message')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  kind === 'message'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{isEn ? 'Text Note' : 'رسالة نصية'}</span>
              </button>
              <button
                type="button"
                onClick={() => setKind('video')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  kind === 'video'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>{isEn ? 'Video / Link' : 'فيديو / رابط'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="task-title"
                className="block text-xs text-zinc-700 dark:text-zinc-300 font-semibold"
              >
                {isEn ? 'Task Title (optional)' : 'عنوان المهمة (اختياري)'}
              </label>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isEn ? 'e.g., Evening Study Session' : 'مثال: مهمة المذاكرة المسائية'}
                className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs text-zinc-700 dark:text-zinc-300 font-semibold">
                {isEn ? 'Reward (Set by Site)' : 'المكافأة (محددة من الموقع)'}
              </span>
              <div className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-100 dark:bg-[#191919] border border-zinc-200 dark:border-[#2a2a2a] flex items-center justify-between gap-2">
                <span className="font-mono-num text-sm font-bold text-zinc-950 dark:text-white">
                  +{taskReward} U
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? `Tier ×${tierMultiplier} (Base ${TASK_REWARD} U)`
                    : `شريط ×${tierMultiplier} (أساسي ${TASK_REWARD} U)`}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="task-message"
              className="block text-xs text-zinc-700 dark:text-zinc-300 font-semibold"
            >
              {isEn ? 'Task Description or Message' : 'نص الرسالة أو وصف المهمة'}
            </label>
            <textarea
              id="task-message"
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isEn ? 'e.g., Study for 1 hour or finish watching the clip' : 'مثال: ذاكر، أو شاهد المقطع وأنجز التمرين'
              }
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white resize-none"
            />
          </div>

          {kind === 'video' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-[#0b0b0b] border border-zinc-200 dark:border-[#242424]">
              <div className="space-y-1.5">
                <label
                  htmlFor="task-url"
                  className="block text-xs text-zinc-700 dark:text-zinc-300 font-semibold"
                >
                  {isEn
                    ? 'Video Link (TikTok / YouTube / X / .mp4)'
                    : 'رابط فيديو (TikTok / YouTube / X / .mp4)'}
                </label>
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-zinc-500 shrink-0" />
                  <input
                    id="task-url"
                    type="url"
                    dir="ltr"
                    value={mediaUrl.startsWith('blob:') ? '' : mediaUrl}
                    onChange={(e) => {
                      setMediaUrl(e.target.value);
                      setLocalFileName(undefined);
                    }}
                    placeholder="https://youtube.com/... or https://.../video.mp4"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] text-zinc-950 dark:text-white text-xs font-mono-num text-left placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-[#171717] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white/50 text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {isEn ? 'Or upload .mp4 from your device' : 'أو اختر ملف فيديو mp4. من جهازك'}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {localFileName && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono-num truncate max-w-[200px]">
                    {isEn ? `Attached: ${localFileName}` : `تم إرفاق: ${localFileName}`}
                  </span>
                )}
              </div>
            </div>
          )}

          {formError && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
              {formError}
            </p>
          )}

          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {kind === 'video'
              ? isEn
                ? 'Verification: You will answer 2 quick questions about the video/lesson to complete it.'
                : 'طريقة التأكيد: عند إتمام مهمة الفيديو سيتم سؤالك عن عنوان الفيديو/الدرس وماذا استفدت منه.'
              : isEn
              ? 'Verification: You will take a live camera photo proof (gallery uploads disabled).'
              : 'طريقة التأكيد: يتم إثبات المهمة العادية عبر الكاميرا المباشرة فقط (بدون رفع صور من التخزين).'}
          </p>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              {isEn ? 'Save Task' : 'حفظ المهمة'}
            </button>
          </div>
        </form>
      )}

      {activePreviewTask && renderMediaPreview(activePreviewTask)}

      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'all', label: isEn ? `All (${tasks.length})` : `الكل (${tasks.length})` },
          {
            id: 'pending',
            label: isEn
              ? `Pending (${tasks.filter((t) => !t.completed).length})`
              : `قيد التنفيذ (${tasks.filter((t) => !t.completed).length})`,
          },
          {
            id: 'completed',
            label: isEn
              ? `Completed (${tasks.filter((t) => t.completed).length})`
              : `مكتملة (${tasks.filter((t) => t.completed).length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id as 'all' | 'pending' | 'completed')}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab.id
                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                : 'bg-white dark:bg-[#151515] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-zinc-200 dark:border-[#262626]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-zinc-300 dark:border-[#262626] rounded-xl space-y-2">
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            {isEn ? 'No tasks in this view' : 'لا توجد مهام في هذا القسم حالياً'}
          </p>
          <p className="text-xs text-zinc-500">
            {isEn
              ? `Add a new task to earn +${taskReward} U (+${TASKS_MILESTONE_REWARD} U every ${TASKS_MILESTONE_STEP} tasks)`
              : `أضف مهمة جديدة لكسب +${taskReward} U (+${TASKS_MILESTONE_REWARD} U كل ${TASKS_MILESTONE_STEP} مهمات)`}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200 dark:divide-[#1f1f1f] border border-zinc-200 dark:border-[#222222] rounded-xl bg-white dark:bg-[#121212] overflow-hidden">
          {filteredTasks.map((task) => {
            const hasMedia = Boolean(task.mediaUrl);
            const isPreviewOpen = previewTaskId === task.id;
            const displayReward = task.completed ? task.reward : taskReward;
            return (
              <div
                key={task.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-[#171717] transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>
                      {task.kind === 'video'
                        ? isEn
                          ? 'Video / Link'
                          : 'فيديو / رابط'
                        : isEn
                        ? 'Message'
                        : 'رسالة'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-zinc-950 dark:text-white font-semibold">
                      +{formatU(displayReward)} U
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white leading-snug">
                    {task.message}
                  </p>
                  <p className="text-xs text-zinc-500">{task.title}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {hasMedia && (
                    <button
                      type="button"
                      onClick={() => setPreviewTaskId(isPreviewOpen ? null : task.id)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        isPreviewOpen
                          ? 'bg-zinc-200 border-zinc-950 text-zinc-950 dark:bg-[#262626] dark:border-white dark:text-white'
                          : 'bg-zinc-100 border-zinc-300 text-zinc-800 hover:border-zinc-500 dark:bg-[#181818] dark:border-[#2e2e2e] dark:text-zinc-200 dark:hover:border-zinc-400'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {isPreviewOpen
                          ? isEn
                            ? 'Hide Preview'
                            : 'إخفاء المعاينة'
                          : isEn
                          ? 'Preview / Play'
                          : 'معاينة / تشغيل'}
                      </span>
                    </button>
                  )}

                  {task.completed ? (
                    <span className="min-h-[42px] px-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      <Check className="w-4 h-4" />
                      <span>{isEn ? 'Completed' : 'مكتملة'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onRequestVerifyTaskWithPhoto
                          ? onRequestVerifyTaskWithPhoto(task)
                          : onRequestCompleteTask(task)
                      }
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      {task.kind === 'video' || hasMedia ? (
                        <>
                          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                          <span>{isEn ? 'Verify by Questions' : 'إتمام بالأسئلة'}</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-3.5 h-3.5 shrink-0" />
                          <span>{isEn ? 'Verify with Camera' : 'إتمام بالكاميرا'}</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    className="min-h-[42px] min-w-[42px] rounded-xl bg-zinc-100 dark:bg-[#161616] border border-zinc-200 dark:border-[#262626] hover:border-red-500 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label={isEn ? 'Delete Task' : 'حذف المهمة'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
