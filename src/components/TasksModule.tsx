import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Film,
  Link2,
  MessageSquare,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { detectMediaPlatform, extractYouTubeEmbedUrl } from '../storage';
import { TaskItem, TaskKind } from '../types';

interface TasksModuleProps {
  tasks: TaskItem[];
  onCreateTask: (input: {
    title: string;
    message: string;
    kind: TaskKind;
    mediaUrl?: string;
    localFileName?: string;
    reward: number;
  }) => void;
  onRequestCompleteTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
}

export function TasksModule({
  tasks,
  onCreateTask,
  onRequestCompleteTask,
  onDeleteTask,
}: TasksModuleProps) {
  const [showCreator, setShowCreator] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [previewTaskId, setPreviewTaskId] = useState<string | null>(null);

  const [kind, setKind] = useState<TaskKind>('message');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [localFileName, setLocalFileName] = useState<string | undefined>(undefined);
  const [reward, setReward] = useState('75');
  const [formError, setFormError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setMediaUrl(objectUrl);
    setLocalFileName(file.name);
    setKind('video');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedReward = Number(reward);
    if (!message.trim()) {
      setFormError('يرجى كتابة نص المهمة أو الرسالة.');
      return;
    }
    if (!Number.isFinite(parsedReward) || parsedReward < 5 || parsedReward > 5000) {
      setFormError('يرجى تحديد مكافأة صالحة بين 5 و 5000 U.');
      return;
    }
    if (kind === 'video' && !mediaUrl.trim()) {
      setFormError('يرجى إدخال رابط فيديو (YouTube / TikTok / X / mp4) أو رفع ملف mp4.');
      return;
    }

    onCreateTask({
      title:
        title.trim() ||
        (kind === 'message' ? 'مهمة رسالة شخصية' : 'مهمة فيديو / رابط'),
      message: message.trim(),
      kind,
      mediaUrl: kind === 'video' ? mediaUrl.trim() : undefined,
      localFileName: kind === 'video' ? localFileName : undefined,
      reward: Math.round(parsedReward),
    });

    setTitle('');
    setMessage('');
    setMediaUrl('');
    setLocalFileName(undefined);
    setReward('75');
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
      <div className="bg-[#121212] border border-[#282828] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-zinc-300 font-semibold min-w-0">
            <Film className="w-4 h-4 shrink-0 text-white" />
            <span className="truncate">
              معاينة: {task.localFileName || task.title}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPreviewTaskId(null)}
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#1e1e1e] transition-colors cursor-pointer"
            aria-label="إغلاق المعاينة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {platform === 'mp4' ? (
          <video
            src={task.mediaUrl}
            controls
            playsInline
            className="w-full max-h-72 rounded-xl bg-black border border-[#242424]"
          />
        ) : platform === 'youtube' && ytEmbed ? (
          <div className="space-y-2">
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-[#242424]">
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
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                <span>فتح على YouTube</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#0a0a0a] border border-[#242424] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-zinc-400">
                {platform === 'tiktok'
                  ? 'مقطع TikTok'
                  : platform === 'x'
                  ? 'منشور / فيديو X (Twitter)'
                  : 'رابط وسائط خارجي'}
              </p>
              <p dir="ltr" className="text-xs font-mono-num text-zinc-300 truncate text-left">
                {task.mediaUrl}
              </p>
            </div>
            <a
              href={task.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white text-black text-xs font-bold hover:bg-zinc-200 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>مشاهدة الرابط</span>
            </a>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="bg-[#0e0e0e] border border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            مهامي الشخصية والفيديوهات
          </h2>
          <p className="text-xs text-zinc-400">
            أضف مهامك الشخصية (رسائل أو روابط/فيديو) · إتمام أي مهمة يتطلب تأكيد القسم
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreator((prev) => !prev)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-black text-xs sm:text-sm font-bold hover:bg-zinc-200 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          {showCreator ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showCreator ? 'إغلاق النموذج' : 'إضافة مهمة'}</span>
        </button>
      </div>

      {showCreator && (
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 rounded-xl bg-[#131313] border border-[#2b2b2b] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-white">إنشاء مهمة شخصية</span>
            <div className="flex items-center gap-1 p-1 bg-[#1b1b1b] rounded-xl border border-[#2a2a2a]">
              <button
                type="button"
                onClick={() => setKind('message')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  kind === 'message'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>رسالة نصية</span>
              </button>
              <button
                type="button"
                onClick={() => setKind('video')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  kind === 'video'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>فيديو / رابط</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="task-title" className="block text-xs text-zinc-300 font-semibold">
                عنوان المهمة (اختياري)
              </label>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: مهمة المذاكرة المسائية"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0b0b0b] border border-[#2a2a2a] text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-reward" className="block text-xs text-zinc-300 font-semibold">
                المكافأة (U)
              </label>
              <input
                id="task-reward"
                type="number"
                min={5}
                max={5000}
                dir="ltr"
                value={reward}
                onChange={(e) => setReward(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0b0b0b] border border-[#2a2a2a] text-white text-sm font-mono-num text-left focus:outline-none focus:border-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-message" className="block text-xs text-zinc-300 font-semibold">
              نص الرسالة أو وصف المهمة
            </label>
            <textarea
              id="task-message"
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="مثال: ذاكر، أو شاهد المقطع وأنجز التمرين"
              className="w-full px-3 py-2.5 rounded-xl bg-[#0b0b0b] border border-[#2a2a2a] text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-white resize-none"
            />
          </div>

          {kind === 'video' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-[#0b0b0b] border border-[#242424]">
              <div className="space-y-1.5">
                <label htmlFor="task-url" className="block text-xs text-zinc-300 font-semibold">
                  رابط فيديو (TikTok / YouTube / X / .mp4)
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
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-xs font-mono-num text-left placeholder:text-zinc-600 focus:outline-none focus:border-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="min-h-[40px] px-3 py-2 rounded-lg bg-[#171717] border border-[#2c2c2c] hover:border-white/50 text-xs font-semibold text-zinc-200 inline-flex items-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>أو اختر ملف فيديو mp4. من جهازك</span>
                  <input
                    type="file"
                    accept="video/mp4,video/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {localFileName && (
                  <span className="text-xs text-emerald-400 font-mono-num truncate max-w-[200px]">
                    تم إرفاق: {localFileName}
                  </span>
                )}
              </div>
            </div>
          )}

          {formError && (
            <p className="text-xs font-semibold text-red-400" role="alert">
              {formError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-black font-bold text-sm hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              حفظ المهمة
            </button>
          </div>
        </form>
      )}

      {activePreviewTask && renderMediaPreview(activePreviewTask)}

      <div className="flex items-center gap-1.5">
        {[
          { id: 'all', label: `الكل (${tasks.length})` },
          { id: 'pending', label: `قيد التنفيذ (${tasks.filter((t) => !t.completed).length})` },
          { id: 'completed', label: `مكتملة (${tasks.filter((t) => t.completed).length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id as 'all' | 'pending' | 'completed')}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab.id
                ? 'bg-white text-black'
                : 'bg-[#151515] text-zinc-400 hover:text-white border border-[#262626]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[#262626] rounded-xl space-y-2">
          <p className="text-sm font-semibold text-zinc-300">لا توجد مهام في هذا القسم حالياً</p>
          <p className="text-xs text-zinc-500">أضف مهمة جديدة للبدء وكسب U</p>
        </div>
      ) : (
        <div className="divide-y divide-[#1f1f1f] border border-[#222222] rounded-xl bg-[#121212] overflow-hidden">
          {filteredTasks.map((task) => {
            const hasMedia = Boolean(task.mediaUrl);
            const isPreviewOpen = previewTaskId === task.id;
            return (
              <div
                key={task.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#171717] transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span>{task.kind === 'video' ? 'فيديو / رابط' : 'رسالة'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-white font-semibold">
                      +{task.reward} U
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-bold text-white leading-snug">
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
                          ? 'bg-[#262626] border-white text-white'
                          : 'bg-[#181818] border-[#2e2e2e] text-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isPreviewOpen ? 'إخفاء المعاينة' : 'معاينة / تشغيل'}</span>
                    </button>
                  )}

                  {task.completed ? (
                    <span className="min-h-[42px] px-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 whitespace-nowrap">
                      <Check className="w-4 h-4" />
                      <span>مكتملة</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestCompleteTask(task)}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-white text-black text-xs font-bold hover:bg-zinc-200 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                    >
                      إتمام المهمة
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    className="min-h-[42px] min-w-[42px] rounded-xl bg-[#161616] border border-[#262626] hover:border-red-700 text-zinc-500 hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="حذف المهمة"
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
