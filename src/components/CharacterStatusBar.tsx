import { Flame, CheckSquare, Briefcase, MoonStar, AlertTriangle, ShieldCheck } from 'lucide-react';
import {
  AppLanguage,
  HabitChallenge,
  PrayersMap,
  TaskItem,
  TransactionRecord,
} from '../types';

export type CharacterTargetTab = 'deeni' | 'tasks' | 'pomodoro';

interface CharacterStatusBarProps {
  prayers: PrayersMap;
  tasks: TaskItem[];
  completedTasksTotal: number;
  habitChallenges?: HabitChallenge[];
  pomodoroCompletedCount?: number;
  pomodoroTotalMinutes?: number;
  tasbihTotal?: number;
  transactions: TransactionRecord[];
  lang?: AppLanguage;
  onNavigate?: (tab: CharacterTargetTab) => void;
}

type PillarStatus = 'strong' | 'mid' | 'weak';

interface PillarItem {
  id: 'prayers' | 'tasks' | 'work' | 'discipline';
  label: string;
  valueLabel: string;
  statusLabel: string;
  status: PillarStatus;
  icon: typeof MoonStar;
  targetTab: CharacterTargetTab;
}

interface CharacterTierMeta {
  labelAr: string;
  labelEn: string;
  summaryAr: string;
  summaryEn: string;
  textColorClass: string;
  badgeClass: string;
  dotClass: string;
}

function getTierMeta(score: number): CharacterTierMeta {
  if (score >= 85) {
    return {
      labelAr: 'جامدة جداً',
      labelEn: 'Rock Solid',
      summaryAr: 'التزام ممتاز في الصلوات والمهام والعمل.',
      summaryEn: 'Outstanding discipline across prayers, tasks, and work.',
      textColorClass: 'text-emerald-600 dark:text-emerald-400',
      badgeClass:
        'bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
      dotClass: 'bg-emerald-500 border-white',
    };
  }
  if (score >= 70) {
    return {
      labelAr: 'جامدة',
      labelEn: 'Strong',
      summaryAr: 'ماشي بثبات وانضباط ممتاز، كمّل بنفس الهمة.',
      summaryEn: 'Strong momentum and solid consistency. Keep going.',
      textColorClass: 'text-emerald-600 dark:text-emerald-400',
      badgeClass:
        'bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300',
      dotClass: 'bg-emerald-400 border-white',
    };
  }
  if (score >= 50) {
    return {
      labelAr: 'متوسطة',
      labelEn: 'Average',
      summaryAr: 'بداية كويسة لكن لسه محتاج تركّز أكتر وتقفل المهام.',
      summaryEn: 'Decent balance, with room to tighten your consistency.',
      textColorClass: 'text-amber-600 dark:text-amber-400',
      badgeClass:
        'bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300',
      dotClass: 'bg-amber-400 border-white',
    };
  }
  if (score >= 30) {
    return {
      labelAr: 'هابدة',
      labelEn: 'Slacking',
      summaryAr: 'في إهمال واضح محتاج تعدّله دلوقتي قبل ما يزيد.',
      summaryEn: 'Noticeable neglect across key daily habits. Time to reset.',
      textColorClass: 'text-orange-600 dark:text-orange-400',
      badgeClass:
        'bg-orange-500/15 border border-orange-500/35 text-orange-700 dark:text-orange-300',
      dotClass: 'bg-orange-500 border-white',
    };
  }
  return {
    labelAr: 'هابدة جداً',
    labelEn: 'Off Track',
    summaryAr: 'إهمال كبير للصلوات أو المهام والعمل أو كسل واضح.',
    summaryEn: 'Major neglect in prayers, tasks, or work. Start small today.',
    textColorClass: 'text-red-600 dark:text-red-400',
    badgeClass:
      'bg-red-500/15 border border-red-500/40 text-red-700 dark:text-red-300',
    dotClass: 'bg-red-500 border-white',
  };
}

