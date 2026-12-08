import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Gamepad2,
  History,
  LayoutGrid,
  LogOut,
  MoonStar,
  Repeat,
  Send,
  Settings,
} from 'lucide-react';
import { ActivityFeed } from './components/ActivityFeed';
import { AuthGate } from './components/AuthGate';
import { BalanceStatusBar } from './components/BalanceStatusBar';
import { BrandMark } from './components/BrandMark';
import { Coin3D } from './components/Coin3D';
import { ConditionalTransfersPanel } from './components/ConditionalTransfersPanel';
import { GamesModule } from './components/GamesModule';
import { OathModal } from './components/OathModal';
import { PrayersModule } from './components/PrayersModule';
import { SettingsModule } from './components/SettingsModule';
import { TasbihModule } from './components/TasbihModule';
import { TasksModule } from './components/TasksModule';
import { TransferModal, TransferPayload } from './components/TransferModal';
import {
  buildNewUser,
  createEmptyPrayers,
  DEFAULT_PREFERENCES,
  GAME_WIN_REWARD,
  getTodayDateKey,
  loadStore,
  makeTransaction,
  OATH_PENALTY,
  playSoundEffect,
  PRAYER_REWARD,
  saveStore,
  TASBIH_REWARD,
  TASBIH_STEP,
} from './storage';
import {
  ActiveTab,
  ConditionalTransfer,
  PendingOathAction,
  PrayerKey,
  TaskItem,
  TaskKind,
  ToastNotice,
  UserAccount,
  UserPreferences,
  WalletStore,
} from './types';
import { saveVideoBlob } from './videoStore';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'overview', label: 'الرئيسية' },
  { id: 'prayers', label: 'الصلوات' },
  { id: 'tasks', label: 'المهام' },
  { id: 'games', label: 'الألعاب' },
  { id: 'tasbih', label: 'السبحة' },
  { id: 'history', label: 'السجل' },
  { id: 'settings', label: 'الإعدادات' },
];

