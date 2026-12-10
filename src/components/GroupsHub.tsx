import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Coins,
  Crown,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Swords,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { formatU, GROUP_INITIAL_TREASURY } from '../storage';
import {
  AppLanguage,
  GroupCategory,
  GroupMemberRecord,
  GroupRecord,
  GroupTaskKind,
  GroupTaskRecord,
  MemberProfile,
} from '../types';
import { UserAvatar } from './UserAvatar';

interface GroupsHubProps {
  currentMemberUid: string;
  currentBalance: number;
  isAdmin: boolean;
  allMembers: MemberProfile[];
  groups: GroupRecord[];
  activeGroupId: string | null;
  activeGroupMembers: GroupMemberRecord[];
  activeGroupTasks: GroupTaskRecord[];
  lang: AppLanguage;
  onSelectGroup: (groupId: string | null) => void;
  onCreateGroup: (input: {
    name: string;
    description: string;
    category: GroupCategory;
    initialMemberUids: string[];
    coModUid: string;
  }) => Promise<string | null> | string | null;
  onAddGroupMember: (
    group: GroupRecord,
    member: MemberProfile
  ) => Promise<string | null> | string | null;
  onRemoveGroupMember: (
    group: GroupRecord,
    targetUid: string
  ) => Promise<string | null> | string | null;
  onLeaveGroup: (group: GroupRecord) => Promise<string | null> | string | null;
  onSetGroupCoMod: (
    group: GroupRecord,
    nextCoModUid: string
  ) => Promise<string | null> | string | null;
  onTopUpTreasury: (
    group: GroupRecord,
    amount: number
  ) => Promise<string | null> | string | null;
  onDeleteGroup: (group: GroupRecord) => Promise<string | null> | string | null;
  onCreateGroupTask: (input: {
    group: GroupRecord;
    kind: GroupTaskKind;
    title: string;
    description: string;
    reward: number;
  }) => Promise<string | null> | string | null;
  onToggleGroupTaskActive: (
    group: GroupRecord,
    task: GroupTaskRecord
  ) => Promise<string | null> | string | null;
  onDeleteGroupTask: (
    group: GroupRecord,
    taskId: string
  ) => Promise<string | null> | string | null;
  onRequestCompleteGroupTask: (group: GroupRecord, task: GroupTaskRecord) => void;
}

type GroupInnerTab = 'tasks' | 'members';
type TaskFilter = 'open' | 'completed' | 'all';