export function CharacterStatusBar({
  prayers,
  tasks,
  completedTasksTotal,
  habitChallenges = [],
  pomodoroCompletedCount = 0,
  pomodoroTotalMinutes = 0,
  tasbihTotal = 0,
  transactions,
  lang = 'ar',
  onNavigate,
}: CharacterStatusBarProps) {
  const isEn = lang === 'en';

  // 1) Prayers (40 pts)
  const prayerValues = Object.values(prayers);
  const prayedCount = prayerValues.filter(Boolean).length;
  const prayerScore = (prayedCount / 5) * 40;
  const prayerStatus: PillarStatus =
    prayedCount >= 4 ? 'strong' : prayedCount >= 2 ? 'mid' : 'weak';

  // 2) Tasks (30 pts)
  const totalTasks = tasks.length;
  const completedTasksNow = tasks.filter((t) => t.completed).length;
  const pendingTasksNow = totalTasks - completedTasksNow;
  let taskScore = 15;
  if (totalTasks > 0) {
    taskScore = (completedTasksNow / totalTasks) * 30;
  } else if (completedTasksTotal > 0) {
    taskScore = Math.min(30, 15 + completedTasksTotal * 3);
  } else {
    taskScore = 9;
  }
  const taskStatus: PillarStatus =
    totalTasks > 0
      ? completedTasksNow === totalTasks
        ? 'strong'
        : completedTasksNow > pendingTasksNow
        ? 'mid'
        : 'weak'
      : completedTasksTotal >= 3
      ? 'strong'
      : completedTasksTotal >= 1
      ? 'mid'
      : 'weak';

  // 3) Work & Focus + Habits (20 pts)
  const totalHabitCheckins = habitChallenges.reduce(
    (sum, h) => sum + (h.completedDayKeys?.length ?? 0),
    0
  );
  const totalRelapses = habitChallenges.reduce(
    (sum, h) => sum + (h.relapseCount ?? 0),
    0
  );
  const focusPoints = Math.min(12, pomodoroCompletedCount * 4);
  const habitPoints = Math.min(8, totalHabitCheckins * 2);
  const workScore = Math.max(0, Math.min(20, focusPoints + habitPoints - totalRelapses * 2));
  const workStatus: PillarStatus =
    workScore >= 13 ? 'strong' : workScore >= 6 ? 'mid' : 'weak';

  // 4) Discipline & Anti-Laziness (10 pts)
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentPenalties = transactions.filter((tx) => {
    if (tx.type !== 'penalty') return false;
    const ms = new Date(tx.timestamp).getTime();
    return Number.isFinite(ms) ? ms >= sevenDaysAgo : true;
  }).length;
  const tasbihBonus = tasbihTotal >= 100 ? 4 : tasbihTotal >= 33 ? 2 : 0;
  const disciplineScore = Math.max(
    0,
    Math.min(10, 6 + tasbihBonus - recentPenalties * 4 - totalRelapses * 2)
  );
  const disciplineStatus: PillarStatus =
    recentPenalties === 0 && totalRelapses === 0 && (tasbihTotal >= 33 || prayedCount >= 3)
      ? 'strong'
      : recentPenalties === 0 && totalRelapses <= 1
      ? 'mid'
      : 'weak';

  const rawScore = Math.round(prayerScore + taskScore + workScore + disciplineScore);
  const score = Math.max(0, Math.min(100, rawScore));
  const knobPosition = Math.max(3, Math.min(97, score));
  const tier = getTierMeta(score);

  const pillars: PillarItem[] = [
    {
      id: 'prayers',
      label: isEn ? 'Prayers' : 'الصلوات',
      valueLabel: `${prayedCount}/5`,
      statusLabel:
        prayerStatus === 'strong'
          ? isEn
            ? 'Consistent'
            : 'محافظ'
          : prayerStatus === 'mid'
          ? isEn
            ? 'Keep going'
            : 'مقصّر شوية'
          : isEn
          ? 'Neglected'
          : 'إهمال صلوات',
      status: prayerStatus,
      icon: MoonStar,
      targetTab: 'deeni',
    },
    {
      id: 'tasks',
      label: isEn ? 'Tasks' : 'المهام',
      valueLabel:
        totalTasks > 0
          ? `${completedTasksNow}/${totalTasks}`
          : `${completedTasksTotal}`,
      statusLabel:
        taskStatus === 'strong'
          ? isEn
            ? 'Crushed it'
            : 'منجز'
          : taskStatus === 'mid'
          ? isEn
            ? 'In progress'
            : 'متبقي مهام'
          : isEn
          ? 'Neglected'
          : 'إهمال مهمات',
      status: taskStatus,
      icon: CheckSquare,
      targetTab: 'tasks',
    },
    {
      id: 'work',
      label: isEn ? 'Work & Focus' : 'العمل والتركيز',
      valueLabel:
        pomodoroTotalMinutes > 0
          ? `${pomodoroCompletedCount} · ${pomodoroTotalMinutes}m`
          : `${pomodoroCompletedCount} ${isEn ? 'sess.' : 'جلسة'}`,
      statusLabel:
        workStatus === 'strong'
          ? isEn
            ? 'Productive'
            : 'شغال بجد'
          : workStatus === 'mid'
          ? isEn
            ? 'Warming up'
            : 'نص نص'
          : isEn
          ? 'Work neglect'
          : 'إهمال عمل',
      status: workStatus,
      icon: Briefcase,
      targetTab: 'pomodoro',
    },
    {
      id: 'discipline',
      label: isEn ? 'Activity' : 'الالتزام والنشاط',
      valueLabel:
        recentPenalties > 0 || totalRelapses > 0
          ? `${recentPenalties + totalRelapses} ${isEn ? 'slips' : 'مخالفة'}`
          : `${tasbihTotal} ${isEn ? 'dhikr' : 'تسبيحة'}`,
      statusLabel:
        disciplineStatus === 'strong'
          ? isEn
            ? 'Disciplined'
            : 'همة عالية'
          : disciplineStatus === 'mid'
          ? isEn
            ? 'Steady'
            : 'متوازن'
          : isEn
          ? 'Laziness'
          : 'كسل',
      status: disciplineStatus,
      icon: Flame,
      targetTab: 'tasks',
    },
  ];

  const weakReasons = pillars.filter((p) => p.status === 'weak').map((p) => p.statusLabel);

  return (
    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-3 transition-colors">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm min-w-0">
          {score >= 70 ? (
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className={`w-4 h-4 shrink-0 ${tier.textColorClass}`} />
          )}
          <span className="text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Character Meter:' : 'مقياس الشخصية:'}
          </span>
          <span
            className={`px-2 py-0.5 rounded-md text-xs font-bold ${tier.badgeClass}`}
          >
            {isEn ? tier.labelEn : tier.labelAr}
          </span>
        </div>

        <span
          dir="ltr"
          className={`font-mono-num text-xs sm:text-sm font-bold ${tier.textColorClass}`}
        >
          {score} / 100
        </span>
      </div>

      {/* Spectrum Labels */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-red-600 dark:text-red-400">
            {isEn ? 'Slacking' : 'هابدة'}
          </span>
          <span className="text-amber-600 dark:text-amber-400">
            {isEn ? 'Average' : 'متوسطة'}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400">
            {isEn ? 'Rock Solid' : 'جامدة'}
          </span>
        </div>

        {/* Bipolar Spectrum Bar with Live Marker */}
        <div
          role="progressbar"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={isEn ? 'Character discipline score' : 'مقياس شخصية الرجل بين هابدة وجامدة'}
          className="relative w-full h-3 rounded-full overflow-visible bg-zinc-200 dark:bg-[#1e1e1e]"
        >
          <div
            className={`w-full h-full rounded-full ${
              isEn
                ? 'bg-gradient-to-r from-red-600 via-amber-500 to-emerald-500'
                : 'bg-gradient-to-l from-red-600 via-amber-500 to-emerald-500'
            }`}
          />
          <span
            className={`absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 shadow-md transition-all duration-500 ${tier.dotClass}`}
            style={{
              insetInlineStart: `calc(${knobPosition}% - 10px)`,
            }}
          />
        </div>
      </div>

      {/* 4 Real-Data Breakdown Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          const borderClass =
            pillar.status === 'strong'
              ? 'border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/60'
              : pillar.status === 'mid'
              ? 'border-amber-500/25 bg-amber-500/5 hover:border-amber-500/50'
              : 'border-red-500/30 bg-red-500/5 hover:border-red-500/60';
          const statusColor =
            pillar.status === 'strong'
              ? 'text-emerald-600 dark:text-emerald-400'
              : pillar.status === 'mid'
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-red-600 dark:text-red-400';

          const content = (
            <>
              <div className="flex items-center justify-between gap-1.5">
                <Icon className={`w-3.5 h-3.5 shrink-0 ${statusColor}`} />
                <span
                  dir="ltr"
                  className="font-mono-num text-[10px] font-bold text-zinc-600 dark:text-zinc-300 truncate"
                >
                  {pillar.valueLabel}
                </span>
              </div>
              <p className="text-[11px] font-bold text-zinc-950 dark:text-white truncate mt-1">
                {pillar.label}
              </p>
              <p className={`text-[10px] font-bold truncate ${statusColor}`}>
                {pillar.statusLabel}
              </p>
            </>
          );

          if (onNavigate) {
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => onNavigate(pillar.targetTab)}
                className={`text-start p-2.5 rounded-lg border transition-colors cursor-pointer ${borderClass}`}
              >
                {content}
              </button>
            );
          }

          return (
            <div key={pillar.id} className={`p-2.5 rounded-lg border ${borderClass}`}>
              {content}
            </div>
          );
        })}
      </div>

      {/* Bottom Summary Line */}
      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
        {weakReasons.length > 0 ? (
          <>
            <span className="font-bold text-red-600 dark:text-red-400">
              {isEn ? 'Pulling you down: ' : 'أسباب الهبد الحالية: '}
            </span>
            <span>{weakReasons.join(isEn ? ' · ' : ' · ')}</span>
            <span className="mx-1.5 opacity-50">—</span>
            <span>{isEn ? tier.summaryEn : tier.summaryAr}</span>
          </>
        ) : (
          <span>{isEn ? tier.summaryEn : tier.summaryAr}</span>
        )}
      </p>
    </div>
  );
}
