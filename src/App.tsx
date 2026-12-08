import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import {
  CheckSquare,
  Gamepad2,
  History,
  LayoutGrid,
  LogOut,
  MoonStar,
  Pin,
  Repeat,
  Send,
  Settings,
  ShoppingBag,
  X,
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
import { ProfileBadgeList } from './components/ProfileBadges';
import { SettingsModule } from './components/SettingsModule';
import { StoreCommunityHub } from './components/StoreCommunityHub';
import { TasbihModule } from './components/TasbihModule';
import { TasksModule } from './components/TasksModule';
import { TransferModal, TransferPayload } from './components/TransferModal';
import {
  addTransactionToFirestore,
  auth,
  castPollVoteToFirestore,
  claimLimitedDropToFirestore,
  db,
  fetchSharedCommunityData,
  loadOrCreateGoogleWallet,
  publishCommunityPostToFirestore,
  signInWithGooglePopup,
  signOutFirebase,
  syncWalletToFirestore,
} from './firebase';
import {
  buildNewUser,
  createEmptyPrayers,
  DEFAULT_COMMUNITY_STATE,
  DEFAULT_PREFERENCES,
  GAME_WIN_REWARD,
  getPrayerRewardForBalance,
  getTaskRewardForBalance,
  getTierMultiplierForBalance,
  getTodayDateKey,
  loadStore,
  loadUiPrefs,
  makeTransaction,
  normalizeCosmetics,
  OATH_PENALTY,
  playSoundEffect,
  saveStore,
  saveUiPrefs,
  TASBIH_REWARD,
  TASBIH_STEP,
  UiPrefs,
} from './storage';
import { getStoreItemLocalized, getTitleTextLocalized } from './i18n';
import {
  getStoreItemById,
  MYSTERY_DROP_POOL_IDS,
  MYSTERY_DROP_PRICE,
  StoreCatalogItem,
} from './storeCatalog';
import {
  ActiveTab,
  AppLanguage,
  AppTheme,
  CommunityPost,
  CommunityState,
  ConditionalTransfer,
  PendingOathAction,
  PollVoteRecord,
  PrayerKey,
  RedeemedPerkReceipt,
  TaskItem,
  TaskKind,
  ToastNotice,
  TransactionRecord,
  UserAccount,
  UserCosmetics,
  UserPreferences,
  WalletStore,
} from './types';
import { saveVideoBlob } from './videoStore';

function getNavItems(lang: AppLanguage): { id: ActiveTab; label: string }[] {
  if (lang === 'en') {
    return [
      { id: 'overview', label: 'Overview' },
      { id: 'store', label: 'Store' },
      { id: 'prayers', label: 'Prayers' },
      { id: 'tasks', label: 'Tasks' },
      { id: 'games', label: 'Games' },
      { id: 'tasbih', label: 'Tasbih' },
      { id: 'history', label: 'Activity' },
      { id: 'settings', label: 'Settings' },
    ];
  }
  return [
    { id: 'overview', label: 'الرئيسية' },
    { id: 'store', label: 'المتجر' },
    { id: 'prayers', label: 'الصلوات' },
    { id: 'tasks', label: 'المهام' },
    { id: 'games', label: 'الألعاب' },
    { id: 'tasbih', label: 'السبحة' },
    { id: 'history', label: 'السجل' },
    { id: 'settings', label: 'الإعدادات' },
  ];
}

export default function App() {
  const [store, setStore] = useState<WalletStore>(() => loadStore());
  const [uiPrefs, setUiPrefs] = useState<UiPrefs>(() => loadUiPrefs());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [pendingOath, setPendingOath] = useState<PendingOathAction | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [dismissedPinnedId, setDismissedPinnedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const storeRef = useRef(store);
  const googleAuthBusyRef = useRef(false);
  const tasbihSyncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    storeRef.current = store;
    saveStore(store);
  }, [store]);

  useEffect(() => {
    return () => {
      if (tasbihSyncTimerRef.current !== null) {
        window.clearTimeout(tasbihSyncTimerRef.current);
      }
    };
  }, []);

  const activeUser: UserAccount | null =
    store.activeUserId && store.users[store.activeUserId]
      ? store.users[store.activeUserId]
      : null;

  const userPrefs: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    language: uiPrefs.language,
    theme: uiPrefs.theme,
    ...activeUser?.preferences,
  };

  const currentLang: AppLanguage = userPrefs.language === 'en' ? 'en' : 'ar';
  const currentTheme: AppTheme = userPrefs.theme === 'light' ? 'light' : 'dark';
  const isEn = currentLang === 'en';

  useEffect(() => {
    const root = document.documentElement;
    root.lang = currentLang;
    root.dir = currentLang === 'en' ? 'ltr' : 'rtl';
    root.classList.toggle('dark', currentTheme === 'dark');
    saveUiPrefs({ language: currentLang, theme: currentTheme });
  }, [currentLang, currentTheme]);

  useEffect(() => {
    if (activeUser?.preferences) {
      const nextLang: AppLanguage =
        activeUser.preferences.language === 'en' ? 'en' : 'ar';
      const nextTheme: AppTheme =
        activeUser.preferences.theme === 'light' ? 'light' : 'dark';
      if (nextLang !== uiPrefs.language || nextTheme !== uiPrefs.theme) {
        setUiPrefs({ language: nextLang, theme: nextTheme });
      }
    }
  }, [activeUser?.id, activeUser?.preferences?.language, activeUser?.preferences?.theme]);

  const pushToast = (message: string, tone: ToastNotice['tone'] = 'neutral') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const syncGoogleUser = (account: UserAccount, newTxs: TransactionRecord[] = []) => {
    if (account.authProvider !== 'google') return;
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || account.id !== `google-${fbUid}`) return;

    void syncWalletToFirestore(fbUid, account).catch((err) => {
      console.error(err);
      pushToast(
        isEn
          ? 'Could not sync changes to the cloud right now'
          : 'تعذر مزامنة التغييرات مع السحابة حالياً',
        'negative'
      );
    });

    for (const tx of newTxs) {
      void addTransactionToFirestore(fbUid, tx).catch((err) => {
        console.error(err);
      });
    }
  };

  const hydrateGoogleAccount = async (fbUser: FirebaseUser): Promise<UserAccount> => {
    const currentStore = storeRef.current;
    const localKey = `google-${fbUser.uid}`;
    const existingLocal = currentStore.users[localKey];
    const loadedAccount = await loadOrCreateGoogleWallet(fbUser, existingLocal);

    const cleanUsername = loadedAccount.username.toLowerCase();
    const matchingPendingDirect = currentStore.pendingDirectTransfers.filter(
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
      ...loadedAccount,
      balance: loadedAccount.balance + bonusBalance,
      transactions: [...incomingTxs, ...loadedAccount.transactions],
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

    if (incomingTxs.length > 0) {
      syncGoogleUser(hydratedUser, incomingTxs);
    }

    // Merge remote community posts, poll votes, and limited drop claims
    void fetchSharedCommunityData().then((remote) => {
      setStore((prev) => {
        const cur = prev.community ?? DEFAULT_COMMUNITY_STATE;
        const postMap = new Map<string, CommunityPost>();
        for (const p of cur.posts) postMap.set(p.id, p);
        for (const p of remote.posts) postMap.set(p.id, { ...postMap.get(p.id), ...p });

        const voteMap = new Map<string, PollVoteRecord>();
        for (const v of cur.pollVotes) voteMap.set(`${v.pollId}_${v.voterKey}`, v);
        for (const v of remote.pollVotes) voteMap.set(`${v.pollId}_${v.voterKey}`, v);

        const mergedClaims: Record<string, string[]> = { ...cur.dropClaims };
        for (const [dropId, claimers] of Object.entries(remote.dropClaims)) {
          const existingList = mergedClaims[dropId] || [];
          mergedClaims[dropId] = Array.from(new Set([...existingList, ...claimers]));
        }

        return {
          ...prev,
          community: {
            ...cur,
            posts: Array.from(postMap.values()).sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            ),
            pollVotes: Array.from(voteMap.values()),
            dropClaims: mergedClaims,
          },
        };
      });
    });

    return hydratedUser;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser || googleAuthBusyRef.current) return;
      const expectedId = `google-${fbUser.uid}`;
      const currentActive = storeRef.current.activeUserId;
      if (currentActive && currentActive !== expectedId) return;

      void hydrateGoogleAccount(fbUser).catch((err) => {
        console.error('Failed to restore Google wallet session:', err);
      });
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      return isEn
        ? 'Username not found. Please create a new account first.'
        : 'اسم المستخدم غير موجود. يرجى إنشاء حساب جديد أولاً.';
    }
    if (match.authProvider === 'google') {
      return isEn
        ? 'This account uses Google Sign-In. Please use the Google button below.'
        : 'هذا الحساب مسجل عبر جوجل. استخدم زر تسجيل الدخول بحساب جوجل.';
    }
    if (match.password !== password) {
      return isEn ? 'Incorrect password.' : 'كلمة المرور غير صحيحة.';
    }
    setStore((prev) => ({ ...prev, activeUserId: match.id }));
    setActiveTab('overview');
    pushToast(isEn ? `Welcome back, ${match.name}` : `أهلاً بعودتك، ${match.name}`, 'positive');
    return null;
  };

  const handleSignup = (
    name: string,
    username: string,
    password: string
  ): string | null => {
    const cleanUsername = username.trim().replace(/^@/, '').toLowerCase();
    if (!name.trim() || !cleanUsername || !password) {
      return isEn
        ? 'Please enter your name, username, and password.'
        : 'يرجى إدخال الاسم واسم المستخدم وكلمة المرور.';
    }
    const exists = Object.values(store.users).some(
      (u) => u.username.toLowerCase() === cleanUsername
    );
    if (exists) {
      return isEn
        ? 'Username already exists. Choose another or sign in.'
        : 'اسم المستخدم مستخدم بالفعل. اختر اسماً آخر أو سجل الدخول.';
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
    pushToast(
      isEn
        ? `Account created! You received +${hydratedUser.balance} U`
        : `تم إنشاء حسابك وحصلت على +${hydratedUser.balance} U`,
      'positive'
    );
    return null;
  };

  const handleGoogleSignIn = async (): Promise<string | null> => {
    googleAuthBusyRef.current = true;
    try {
      const fbUser = await signInWithGooglePopup();
      const account = await hydrateGoogleAccount(fbUser);
      setActiveTab('overview');
      pushToast(
        isEn
          ? `Signed in with Google, welcome ${account.name}`
          : `تم تسجيل الدخول بحساب جوجل، أهلاً ${account.name}`,
        'positive'
      );
      return null;
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return isEn ? 'Google sign-in was cancelled.' : 'تم إلغاء تسجيل الدخول بحساب جوجل.';
      }
      if (code === 'auth/popup-blocked') {
        return isEn
          ? 'Browser blocked the sign-in popup. Please allow popups and try again.'
          : 'قام المتصفح بحظر نافذة تسجيل الدخول. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.';
      }
      if (code === 'auth/network-request-failed') {
        return isEn
          ? 'Network error. Please check your connection and try again.'
          : 'تعذر الاتصال بالإنترنت. تحقق من الشبكة وحاول مرة أخرى.';
      }
      console.error('Google sign-in error:', err);
      return isEn
        ? 'Could not complete Google sign-in. Please try again.'
        : 'تعذر إتمام تسجيل الدخول بحساب جوجل. حاول مرة أخرى.';
    } finally {
      googleAuthBusyRef.current = false;
    }
  };

  const handleQuickSwitch = (userId: string) => {
    const target = store.users[userId];
    if (!target) return;
    if (target.authProvider === 'google') {
      const expectedUid = target.id.replace('google-', '');
      if (auth.currentUser?.uid !== expectedUid) {
        void handleGoogleSignIn();
        return;
      }
    }
    setStore((prev) => ({ ...prev, activeUserId: userId }));
    setActiveTab('overview');
    pushToast(
      isEn ? `Switched to ${target.name}` : `تم الدخول إلى حساب ${target.name}`,
      'neutral'
    );
  };

  const handleLogout = () => {
    if (tasbihSyncTimerRef.current !== null) {
      window.clearTimeout(tasbihSyncTimerRef.current);
      tasbihSyncTimerRef.current = null;
    }
    if (activeUser?.authProvider === 'google' || auth.currentUser) {
      void signOutFirebase().catch(console.error);
    }
    setStore((prev) => ({ ...prev, activeUserId: null }));
    setPendingOath(null);
    setIsTransferOpen(false);
  };

  // Prayers + Oath Flow
  const handleRequestCompletePrayer = (prayerKey: PrayerKey, label: string) => {
    const reward = activeUser ? getPrayerRewardForBalance(activeUser.balance) : 25;
    setPendingOath({
      kind: 'prayer',
      prayerKey,
      label,
      reward,
    });
  };

  const handleResetPrayersForTest = () => {
    if (!activeUser) return;
    const today = getTodayDateKey();
    const emptyPrayers = createEmptyPrayers();
    const nextUser: UserAccount = {
      ...activeUser,
      lastPrayerDate: today,
      prayers: emptyPrayers,
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    pushToast(
      isEn
        ? 'Today’s prayer checklist has been reset'
        : 'تمت إعادة تعيين قائمة الصلوات لهذا اليوم',
      'neutral'
    );
  };

  // Tasks + Oath Flow (User adds task, site sets tier-scaled reward)
  const handleCreateTask = (input: {
    title: string;
    message: string;
    kind: TaskKind;
    mediaUrl?: string;
    localFileName?: string;
  }) => {
    const taskReward = activeUser ? getTaskRewardForBalance(activeUser.balance) : 25;
    const newTask: TaskItem = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: input.title,
      message: input.message,
      kind: input.kind,
      mediaUrl: input.mediaUrl,
      localFileName: input.localFileName,
      reward: taskReward,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    updateActiveUser((user) => ({
      ...user,
      tasks: [newTask, ...user.tasks],
    }));
    pushToast(isEn ? 'Task added successfully' : 'تمت إضافة المهمة بنجاح', 'positive');
  };

  const handleRequestCompleteTask = (task: TaskItem) => {
    const reward = activeUser ? getTaskRewardForBalance(activeUser.balance) : 25;
    setPendingOath({
      kind: 'task',
      taskId: task.id,
      label: task.message,
      reward,
    });
  };

  const handleDeleteTask = (taskId: string) => {
    updateActiveUser((user) => ({
      ...user,
      tasks: user.tasks.filter((t) => t.id !== taskId),
    }));
    pushToast(isEn ? 'Task deleted' : 'تم حذف المهمة', 'neutral');
  };

  const handleRequestClaimConditional = (transfer: ConditionalTransfer) => {
    setPendingOath({
      kind: 'conditional_transfer',
      transferId: transfer.id,
      label: isEn
        ? `Watching video sent by @${transfer.fromUsername}`
        : `مشاهدة الفيديو المرسل من @${transfer.fromUsername}`,
      reward: transfer.amount,
      fromUsername: transfer.fromUsername,
    });
  };

  // Mandatory Oath Handlers
  const handleConfirmOath = () => {
    if (!pendingOath || !activeUser) return;
    const current = pendingOath;
    setPendingOath(null);

    if (current.kind === 'prayer') {
      if (activeUser.prayers[current.prayerKey]) return;
      const newTx = makeTransaction({
        title: isEn ? `Completed ${current.label}` : `إتمام ${current.label}`,
        type: 'prayer',
        amount: current.reward,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.balance + current.reward,
        prayers: { ...activeUser.prayers, [current.prayerKey]: true },
        transactions: [newTx, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, [newTx]);
    } else if (current.kind === 'conditional_transfer') {
      const target = store.conditionalTransfers.find(
        (t) => t.id === current.transferId
      );
      const isRecipient =
        target &&
        (target.toUserId === activeUser.id ||
          target.toUsername.toLowerCase() === activeUser.username.toLowerCase());
      if (!target || target.status === 'claimed' || !isRecipient) {
        return;
      }
      const newTx = makeTransaction({
        title: isEn
          ? 'Claimed conditional video transfer'
          : 'استلام تحويل مشروط بعد مشاهدة الفيديو',
        type: 'conditional_in',
        amount: current.reward,
        counterparty: current.fromUsername,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.balance + current.reward,
        transactions: [newTx, ...activeUser.transactions],
      };
      setStore((prev) => ({
        ...prev,
        conditionalTransfers: prev.conditionalTransfers.map((t) =>
          t.id === current.transferId
            ? { ...t, status: 'claimed', claimedAt: new Date().toISOString() }
            : t
        ),
        users: {
          ...prev.users,
          [activeUser.id]: nextUser,
        },
      }));
      syncGoogleUser(nextUser, [newTx]);
    } else {
      const targetTask = activeUser.tasks.find((t) => t.id === current.taskId);
      if (!targetTask || targetTask.completed) return;
      const newTx = makeTransaction({
        title: isEn
          ? `Task completed: ${targetTask.message.slice(0, 42)}`
          : `إتمام مهمة: ${targetTask.message.slice(0, 42)}`,
        type: 'task',
        amount: current.reward,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.balance + current.reward,
        tasks: activeUser.tasks.map((t) =>
          t.id === current.taskId ? { ...t, completed: true, reward: current.reward } : t
        ),
        transactions: [newTx, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, [newTx]);
    }

    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Oath confirmed! +${current.reward} U added to your balance`
        : `تم تأكيد القسم وإضافة +${current.reward} U إلى رصيدك`,
      'positive'
    );
  };

  const handleUncertainPenalty = () => {
    if (!pendingOath || !activeUser) return;
    const current = pendingOath;
    setPendingOath(null);

    const nextBalance = Math.max(0, activeUser.balance - OATH_PENALTY);
    const appliedDeduction = activeUser.balance - nextBalance;
    const newTx = makeTransaction({
      title: isEn
        ? `Uncertainty penalty (${current.label.slice(0, 32)})`
        : `خصم عدم التأكد (${current.label.slice(0, 32)})`,
      type: 'penalty',
      amount: -OATH_PENALTY,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      balance: nextBalance,
      transactions: [newTx, ...activeUser.transactions],
    };

    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [newTx]);

    playSoundEffect('penalty', userPrefs.soundEnabled);
    pushToast(
      appliedDeduction < OATH_PENALTY
        ? isEn
          ? `Applied -${OATH_PENALTY} U penalty and floored balance at 0 U`
          : `تم تطبيق خصم -${OATH_PENALTY} U وتثبيت الرصيد عند 0 U`
        : isEn
        ? `Deducted -${OATH_PENALTY} U for uncertainty`
        : `تم خصم -${OATH_PENALTY} U لعدم التأكد`,
      'negative'
    );
  };

  // Tasbih Handler
  const handleTapTasbih = () => {
    if (!activeUser) return;
    const nextTotal = activeUser.tasbihTotal + 1;
    const hitMilestone = nextTotal % TASBIH_STEP === 0;
    const newTx = hitMilestone
      ? makeTransaction({
          title: isEn
            ? `Tasbih reward (${nextTotal} taps)`
            : `مكافأة السبحة (${nextTotal} تسبيحة)`,
          type: 'tasbih',
          amount: TASBIH_REWARD,
        })
      : null;

    const nextUser: UserAccount = {
      ...activeUser,
      tasbihTotal: nextTotal,
      balance: hitMilestone ? activeUser.balance + TASBIH_REWARD : activeUser.balance,
      transactions: newTx
        ? [newTx, ...activeUser.transactions]
        : activeUser.transactions,
    };

    updateActiveUser(() => nextUser);

    if (activeUser.authProvider === 'google') {
      if (tasbihSyncTimerRef.current !== null) {
        window.clearTimeout(tasbihSyncTimerRef.current);
        tasbihSyncTimerRef.current = null;
      }
      if (hitMilestone && newTx) {
        syncGoogleUser(nextUser, [newTx]);
      } else {
        tasbihSyncTimerRef.current = window.setTimeout(() => {
          tasbihSyncTimerRef.current = null;
          syncGoogleUser(nextUser);
        }, 2000);
      }
    }

    if (hitMilestone) {
      playSoundEffect('reward', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? `10 Tasbih completed! Added +${TASBIH_REWARD} U`
          : `تم إتمام 10 تسبيحات! أُضيف +${TASBIH_REWARD} U`,
        'positive'
      );
    } else {
      playSoundEffect('tap', userPrefs.soundEnabled);
    }
  };

  // Mini-Games Win Handler
  const handleWinGame = (gameName: string) => {
    if (!activeUser) return;
    const newTx = makeTransaction({
      title: isEn ? `Won in ${gameName}` : `فوز في ${gameName}`,
      type: 'game',
      amount: GAME_WIN_REWARD,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.balance + GAME_WIN_REWARD,
      transactions: [newTx, ...activeUser.transactions],
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [newTx]);
    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn ? `Victory! Added +${GAME_WIN_REWARD} U` : `مبارك الفوز! أُضيف +${GAME_WIN_REWARD} U`,
      'positive'
    );
  };

  // Transfer Handler
  const handleSubmitTransfer = async (
    params: TransferPayload
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const cleanTarget = params.recipientUsername.replace(/^@/, '').trim().toLowerCase();

    if (!cleanTarget) {
      return isEn ? 'Please enter a recipient username.' : 'يرجى إدخال اسم المستلم.';
    }
    if (cleanTarget === activeUser.username.toLowerCase()) {
      return isEn
        ? 'You cannot transfer to your own current account.'
        : 'لا يمكنك التحويل إلى نفس حسابك الحالي.';
    }
    const activeCosmetics = normalizeCosmetics(activeUser.cosmetics);
    const extraHighlightFee =
      params.highlighted && activeCosmetics.highlightTransferPasses <= 0 ? 25 : 0;
    const totalSenderDeduction = params.amount + extraHighlightFee;

    if (totalSenderDeduction > activeUser.balance) {
      return isEn ? 'Insufficient available balance.' : 'الرصيد المتاح غير كافٍ.';
    }

    const targetUser = Object.values(store.users).find(
      (u) => u.username.toLowerCase() === cleanTarget
    );

    if (!targetUser) {
      return isEn
        ? `Transfer failed: Account @${cleanTarget} was not found. Please verify the username first.`
        : `تعذر الإرسال: الحساب @${cleanTarget} غير موجود. يرجى التحقق من وجود الحساب أولاً.`;
    }

    const equippedTitleText = activeCosmetics.equippedTitleId
      ? getStoreItemById(activeCosmetics.equippedTitleId)?.titleText
      : undefined;

    const nextCosmetics: UserCosmetics =
      params.highlighted && activeCosmetics.highlightTransferPasses > 0
        ? {
            ...activeCosmetics,
            highlightTransferPasses: activeCosmetics.highlightTransferPasses - 1,
          }
        : activeCosmetics;

    const buildPublicTransferPost = (isConditional: boolean): CommunityPost => ({
      id: `post-tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ownerUid: auth.currentUser?.uid,
      kind: 'public_transfer',
      authorName: activeUser.name,
      authorUsername: activeUser.username,
      authorFace: activeCosmetics.equippedFace,
      authorTitle: equippedTitleText,
      authorBadges: activeCosmetics.equippedBadges,
      body: isEn
        ? isConditional
          ? `Sent ${params.amount} U to @${targetUser.username} (video watch required)${
              params.note ? ` · ${params.note}` : ''
            }`
          : `Sent ${params.amount} U to @${targetUser.username}${
              params.note ? ` · ${params.note}` : ''
            }`
        : isConditional
        ? `أرسل ${params.amount} U إلى @${targetUser.username} بشرط مشاهدة فيديو${
            params.note ? ` · ${params.note}` : ''
          }`
        : `أرسل ${params.amount} U إلى @${targetUser.username}${
            params.note ? ` · ${params.note}` : ''
          }`,
      highlighted: Boolean(params.highlighted),
      amount: params.amount,
      recipientUsername: targetUser.username,
      createdAt: new Date().toISOString(),
    });

    if (params.mode === 'conditional_video') {
      let videoStorageId: string | undefined;
      if (params.mediaSource === 'storage' && params.videoFile) {
        videoStorageId = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        try {
          await saveVideoBlob(videoStorageId, params.videoFile);
        } catch {
          return isEn
            ? 'Could not save the video locally. Try a smaller file or a video link.'
            : 'تعذر حفظ الفيديو في التخزين المحلي. جرب ملفاً أصغر أو رابط فيديو.';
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

      const txOut = makeTransaction({
        title: isEn
          ? `Conditional video transfer to @${targetUser.username}${
              extraHighlightFee > 0 ? ' + Public highlight' : ''
            }`
          : `تحويل مشروط بمشاهدة فيديو إلى @${targetUser.username}${
              extraHighlightFee > 0 ? ' + تمييز عام' : ''
            }`,
        type: 'conditional_out',
        amount: -totalSenderDeduction,
        counterparty: targetUser.username,
      });

      const nextSender: UserAccount = {
        ...activeUser,
        balance: activeUser.balance - totalSenderDeduction,
        cosmetics: nextCosmetics,
        transactions: [txOut, ...activeUser.transactions],
      };

      const publicPost = buildPublicTransferPost(true);

      setStore((prev) => {
        const sender = prev.users[activeUser.id];
        if (!sender || sender.balance < totalSenderDeduction) return prev;
        const curCommunity = prev.community ?? DEFAULT_COMMUNITY_STATE;
        return {
          ...prev,
          conditionalTransfers: [newConditional, ...prev.conditionalTransfers],
          community: {
            ...curCommunity,
            posts: [publicPost, ...curCommunity.posts].slice(0, 80),
          },
          users: {
            ...prev.users,
            [sender.id]: nextSender,
          },
        };
      });

      syncGoogleUser(nextSender, [txOut]);
      if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
        void publishCommunityPostToFirestore(auth.currentUser.uid, publicPost).catch(
          console.error
        );
      }
      playSoundEffect('reward', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? `Account verified. Sent ${params.amount} U to @${targetUser.username} (video watch required)`
          : `تم التحقق من الحساب وإرسال ${params.amount} U إلى @${targetUser.username} بشرط مشاهدة الفيديو`,
        'positive'
      );
      return null;
    }

    const txOut = makeTransaction({
      title: isEn
        ? params.note
          ? `Transfer to @${targetUser.username} (${params.note})${
              extraHighlightFee > 0 ? ' + Public highlight' : ''
            }`
          : `Sent U to @${targetUser.username}${
              extraHighlightFee > 0 ? ' + Public highlight' : ''
            }`
        : params.note
        ? `تحويل إلى @${targetUser.username} (${params.note})${
            extraHighlightFee > 0 ? ' + تمييز عام' : ''
          }`
        : `تحويل U إلى @${targetUser.username}${
            extraHighlightFee > 0 ? ' + تمييز عام' : ''
          }`,
      type: 'transfer_out',
      amount: -totalSenderDeduction,
      counterparty: targetUser.username,
    });
    const nextSender: UserAccount = {
      ...activeUser,
      balance: activeUser.balance - totalSenderDeduction,
      cosmetics: nextCosmetics,
      transactions: [txOut, ...activeUser.transactions],
    };

    const publicPost = buildPublicTransferPost(false);

    setStore((prev) => {
      const sender = prev.users[activeUser.id];
      const receiver = prev.users[targetUser.id];
      if (!sender || !receiver || sender.balance < totalSenderDeduction) return prev;
      const curCommunity = prev.community ?? DEFAULT_COMMUNITY_STATE;

      return {
        ...prev,
        community: {
          ...curCommunity,
          posts: [publicPost, ...curCommunity.posts].slice(0, 80),
        },
        users: {
          ...prev.users,
          [sender.id]: nextSender,
          [receiver.id]: {
            ...receiver,
            balance: receiver.balance + params.amount,
            transactions: [
              makeTransaction({
                title: isEn
                  ? params.note
                    ? `Received from @${sender.username} (${params.note})`
                    : `Received U from @${sender.username}`
                  : params.note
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

    syncGoogleUser(nextSender, [txOut]);
    if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      void publishCommunityPostToFirestore(auth.currentUser.uid, publicPost).catch(
        console.error
      );
    }
    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Account verified. Sent ${params.amount} U to @${targetUser.username}`
        : `تم التحقق من الحساب وإرسال ${params.amount} U إلى @${targetUser.username} بنجاح`,
      'positive'
    );
    return null;
  };

  // Store & Community Handlers
  const applyCosmeticEquip = (
    cur: UserCosmetics,
    item: StoreCatalogItem
  ): UserCosmetics => {
    const owned = cur.ownedItems.includes(item.id)
      ? cur.ownedItems
      : [...cur.ownedItems, item.id];
    const next: UserCosmetics = { ...cur, ownedItems: owned };

    if (item.kind === 'badge') {
      if (!next.equippedBadges.includes(item.id)) {
        next.equippedBadges = [...next.equippedBadges.slice(-2), item.id];
      }
    } else if (item.kind === 'title') {
      next.equippedTitleId = item.id;
    } else if (item.kind === 'face' && item.faceValue) {
      next.equippedFace = item.faceValue;
    } else if (item.kind === 'frame') {
      next.equippedFrame = 'dashed_white';
    } else if (item.kind === 'font') {
      next.pixelNameEnabled = true;
    } else if (item.kind === 'accent') {
      next.equippedAccent = 'crimson';
    } else if (item.kind === 'vote_boost') {
      next.hasVoteBoost2x = true;
    } else if (item.kind === 'perk_backstage') {
      next.backstageUnlocked = true;
    }
    return next;
  };

  const handlePurchaseStoreItem = (
    item: StoreCatalogItem,
    inputText?: string
  ): string | null => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const curCosmetics = normalizeCosmetics(activeUser.cosmetics);
    const curCommunity = store.community ?? DEFAULT_COMMUNITY_STATE;
    const localizedItem = getStoreItemLocalized(item, currentLang);

    if (!item.consumable && curCosmetics.ownedItems.includes(item.id)) {
      return isEn ? 'You already own this item.' : 'أنت تمتلك هذا العنصر بالفعل.';
    }

    if (typeof item.maxStock === 'number') {
      const existingClaims = curCommunity.dropClaims[item.id] || [];
      if (existingClaims.length >= item.maxStock) {
        return isEn
          ? `Limited drop sold out (${item.maxStock}/${item.maxStock}).`
          : `نفذت الكمية المحدودة (${item.maxStock}/${item.maxStock}).`;
      }
    }

    if (
      typeof item.seasonalEndsAtMs === 'number' &&
      Date.now() > item.seasonalEndsAtMs
    ) {
      return isEn ? 'This seasonal event has ended.' : 'انتهى وقت هذا العنصر الموسمي.';
    }

    if (activeUser.balance < item.price) {
      return isEn ? 'Insufficient balance.' : 'الرصيد المتاح غير كافٍ.';
    }

    let nextCosmetics: UserCosmetics = { ...curCosmetics };
    let createdPost: CommunityPost | null = null;
    const equippedTitleText =
      getTitleTextLocalized(
        curCosmetics.equippedTitleId
          ? getStoreItemById(curCosmetics.equippedTitleId)
          : undefined,
        currentLang
      ) ?? undefined;

    if (!item.consumable) {
      nextCosmetics = applyCosmeticEquip(nextCosmetics, item);
    } else if (item.kind === 'consumable_highlight_tx') {
      nextCosmetics.highlightTransferPasses += 1;
    } else if (item.kind === 'consumable_pinned_note') {
      const cleanBody = (inputText || '').trim().slice(0, 120);
      if (!cleanBody) {
        return isEn ? 'Please enter pinned note text.' : 'يرجى كتابة نص الرسالة المثبتة.';
      }
      createdPost = {
        id: `post-pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ownerUid: auth.currentUser?.uid,
        kind: 'pinned_note',
        authorName: activeUser.name,
        authorUsername: activeUser.username,
        authorFace: curCosmetics.equippedFace,
        authorTitle: equippedTitleText,
        authorBadges: curCosmetics.equippedBadges,
        body: cleanBody,
        expiresAtMs: Date.now() + 24 * 60 * 60 * 1000,
        createdAt: new Date().toISOString(),
      };
    } else if (item.kind === 'consumable_suggestion') {
      const cleanBody = (inputText || '').trim().slice(0, 240);
      if (!cleanBody) {
        return isEn ? 'Please enter your suggestion.' : 'يرجى كتابة نص الاقتراح.';
      }
      createdPost = {
        id: `post-sug-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ownerUid: auth.currentUser?.uid,
        kind: 'suggestion',
        authorName: activeUser.name,
        authorUsername: activeUser.username,
        authorFace: curCosmetics.equippedFace,
        authorTitle: equippedTitleText,
        authorBadges: curCosmetics.equippedBadges,
        body: cleanBody,
        upvotes: 1,
        createdAt: new Date().toISOString(),
      };
    } else if (
      item.kind === 'perk_role' ||
      item.kind === 'perk_shoutout' ||
      item.kind === 'perk_topic'
    ) {
      const cleanDetail = (inputText || '').trim().slice(0, 200);
      if (!cleanDetail) {
        return isEn ? 'Please enter the required details.' : 'يرجى إدخال التفاصيل المطلوبة.';
      }
      const codePrefix =
        item.kind === 'perk_role'
          ? 'UNK-ROLE'
          : item.kind === 'perk_shoutout'
          ? 'UNK-SHOUT'
          : 'UNK-TOPIC';
      const receipt: RedeemedPerkReceipt = {
        id: `perk-${Date.now()}`,
        perkId: item.id,
        title: localizedItem.name,
        code: `${codePrefix}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        detail: cleanDetail,
        createdAt: new Date().toISOString(),
      };
      nextCosmetics.redeemedPerks = [receipt, ...nextCosmetics.redeemedPerks];

      if (item.kind === 'perk_shoutout' || item.kind === 'perk_topic') {
        createdPost = {
          id: `post-perk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ownerUid: auth.currentUser?.uid,
          kind: item.kind === 'perk_shoutout' ? 'perk_shoutout' : 'perk_topic',
          authorName: activeUser.name,
          authorUsername: activeUser.username,
          authorFace: curCosmetics.equippedFace,
          authorTitle: equippedTitleText,
          authorBadges: curCosmetics.equippedBadges,
          body: cleanDetail,
          upvotes: 1,
          createdAt: new Date().toISOString(),
        };
      }
    }

    const tx = makeTransaction({
      title: isEn
        ? `Store purchase: ${localizedItem.name}`
        : `شراء من المتجر: ${localizedItem.name}`,
      type: 'store_purchase',
      amount: -item.price,
    });

    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.balance - item.price,
      cosmetics: nextCosmetics,
      transactions: [tx, ...activeUser.transactions],
    };

    const nextDropClaims = { ...curCommunity.dropClaims };
    if (typeof item.maxStock === 'number') {
      const prevList = nextDropClaims[item.id] || [];
      if (!prevList.includes(activeUser.username)) {
        nextDropClaims[item.id] = [...prevList, activeUser.username];
      }
    }

    const nextCommunity: CommunityState = {
      ...curCommunity,
      posts: createdPost
        ? [createdPost, ...curCommunity.posts].slice(0, 80)
        : curCommunity.posts,
      dropClaims: nextDropClaims,
    };

    setStore((prev) => ({
      ...prev,
      community: nextCommunity,
      users: {
        ...prev.users,
        [nextUser.id]: nextUser,
      },
    }));

    syncGoogleUser(nextUser, [tx]);
    if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      if (createdPost) {
        void publishCommunityPostToFirestore(auth.currentUser.uid, createdPost).catch(
          console.error
        );
      }
      if (typeof item.maxStock === 'number') {
        void claimLimitedDropToFirestore(
          auth.currentUser.uid,
          item.id,
          activeUser.username
        ).catch(console.error);
      }
    }

    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Purchased & activated "${localizedItem.name}" (-${item.price} U)`
        : `تم شراء وتفعيل "${localizedItem.name}" (-${item.price} U)`,
      'positive'
    );
    return null;
  };

  const handleOpenMysteryDrop = (): {
    error?: string;
    rewardName?: string;
    refundAmount?: number;
  } => {
    if (!activeUser) return { error: isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.' };
    if (activeUser.balance < MYSTERY_DROP_PRICE) {
      return {
        error: isEn
          ? `You need ${MYSTERY_DROP_PRICE} U to open a Mystery Drop.`
          : `تحتاج ${MYSTERY_DROP_PRICE} U لفتح صندوق الغموض.`,
      };
    }

    const curCosmetics = normalizeCosmetics(activeUser.cosmetics);
    const unownedPool = MYSTERY_DROP_POOL_IDS.filter(
      (id) => !curCosmetics.ownedItems.includes(id)
    );

    if (unownedPool.length > 0) {
      const randomId = unownedPool[Math.floor(Math.random() * unownedPool.length)];
      const rawWonItem = getStoreItemById(randomId);
      if (!rawWonItem) {
        return {
          error: isEn ? 'Could not open Mystery Drop right now.' : 'تعذر فتح الصندوق حالياً.',
        };
      }
      const wonItem = getStoreItemLocalized(rawWonItem, currentLang);

      const nextCosmetics = applyCosmeticEquip(curCosmetics, rawWonItem);
      const tx = makeTransaction({
        title: isEn
          ? `Mystery Drop: Won ${wonItem.name}`
          : `صندوق الغموض: حصلت على ${wonItem.name}`,
        type: 'store_purchase',
        amount: -MYSTERY_DROP_PRICE,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.balance - MYSTERY_DROP_PRICE,
        cosmetics: nextCosmetics,
        transactions: [tx, ...activeUser.transactions],
      };

      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, [tx]);
      playSoundEffect('reward', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? `Mystery Drop: You won "${wonItem.name}"!`
          : `صندوق الغموض: فزت بـ "${wonItem.name}"!`,
        'positive'
      );
      return { rewardName: wonItem.name };
    }

    const refund = 25;
    const netCost = MYSTERY_DROP_PRICE - refund;
    const passName = isEn ? 'Transfer Highlight Pass' : 'بطاقة تمييز تحويل';
    const tx = makeTransaction({
      title: isEn
        ? 'Mystery Drop: Transfer Highlight Pass + 25 U refund'
        : 'صندوق الغموض: بطاقة تمييز تحويل + استرداد 25 U',
      type: 'store_purchase',
      amount: -netCost,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.balance - netCost,
      cosmetics: {
        ...curCosmetics,
        highlightTransferPasses: curCosmetics.highlightTransferPasses + 1,
      },
      transactions: [tx, ...activeUser.transactions],
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [tx]);
    playSoundEffect('reward', userPrefs.soundEnabled);
    return { rewardName: passName, refundAmount: refund };
  };

  const handleUpdateCosmetics = (patch: Partial<UserCosmetics>) => {
    if (!activeUser) return;
    const curCosmetics = normalizeCosmetics(activeUser.cosmetics);
    const nextUser: UserAccount = {
      ...activeUser,
      cosmetics: { ...curCosmetics, ...patch },
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    pushToast(isEn ? 'Profile appearance updated' : 'تم تحديث مظهر البروفايل', 'neutral');
  };

  const handleCastPollVote = (pollId: string, optionId: string) => {
    if (!activeUser) return;
    const curCommunity = store.community ?? DEFAULT_COMMUNITY_STATE;
    const alreadyVoted = curCommunity.pollVotes.some(
      (v) =>
        v.pollId === pollId &&
        (v.voterKey === activeUser.id || v.voterKey === activeUser.username)
    );
    if (alreadyVoted) return;

    const curCosmetics = normalizeCosmetics(activeUser.cosmetics);
    const weight: 1 | 2 = curCosmetics.hasVoteBoost2x ? 2 : 1;
    const newVote: PollVoteRecord = {
      pollId,
      voterKey: activeUser.id,
      optionId,
      weight,
      createdAt: new Date().toISOString(),
    };

    setStore((prev) => {
      const c = prev.community ?? DEFAULT_COMMUNITY_STATE;
      return {
        ...prev,
        community: {
          ...c,
          pollVotes: [...c.pollVotes, newVote],
        },
      };
    });

    if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      void castPollVoteToFirestore(auth.currentUser.uid, newVote).catch(console.error);
    }
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn ? `Vote recorded (${weight}x weight)` : `تم تسجيل تصويتك بوزن ×${weight}`,
      'positive'
    );
  };

  const handleToggleUpvotePost = (postId: string) => {
    setStore((prev) => {
      const c = prev.community ?? DEFAULT_COMMUNITY_STATE;
      const alreadyUpvoted = c.upvotedPostIds.includes(postId);
      return {
        ...prev,
        community: {
          ...c,
          upvotedPostIds: alreadyUpvoted
            ? c.upvotedPostIds.filter((id) => id !== postId)
            : [...c.upvotedPostIds, postId],
          posts: c.posts.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  upvotes: Math.max(0, (p.upvotes ?? 0) + (alreadyUpvoted ? -1 : 1)),
                }
              : p
          ),
        },
      };
    });
  };

  // Settings Handlers
  const handleUpdateProfile = (name: string) => {
    if (!activeUser) return;
    const nextUser: UserAccount = { ...activeUser, name };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    pushToast(isEn ? 'Display name updated' : 'تم تحديث الاسم بنجاح', 'positive');
  };

  const handleUpdatePassword = (
    currentPassword: string,
    newPassword: string
  ): string | null => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    if (activeUser.authProvider === 'google') {
      return isEn
        ? 'Google account passwords are managed in Google Account settings.'
        : 'تتم إدارة كلمة مرور حساب جوجل من إعدادات Google.';
    }
    if (activeUser.password !== currentPassword) {
      return isEn ? 'Current password is incorrect.' : 'كلمة المرور الحالية غير صحيحة.';
    }
    if (newPassword.trim().length < 2) {
      return isEn ? 'New password is too short.' : 'كلمة المرور الجديدة قصيرة جداً.';
    }
    updateActiveUser((user) => ({ ...user, password: newPassword }));
    pushToast(isEn ? 'Password updated' : 'تم تحديث كلمة المرور', 'positive');
    return null;
  };

  const handleUpdatePreferences = (prefs: UserPreferences) => {
    setUiPrefs({
      language: prefs.language === 'en' ? 'en' : 'ar',
      theme: prefs.theme === 'light' ? 'light' : 'dark',
    });
    if (!activeUser) return;
    const nextUser: UserAccount = { ...activeUser, preferences: prefs };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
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
    pushToast(isEn ? 'Wallet data exported' : 'تم تصدير بيانات المحفظة بنجاح', 'positive');
  };

  const handleClearHistory = () => {
    updateActiveUser((user) => ({ ...user, transactions: [] }));
    pushToast(isEn ? 'Transaction history cleared' : 'تم مسح سجل المعاملات', 'neutral');
  };

  const handleDeleteAccount = () => {
    if (!activeUser) return;
    if (tasbihSyncTimerRef.current !== null) {
      window.clearTimeout(tasbihSyncTimerRef.current);
      tasbihSyncTimerRef.current = null;
    }
    const deletedId = activeUser.id;
    const isGoogle = activeUser.authProvider === 'google';
    const fbUid = auth.currentUser?.uid;

    if (isGoogle && fbUid && deletedId === `google-${fbUid}`) {
      void deleteDoc(doc(db, 'wallets', fbUid))
        .catch(console.error)
        .finally(() => {
          void signOutFirebase().catch(console.error);
        });
    }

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
    pushToast(isEn ? 'Account permanently deleted' : 'تم حذف الحساب نهائياً', 'neutral');
  };

  if (!activeUser) {
    return (
      <>
        <AuthGate
          existingUsers={Object.values(store.users)}
          lang={currentLang}
          theme={currentTheme}
          onToggleLanguage={() =>
            setUiPrefs((prev) => ({
              ...prev,
              language: prev.language === 'en' ? 'ar' : 'en',
            }))
          }
          onToggleTheme={() =>
            setUiPrefs((prev) => ({
              ...prev,
              theme: prev.theme === 'dark' ? 'light' : 'dark',
            }))
          }
          onLogin={handleLogin}
          onSignup={handleSignup}
          onGoogleSignIn={handleGoogleSignIn}
          onQuickSwitch={handleQuickSwitch}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const otherUsers = Object.values(store.users).filter((u) => u.id !== activeUser.id);
  const tierMultiplier = getTierMultiplierForBalance(activeUser.balance);
  const currentPrayerReward = getPrayerRewardForBalance(activeUser.balance);
  const currentTaskReward = getTaskRewardForBalance(activeUser.balance);
  const completedPrayersCount = Object.values(activeUser.prayers).filter(Boolean).length;
  const pendingTasksCount = activeUser.tasks.filter((t) => !t.completed).length;
  const pendingIncomingConditionalCount = store.conditionalTransfers.filter(
    (t) =>
      (t.toUserId === activeUser.id ||
        t.toUsername.toLowerCase() === activeUser.username.toLowerCase()) &&
      t.status === 'pending'
  ).length;

  const activeCosmetics = normalizeCosmetics(activeUser.cosmetics);
  const equippedTitleText = getTitleTextLocalized(
    activeCosmetics.equippedTitleId
      ? getStoreItemById(activeCosmetics.equippedTitleId)
      : undefined,
    currentLang
  );
  const communityState = store.community ?? DEFAULT_COMMUNITY_STATE;
  const nowMs = Date.now();
  const topPinnedNote = communityState.posts.find(
    (p) =>
      p.kind === 'pinned_note' &&
      p.id !== dismissedPinnedId &&
      (!p.expiresAtMs || p.expiresAtMs > nowMs)
  );
  const navItems = getNavItems(currentLang);

  return (
    <div className="min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white pb-24 lg:pb-12 transition-colors">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-black/90 backdrop-blur-md border-b border-zinc-200 dark:border-[#1d1d1d] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="cursor-pointer shrink-0"
            aria-label={isEn ? 'Back to Overview' : 'العودة للرئيسية'}
          >
            <BrandMark size="md" face={activeCosmetics.equippedFace} />
          </button>

          <nav className="hidden lg:flex items-center gap-5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`text-sm font-semibold whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'text-zinc-950 border-zinc-950 dark:text-white dark:border-white'
                    : 'text-zinc-500 border-transparent hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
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
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-bold text-zinc-950 dark:text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isEn ? 'Switch / Log Out' : 'تبديل / خروج'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Community Pinned Note Banner (24h) */}
        {topPinnedNote && (
          <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#2e2e2e] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm min-w-0">
              <Pin className="w-4 h-4 text-zinc-950 dark:text-white shrink-0" />
              <span className="font-bold text-zinc-950 dark:text-white">
                {topPinnedNote.authorName}
              </span>
              {topPinnedNote.authorBadges && topPinnedNote.authorBadges.length > 0 && (
                <ProfileBadgeList
                  badgeIds={topPinnedNote.authorBadges}
                  compact
                  lang={currentLang}
                />
              )}
              <span className="text-zinc-400 dark:text-zinc-500">·</span>
              <span className="text-zinc-700 dark:text-zinc-200 truncate max-w-2xl">
                {topPinnedNote.body}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('store')}
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
              >
                {isEn ? 'Pin a Note' : 'تثبيت رسالة'}
              </button>
              <button
                type="button"
                onClick={() => setDismissedPinnedId(topPinnedNote.id)}
                className="p-1 text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                aria-label={isEn ? 'Dismiss pinned note' : 'إخفاء الملاحظة المثبتة'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* PayPal-Style Balance Hero + 3D U Coin + Status Bar + Cosmetic Flair */}
        <section
          className={`rounded-2xl p-6 sm:p-8 bg-dotted-grid space-y-6 transition-colors ${
            activeCosmetics.equippedAccent === 'crimson'
              ? 'bg-red-50/70 dark:bg-[#10090a]'
              : 'bg-zinc-50 dark:bg-[#0b0b0b]'
          } ${
            activeCosmetics.equippedFrame === 'dashed_white'
              ? activeCosmetics.equippedAccent === 'crimson'
                ? 'border-2 border-dashed border-red-500 dark:border-red-400/80'
                : 'border-2 border-dashed border-zinc-950 dark:border-white/80'
              : activeCosmetics.equippedAccent === 'crimson'
              ? 'border border-red-300 dark:border-red-800/70'
              : 'border border-zinc-200 dark:border-[#242424]'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                  <span>{isEn ? 'Welcome,' : 'مرحباً،'}</span>
                  <strong
                    className={`text-zinc-950 dark:text-white ${
                      activeCosmetics.pixelNameEnabled ? 'font-pixel tracking-wider text-base' : ''
                    }`}
                  >
                    {activeUser.name}
                  </strong>
                  <ProfileBadgeList
                    badgeIds={activeCosmetics.equippedBadges}
                    accent={activeCosmetics.equippedAccent}
                    lang={currentLang}
                  />
                  <span>·</span>
                  <span dir="ltr" className="font-mono-num">
                    @{activeUser.username}
                  </span>
                  <span dir="ltr" className="font-mono-num text-zinc-700 dark:text-zinc-300">
                    {activeCosmetics.equippedFace}
                  </span>
                </div>

                {equippedTitleText && (
                  <p
                    className={`text-xs font-bold ${
                      activeCosmetics.equippedAccent === 'crimson'
                        ? 'text-red-700 dark:text-red-300'
                        : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {equippedTitleText}
                  </p>
                )}

                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono-num text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-950 dark:text-white">
                    {activeUser.balance.toLocaleString('en-US')}
                  </span>
                  <span className="font-mono-num text-2xl sm:text-3xl font-bold text-zinc-500 dark:text-zinc-400">
                    U
                  </span>
                </div>

                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? `unknown wallet · ${completedPrayersCount}/5 prayers today · ${pendingTasksCount} open tasks`
                    : `رصيد محفظة unknown · ${completedPrayersCount}/5 صلوات اليوم · ${pendingTasksCount} مهام متاحة`}
                  {pendingIncomingConditionalCount > 0
                    ? isEn
                      ? ` · ${pendingIncomingConditionalCount} video transfer(s) pending`
                      : ` · ${pendingIncomingConditionalCount} تحويل مشروط بانتظار المشاهدة`
                    : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsTransferOpen(true)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isEn ? 'Send U' : 'إرسال U'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('store')}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    activeCosmetics.equippedAccent === 'crimson'
                      ? 'bg-red-100 border-red-300 hover:border-red-500 text-red-900 dark:bg-red-950/50 dark:border-red-600/60 dark:hover:border-red-400 dark:text-red-100'
                      : 'bg-white dark:bg-[#161616] border-zinc-300 dark:border-[#383838] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isEn ? 'Store & Community' : 'المتجر والمجتمع'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('prayers')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <MoonStar className="w-4 h-4" />
                  <span>{isEn ? 'Prayers' : 'الصلوات'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <CheckSquare className="w-4 h-4" />
                  <span>
                    {isEn ? 'Tasks' : 'المهام'}
                    {pendingIncomingConditionalCount > 0
                      ? ` (${pendingIncomingConditionalCount})`
                      : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('games')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>{isEn ? 'Games' : 'الألعاب'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('tasbih')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Repeat className="w-4 h-4" />
                  <span>{isEn ? 'Tasbih' : 'السبحة'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <History className="w-4 h-4" />
                  <span>{isEn ? 'Activity' : 'السجل'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#2c2c2c] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>{isEn ? 'Settings' : 'الإعدادات'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <Coin3D
                size={160}
                interactiveHint={true}
                autoSpin={userPrefs.coinAutoSpin}
                lang={currentLang}
              />
            </div>
          </div>

          {userPrefs.showStatusBar && (
            <BalanceStatusBar balance={activeUser.balance} lang={currentLang} />
          )}
        </section>

        {/* Active Workspace Views */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <ConditionalTransfersPanel
              currentUserId={activeUser.id}
              currentUsername={activeUser.username}
              transfers={store.conditionalTransfers}
              lang={currentLang}
              onRequestClaim={handleRequestClaimConditional}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-6">
                <PrayersModule
                  prayers={activeUser.prayers}
                  lastPrayerDate={activeUser.lastPrayerDate}
                  prayerReward={currentPrayerReward}
                  tierMultiplier={tierMultiplier}
                  lang={currentLang}
                  onCompletePrayer={handleRequestCompletePrayer}
                  onResetPrayersForTest={handleResetPrayersForTest}
                />

                <TasksModule
                  tasks={activeUser.tasks}
                  taskReward={currentTaskReward}
                  tierMultiplier={tierMultiplier}
                  lang={currentLang}
                  onCreateTask={handleCreateTask}
                  onRequestCompleteTask={handleRequestCompleteTask}
                  onDeleteTask={handleDeleteTask}
                />
              </div>

              <div className="lg:col-span-5 space-y-6">
                <TasbihModule
                  tasbihTotal={activeUser.tasbihTotal}
                  lang={currentLang}
                  onTapTasbih={handleTapTasbih}
                />

                <GamesModule lang={currentLang} onWinGame={handleWinGame} />

                <ActivityFeed
                  transactions={activeUser.transactions}
                  limit={6}
                  lang={currentLang}
                  onViewAll={() => setActiveTab('history')}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'store' && (
          <StoreCommunityHub
            user={activeUser}
            cosmetics={activeCosmetics}
            community={communityState}
            lang={currentLang}
            onPurchaseItem={handlePurchaseStoreItem}
            onOpenMysteryDrop={handleOpenMysteryDrop}
            onUpdateCosmetics={handleUpdateCosmetics}
            onCastPollVote={handleCastPollVote}
            onToggleUpvotePost={handleToggleUpvotePost}
          />
        )}

        {activeTab === 'prayers' && (
          <PrayersModule
            prayers={activeUser.prayers}
            lastPrayerDate={activeUser.lastPrayerDate}
            prayerReward={currentPrayerReward}
            tierMultiplier={tierMultiplier}
            lang={currentLang}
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
              lang={currentLang}
              onRequestClaim={handleRequestClaimConditional}
            />
            <TasksModule
              tasks={activeUser.tasks}
              taskReward={currentTaskReward}
              tierMultiplier={tierMultiplier}
              lang={currentLang}
              onCreateTask={handleCreateTask}
              onRequestCompleteTask={handleRequestCompleteTask}
              onDeleteTask={handleDeleteTask}
            />
          </div>
        )}

        {activeTab === 'games' && <GamesModule lang={currentLang} onWinGame={handleWinGame} />}

        {activeTab === 'tasbih' && (
          <TasbihModule
            tasbihTotal={activeUser.tasbihTotal}
            lang={currentLang}
            onTapTasbih={handleTapTasbih}
          />
        )}

        {activeTab === 'history' && (
          <ActivityFeed transactions={activeUser.transactions} lang={currentLang} />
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
        aria-label={isEn ? 'Bottom Navigation' : 'التنقل السفلي'}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-black/95 backdrop-blur-md border-t border-zinc-200 dark:border-[#222222] transition-colors"
      >
        <div className="grid grid-cols-6 h-14 items-center">
          {[
            { id: 'overview', label: isEn ? 'Home' : 'الرئيسية', icon: LayoutGrid },
            { id: 'store', label: isEn ? 'Store' : 'المتجر', icon: ShoppingBag },
            { id: 'prayers', label: isEn ? 'Prayers' : 'الصلوات', icon: MoonStar },
            { id: 'tasks', label: isEn ? 'Tasks' : 'المهام', icon: CheckSquare },
            { id: 'tasbih', label: isEn ? 'Tasbih' : 'السبحة', icon: Repeat },
            { id: 'settings', label: isEn ? 'Settings' : 'الإعدادات', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as ActiveTab)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'text-zinc-950 dark:text-white'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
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
        lang={currentLang}
        onConfirmOath={handleConfirmOath}
        onUncertainPenalty={handleUncertainPenalty}
      />

      {/* PayPal-Style Transfer Modal (Normal or Conditional Video) */}
      <TransferModal
        isOpen={isTransferOpen}
        currentBalance={activeUser.balance}
        currentUsername={activeUser.username}
        highlightPasses={activeCosmetics.highlightTransferPasses}
        recipients={otherUsers}
        lang={currentLang}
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
      className="fixed bottom-20 lg:bottom-6 start-4 end-4 sm:start-auto sm:end-6 z-50 flex flex-col gap-2 pointer-events-none max-w-sm"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold shadow-2xl backdrop-blur-md ${
            toast.tone === 'positive'
              ? 'bg-emerald-50/95 border-emerald-300 text-emerald-800 dark:bg-[#121a14]/95 dark:border-emerald-700/70 dark:text-emerald-300'
              : toast.tone === 'negative'
              ? 'bg-red-50/95 border-red-300 text-red-800 dark:bg-[#1b1111]/95 dark:border-red-700/70 dark:text-red-300'
              : 'bg-white/95 border-zinc-300 text-zinc-950 dark:bg-[#141414]/95 dark:border-[#333333] dark:text-white'
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