export function GroupsHub({
  currentMemberUid,
  currentBalance,
  isAdmin,
  allMembers,
  groups,
  activeGroupId,
  activeGroupMembers,
  activeGroupTasks,
  lang,
  onSelectGroup,
  onCreateGroup,
  onAddGroupMember,
  onRemoveGroupMember,
  onLeaveGroup,
  onSetGroupCoMod,
  onTopUpTreasury,
  onDeleteGroup,
  onCreateGroupTask,
  onToggleGroupTaskActive,
  onDeleteGroupTask,
  onRequestCompleteGroupTask,
}: GroupsHubProps) {
  const isEn = lang === 'en';

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupCategory, setGroupCategory] = useState<GroupCategory>('students');
  const [selectedInitialUids, setSelectedInitialUids] = useState<string[]>([]);
  const [optionalCoModUid, setOptionalCoModUid] = useState('');
  const [createMemberSearch, setCreateMemberSearch] = useState('');

  const [groupSearch, setGroupSearch] = useState('');
  const [innerTab, setInnerTab] = useState<GroupInnerTab>('tasks');
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('open');

  // New group task/challenge form
  const [taskKind, setTaskKind] = useState<GroupTaskKind>('task');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskReward, setTaskReward] = useState('25');

  // Add member inside active group
  const [addMemberSearch, setAddMemberSearch] = useState('');

  // Top-up treasury form
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('100');

  // Confirm delete group inline (no window.confirm)
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const otherAvailableMembers = useMemo(
    () => allMembers.filter((m) => m.uid !== currentMemberUid),
    [allMembers, currentMemberUid]
  );

  const memberAvatarMap = useMemo(() => {
    const map = new Map<string, string | undefined>();
    for (const m of allMembers) {
      map.set(m.uid, m.avatar);
    }
    return map;
  }, [allMembers]);

  const filteredCreateMembers = useMemo(() => {
    const q = createMemberSearch.trim().toLowerCase().replace(/^@/, '');
    if (!q) return otherAvailableMembers;
    return otherAvailableMembers.filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.username.toLowerCase().includes(q)
    );
  }, [otherAvailableMembers, createMemberSearch]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null,
    [groups, activeGroupId]
  );

  useEffect(() => {
    if (!activeGroupId && groups.length > 0) {
      onSelectGroup(groups[0].id);
    }
  }, [activeGroupId, groups, onSelectGroup]);

  useEffect(() => {
    setFormError(null);
    setConfirmDeleteGroupId(null);
    setShowTopUp(false);
  }, [activeGroup?.id, innerTab, showCreateForm]);

  const filteredGroups = useMemo(() => {
    const q = groupSearch.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.leaderUsername.toLowerCase().includes(q)
    );
  }, [groups, groupSearch]);

  const isLeader = Boolean(activeGroup && activeGroup.leaderUid === currentMemberUid);
  const isCoMod = Boolean(
    activeGroup && activeGroup.coModUid && activeGroup.coModUid === currentMemberUid
  );
  const canManageTasks = isLeader || isCoMod;

  const filteredTasks = useMemo(() => {
    return activeGroupTasks.filter((t) => {
      const doneByMe = t.completedByUids.includes(currentMemberUid);
      if (taskFilter === 'open') return t.active && !doneByMe;
      if (taskFilter === 'completed') return doneByMe;
      return true;
    });
  }, [activeGroupTasks, taskFilter, currentMemberUid]);

  const membersNotInActiveGroup = useMemo(() => {
    if (!activeGroup) return [];
    const currentSet = new Set(activeGroup.memberUids);
    const q = addMemberSearch.trim().toLowerCase().replace(/^@/, '');
    return otherAvailableMembers
      .filter((m) => !currentSet.has(m.uid))
      .filter((m) =>
        q
          ? m.name.toLowerCase().includes(q) || m.username.toLowerCase().includes(q)
          : true
      );
  }, [activeGroup, otherAvailableMembers, addMemberSearch]);

  const categoryLabel = (cat: GroupCategory) => {
    if (isEn) {
      return cat === 'students'
        ? 'Students & Homework'
        : cat === 'tasks'
        ? 'Tasks Team'
        : 'Challenges';
    }
    return cat === 'students'
      ? 'طلاب وواجبات'
      : cat === 'tasks'
      ? 'فريق مهام'
      : 'تحديات';
  };

  const toggleInitialMember = (uid: string) => {
    setSelectedInitialUids((prev) => {
      if (prev.includes(uid)) {
        if (optionalCoModUid === uid) setOptionalCoModUid('');
        return prev.filter((id) => id !== uid);
      }
      if (prev.length >= 49) return prev;
      return [...prev, uid];
    });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      setFormError(isEn ? 'Please enter a group name.' : 'يرجى إدخال اسم الجروب.');
      return;
    }
    setFormError(null);
    setBusy(true);
    const err = await onCreateGroup({
      name: groupName.trim(),
      description: groupDesc.trim(),
      category: groupCategory,
      initialMemberUids: selectedInitialUids,
      coModUid: optionalCoModUid,
    });
    setBusy(false);
    if (err) {
      setFormError(err);
      return;
    }
    setGroupName('');
    setGroupDesc('');
    setGroupCategory('students');
    setSelectedInitialUids([]);
    setOptionalCoModUid('');
    setCreateMemberSearch('');
    setShowCreateForm(false);
  };

  const handleAddTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const rewardNum = Number(taskReward);
    if (!taskTitle.trim() || !taskDesc.trim()) {
      setFormError(
        isEn
          ? 'Please enter task/challenge title and details.'
          : 'يرجى إدخال عنوان وتفاصيل المهمة أو التحدي.'
      );
      return;
    }
    if (!Number.isFinite(rewardNum) || rewardNum <= 0 || rewardNum > 10000) {
      setFormError(
        isEn
          ? 'Reward must be between 0.01 and 10,000 U.'
          : 'يجب أن تكون المكافأة بين 0.01 و 10,000 U.'
      );
      return;
    }
    setFormError(null);
    setBusy(true);
    const err = await onCreateGroupTask({
      group: activeGroup,
      kind: taskKind,
      title: taskTitle.trim(),
      description: taskDesc.trim(),
      reward: rewardNum,
    });
    setBusy(false);
    if (err) {
      setFormError(err);
      return;
    }
    setTaskTitle('');
    setTaskDesc('');
    setTaskReward('25');
  };

  const handleTopUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const amt = Number(topUpAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError(isEn ? 'Enter a valid amount.' : 'أدخل مبلغاً صحيحاً.');
      return;
    }
    if (!isAdmin && amt > currentBalance) {
      setFormError(isEn ? 'Insufficient wallet balance.' : 'رصيد محفظتك لا يكفي.');
      return;
    }
    setFormError(null);
    setBusy(true);
    const err = await onTopUpTreasury(activeGroup, amt);
    setBusy(false);
    if (err) {
      setFormError(err);
      return;
    }
    setShowTopUp(false);
    setTopUpAmount('100');
  };

  const coModMember = activeGroup?.coModUid
    ? activeGroupMembers.find((m) => m.uid === activeGroup.coModUid)
    : undefined;

  const treasuryPercent = activeGroup
    ? Math.min(
        100,
        Math.round(
          (activeGroup.treasuryBalance /
            Math.max(activeGroup.initialGrant || GROUP_INITIAL_TREASURY, 1)) *
            100
        )
      )
    : 0;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-zinc-50 dark:bg-[#0b0b0b] bg-dotted-grid p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-zinc-500 dark:text-zinc-400">
              <BookOpen className="w-4 h-4" />
              <span>{isEn ? 'Study & Task Groups' : 'جروبات الأعضاء والطلاب'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-white">
              {isEn
                ? 'Organize Homework, Tasks & Group Challenges'
                : 'أنشئ جروباً لإنجاز الواجبات والمهام والتحديات'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              {isEn
                ? `Every new group starts with a ${formatU(GROUP_INITIAL_TREASURY)} U treasury for tasks & challenges. Leaders have scoped group permissions, can remove members, and can assign an optional co-moderator.`
                : `يبدأ كل جروب جديد برصيد تأسيسي ${formatU(GROUP_INITIAL_TREASURY)} U لتمويل المهمات والتحديات. يتمتع مدير الجروب بصلاحيات محدودة داخل الجروب فقط مع إمكانية إخراج أي عضو وتعيين مساعد مشرف اختياري.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#121212] text-center">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'My Groups' : 'جروباتي'}
              </p>
              <p className="font-mono-num text-base font-bold text-zinc-950 dark:text-white">
                {groups.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>
                {showCreateForm
                  ? isEn
                    ? 'Close Form'
                    : 'إغلاق النموذج'
                  : isEn
                  ? 'Create Group (+1,000 U)'
                  : 'إنشاء جروب (1,000 U)'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Expandable Create Group Panel */}
      {showCreateForm && (
        <section className="rounded-2xl border-2 border-zinc-950 dark:border-white/75 bg-white dark:bg-[#0d0d0d] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Create New Group' : 'إنشاء جروب جديد'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? `Includes ${formatU(GROUP_INITIAL_TREASURY)} U starter group treasury · Scoped leader controls`
                  : `يُفتح برصيد ${formatU(GROUP_INITIAL_TREASURY)} U داخل خزينة الجروب · صلاحيات مدير محدودة`}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-mono-num text-xs font-bold">
              <Coins className="w-4 h-4" />
              <span>{formatU(GROUP_INITIAL_TREASURY)} U</span>
            </div>
          </div>

          {formError && (
            <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs font-bold text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Group Name' : 'اسم الجروب'}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g., Math Homework Squad'
                      : 'مثال: جروب مذاكرة وواجبات'
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-[#141414] border border-zinc-200 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Group Type' : 'نوع الجروب'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['students', 'tasks', 'challenges'] as GroupCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGroupCategory(cat)}
                      className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        groupCategory === cat
                          ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                          : 'bg-zinc-50 dark:bg-[#141414] border-zinc-200 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {categoryLabel(cat)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Description & Rules (Optional)' : 'وصف الجروب وأهدافه (اختياري)'}
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                placeholder={
                  isEn
                    ? 'Explain what homework, daily tasks, or challenges members will complete here...'
                    : 'اكتب هدف الجروب والواجبات أو المهام المطلوبة من الأعضاء/الطلاب...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#141414] border border-zinc-200 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
              />
            </div>

            {/* Select Initial Members + Optional Assistant Moderator */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2 rounded-xl border border-zinc-200 dark:border-[#262626] bg-zinc-50/70 dark:bg-[#121212] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    {isEn
                      ? `Add Members / Students (${selectedInitialUids.length} selected)`
                      : `إضافة أعضاء / طلاب (${selectedInitialUids.length} مختار)`}
                  </span>
                  <div className="relative w-44">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={createMemberSearch}
                      onChange={(e) => setCreateMemberSearch(e.target.value)}
                      placeholder={isEn ? 'Filter...' : 'بحث...'}
                      className="w-full min-h-[32px] ps-8 pe-2.5 py-1 rounded-lg bg-white dark:bg-[#191919] border border-zinc-200 dark:border-[#2e2e2e] text-xs text-zinc-950 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                {filteredCreateMembers.length === 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 py-3 text-center">
                    {isEn
                      ? 'No other members available yet — you can add them later anytime.'
                      : 'لا يوجد أعضاء آخرون حالياً — يمكنك إضافتهم لاحقاً بعد إنشاء الجروب.'}
                  </p>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pe-1">
                    {filteredCreateMembers.map((m) => {
                      const picked = selectedInitialUids.includes(m.uid);
                      return (
                        <button
                          key={m.uid}
                          type="button"
                          onClick={() => toggleInitialMember(m.uid)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-start text-xs transition-colors cursor-pointer ${
                            picked
                              ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-black font-bold'
                              : 'border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#171717] text-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          <span className="truncate">
                            {m.face || '·‿·'} {m.name}{' '}
                            <span dir="ltr" className="opacity-70 font-mono-num">
                              @{m.username}
                            </span>
                          </span>
                          {picked ? (
                            <Check className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 shrink-0 opacity-60" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Optional Assistant Moderator Selector */}
              <div className="space-y-2 rounded-xl border border-zinc-200 dark:border-[#262626] bg-zinc-50/70 dark:bg-[#121212] p-3.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                    <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                      {isEn
                        ? 'Assistant Moderator (Optional — Not Required)'
                        : 'مساعد مشرف (اختياري وليس إجباري)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Leave blank to manage alone, or pick one selected member to help add tasks/challenges and manage regular members.'
                      : 'يمكنك تركه بدون اختيار أو تعيين أحد الأعضاء المختارين لمساعدتك في إضافة المهام وإدارة الأعضاء.'}
                  </p>
                  <select
                    value={optionalCoModUid}
                    onChange={(e) => setOptionalCoModUid(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#191919] border border-zinc-200 dark:border-[#2e2e2e] text-xs font-semibold text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                  >
                    <option value="">
                      {isEn
                        ? 'No assistant moderator (Optional)'
                        : 'بدون مساعد مشرف (اختياري)'}
                    </option>
                    {otherAvailableMembers
                      .filter((m) => selectedInitialUids.includes(m.uid))
                      .map((m) => (
                        <option key={m.uid} value={m.uid}>
                          {m.name} (@{m.username})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-zinc-300 dark:border-[#343434] text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    {isEn ? 'Cancel' : 'إلغاء'}
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {isEn
                        ? 'Create Group (1,000 U)'
                        : 'إنشاء الجروب بـ 1,000 U'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Main Split Workspace: Groups Directory + Active Group Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Start Column: User's Groups */}
        <section className="lg:col-span-4 rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#0c0c0c] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Your Groups' : 'قائمة الجروبات'}
            </h3>
            <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
              {filteredGroups.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              placeholder={isEn ? 'Search groups...' : 'ابحث في الجروبات...'}
              className="w-full min-h-[40px] ps-10 pe-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-[#141414] border border-zinc-200 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
            />
          </div>

          {filteredGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 dark:border-[#2d2d2d] p-6 text-center space-y-3">
              <Users className="w-7 h-7 mx-auto text-zinc-400 dark:text-zinc-500" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  {isEn ? 'No groups yet' : 'لا توجد جروبات بعد'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'Create your first group with 1,000 U treasury or wait for a leader to add you.'
                    : 'أنشئ أول جروب لك برصيد 1,000 U لإضافة الواجبات والتحديات لأصدقائك أو طلابك.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isEn ? 'Create Group' : 'إنشاء جروب الآن'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pe-1">
              {filteredGroups.map((g) => {
                const isSelected = activeGroup?.id === g.id;
                const roleLabel =
                  g.leaderUid === currentMemberUid
                    ? isEn
                      ? 'Leader'
                      : 'مدير الجروب'
                    : g.coModUid === currentMemberUid
                    ? isEn
                      ? 'Co-Mod'
                      : 'مساعد مشرف'
                    : isEn
                    ? 'Member'
                    : 'عضو';
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSelectGroup(g.id)}
                    className={`w-full text-start rounded-xl p-3.5 border transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'border-zinc-950 bg-zinc-100 dark:border-white dark:bg-[#171717]'
                        : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-400 dark:border-[#262626] dark:bg-[#111111] dark:hover:border-[#444444]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                        {g.name}
                      </h4>
                      <span className="font-mono-num text-xs font-bold text-zinc-950 dark:text-white shrink-0">
                        {formatU(g.treasuryBalance)} U
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span>{categoryLabel(g.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{roleLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {g.memberUids.length} {isEn ? 'members' : 'أعضاء'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right/End Column: Active Group Workspace */}
        <section className="lg:col-span-8 space-y-6">
          {!activeGroup ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-[#2a2a2a] bg-zinc-50/70 dark:bg-[#0b0b0b] p-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 mx-auto text-zinc-400 dark:text-zinc-500" />
              <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Select or Create a Group' : 'اختر جروباً أو أنشئ جروباً جديداً'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                {isEn
                  ? 'Group leaders can add tasks & challenges backed by the 1,000 U group pool, invite/remove members, and optionally appoint an assistant moderator.'
                  : 'يمكن لمدير الجروب إضافة مهام وواجبات وتحديات من رصيد الـ 1,000 U، وإضافة أو إخراج الأعضاء، وتعيين مساعد مشرف اختياري.'}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#0c0c0c] p-5 sm:p-6 space-y-5">
              {/* Group Top Banner & Treasury */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-[#222222]">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>{categoryLabel(activeGroup.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isEn ? 'Leader' : 'المدير'}: @{activeGroup.leaderUsername}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {coModMember
                        ? `${isEn ? 'Co-Mod' : 'المساعد'}: @${coModMember.username}`
                        : isEn
                        ? 'No Co-Mod (Optional)'
                        : 'بدون مساعد مشرف (اختياري)'}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-zinc-950 dark:text-white">
                    {activeGroup.name}
                  </h3>
                  {activeGroup.description && (
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
                      {activeGroup.description}
                    </p>
                  )}
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 pt-1">
                    {isEn
                      ? 'Scoped authority: Leader & optional Co-Mod only manage tasks, challenges, and membership inside this group.'
                      : 'صلاحيات محدودة: يقتصر تحكم مدير الجروب (والمساعد الاختياري) على مهام وتحديات وأعضاء هذا الجروب فقط.'}
                  </p>
                </div>

                {/* Group Treasury Card */}
                <div className="w-full sm:w-64 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#131313] p-4 space-y-2.5 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Group Treasury' : 'خزينة الجروب'}</span>
                    </span>
                    {isLeader && (
                      <button
                        type="button"
                        onClick={() => setShowTopUp((v) => !v)}
                        className="text-[11px] font-bold text-zinc-950 dark:text-white underline underline-offset-4 cursor-pointer"
                      >
                        {showTopUp
                          ? isEn
                            ? 'Close'
                            : 'إغلاق'
                          : isEn
                          ? '+ Top Up'
                          : '+ دعم الخزينة'}
                      </button>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono-num text-2xl font-bold text-zinc-950 dark:text-white">
                      {formatU(activeGroup.treasuryBalance)} U
                    </span>
                    <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                      / {formatU(activeGroup.initialGrant)} U
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-[#262626] overflow-hidden">
                    <div
                      className="h-full bg-zinc-950 dark:bg-white transition-all"
                      style={{ width: `${treasuryPercent}%` }}
                    />
                  </div>
                  {showTopUp && isLeader && (
                    <form onSubmit={handleTopUpSubmit} className="pt-1 flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={topUpAmount}
                        onChange={(e) => setTopUpAmount(e.target.value)}
                        className="w-24 min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#1b1b1b] border border-zinc-300 dark:border-[#343434] font-mono-num text-xs text-zinc-950 dark:text-white"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="flex-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold cursor-pointer"
                      >
                        {isEn ? 'Add U' : 'تحويل'}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs font-bold text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              {/* Active Group Inner Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInnerTab('tasks')}
                    className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                      innerTab === 'tasks'
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-zinc-50 dark:bg-[#141414] border-zinc-200 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <Swords className="w-4 h-4" />
                    <span>
                      {isEn
                        ? `Tasks & Challenges (${activeGroupTasks.length})`
                        : `المهام والتحديات (${activeGroupTasks.length})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInnerTab('members')}
                    className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                      innerTab === 'members'
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-zinc-50 dark:bg-[#141414] border-zinc-200 dark:border-[#2c2c2c] text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>
                      {isEn
                        ? `Members & Roles (${activeGroupMembers.length})`
                        : `الأعضاء والصلاحيات (${activeGroupMembers.length})`}
                    </span>
                  </button>
                </div>

                {!isLeader && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await onLeaveGroup(activeGroup);
                      setBusy(false);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-zinc-300 dark:border-[#343434] text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                  >
                    {isEn ? 'Leave Group' : 'مغادرة الجروب'}
                  </button>
                )}
              </div>

              {/* Tab 1: Group Tasks & Challenges */}
              {innerTab === 'tasks' && (
                <div className="space-y-5">
                  {canManageTasks && (
                    <form
                      onSubmit={handleAddTaskSubmit}
                      className="rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#121212] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-950 dark:text-white">
                          {isEn
                            ? 'Publish Homework / Task or Challenge (Funded by Group Treasury)'
                            : 'إضافة واجب / مهمة أو تحدي جديد (تُصرف مكافأته من خزينة الجروب)'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setTaskKind('task')}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                              taskKind === 'task'
                                ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                                : 'bg-white dark:bg-[#191919] border-zinc-200 dark:border-[#2e2e2e] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            {isEn ? 'Task / Homework' : 'مهمة / واجب'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setTaskKind('challenge')}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                              taskKind === 'challenge'
                                ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                                : 'bg-white dark:bg-[#191919] border-zinc-200 dark:border-[#2e2e2e] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            {isEn ? 'Challenge' : 'تحدي'}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <input
                          type="text"
                          maxLength={100}
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          placeholder={
                            taskKind === 'challenge'
                              ? isEn
                                ? 'Challenge title...'
                                : 'عنوان التحدي...'
                              : isEn
                              ? 'Homework / task title...'
                              : 'عنوان الواجب أو المهمة...'
                          }
                          className="sm:col-span-8 min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                        />
                        <div className="sm:col-span-4 relative">
                          <input
                            type="number"
                            min="0.1"
                            max="10000"
                            step="0.5"
                            value={taskReward}
                            onChange={(e) => setTaskReward(e.target.value)}
                            className="w-full min-h-[40px] px-3.5 pe-10 py-2 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] font-mono-num text-sm font-bold text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                          />
                          <span className="absolute top-1/2 -translate-y-1/2 end-3 text-xs font-mono-num font-bold text-zinc-500">
                            U
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          maxLength={300}
                          value={taskDesc}
                          onChange={(e) => setTaskDesc(e.target.value)}
                          placeholder={
                            isEn
                              ? 'Instructions or details for group members...'
                              : 'تفاصيل التنفيذ أو شروط تسليم الواجب / التحدي...'
                          }
                          className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#181818] border border-zinc-200 dark:border-[#2e2e2e] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="min-h-[40px] px-5 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          <Plus className="w-4 h-4" />
                          <span>{isEn ? 'Publish' : 'إضافة للجروب'}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Task Filters */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'open', ar: 'المتاحة', en: 'Open' },
                          { id: 'completed', ar: 'أتممتها', en: 'Completed' },
                          { id: 'all', ar: 'الكل', en: 'All' },
                        ] as { id: TaskFilter; ar: string; en: string }[]
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setTaskFilter(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            taskFilter === tab.id
                              ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                              : 'bg-zinc-100 dark:bg-[#161616] text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {isEn ? tab.en : tab.ar}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tasks List */}
                  {filteredTasks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-300 dark:border-[#2c2c2c] p-6 text-center space-y-1">
                      <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                        {isEn ? 'No tasks in this view yet' : 'لا توجد مهام أو تحديات هنا بعد'}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {canManageTasks
                          ? isEn
                            ? 'Use the form above to add homework, tasks, or challenges funded by the group treasury.'
                            : 'استخدم النموذج بالأعلى لإضافة واجبات أو مهمات أو تحديات بعملة الجروب.'
                          : isEn
                          ? 'When your group leader adds tasks or challenges, they will appear here.'
                          : 'عندما يضيف مدير الجروب مهام أو تحديات ستظهر هنا فوراً.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredTasks.map((task) => {
                        const completedByMe = task.completedByUids.includes(currentMemberUid);
                        const isCreator = task.createdByUid === currentMemberUid;
                        const canComplete =
                          task.active &&
                          !completedByMe &&
                          !isCreator &&
                          activeGroup.treasuryBalance >= task.reward;
                        const canDeleteTask =
                          isLeader || (isCoMod && task.createdByUid === currentMemberUid);

                        return (
                          <div
                            key={task.id}
                            className="rounded-xl border border-zinc-200 dark:border-[#282828] bg-zinc-50/60 dark:bg-[#121212] p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                                  <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                    {task.kind === 'challenge'
                                      ? isEn
                                        ? 'Challenge'
                                        : 'تحدي'
                                      : isEn
                                      ? 'Task / Homework'
                                      : 'مهمة / واجب'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>@{task.createdByUsername}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono-num">
                                    {task.completedByUids.length}{' '}
                                    {isEn ? 'completed' : 'أتمّها'}
                                  </span>
                                  {!task.active && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                                        {isEn ? 'Paused' : 'متوقفة'}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <h4 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                                  {task.title}
                                </h4>
                                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
                                  {task.description}
                                </p>
                              </div>

                              <div className="text-end shrink-0">
                                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-mono-num text-xs font-bold">
                                  <Coins className="w-3.5 h-3.5" />
                                  <span>+{formatU(task.reward)} U</span>
                                </div>
                                <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">
                                  {formatTimestampLocalized(task.createdAt, lang)}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {completedByMe ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-700/60 dark:text-emerald-300 text-xs font-bold">
                                    <Check className="w-3.5 h-3.5" />
                                    <span>
                                      {isEn ? 'Completed & Paid' : 'تم الإتمام واستلام المكافأة'}
                                    </span>
                                  </span>
                                ) : isCreator ? (
                                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                                    {isEn
                                      ? 'Created by you · Awaiting members'
                                      : 'مهمة من إنشائك · متاحة لأعضاء الجروب'}
                                  </span>
                                ) : !task.active ? (
                                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                                    {isEn ? 'Paused by leader' : 'أوقفها المشرف مؤقتاً'}
                                  </span>
                                ) : activeGroup.treasuryBalance < task.reward ? (
                                  <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                                    {isEn
                                      ? 'Treasury balance insufficient for this reward'
                                      : 'رصيد خزينة الجروب لا يكفي لهذه المكافأة حالياً'}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!canComplete}
                                    onClick={() =>
                                      onRequestCompleteGroupTask(activeGroup, task)
                                    }
                                    className="min-h-[40px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
                                  >
                                    <Award className="w-4 h-4" />
                                    <span>
                                      {isEn
                                        ? `Complete & Claim +${formatU(task.reward)} U`
                                        : `أتممت التنفيذ واستلم +${formatU(task.reward)} U`}
                                    </span>
                                  </button>
                                )}
                              </div>

                              {canManageTasks && (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={async () => {
                                      setBusy(true);
                                      await onToggleGroupTaskActive(activeGroup, task);
                                      setBusy(false);
                                    }}
                                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-[#343434] bg-white dark:bg-[#171717] text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    {task.active ? (
                                      <>
                                        <PauseCircle className="w-3.5 h-3.5" />
                                        <span>{isEn ? 'Pause' : 'إيقاف'}</span>
                                      </>
                                    ) : (
                                      <>
                                        <PlayCircle className="w-3.5 h-3.5" />
                                        <span>{isEn ? 'Resume' : 'تفعيل'}</span>
                                      </>
                                    )}
                                  </button>
                                  {canDeleteTask && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={async () => {
                                        setBusy(true);
                                        await onDeleteGroupTask(activeGroup, task.id);
                                        setBusy(false);
                                      }}
                                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-[#343434] bg-white dark:bg-[#171717] text-xs font-semibold text-zinc-600 hover:text-red-600 hover:border-red-500 dark:text-zinc-400 dark:hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>{isEn ? 'Delete' : 'حذف'}</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Members, Optional Co-Mod & Removal Powers */}
              {innerTab === 'members' && (
                <div className="space-y-5">
                  {/* Add Member Picker for Leader / Co-Mod */}
                  {canManageTasks && (
                    <div className="rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#121212] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-950 dark:text-white inline-flex items-center gap-1.5">
                          <UserPlus className="w-4 h-4" />
                          <span>
                            {isEn ? 'Add Member / Student to Group' : 'إضافة عضو أو طالب للجروب'}
                          </span>
                        </span>
                        <div className="relative w-52">
                          <Search className="w-3.5 h-3.5 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                          <input
                            type="text"
                            value={addMemberSearch}
                            onChange={(e) => setAddMemberSearch(e.target.value)}
                            placeholder={isEn ? 'Search members...' : 'ابحث بالاسم أو @...'}
                            className="w-full min-h-[34px] ps-8 pe-3 py-1 rounded-lg bg-white dark:bg-[#191919] border border-zinc-200 dark:border-[#2e2e2e] text-xs text-zinc-950 dark:text-white focus:outline-none"
                          />
                        </div>
                      </div>

                      {membersNotInActiveGroup.length === 0 ? (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {isEn
                            ? 'All currently visible members are already in this group (or no matches found).'
                            : 'جميع الأعضاء الظاهرين حالياً مضافون بالفعل أو لا توجد نتائج مطابقة.'}
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pe-1">
                          {membersNotInActiveGroup.map((m) => (
                            <div
                              key={m.uid}
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#171717]"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                                  {m.face || '·‿·'} {m.name}
                                </p>
                                <p
                                  dir="ltr"
                                  className="text-[11px] font-mono-num text-zinc-500 dark:text-zinc-400 truncate"
                                >
                                  @{m.username}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={busy || activeGroup.memberUids.length >= 50}
                                onClick={async () => {
                                  setBusy(true);
                                  const err = await onAddGroupMember(activeGroup, m);
                                  setBusy(false);
                                  if (err) setFormError(err);
                                }}
                                className="min-h-[32px] px-3 py-1 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold cursor-pointer shrink-0 disabled:opacity-60"
                              >
                                {isEn ? 'Add' : 'إضافة'}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Active Roster with Kick + Optional Co-Mod Controls */}
                  <div className="space-y-2.5">
                    {activeGroupMembers.map((member) => {
                      const isRowLeader = member.role === 'leader';
                      const isRowCoMod = member.role === 'co_mod';
                      const canKickThisMember =
                        (isLeader && !isRowLeader) ||
                        (isCoMod && member.role === 'member');

                      return (
                        <div
                          key={member.uid}
                          className="rounded-xl border border-zinc-200 dark:border-[#282828] bg-zinc-50/70 dark:bg-[#121212] p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <UserAvatar
                              avatar={memberAvatarMap.get(member.uid)}
                              face={member.face}
                              name={member.name}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                                  {member.name}
                                </span>
                                <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1">
                                  {isRowLeader ? (
                                    <>
                                      <Crown className="w-3 h-3" />
                                      <span>{isEn ? 'Group Leader' : 'مدير الجروب'}</span>
                                    </>
                                  ) : isRowCoMod ? (
                                    <>
                                      <ShieldCheck className="w-3 h-3" />
                                      <span>{isEn ? 'Assistant Mod' : 'مساعد مشرف'}</span>
                                    </>
                                  ) : (
                                    <span>{isEn ? 'Member' : 'عضو'}</span>
                                  )}
                                </span>
                              </div>
                              <p
                                dir="ltr"
                                className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400"
                              >
                                @{member.username}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {isLeader && !isRowLeader && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={async () => {
                                  setBusy(true);
                                  const nextCoMod = isRowCoMod ? '' : member.uid;
                                  const err = await onSetGroupCoMod(
                                    activeGroup,
                                    nextCoMod
                                  );
                                  setBusy(false);
                                  if (err) setFormError(err);
                                }}
                                className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                                  isRowCoMod
                                    ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                                    : 'bg-white dark:bg-[#171717] border-zinc-300 dark:border-[#343434] text-zinc-700 dark:text-zinc-200 hover:border-zinc-950 dark:hover:border-white'
                                }`}
                              >
                                <Shield className="w-3.5 h-3.5" />
                                <span>
                                  {isRowCoMod
                                    ? isEn
                                      ? 'Remove Co-Mod'
                                      : 'إلغاء الإشراف المساعد'
                                    : isEn
                                    ? 'Make Co-Mod (Optional)'
                                    : 'تعيين مساعد مشرف'}
                                </span>
                              </button>
                            )}

                            {canKickThisMember && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={async () => {
                                  setBusy(true);
                                  const err = await onRemoveGroupMember(
                                    activeGroup,
                                    member.uid
                                  );
                                  setBusy(false);
                                  if (err) setFormError(err);
                                }}
                                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-zinc-300 dark:border-[#343434] bg-white dark:bg-[#171717] text-xs font-bold text-red-600 dark:text-red-400 hover:border-red-500 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <UserMinus className="w-3.5 h-3.5" />
                                <span>{isEn ? 'Remove' : 'إخراج من الجروب'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Leader Delete Group Zone */}
                  {isLeader && (
                    <div className="pt-3 border-t border-zinc-200 dark:border-[#242424] flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {isEn
                          ? 'Only the Group Leader can permanently delete this group.'
                          : 'مدير الجروب فقط يمكنه حذف هذا الجروب نهائياً.'}
                      </p>
                      {confirmDeleteGroupId === activeGroup.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              setBusy(true);
                              await onDeleteGroup(activeGroup);
                              setBusy(false);
                              setConfirmDeleteGroupId(null);
                            }}
                            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                          >
                            {isEn ? 'Confirm Delete Group' : 'تأكيد حذف الجروب'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteGroupId(null)}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-zinc-300 dark:border-[#343434] text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
                          >
                            {isEn ? 'Cancel' : 'إلغاء'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGroupId(activeGroup.id)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-red-300 dark:border-red-800/70 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Delete Group' : 'حذف الجروب'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