export default function App() {
  const [store, setStore] = useState<WalletStore>(() => loadStore());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [pendingOath, setPendingOath] = useState<PendingOathAction | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const activeUser: UserAccount | null =
    store.activeUserId && store.users[store.activeUserId]
      ? store.users[store.activeUserId]
      : null;

  const userPrefs: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    ...activeUser?.preferences,
  };

  const pushToast = (message: string, tone: ToastNotice['tone'] = 'neutral') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const updateActiveUser = (updater: (user: UserAccount) => UserAccount) => {
    setStore((prev) => {
      if (!prev.activeUserId || !prev.users[prev.activeUserId]) return prev;
      const updated = updater(prev.users[prev.activeUserId]);
      return {
        ...prev,
        users: {
          ...prev.users,
          [updated.id]: updated,
        },
      };
    });
  };

  // Real Auth Handlers
  const handleLogin = (username: string, password: string): string | null => {
    const clean = username.trim().toLowerCase();
    const match = Object.values(store.users).find(
      (u) => u.username.toLowerCase() === clean
    );
    if (!match) {
      return 'اسم المستخدم غير موجود. يرجى إنشاء حساب جديد أولاً.';
    }
    if (match.password !== password) {
      return 'كلمة المرور غير صحيحة.';
    }
    setStore((prev) => ({ ...prev, activeUserId: match.id }));
    setActiveTab('overview');
    pushToast(`أهلاً بعودتك، ${match.name}`, 'positive');
    return null;
  };

  const handleSignup = (
    name: string,
    username: string,
    password: string
  ): string | null => {
    const cleanUsername = username.trim().replace(/^@/, '').toLowerCase();
    if (!name.trim() || !cleanUsername || !password) {
      return 'يرجى إدخال الاسم واسم المستخدم وكلمة المرور.';
    }
    const exists = Object.values(store.users).some(
      (u) => u.username.toLowerCase() === cleanUsername
    );
    if (exists) {
      return 'اسم المستخدم مستخدم بالفعل. اختر اسماً آخر أو سجل الدخول.';
    }

    const newUser = buildNewUser({ name, username: cleanUsername, password });

    const matchingPendingDirect = store.pendingDirectTransfers.filter(
      (p) => p.toUsername.toLowerCase() === cleanUsername
    );
    const bonusBalance = matchingPendingDirect.reduce((acc, p) => acc + p.amount, 0);
    const incomingTxs = matchingPendingDirect.map((p) =>
      makeTransaction({
        title: p.note
          ? `استلام من @${p.fromUsername} (${p.note})`
          : `استلام U من @${p.fromUsername}`,
        type: 'transfer_in',
        amount: p.amount,
        counterparty: p.fromUsername,
      })
    );

    const hydratedUser: UserAccount = {
      ...newUser,
      balance: newUser.balance + bonusBalance,
      transactions: [...incomingTxs, ...newUser.transactions],
    };

    setStore((prev) => ({
      ...prev,
      users: { ...prev.users, [hydratedUser.id]: hydratedUser },
      activeUserId: hydratedUser.id,
      pendingDirectTransfers: prev.pendingDirectTransfers.filter(
        (p) => p.toUsername.toLowerCase() !== cleanUsername
      ),
      conditionalTransfers: prev.conditionalTransfers.map((ct) =>
        ct.toUsername.toLowerCase() === cleanUsername && !ct.toUserId
          ? { ...ct, toUserId: hydratedUser.id, toName: hydratedUser.name }
          : ct
      ),
    }));

    setActiveTab('overview');
    pushToast(`تم إنشاء حسابك وحصلت على +${hydratedUser.balance} U`, 'positive');
    return null;
  };

  const handleQuickSwitch = (userId: string) => {
    if (!store.users[userId]) return;
    setStore((prev) => ({ ...prev, activeUserId: userId }));
    setActiveTab('overview');
    pushToast(`تم الدخول إلى حساب ${store.users[userId].name}`, 'neutral');
  };

  const handleLogout = () => {
    setStore((prev) => ({ ...prev, activeUserId: null }));
    setPendingOath(null);
    setIsTransferOpen(false);
  };

  // Prayers + Oath Flow
  const handleRequestCompletePrayer = (prayerKey: PrayerKey, label: string) => {
    setPendingOath({
      kind: 'prayer',
      prayerKey,
      label,
      reward: PRAYER_REWARD,
    });
  };

  const handleResetPrayersForTest = () => {
    updateActiveUser((user) => ({
      ...user,
      lastPrayerDate: getTodayDateKey(),
      prayers: createEmptyPrayers(),
    }));
    pushToast('تمت إعادة تعيين قائمة الصلوات لهذا اليوم', 'neutral');
  };

  // Tasks + Oath Flow
  const handleCreateTask = (input: {
    title: string;
    message: string;
    kind: TaskKind;
    mediaUrl?: string;
    localFileName?: string;
    reward: number;
  }) => {
    const newTask: TaskItem = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: input.title,
      message: input.message,
      kind: input.kind,
      mediaUrl: input.mediaUrl,
      localFileName: input.localFileName,
      reward: input.reward,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    updateActiveUser((user) => ({
      ...user,
      tasks: [newTask, ...user.tasks],
    }));
    pushToast('تمت إضافة المهمة بنجاح', 'positive');
  };

  const handleRequestCompleteTask = (task: TaskItem) => {
    setPendingOath({
      kind: 'task',
      taskId: task.id,
      label: task.message,
      reward: task.reward,
    });
  };

  const handleDeleteTask = (taskId: string) => {
    updateActiveUser((user) => ({
      ...user,
      tasks: user.tasks.filter((t) => t.id !== taskId),
    }));
    pushToast('تم حذف المهمة', 'neutral');
  };

  const handleRequestClaimConditional = (transfer: ConditionalTransfer) => {
    setPendingOath({
      kind: 'conditional_transfer',
      transferId: transfer.id,
      label: `مشاهدة الفيديو المرسل من @${transfer.fromUsername}`,
      reward: transfer.amount,
      fromUsername: transfer.fromUsername,
    });
  };

  // Mandatory Oath Handlers
  const handleConfirmOath = () => {
    if (!pendingOath) return;
    const current = pendingOath;
    setPendingOath(null);

    setStore((prev) => {
      if (!prev.activeUserId || !prev.users[prev.activeUserId]) return prev;
      const user = prev.users[prev.activeUserId];

      if (current.kind === 'prayer') {
        if (user.prayers[current.prayerKey]) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [user.id]: {
              ...user,
              balance: user.balance + current.reward,
              prayers: { ...user.prayers, [current.prayerKey]: true },
              transactions: [
                makeTransaction({
                  title: `إتمام ${current.label}`,
                  type: 'prayer',
                  amount: current.reward,
                }),
                ...user.transactions,
              ],
            },
          },
        };
      }

      if (current.kind === 'conditional_transfer') {
        const target = prev.conditionalTransfers.find(
          (t) => t.id === current.transferId
        );
        const isRecipient =
          target &&
          (target.toUserId === user.id ||
            target.toUsername.toLowerCase() === user.username.toLowerCase());
        if (!target || target.status === 'claimed' || !isRecipient) {
          return prev;
        }
        return {
          ...prev,
          conditionalTransfers: prev.conditionalTransfers.map((t) =>
            t.id === current.transferId
              ? { ...t, status: 'claimed', claimedAt: new Date().toISOString() }
              : t
          ),
          users: {
            ...prev.users,
            [user.id]: {
              ...user,
              balance: user.balance + current.reward,
              transactions: [
                makeTransaction({
                  title: `استلام تحويل مشروط بعد مشاهدة الفيديو`,
                  type: 'conditional_in',
                  amount: current.reward,
                  counterparty: current.fromUsername,
                }),
                ...user.transactions,
              ],
            },
          },
        };
      }

      const targetTask = user.tasks.find((t) => t.id === current.taskId);
      if (!targetTask || targetTask.completed) return prev;
      return {
        ...prev,
        users: {
          ...prev.users,
          [user.id]: {
            ...user,
            balance: user.balance + current.reward,
            tasks: user.tasks.map((t) =>
              t.id === current.taskId ? { ...t, completed: true } : t
            ),
            transactions: [
              makeTransaction({
                title: `إتمام مهمة: ${targetTask.message.slice(0, 42)}`,
                type: 'task',
                amount: current.reward,
              }),
              ...user.transactions,
            ],
          },
        },
      };
    });

    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(`تم تأكيد القسم وإضافة +${current.reward} U إلى رصيدك`, 'positive');
  };

  const handleUncertainPenalty = () => {
    if (!pendingOath) return;
    const current = pendingOath;
    setPendingOath(null);

    let appliedDeduction = OATH_PENALTY;
    updateActiveUser((user) => {
      const nextBalance = Math.max(0, user.balance - OATH_PENALTY);
      appliedDeduction = user.balance - nextBalance;
      return {
        ...user,
        balance: nextBalance,
        transactions: [
          makeTransaction({
            title: `خصم عدم التأكد (${current.label.slice(0, 32)})`,
            type: 'penalty',
            amount: -OATH_PENALTY,
          }),
          ...user.transactions,
        ],
      };
    });

    playSoundEffect('penalty', userPrefs.soundEnabled);
    pushToast(
      appliedDeduction < OATH_PENALTY
        ? `تم تطبيق خصم -${OATH_PENALTY} U وتثبيت الرصيد عند 0 U`
        : `تم خصم -${OATH_PENALTY} U لعدم التأكد`,
      'negative'
    );
  };

  // Tasbih Handler
  const handleTapTasbih = () => {
    let awardedNow = false;
    updateActiveUser((user) => {
      const nextTotal = user.tasbihTotal + 1;
      const hitMilestone = nextTotal % TASBIH_STEP === 0;
      awardedNow = hitMilestone;
      return {
        ...user,
        tasbihTotal: nextTotal,
        balance: hitMilestone ? user.balance + TASBIH_REWARD : user.balance,
        transactions: hitMilestone
          ? [
              makeTransaction({
                title: `مكافأة السبحة (${nextTotal} تسبيحة)`,
                type: 'tasbih',
                amount: TASBIH_REWARD,
              }),
              ...user.transactions,
            ]
          : user.transactions,
      };
    });

    if (awardedNow) {
      playSoundEffect('reward', userPrefs.soundEnabled);
      pushToast(`تم إتمام 10 تسبيحات! أُضيف +${TASBIH_REWARD} U`, 'positive');
    } else {
      playSoundEffect('tap', userPrefs.soundEnabled);
    }
  };

  // Mini-Games Win Handler
  const handleWinGame = (gameName: string) => {
    updateActiveUser((user) => ({
      ...user,
      balance: user.balance + GAME_WIN_REWARD,
      transactions: [
        makeTransaction({
          title: `فوز في ${gameName}`,
          type: 'game',
          amount: GAME_WIN_REWARD,
        }),
        ...user.transactions,
      ],
    }));
    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(`مبارك الفوز! أُضيف +${GAME_WIN_REWARD} U`, 'positive');
  };

  // Transfer Handler
  const handleSubmitTransfer = async (
    params: TransferPayload
  ): Promise<string | null> => {
    if (!activeUser) return 'يرجى تسجيل الدخول أولاً.';
    const cleanTarget = params.recipientUsername.replace(/^@/, '').trim().toLowerCase();

    if (!cleanTarget) {
      return 'يرجى إدخال اسم المستلم.';
    }
    if (cleanTarget === activeUser.username.toLowerCase()) {
      return 'لا يمكنك التحويل إلى نفس حسابك الحالي.';
    }
    if (params.amount > activeUser.balance) {
      return 'الرصيد المتاح غير كافٍ.';
    }

    const targetUser = Object.values(store.users).find(
      (u) => u.username.toLowerCase() === cleanTarget
    );

    if (!targetUser) {
      return `تعذر الإرسال: الحساب @${cleanTarget} غير موجود. يرجى التحقق من وجود الحساب أولاً.`;
    }

    if (params.mode === 'conditional_video') {
      let videoStorageId: string | undefined;
      if (params.mediaSource === 'storage' && params.videoFile) {
        videoStorageId = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        try {
          await saveVideoBlob(videoStorageId, params.videoFile);
        } catch {
          return 'تعذر حفظ الفيديو في التخزين المحلي. جرب ملفاً أصغر أو رابط فيديو.';
        }
      }

      const newConditional: ConditionalTransfer = {
        id: `ct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromUserId: activeUser.id,
        fromUsername: activeUser.username,
        fromName: activeUser.name,
        toUserId: targetUser.id,
        toUsername: targetUser.username,
        toName: targetUser.name,
        amount: params.amount,
        note: params.note || undefined,
        mediaSource: params.mediaSource || 'url',
        mediaUrl: params.mediaUrl,
        videoStorageId,
        fileName: params.videoFile?.name,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      setStore((prev) => {
        const sender = prev.users[activeUser.id];
        if (!sender || sender.balance < params.amount) return prev;
        return {
          ...prev,
          conditionalTransfers: [newConditional, ...prev.conditionalTransfers],
          users: {
            ...prev.users,
            [sender.id]: {
              ...sender,
              balance: sender.balance - params.amount,
              transactions: [
                makeTransaction({
                  title: `تحويل مشروط بمشاهدة فيديو إلى @${targetUser.username}`,
                  type: 'conditional_out',
                  amount: -params.amount,
                  counterparty: targetUser.username,
                }),
                ...sender.transactions,
              ],
            },
          },
        };
      });

      playSoundEffect('reward', userPrefs.soundEnabled);
      pushToast(
        `تم التحقق من الحساب وإرسال ${params.amount} U إلى @${targetUser.username} بشرط مشاهدة الفيديو`,
        'positive'
      );
      return null;
    }

    setStore((prev) => {
      const sender = prev.users[activeUser.id];
      const receiver = prev.users[targetUser.id];
      if (!sender || !receiver || sender.balance < params.amount) return prev;

      return {
        ...prev,
        users: {
          ...prev.users,
          [sender.id]: {
            ...sender,
            balance: sender.balance - params.amount,
            transactions: [
              makeTransaction({
                title: params.note
                  ? `تحويل إلى @${receiver.username} (${params.note})`
                  : `تحويل U إلى @${receiver.username}`,
                type: 'transfer_out',
                amount: -params.amount,
                counterparty: receiver.username,
              }),
              ...sender.transactions,
            ],
          },
          [receiver.id]: {
            ...receiver,
            balance: receiver.balance + params.amount,
            transactions: [
              makeTransaction({
                title: params.note
                  ? `استلام من @${sender.username} (${params.note})`
                  : `استلام U من @${sender.username}`,
                type: 'transfer_in',
                amount: params.amount,
                counterparty: sender.username,
              }),
              ...receiver.transactions,
            ],
          },
        },
      };
    });

    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(`تم التحقق من الحساب وإرسال ${params.amount} U إلى @${targetUser.username} بنجاح`, 'positive');
    return null;
  };

  // Settings Handlers
  const handleUpdateProfile = (name: string) => {
    updateActiveUser((user) => ({ ...user, name }));
    pushToast('تم تحديث الاسم بنجاح', 'positive');
  };

  const handleUpdatePassword = (
    currentPassword: string,
    newPassword: string
  ): string | null => {
    if (!activeUser) return 'يرجى تسجيل الدخول أولاً.';
    if (activeUser.password !== currentPassword) {
      return 'كلمة المرور الحالية غير صحيحة.';
    }
    if (newPassword.trim().length < 2) {
      return 'كلمة المرور الجديدة قصيرة جداً.';
    }
    updateActiveUser((user) => ({ ...user, password: newPassword }));
    pushToast('تم تحديث كلمة المرور', 'positive');
    return null;
  };

  const handleUpdatePreferences = (prefs: UserPreferences) => {
    updateActiveUser((user) => ({ ...user, preferences: prefs }));
  };

  const handleExportData = () => {
    if (!activeUser) return;
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      account: {
        name: activeUser.name,
        username: activeUser.username,
        balance: activeUser.balance,
        tasbihTotal: activeUser.tasbihTotal,
        tasks: activeUser.tasks,
        transactions: activeUser.transactions,
      },
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `unknown-wallet-${activeUser.username}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('تم تصدير بيانات المحفظة بنجاح', 'positive');
  };

  const handleClearHistory = () => {
    updateActiveUser((user) => ({ ...user, transactions: [] }));
    pushToast('تم مسح سجل المعاملات', 'neutral');
  };

  const handleDeleteAccount = () => {
    if (!activeUser) return;
    const deletedId = activeUser.id;
    setStore((prev) => {
      const nextUsers = { ...prev.users };
      delete nextUsers[deletedId];
      return {
        ...prev,
        users: nextUsers,
        activeUserId: null,
      };
    });
    setActiveTab('overview');
    pushToast('تم حذف الحساب نهائياً', 'neutral');
  };

  if (!activeUser) {
    return (
      <>
        <AuthGate
          existingUsers={Object.values(store.users)}
          onLogin={handleLogin}
          onSignup={handleSignup}
          onQuickSwitch={handleQuickSwitch}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const otherUsers = Object.values(store.users).filter((u) => u.id !== activeUser.id);
  const completedPrayersCount = Object.values(activeUser.prayers).filter(Boolean).length;
  const pendingTasksCount = activeUser.tasks.filter((t) => !t.completed).length;
  const pendingIncomingConditionalCount = store.conditionalTransfers.filter(
    (t) =>
      (t.toUserId === activeUser.id ||
        t.toUsername.toLowerCase() === activeUser.username.toLowerCase()) &&
      t.status === 'pending'
  ).length;

  return (
    <div className="min-h-screen bg-black text-white pb-24 lg:pb-12">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-black/90 backdrop-blur-md border-b border-[#1d1d1d]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="cursor-pointer shrink-0"
            aria-label="العودة للرئيسية"
          >
            <BrandMark size="md" />
          </button>

          <nav className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`text-sm font-semibold whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'text-white border-white'
                    : 'text-zinc-400 border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141414] border border-[#2a2a2a] hover:border-white/60 text-xs font-bold text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>تبديل / خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* PayPal-Style Balance Hero + 3D U Coin + Status Bar */}
        <section className="bg-[#0b0b0b] border border-[#242424] rounded-2xl p-6 sm:p-8 bg-dotted-grid space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-6">
              <div className="space-y-2">
                <p className="text-xs sm:text-sm text-zinc-400">
                  مرحباً، <strong className="text-white">{activeUser.name}</strong> ·{' '}
                  <span dir="ltr" className="font-mono-num">
                    @{activeUser.username}
                  </span>
                </p>

                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono-num text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white">
                    {activeUser.balance.toLocaleString('en-US')}
                  </span>
                  <span className="font-mono-num text-2xl sm:text-3xl font-bold text-zinc-400">
                    U
                  </span>
                </div>

                <p className="text-xs text-zinc-400">
                  رصيد محفظة unknown · {completedPrayersCount}/5 صلوات اليوم · {pendingTasksCount} مهام متاحة
                  {pendingIncomingConditionalCount > 0
                    ? ` · ${pendingIncomingConditionalCount} تحويل مشروط بانتظار المشاهدة`
                    : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsTransferOpen(true)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white text-black text-xs sm:text-sm font-bold hover:bg-zinc-200 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>إرسال U</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('prayers')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#161616] border border-[#2c2c2c] hover:border-white/60 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <MoonStar className="w-4 h-4" />
                  <span>الصلوات</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#161616] border border-[#2c2c2c] hover:border-white/60 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <CheckSquare className="w-4 h-4" />
                  <span>
                    المهام
                    {pendingIncomingConditionalCount > 0
                      ? ` (${pendingIncomingConditionalCount})`
                      : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('games')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#161616] border border-[#2c2c2c] hover:border-white/60 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>الألعاب</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('tasbih')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#161616] border border-[#2c2c2c] hover:border-white/60 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Repeat className="w-4 h-4" />
                  <span>السبحة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#161616] border border-[#2c2c2c] hover:border-white/60 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <History className="w-4 h-4" />
                  <span>السجل</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#161616] border border-[#2c2c2c] hover:border-white/60 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>الإعدادات</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <Coin3D
                size={160}
                interactiveHint={true}
                autoSpin={userPrefs.coinAutoSpin}
              />
            </div>
          </div>

          {userPrefs.showStatusBar && <BalanceStatusBar balance={activeUser.balance} />}
        </section>

        {/* Active Workspace Views */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <ConditionalTransfersPanel
              currentUserId={activeUser.id}
              currentUsername={activeUser.username}
              transfers={store.conditionalTransfers}
              onRequestClaim={handleRequestClaimConditional}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-6">
                <PrayersModule
                  prayers={activeUser.prayers}
                  lastPrayerDate={activeUser.lastPrayerDate}
                  onCompletePrayer={handleRequestCompletePrayer}
                  onResetPrayersForTest={handleResetPrayersForTest}
                />

                <TasksModule
                  tasks={activeUser.tasks}
                  onCreateTask={handleCreateTask}
                  onRequestCompleteTask={handleRequestCompleteTask}
                  onDeleteTask={handleDeleteTask}
                />
              </div>

              <div className="lg:col-span-5 space-y-6">
                <TasbihModule
                  tasbihTotal={activeUser.tasbihTotal}
                  onTapTasbih={handleTapTasbih}
                />

                <GamesModule onWinGame={handleWinGame} />

                <ActivityFeed
                  transactions={activeUser.transactions}
                  limit={6}
                  onViewAll={() => setActiveTab('history')}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'prayers' && (
          <PrayersModule
            prayers={activeUser.prayers}
            lastPrayerDate={activeUser.lastPrayerDate}
            onCompletePrayer={handleRequestCompletePrayer}
            onResetPrayersForTest={handleResetPrayersForTest}
          />
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-6">
            <ConditionalTransfersPanel
              currentUserId={activeUser.id}
              currentUsername={activeUser.username}
              transfers={store.conditionalTransfers}
              onRequestClaim={handleRequestClaimConditional}
            />
            <TasksModule
              tasks={activeUser.tasks}
              onCreateTask={handleCreateTask}
              onRequestCompleteTask={handleRequestCompleteTask}
              onDeleteTask={handleDeleteTask}
            />
          </div>
        )}

        {activeTab === 'games' && <GamesModule onWinGame={handleWinGame} />}

        {activeTab === 'tasbih' && (
          <TasbihModule
            tasbihTotal={activeUser.tasbihTotal}
            onTapTasbih={handleTapTasbih}
          />
        )}

        {activeTab === 'history' && (
          <ActivityFeed transactions={activeUser.transactions} />
        )}

        {activeTab === 'settings' && (
          <SettingsModule
            user={activeUser}
            onUpdateProfile={handleUpdateProfile}
            onUpdatePassword={handleUpdatePassword}
            onUpdatePreferences={handleUpdatePreferences}
            onExportData={handleExportData}
            onClearHistory={handleClearHistory}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="التنقل السفلي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-black/95 backdrop-blur-md border-t border-[#222222]"
      >
        <div className="grid grid-cols-6 h-14 items-center">
          {[
            { id: 'overview', label: 'الرئيسية', icon: LayoutGrid },
            { id: 'prayers', label: 'الصلوات', icon: MoonStar },
            { id: 'tasks', label: 'المهام', icon: CheckSquare },
            { id: 'games', label: 'الألعاب', icon: Gamepad2 },
            { id: 'tasbih', label: 'السبحة', icon: Repeat },
            { id: 'settings', label: 'الإعدادات', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as ActiveTab)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mandatory Oath Confirmation Modal */}
      <OathModal
        action={pendingOath}
        onConfirmOath={handleConfirmOath}
        onUncertainPenalty={handleUncertainPenalty}
      />

      {/* PayPal-Style Transfer Modal (Normal or Conditional Video) */}
      <TransferModal
        isOpen={isTransferOpen}
        currentBalance={activeUser.balance}
        currentUsername={activeUser.username}
        recipients={otherUsers}
        onClose={() => setIsTransferOpen(false)}
        onSubmitTransfer={handleSubmitTransfer}
      />

      <ToastStack toasts={toasts} />
    </div>
  );
}

function ToastStack({ toasts }: { toasts: ToastNotice[] }) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-4 right-4 sm:left-6 sm:right-auto z-50 flex flex-col gap-2 pointer-events-none max-w-sm"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold shadow-2xl backdrop-blur-md ${
            toast.tone === 'positive'
              ? 'bg-[#121a14]/95 border-emerald-700/70 text-emerald-300'
              : toast.tone === 'negative'
              ? 'bg-[#1b1111]/95 border-red-700/70 text-red-300'
              : 'bg-[#141414]/95 border-[#333333] text-white'
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
