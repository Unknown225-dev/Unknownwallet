import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  BookOpenText,
  Briefcase,
  CheckSquare,
  ClipboardCheck,
  Flame,
  Gamepad2,
  HeartHandshake,
  History,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  MessageSquarePlus,
  MoonStar,
  Pin,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Timer,
  UserPlus,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import {
  ADMIN_USERNAME,
  attemptAdminLogin,
  buildInMemoryAdminAccount,
  clearAdminSecurityLog,
  isAdminUsername,
  loadAdminSecurityConfig,
  recordAdminSecurityEvent,
  resetAdminPasswordToDefault,
  rotateAdminPassword,
  saveAdminSecurityConfig,
  updateAdminActionPin,
  updateAdminPasscodeConfig,
  updateAdminSecurityPolicy,
  verifyAdminActionPin,
} from './adminAuth';
import { AboutProjectFooter } from './components/AboutProjectCard';
import { ActivityFeed } from './components/ActivityFeed';
import { AdminPanel } from './components/AdminPanel';
import {
  analyzeArticleText,
  ARTICLE_MAX_BYLINE_LENGTH,
  ARTICLE_MIN_UNIQUE_WORDS,
  ARTICLE_MIN_WORDS,
  ArticlesModule,
  CreateArticleInput,
  isValidArticleCoverImage,
} from './components/ArticlesModule';
import { ApkAuthBridge } from './components/ApkAuthBridge';
import { AuthGate } from './components/AuthGate';
import { BalanceStatusBar } from './components/BalanceStatusBar';
import { CharacterStatusBar } from './components/CharacterStatusBar';
import {
  PrayerReminderBanner,
  PrayerReminderControls,
} from './components/PrayerReminderBanner';
import {
  buildPrayerReminderMessage,
  DEFAULT_PRAYER_REMINDER_SETTINGS,
  evaluatePrayerStatus,
  loadPrayerReminderRuntimeState,
  loadPrayerReminderSettings,
  PrayerReminderSettings,
  requestBrowserNotificationPermission,
  savePrayerReminderRuntimeState,
  savePrayerReminderSettings,
  sendBrowserPrayerNotification,
} from './prayerReminders';
import { BrandMark } from './components/BrandMark';
import { Coin3D } from './components/Coin3D';
import { ConditionalTransfersPanel } from './components/ConditionalTransfersPanel';
import { ConvertUollarModal } from './components/ConvertUollarModal';
import { AppShareCard } from './components/AppShareCard';
import { EgyptianFoodBankCard } from './components/EgyptianFoodBankCard';
import { GazaReliefCard } from './components/GazaReliefCard';
import { FeedbackModule } from './components/FeedbackModule';
import { Figure67ThreeD } from './components/Figure67ThreeD';
import {
  CreateFreelanceRequestInput,
  CreateFreelanceServiceInput,
  DeliverFreelanceOrderInput,
  FREELANCE_MAX_UOLLAR,
  FREELANCE_MIN_UOLLAR,
  FreelanceModule,
  isValidSafeHttpsUrl,
  normalizeTelegramInput,
  normalizeWhatsappInput,
  SubmitFreelanceBidInput,
} from './components/FreelanceModule';
import {
  CreateDevGameInput,
  getDevGameLanguageMeta,
} from './components/DevGamesMarketplace';
import { FriendsHub } from './components/FriendsHub';
import { GamesModule } from './components/GamesModule';
import { GroupsHub } from './components/GroupsHub';
import { HabitChallengesModule } from './components/HabitChallengesModule';
import { OathModal } from './components/OathModal';
import { PasscodeLockScreen } from './components/PasscodeLockScreen';
import {
  calculatePomodoroReward,
  MIN_FOCUS_MINUTES,
  PomodoroModule,
} from './components/PomodoroModule';
import { PrayersModule } from './components/PrayersModule';
import {
  CreateQuizInput,
  QuizModule,
  QuizSubmitOutcome,
} from './components/QuizModule';
import {
  calculateQuizEarnedPoints,
  clearIncomingQuizParamFromUrl,
  getIncomingQuizParamFromUrl,
  gradeAllQuizQuestions,
} from './quizUtils';
import {
  buildReferralShareUrl,
  clearIncomingShareParam,
  clearPendingReferralUid,
  getIncomingReferralUidFromUrl,
  getIncomingShareParam,
  readPendingReferralUid,
  readPendingShareParam,
  savePendingReferralUid,
  savePendingShareParam,
} from './shareLinks';
import { ProfileBadgeList } from './components/ProfileBadges';
import {
  ProfileSetupCompletionPayload,
  ProfileSetupScreen,
} from './components/ProfileSetupScreen';
import { SectionHubLayout } from './components/SectionHubLayout';
import { SettingsModule } from './components/SettingsModule';
import {
  evaluatePasswordStrength,
  hashSaltedSecret,
  verifyPasskeyCredential,
  verifySaltedSecret,
} from './securityUtils';
import { StoreCommunityHub } from './components/StoreCommunityHub';
import {
  CreateDigitalProductInput,
  DIGITAL_PRODUCT_MAX_UOLLAR,
  DIGITAL_PRODUCT_MIN_UOLLAR,
} from './components/DigitalProductsPanel';
import { UStoreHub } from './components/UStoreHub';
import {
  AccountAndStoreUpdateInput,
  sanitizeStoreHandleInput,
} from './components/StoreCustomizerModal';
import { normalizeStoreTheme, normalizeStoreType } from './storeTheme';
import {
  applyAppAppearanceToDocument,
  DEFAULT_APP_APPEARANCE,
  normalizeAppAppearance,
} from './appAppearance';
import { TasbihModule } from './components/TasbihModule';
import { QuranSpinWheelModule } from './components/QuranSpinWheelModule';
import {
  TaskPhotoVerifyModal,
  TaskVerifyMethod,
} from './components/TaskPhotoVerifyModal';
import { TasksModule } from './components/TasksModule';
import { TransferModal, TransferPayload } from './components/TransferModal';
import { UserAvatar } from './components/UserAvatar';
import {
  addGroupMemberFirestore,
  addTransactionToFirestore,
  auth,
  castPollVoteToFirestore,
  claimFriendChallengeRefundFirestore,
  claimLimitedDropToFirestore,
  completeGroupTaskFirestore,
  createArticleFirestore,
  createDevGameFirestore,
  createDigitalProductFirestore,
  createFreelanceOrderFirestore,
  createFreelanceRequestFirestore,
  createFreelanceServiceFirestore,
  createFriendChallengeFirestore,
  createGroupFirestore,
  createGroupTaskFirestore,
  createQuizFirestore,
  db,
  deleteArticleFirestore,
  deleteDevGameFirestore,
  deleteDigitalProductFirestore,
  deleteFreelanceRequestFirestore,
  deleteFreelanceServiceFirestore,
  deleteGroupFirestore,
  deleteGroupTaskFirestore,
  deleteQuizFirestore,
  claimBroadcastQuizFirestore,
  extractAuthResultFromDeepLink,
  fetchArticleByIdFirestore,
  fetchDevGameByIdFirestore,
  fetchDevGameSecretFirestore,
  fetchDigitalProductByIdFirestore,
  fetchDigitalProductSecretFirestore,
  fetchMemberProfilesFromFirestore,
  fetchQuizByIdFirestore,
  fetchSharedCommunityData,
  getPendingLaunchAuthUrl,
  incrementFreelanceServiceCompletedFirestore,
  isNativeApp,
  loadOrCreateGoogleWallet,
  markDevGameOrderSellerPaidFirestore,
  markDigitalOrderSellerPaidFirestore,
  markReferralPaidFirestore,
  publishCommunityPostToFirestore,
  purchaseDevGameFirestore,
  purchaseDigitalProductFirestore,
  removeFriendshipFirestore,
  removeGroupMemberFirestore,
  respondFriendRequestFirestore,
  sendFriendMessageFirestore,
  sendFriendRequestFirestore,
  setGroupCoModFirestore,
  setQuizShareEnabledFirestore,
  signInWithGoogleIdToken,
  signInWithGoogleNativeOrWeb,
  signOutFirebase,
  submitFreelanceBidFirestore,
  subscribeArticlesForUser,
  subscribeDevGameOrdersForUser,
  subscribeDevGames,
  subscribeDigitalOrdersForUser,
  subscribeDigitalProducts,
  subscribeFreelanceOrdersForUser,
  subscribeFreelanceRequestBids,
  subscribeFreelanceRequests,
  subscribeFreelanceServices,
  subscribeFriendChallengesForUser,
  subscribeFriendMessages,
  subscribeFriendshipsForUser,
  subscribeGroupMembers,
  subscribeGroupsForUser,
  subscribeGroupTasks,
  subscribeMemberProfilesFromFirestore,
  subscribeQuizzesForUser,
  subscribeReferralsForUser,
  submitTargetedQuizFirestore,
  syncMemberProfileToFirestore,
  syncWalletToFirestore,
  toggleDevGameActiveFirestore,
  toggleDigitalProductActiveFirestore,
  toggleFreelanceServiceActiveFirestore,
  toggleGroupTaskActiveFirestore,
  topUpGroupTreasuryFirestore,
  updateArticleVisibilityFirestore,
  updateFreelanceBidStatusFirestore,
  updateFreelanceOrderFirestore,
  updateFreelanceRequestStatusFirestore,
  updateFriendChallengeStatusFirestore,
} from './firebase';
import {
  buildCanonicalFriendshipId,
  buildNewUser,
  clearLocalAppData,
  createEmptyPrayers,
  DEFAULT_COMMUNITY_STATE,
  DEFAULT_PREFERENCES,
  DEFAULT_UI_PREFS,
  APP_PUBLIC_SHARE_URL,
  APP_SHARE_REWARD,
  EFB_DONATION_REWARD,
  GAZA_RELIEF_REWARD,
  formatU,
  getGameRewardForBalance,
  getPrayerRewardForBalance,
  getTaskRewardForBalance,
  getTierMultiplierForBalance,
  getTodayDateKey,
  hashWalletPasscode,
  GROUP_INITIAL_TREASURY,
  HABIT_CHALLENGE_MAX_DAYS,
  HABIT_CHALLENGE_MIN_DAYS,
  isFirebaseMemberUid,
  isValidEmailAddress,
  loadStore,
  loadUiPrefs,
  makeTransaction,
  normalizeCosmetics,
  normalizeHabitChallenges,
  OATH_PENALTY,
  OFFICIAL_CONTACT_EMAIL,
  playSoundEffect,
  roundU,
  saveStore,
  saveUiPrefs,
  TASBIH_REWARD,
  TASBIH_STEP,
  TASKS_MILESTONE_REWARD,
  TASKS_MILESTONE_STEP,
  toMemberUid,
  UiPrefs,
  UOLLAR_EXCHANGE_RATE,
  verifyWalletPasscode,
} from './storage';
import { getStoreItemLocalized, getTitleTextLocalized } from './i18n';
import { EGYPTIAN_PROVERBS_BOX_PRICE } from './egyptianProverbs';
import {
  ADMIN_ELGAMED_TITLE_ID,
  ADMIN_ROYAL_AVATAR_PRESET,
  COLLECTIBLE_67_ID,
  getStoreItemById,
  MYSTERY_DROP_POOL_IDS,
  MYSTERY_DROP_PRICE,
  StoreCatalogItem,
  VERIFIED_GOLD_BADGE_ID,
} from './storeCatalog';
import {
  ActiveTab,
  AdminChallenge,
  AdminSecurityConfig,
  AppFontSize,
  AppLanguage,
  AppTheme,
  ArticleRecord,
  ArticleVisibility,
  CommunityPost,
  CommunityState,
  ConditionalTransfer,
  DevGameOrderRecord,
  DevGameRecord,
  DevGameSecret,
  DigitalOrderRecord,
  DigitalProductRecord,
  DigitalProductSecret,
  PomodoroSessionRecord,
  ReferralRecord,
  FreelanceBidRecord,
  FreelanceOrderRecord,
  FreelanceRequestRecord,
  FreelanceServiceRecord,
  FriendChallengeKind,
  FriendChallengeRecord,
  FriendMessageRecord,
  FriendshipRecord,
  GroupCategory,
  GroupMemberRecord,
  GroupRecord,
  GroupTaskKind,
  GroupTaskRecord,
  HabitChallenge,
  MemberProfile,
  PendingDirectTransfer,
  PendingOathAction,
  PollVoteRecord,
  PrayerKey,
  QuizRecord,
  QuizUserAnswer,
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

const UNLOCKED_SESSIONS_KEY = 'uwallet_unlocked_sessions_v1';

function loadUnlockedWalletIds(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(UNLOCKED_SESSIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === true && k && !k.startsWith('admin')) {
        out[k] = true;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveUnlockedWalletIds(map: Record<string, boolean>, adminId?: string | null) {
  try {
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(map)) {
      if (v === true && k && !k.startsWith('admin') && k !== adminId) {
        out[k] = true;
      }
    }
    if (Object.keys(out).length === 0) {
      window.localStorage.removeItem(UNLOCKED_SESSIONS_KEY);
    } else {
      window.localStorage.setItem(UNLOCKED_SESSIONS_KEY, JSON.stringify(out));
    }
  } catch {
    // ignore storage errors
  }
}

function getNavItems(
  lang: AppLanguage,
  isAdmin = false
): { id: ActiveTab; label: string }[] {
  const adminEntry: { id: ActiveTab; label: string }[] = isAdmin
    ? [{ id: 'admin', label: lang === 'en' ? 'Admin' : 'الأدمن' }]
    : [];
  if (lang === 'en') {
    return [
      { id: 'overview', label: 'Home' },
      ...adminEntry,
      { id: 'deeni', label: 'Deeni' },
      { id: 'donations', label: 'Donations' },
      { id: 'tasks', label: 'Tasks' },
      { id: 'games', label: 'Games' },
      { id: 'finance', label: 'Transactions' },
    ];
  }
  return [
    { id: 'overview', label: 'الرئيسية' },
    ...adminEntry,
    { id: 'deeni', label: 'ديني' },
    { id: 'donations', label: 'تبرعات' },
    { id: 'tasks', label: 'مهام' },
    { id: 'games', label: 'ألعاب' },
    { id: 'finance', label: 'معاملات مادية' },
  ];
}

export default function App() {
  const [store, setStore] = useState<WalletStore>(() => loadStore());
  const [adminSession, setAdminSession] = useState<UserAccount | null>(null);
  const [adminSecurity, setAdminSecurity] = useState<AdminSecurityConfig>(() =>
    loadAdminSecurityConfig()
  );
  const [uiPrefs, setUiPrefs] = useState<UiPrefs>(() => loadUiPrefs());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [adminPanelSubTab, setAdminPanelSubTab] = useState<'operations' | 'security'>(
    'operations'
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [pendingOath, setPendingOath] = useState<PendingOathAction | null>(null);
  const [photoVerifyTask, setPhotoVerifyTask] = useState<TaskItem | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [unlockedWalletIds, setUnlockedWalletIds] = useState<Record<string, boolean>>(() =>
    loadUnlockedWalletIds()
  );
  const [dismissedPinnedId, setDismissedPinnedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [isRestoringSession, setIsRestoringSession] = useState(false);
  const [prayerReminderSettings, setPrayerReminderSettings] =
    useState<PrayerReminderSettings>(() => ({ ...DEFAULT_PRAYER_REMINDER_SETTINGS }));
  const [prayerReminderRuntime, setPrayerReminderRuntime] = useState(() => ({
    lastRemindedAt: 0,
    snoozeUntil: 0,
    dismissedDateKey: '',
    rotationIndex: 0,
  }));
  const [prayerSnoozeTick, setPrayerSnoozeTick] = useState(0);

  const [remoteMemberProfiles, setRemoteMemberProfiles] = useState<MemberProfile[]>([]);
  const [remoteFriendships, setRemoteFriendships] = useState<FriendshipRecord[]>([]);
  const [remoteFriendChallenges, setRemoteFriendChallenges] = useState<
    FriendChallengeRecord[]
  >([]);
  const [remoteFriendMessages, setRemoteFriendMessages] = useState<FriendMessageRecord[]>(
    []
  );
  const [selectedMemberUid, setSelectedMemberUid] = useState<string | null>(null);
  const [remoteGroups, setRemoteGroups] = useState<GroupRecord[]>([]);
  const [remoteGroupMembers, setRemoteGroupMembers] = useState<GroupMemberRecord[]>([]);
  const [remoteGroupTasks, setRemoteGroupTasks] = useState<GroupTaskRecord[]>([]);
  const [remoteQuizzes, setRemoteQuizzes] = useState<QuizRecord[]>([]);
  const [remoteArticles, setRemoteArticles] = useState<ArticleRecord[]>([]);
  const [remoteFreelanceServices, setRemoteFreelanceServices] = useState<
    FreelanceServiceRecord[]
  >([]);
  const [remoteFreelanceRequests, setRemoteFreelanceRequests] = useState<
    FreelanceRequestRecord[]
  >([]);
  const [remoteFreelanceOrders, setRemoteFreelanceOrders] = useState<
    FreelanceOrderRecord[]
  >([]);
  const [remoteDigitalProducts, setRemoteDigitalProducts] = useState<
    DigitalProductRecord[]
  >([]);
  const [remoteDigitalOrders, setRemoteDigitalOrders] = useState<
    DigitalOrderRecord[]
  >([]);
  const [remoteDevGames, setRemoteDevGames] = useState<DevGameRecord[]>([]);
  const [remoteDevGameOrders, setRemoteDevGameOrders] = useState<
    DevGameOrderRecord[]
  >([]);
  const [externalQuizToOpen, setExternalQuizToOpen] = useState<QuizRecord | null>(null);
  const [externalArticleToOpen, setExternalArticleToOpen] = useState<ArticleRecord | null>(null);
  const [externalArticleOpenNonce, setExternalArticleOpenNonce] = useState(0);
  const [externalDigitalProduct, setExternalDigitalProduct] =
    useState<DigitalProductRecord | null>(null);
  const [externalDevGame, setExternalDevGame] = useState<DevGameRecord | null>(null);
  const [externalUStoreFocus, setExternalUStoreFocus] = useState<{
    kind: 'app' | 'product';
    id: string;
    nonce: number;
  } | null>(null);
  const [openMyStoreNonce, setOpenMyStoreNonce] = useState(0);
  const handledShareKeyRef = useRef<string | null>(null);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  const storeRef = useRef(store);
  const googleAuthBusyRef = useRef(false);
  const tasbihSyncTimerRef = useRef<number | null>(null);
  const reconciledChallengeIdsRef = useRef<Set<string>>(new Set());
  const reconciledFreelanceOrderIdsRef = useRef<Set<string>>(new Set());
  const reconciledDigitalOrderIdsRef = useRef<Set<string>>(new Set());
  const reconciledDevGameOrderIdsRef = useRef<Set<string>>(new Set());
  const reconciledReferralIdsRef = useRef<Set<string>>(new Set());
  const [remoteReferrals, setRemoteReferrals] = useState<ReferralRecord[]>([]);
  const lastAdminActivityRef = useRef<number>(Date.now());

  useEffect(() => {
    storeRef.current = store;
    saveStore(store);
  }, [store]);

  useEffect(() => {
    saveUnlockedWalletIds(unlockedWalletIds, adminSession?.id ?? null);
  }, [unlockedWalletIds, adminSession?.id]);

  useEffect(() => {
    if (!adminSession?.isAdmin || adminSecurity.autoLockMinutes <= 0) return;
    lastAdminActivityRef.current = Date.now();

    const bumpActivity = () => {
      lastAdminActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', bumpActivity, { passive: true });
    window.addEventListener('keydown', bumpActivity);
    window.addEventListener('scroll', bumpActivity, { passive: true });

    const timeoutMs = adminSecurity.autoLockMinutes * 60_000;
    const timer = window.setInterval(() => {
      if (Date.now() - lastAdminActivityRef.current < timeoutMs) return;
      const updatedCfg = recordAdminSecurityEvent(
        'session_locked',
        `Admin session auto-locked after ${adminSecurity.autoLockMinutes}m inactivity`
      );
      setAdminSecurity(updatedCfg);
      if (adminSession.preferences?.passcodeEnabled && adminSession.preferences?.passcodeHash) {
        setUnlockedWalletIds((prev) => ({ ...prev, [adminSession.id]: false }));
      } else {
        setAdminSession(null);
        setActiveTab('overview');
      }
      lastAdminActivityRef.current = Date.now();
    }, 15_000);

    return () => {
      window.removeEventListener('pointerdown', bumpActivity);
      window.removeEventListener('keydown', bumpActivity);
      window.removeEventListener('scroll', bumpActivity);
      window.clearInterval(timer);
    };
  }, [adminSession, adminSecurity.autoLockMinutes]);

  useEffect(() => {
    return () => {
      if (tasbihSyncTimerRef.current !== null) {
        window.clearTimeout(tasbihSyncTimerRef.current);
      }
    };
  }, []);

  const activeUser: UserAccount | null =
    adminSession ??
    (store.activeUserId && store.users[store.activeUserId]
      ? store.users[store.activeUserId]
      : null);

  const userPrefs: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    language: uiPrefs.language,
    theme: uiPrefs.theme,
    fontSize: uiPrefs.fontSize,
    notificationsEnabled: uiPrefs.notificationsEnabled,
    soundEnabled: uiPrefs.soundEnabled,
    buttonShape: uiPrefs.buttonShape,
    cardShape: uiPrefs.cardShape,
    accentColor: uiPrefs.accentColor,
    fontFamily: uiPrefs.fontFamily,
    bgStyle: uiPrefs.bgStyle,
    reduceMotion: uiPrefs.reduceMotion,
    ...activeUser?.preferences,
  };

  const currentLang: AppLanguage = userPrefs.language === 'en' ? 'en' : 'ar';
  const currentTheme: AppTheme = userPrefs.theme === 'light' ? 'light' : 'dark';
  const currentFontSize: AppFontSize =
    userPrefs.fontSize === 'small' || userPrefs.fontSize === 'large'
      ? userPrefs.fontSize
      : 'normal';
  const currentNotificationsEnabled =
    typeof userPrefs.notificationsEnabled === 'boolean'
      ? userPrefs.notificationsEnabled
      : true;
  const currentAppearance = normalizeAppAppearance(
    userPrefs as unknown as Record<string, unknown>
  );
  const isEn = currentLang === 'en';

  useEffect(() => {
    const root = document.documentElement;
    root.lang = currentLang;
    root.dir = currentLang === 'en' ? 'ltr' : 'rtl';
    root.dataset.fontSize = currentFontSize;
    root.classList.toggle('dark', currentTheme === 'dark');
    applyAppAppearanceToDocument(currentAppearance);
    saveUiPrefs({
      language: currentLang,
      theme: currentTheme,
      fontSize: currentFontSize,
      notificationsEnabled: currentNotificationsEnabled,
      soundEnabled: userPrefs.soundEnabled,
      buttonShape: currentAppearance.buttonShape,
      cardShape: currentAppearance.cardShape,
      accentColor: currentAppearance.accentColor,
      fontFamily: currentAppearance.fontFamily,
      bgStyle: currentAppearance.bgStyle,
      reduceMotion: currentAppearance.reduceMotion,
    });
  }, [
    currentLang,
    currentTheme,
    currentFontSize,
    currentNotificationsEnabled,
    userPrefs.soundEnabled,
    currentAppearance.buttonShape,
    currentAppearance.cardShape,
    currentAppearance.accentColor,
    currentAppearance.fontFamily,
    currentAppearance.bgStyle,
    currentAppearance.reduceMotion,
  ]);

  useEffect(() => {
    if (activeUser?.preferences) {
      const nextLang: AppLanguage =
        activeUser.preferences.language === 'en' ? 'en' : 'ar';
      const nextTheme: AppTheme =
        activeUser.preferences.theme === 'light' ? 'light' : 'dark';
      const nextFontSize: AppFontSize =
        activeUser.preferences.fontSize === 'small' ||
        activeUser.preferences.fontSize === 'large'
          ? activeUser.preferences.fontSize
          : 'normal';
      const nextNotifications =
        typeof activeUser.preferences.notificationsEnabled === 'boolean'
          ? activeUser.preferences.notificationsEnabled
          : true;
      const nextSound =
        typeof activeUser.preferences.soundEnabled === 'boolean'
          ? activeUser.preferences.soundEnabled
          : true;
      const nextAppearance = normalizeAppAppearance(
        activeUser.preferences as unknown as Record<string, unknown>
      );
      if (
        nextLang !== uiPrefs.language ||
        nextTheme !== uiPrefs.theme ||
        nextFontSize !== uiPrefs.fontSize ||
        nextNotifications !== uiPrefs.notificationsEnabled ||
        nextSound !== uiPrefs.soundEnabled ||
        nextAppearance.buttonShape !== uiPrefs.buttonShape ||
        nextAppearance.cardShape !== uiPrefs.cardShape ||
        nextAppearance.accentColor !== uiPrefs.accentColor ||
        nextAppearance.fontFamily !== uiPrefs.fontFamily ||
        nextAppearance.bgStyle !== uiPrefs.bgStyle ||
        nextAppearance.reduceMotion !== uiPrefs.reduceMotion
      ) {
        setUiPrefs({
          language: nextLang,
          theme: nextTheme,
          fontSize: nextFontSize,
          notificationsEnabled: nextNotifications,
          soundEnabled: nextSound,
          ...nextAppearance,
        });
      }
    }
  }, [
    activeUser?.id,
    activeUser?.preferences?.language,
    activeUser?.preferences?.theme,
    activeUser?.preferences?.fontSize,
    activeUser?.preferences?.notificationsEnabled,
    activeUser?.preferences?.soundEnabled,
    activeUser?.preferences?.buttonShape,
    activeUser?.preferences?.cardShape,
    activeUser?.preferences?.accentColor,
    activeUser?.preferences?.fontFamily,
    activeUser?.preferences?.bgStyle,
    activeUser?.preferences?.reduceMotion,
  ]);

  const pushToast = (
    message: string,
    tone: ToastNotice['tone'] = 'neutral',
    options?: { force?: boolean }
  ) => {
    // When general notifications are turned off, keep only critical errors and explicit confirmations
    if (!currentNotificationsEnabled && !options?.force && tone !== 'negative') {
      return;
    }
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  // Load per-user prayer reminder settings & runtime state
  useEffect(() => {
    if (!activeUser?.id) return;
    setPrayerReminderSettings(loadPrayerReminderSettings(activeUser.id));
    setPrayerReminderRuntime(loadPrayerReminderRuntimeState(activeUser.id));
  }, [activeUser?.id]);

  const prayerReminderContextRef = useRef({
    activeUser,
    currentLang,
    soundEnabled: userPrefs.soundEnabled,
    notificationsEnabled: currentNotificationsEnabled,
    settings: prayerReminderSettings,
    runtime: prayerReminderRuntime,
  });
  prayerReminderContextRef.current = {
    activeUser,
    currentLang,
    soundEnabled: userPrefs.soundEnabled,
    notificationsEnabled: currentNotificationsEnabled,
    settings: prayerReminderSettings,
    runtime: prayerReminderRuntime,
  };

  const handleUpdatePrayerReminderSettings = (next: PrayerReminderSettings) => {
    setPrayerReminderSettings(next);
    if (activeUser?.id) {
      savePrayerReminderSettings(activeUser.id, next);
    }
  };

  const handleToggleBrowserPrayerAlerts = async () => {
    if (prayerReminderSettings.browserEnabled) {
      handleUpdatePrayerReminderSettings({
        ...prayerReminderSettings,
        browserEnabled: false,
      });
      pushToast(
        isEn ? 'Device prayer alerts turned off.' : 'تم إيقاف إشعارات الصلاة على الجهاز.',
        'neutral',
        { force: true }
      );
      return;
    }

    const permission = await requestBrowserNotificationPermission();
    if (permission === 'granted') {
      handleUpdatePrayerReminderSettings({
        ...prayerReminderSettings,
        browserEnabled: true,
      });
      sendBrowserPrayerNotification(
        isEn ? 'Prayer Reminders Enabled' : 'تم تفعيل إشعارات الصلاة',
        isEn
          ? 'We will remind you whenever a prayer is still unlogged today.'
          : 'هنفكّرك دايماً لما يكون في صلاة لسه ما صلّيتهاش اليوم.'
      );
      pushToast(
        isEn
          ? 'Device prayer notifications enabled!'
          : 'تم تفعيل إشعارات الصلاة على الجهاز بنجاح!',
        'positive',
        { force: true }
      );
    } else if (permission === 'denied') {
      pushToast(
        isEn
          ? 'Browser blocked notifications. In-app reminders will still work.'
          : 'المتصفح حظر الإشعارات، لكن تنبيهات التطبيق الداخلية شغالة تمام.',
        'neutral',
        { force: true }
      );
    } else {
      pushToast(
        isEn
          ? 'Notifications are not available on this device. In-app reminders remain active.'
          : 'إشعارات الجهاز غير مدعومة هنا، والتنبيهات داخل التطبيق مستمرة.',
        'neutral',
        { force: true }
      );
    }
  };

  const handleSnoozePrayerReminder = (minutes: number) => {
    if (!activeUser?.id) return;
    const nextRuntime = {
      ...prayerReminderRuntime,
      snoozeUntil: Date.now() + minutes * 60 * 1000,
    };
    setPrayerReminderRuntime(nextRuntime);
    savePrayerReminderRuntimeState(activeUser.id, nextRuntime);
    pushToast(
      isEn
        ? `We’ll remind you about prayer in ${minutes} minutes.`
        : `هنفكّرك بالصلاة بعد ${minutes} دقيقة بإذن الله.`,
      'neutral',
      { force: true }
    );
  };

  const handleDismissPrayerReminderToday = () => {
    if (!activeUser?.id) return;
    const todayKey = getTodayDateKey();
    const nextRuntime = {
      ...prayerReminderRuntime,
      dismissedDateKey: todayKey,
    };
    setPrayerReminderRuntime(nextRuntime);
    savePrayerReminderRuntimeState(activeUser.id, nextRuntime);
  };

  const handleNextPrayerReminderMessage = () => {
    if (!activeUser?.id) return;
    const nextRuntime = {
      ...prayerReminderRuntime,
      rotationIndex: prayerReminderRuntime.rotationIndex + 1,
    };
    setPrayerReminderRuntime(nextRuntime);
    savePrayerReminderRuntimeState(activeUser.id, nextRuntime);
  };

  const handleTestPrayerReminder = () => {
    if (!activeUser) return;
    const reward = getPrayerRewardForBalance(activeUser.balance);
    const evaluation = evaluatePrayerStatus(activeUser.prayers, reward);
    if (evaluation.allCompleted) {
      playSoundEffect('reward', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? 'MashaAllah! All 5 prayers are already completed today.'
          : 'ما شاء الله! أتممت جميع الصلوات الخمس اليوم.',
        'positive',
        { force: true }
      );
      return;
    }
    const nextIdx = prayerReminderRuntime.rotationIndex + 1;
    const message = buildPrayerReminderMessage({
      evaluation,
      prayerReward: reward,
      tone: prayerReminderSettings.tone,
      lang: currentLang,
      rotationIndex: nextIdx,
    });
    const nextRuntime = {
      ...prayerReminderRuntime,
      rotationIndex: nextIdx,
      lastRemindedAt: Date.now(),
    };
    setPrayerReminderRuntime(nextRuntime);
    savePrayerReminderRuntimeState(activeUser.id, nextRuntime);
    playSoundEffect('notify', userPrefs.soundEnabled);
    pushToast(`${message.title} — ${message.body}`, 'neutral', { force: true });
    if (prayerReminderSettings.browserEnabled) {
      sendBrowserPrayerNotification(message.title, message.body);
    }
  };

  // Periodic missed-prayer reminder notification checker
  useEffect(() => {
    const checkAndRemind = () => {
      const ctx = prayerReminderContextRef.current;
      const user = ctx.activeUser;
      if (!user || !ctx.settings.enabled) return;

      // Refresh snooze visibility if snooze just expired
      setPrayerSnoozeTick((t) => (t + 1) % 10000);

      const nowMs = Date.now();
      const todayKey = getTodayDateKey();
      if (ctx.runtime.dismissedDateKey === todayKey) return;
      if (ctx.runtime.snoozeUntil > nowMs) return;

      const minGapMs = ctx.settings.intervalMinutes * 60 * 1000;
      if (ctx.runtime.lastRemindedAt > 0 && nowMs - ctx.runtime.lastRemindedAt < minGapMs) {
        return;
      }

      const reward = getPrayerRewardForBalance(user.balance);
      const evaluation = evaluatePrayerStatus(user.prayers, reward);
      // Only auto-notify when at least one prayer is overdue (its time has entered and still unlogged)
      if (evaluation.allCompleted || evaluation.overduePrayers.length === 0) return;

      const message = buildPrayerReminderMessage({
        evaluation,
        prayerReward: reward,
        tone: ctx.settings.tone,
        lang: ctx.currentLang,
        rotationIndex: ctx.runtime.rotationIndex,
      });

      const nextRuntime = {
        ...ctx.runtime,
        lastRemindedAt: nowMs,
        rotationIndex: ctx.runtime.rotationIndex + 1,
      };
      setPrayerReminderRuntime(nextRuntime);
      savePrayerReminderRuntimeState(user.id, nextRuntime);

      if (ctx.notificationsEnabled) {
        playSoundEffect('notify', ctx.soundEnabled);
        pushToast(`${message.title}`, 'neutral');
      }
      if (ctx.settings.browserEnabled) {
        sendBrowserPrayerNotification(message.title, message.body);
      }
    };

    const initialTimer = window.setTimeout(checkAndRemind, 4500);
    const intervalId = window.setInterval(checkAndRemind, 60_000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [activeUser?.id]);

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

    void syncMemberProfileToFirestore(fbUid, account).catch((err) => {
      console.error('Member profile sync warning:', err);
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
    const pendingRefUid = readPendingReferralUid();
    const loadedAccount = await loadOrCreateGoogleWallet(
      fbUser,
      existingLocal,
      pendingRefUid
    );
    if (pendingRefUid) {
      clearPendingReferralUid();
    }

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

    const loadedCosmetics = normalizeCosmetics(loadedAccount.cosmetics);
    const shouldStripAdminLook = !loadedAccount.isAdmin;
    const hadAdminBadge =
      loadedCosmetics.ownedItems.includes(VERIFIED_GOLD_BADGE_ID) ||
      loadedCosmetics.equippedBadges.includes(VERIFIED_GOLD_BADGE_ID);
    const hadAdminTitle =
      loadedCosmetics.ownedItems.includes(ADMIN_ELGAMED_TITLE_ID) ||
      loadedCosmetics.equippedTitleId === ADMIN_ELGAMED_TITLE_ID;
    const hadAdminAvatar = loadedAccount.avatar === ADMIN_ROYAL_AVATAR_PRESET;
    const cleanedCosmetics: UserCosmetics = shouldStripAdminLook
      ? {
          ...loadedCosmetics,
          ownedItems: loadedCosmetics.ownedItems.filter(
            (id) => id !== VERIFIED_GOLD_BADGE_ID && id !== ADMIN_ELGAMED_TITLE_ID
          ),
          equippedBadges: loadedCosmetics.equippedBadges.filter(
            (id) => id !== VERIFIED_GOLD_BADGE_ID
          ),
          equippedTitleId:
            loadedCosmetics.equippedTitleId === ADMIN_ELGAMED_TITLE_ID
              ? null
              : loadedCosmetics.equippedTitleId,
        }
      : loadedCosmetics;
    const cleanedAvatar =
      shouldStripAdminLook && hadAdminAvatar
        ? fbUser.photoURL || undefined
        : loadedAccount.avatar;
    const strippedAny = shouldStripAdminLook && (hadAdminBadge || hadAdminTitle || hadAdminAvatar);

    const hydratedUser: UserAccount = {
      ...loadedAccount,
      avatar: cleanedAvatar,
      cosmetics: cleanedCosmetics,
      balance: roundU(loadedAccount.balance + bonusBalance),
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

    if (incomingTxs.length > 0 || strippedAny) {
      syncGoogleUser(hydratedUser, incomingTxs);
    } else {
      void syncMemberProfileToFirestore(fbUser.uid, hydratedUser).catch((err) => {
        console.error('Member profile sync warning:', err);
      });
    }

    void fetchMemberProfilesFromFirestore().then((profiles) => {
      setRemoteMemberProfiles(profiles);
    });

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
    let safetyTimer: number | null = null;
    const clearSafety = () => {
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
    };
    const startRestoreLoader = () => {
      if (!storeRef.current.activeUserId) {
        setIsRestoringSession(true);
        clearSafety();
        safetyTimer = window.setTimeout(() => {
          setIsRestoringSession(false);
        }, 8000);
      }
    };
    const finishRestoreLoader = () => {
      clearSafety();
      setIsRestoringSession(false);
    };

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser || googleAuthBusyRef.current) return;
      const expectedId = `google-${fbUser.uid}`;
      const currentActive = storeRef.current.activeUserId;
      // Never auto-enter a Google account or verification screen when signed out on the login screen
      if (currentActive !== expectedId) return;

      startRestoreLoader();
      void hydrateGoogleAccount(fbUser)
        .catch((err) => {
          console.error('Failed to restore Google wallet session:', err);
        })
        .finally(finishRestoreLoader);
    });

    if (isNativeApp()) {
      void getPendingLaunchAuthUrl().then(async (launchUrl) => {
        if (!launchUrl) return;
        const { idToken } = extractAuthResultFromDeepLink(launchUrl);
        if (!idToken) return;
        googleAuthBusyRef.current = true;
        startRestoreLoader();
        try {
          const fbUser = await signInWithGoogleIdToken(idToken);
          setAdminSession(null);
          const account = await hydrateGoogleAccount(fbUser);
          setUnlockedWalletIds((prev) => {
            const next = { ...prev };
            delete next[account.id];
            return next;
          });
          setActiveTab('overview');
        } catch (err) {
          console.error('Failed to restore APK launch Google auth:', err);
        } finally {
          googleAuthBusyRef.current = false;
          finishRestoreLoader();
        }
      });
    }

    return () => {
      clearSafety();
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real-time public members directory subscription for ALL accounts (Google, regular, admin)
  useEffect(() => {
    if (!activeUser) {
      setRemoteMemberProfiles([]);
      return;
    }
    const unsubMembers = subscribeMemberProfilesFromFirestore(setRemoteMemberProfiles);
    return () => {
      unsubMembers();
    };
  }, [activeUser?.id]);

  // Real-time subscriptions for Google friends, challenges & groups
  useEffect(() => {
    if (activeUser?.authProvider !== 'google') {
      setRemoteFriendships([]);
      setRemoteFriendChallenges([]);
      setRemoteFriendMessages([]);
      setRemoteGroups([]);
      setRemoteGroupMembers([]);
      setRemoteGroupTasks([]);
      setRemoteQuizzes([]);
      setRemoteArticles([]);
      setRemoteFreelanceServices([]);
      setRemoteFreelanceRequests([]);
      setRemoteFreelanceOrders([]);
      return;
    }
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || activeUser.id !== `google-${fbUid}`) return;
    const isGoogleSiteOwner =
      (auth.currentUser?.email || activeUser.email || '').toLowerCase() ===
      OFFICIAL_CONTACT_EMAIL.toLowerCase();

    const unsubFriendships = subscribeFriendshipsForUser(fbUid, setRemoteFriendships);
    const unsubChallenges = subscribeFriendChallengesForUser(
      fbUid,
      setRemoteFriendChallenges
    );
    const unsubGroups = subscribeGroupsForUser(fbUid, setRemoteGroups);
    const unsubQuizzes = subscribeQuizzesForUser(
      fbUid,
      isGoogleSiteOwner,
      setRemoteQuizzes
    );
    const unsubArticles = subscribeArticlesForUser(
      fbUid,
      isGoogleSiteOwner,
      setRemoteArticles
    );
    const unsubFreelanceServices = subscribeFreelanceServices(setRemoteFreelanceServices);
    const unsubFreelanceRequests = subscribeFreelanceRequests(setRemoteFreelanceRequests);
    const unsubFreelanceOrders = subscribeFreelanceOrdersForUser(
      fbUid,
      isGoogleSiteOwner,
      setRemoteFreelanceOrders
    );
    const unsubDigitalProducts = subscribeDigitalProducts(setRemoteDigitalProducts);
    const unsubDigitalOrders = subscribeDigitalOrdersForUser(
      fbUid,
      setRemoteDigitalOrders
    );
    const unsubDevGames = subscribeDevGames(setRemoteDevGames);
    const unsubDevGameOrders = subscribeDevGameOrdersForUser(
      fbUid,
      setRemoteDevGameOrders
    );
    const unsubReferrals = subscribeReferralsForUser(fbUid, setRemoteReferrals);

    return () => {
      unsubFriendships();
      unsubChallenges();
      unsubGroups();
      unsubQuizzes();
      unsubArticles();
      unsubFreelanceServices();
      unsubFreelanceRequests();
      unsubFreelanceOrders();
      unsubDigitalProducts();
      unsubDigitalOrders();
      unsubDevGames();
      unsubDevGameOrders();
      unsubReferrals();
    };
  }, [activeUser?.id, activeUser?.authProvider, activeUser?.email]);

  // Subscribe to members and tasks of the active remote group
  useEffect(() => {
    if (
      activeUser?.authProvider !== 'google' ||
      !activeGroupId ||
      !remoteGroups.some((g) => g.id === activeGroupId)
    ) {
      setRemoteGroupMembers([]);
      setRemoteGroupTasks([]);
      return;
    }
    const unsubMembers = subscribeGroupMembers(activeGroupId, setRemoteGroupMembers);
    const unsubTasks = subscribeGroupTasks(activeGroupId, setRemoteGroupTasks);
    return () => {
      unsubMembers();
      unsubTasks();
    };
  }, [activeUser?.id, activeUser?.authProvider, activeGroupId, remoteGroups]);

  // Refresh public member directory when opening Friends, Groups, or Quizzes tab
  useEffect(() => {
    if (
      (activeTab !== 'friends' && activeTab !== 'groups' && activeTab !== 'quizzes') ||
      !activeUser
    ) {
      return;
    }
    void fetchMemberProfilesFromFirestore().then((profiles) => {
      setRemoteMemberProfiles(profiles);
    });
  }, [activeTab, activeUser?.id]);

  // Auto-open shared quiz when user arrives with ?quiz=<id> link (no code required)
  useEffect(() => {
    if (!activeUser) return;
    const incoming = readPendingShareParam();
    const incomingQuizId =
      incoming?.kind === 'quiz' ? incoming.id : getIncomingQuizParamFromUrl();
    if (!incomingQuizId) return;
    const shareKey = `quiz:${incomingQuizId}`;
    if (handledShareKeyRef.current === shareKey) return;

    const localMatch =
      (storeRef.current.quizzes ?? []).find((q) => q.id === incomingQuizId) ??
      remoteQuizzes.find((q) => q.id === incomingQuizId) ??
      null;

    if (localMatch) {
      handledShareKeyRef.current = shareKey;
      clearIncomingQuizParamFromUrl();
      clearIncomingShareParam();
      setExternalQuizToOpen(localMatch);
      setActiveTab('quizzes');
      return;
    }

    if (activeUser.authProvider === 'google') {
      if (!auth.currentUser?.uid) return;
      let cancelled = false;
      handledShareKeyRef.current = shareKey;
      void fetchQuizByIdFirestore(incomingQuizId).then((fetched) => {
        if (cancelled) return;
        clearIncomingQuizParamFromUrl();
        clearIncomingShareParam();
        if (fetched) {
          setExternalQuizToOpen(fetched);
          setActiveTab('quizzes');
        } else {
          pushToast(
            isEn
              ? 'Shared quiz not found or sharing is disabled.'
              : 'لم يُعثر على الكويز المشارَك أو أن مشاركته غير مفعّلة.',
            'negative',
            { force: true }
          );
        }
      });
      return () => {
        cancelled = true;
      };
    }

    handledShareKeyRef.current = shareKey;
    clearIncomingQuizParamFromUrl();
    clearIncomingShareParam();
    pushToast(
      isEn
        ? 'Sign in with Google to open this shared quiz.'
        : 'سجّل الدخول بحساب Google لفتح هذا الكويز المشارَك.',
      'negative',
      { force: true }
    );
  }, [activeUser?.id, activeUser?.authProvider, remoteQuizzes.length]);

  // Preserve incoming shareable link (?app= / ?product= / ?article= / ?quiz=) and referral (?ref=) across sign-in flows
  useEffect(() => {
    const param = getIncomingShareParam();
    if (param) {
      savePendingShareParam(param);
    }
    const refUid = getIncomingReferralUidFromUrl();
    if (refUid) {
      savePendingReferralUid(refUid);
    }
  }, []);

  // Auto-open shared article or ustore item once user is signed in
  useEffect(() => {
    if (!activeUser) return;
    const incoming = readPendingShareParam();
    if (!incoming || incoming.kind === 'quiz') return;
    const shareKey = `${incoming.kind}:${incoming.id}`;
    if (handledShareKeyRef.current === shareKey) return;

    const openArticle = (article: ArticleRecord) => {
      handledShareKeyRef.current = shareKey;
      clearIncomingShareParam();
      setExternalArticleToOpen(article);
      setExternalArticleOpenNonce((n) => n + 1);
      setActiveTab('articles');
    };

    const openApp = (game: DevGameRecord) => {
      handledShareKeyRef.current = shareKey;
      clearIncomingShareParam();
      setExternalDevGame(game);
      setExternalUStoreFocus({ kind: 'app', id: game.id, nonce: Date.now() });
      setActiveTab('ustore');
    };

    const openProduct = (product: DigitalProductRecord) => {
      handledShareKeyRef.current = shareKey;
      clearIncomingShareParam();
      setExternalDigitalProduct(product);
      setExternalUStoreFocus({ kind: 'product', id: product.id, nonce: Date.now() });
      setActiveTab('ustore');
    };

    if (incoming.kind === 'article') {
      const localMatch =
        (storeRef.current.articles ?? []).find(
          (a) =>
            a.id === incoming.id &&
            (a.visibility === 'public' ||
              a.authorUid === currentMemberUid ||
              isAdmin ||
              isCurrentGoogleSiteOwner)
        ) ??
        remoteArticles.find((a) => a.id === incoming.id) ??
        null;
      if (localMatch) {
        openArticle(localMatch);
        return;
      }
      if (activeUser.authProvider === 'google') {
        if (!auth.currentUser?.uid) return;
        let cancelled = false;
        handledShareKeyRef.current = shareKey;
        void fetchArticleByIdFirestore(incoming.id).then((fetched) => {
          if (cancelled) return;
          clearIncomingShareParam();
          if (fetched) {
            setExternalArticleToOpen(fetched);
            setExternalArticleOpenNonce((n) => n + 1);
            setActiveTab('articles');
          } else {
            pushToast(
              isEn
                ? 'Shared article not found or is private.'
                : 'لم يُعثر على المقال المشارَك أو أنه خاص.',
              'negative',
              { force: true }
            );
          }
        });
        return () => {
          cancelled = true;
        };
      }
      handledShareKeyRef.current = shareKey;
      clearIncomingShareParam();
      pushToast(
        isEn
          ? 'Sign in with Google to open this shared article.'
          : 'سجّل الدخول بحساب Google لعرض هذا المقال المشارَك.',
        'negative',
        { force: true }
      );
      return;
    }

    if (incoming.kind === 'app') {
      const localMatch =
        (storeRef.current.devGames ?? []).find((g) => g.id === incoming.id) ??
        remoteDevGames.find((g) => g.id === incoming.id) ??
        null;
      if (localMatch) {
        openApp(localMatch);
        return;
      }
      if (activeUser.authProvider === 'google') {
        if (!auth.currentUser?.uid) return;
        let cancelled = false;
        handledShareKeyRef.current = shareKey;
        void fetchDevGameByIdFirestore(incoming.id).then((fetched) => {
          if (cancelled) return;
          clearIncomingShareParam();
          if (fetched) {
            setExternalDevGame(fetched);
            setExternalUStoreFocus({ kind: 'app', id: fetched.id, nonce: Date.now() });
            setActiveTab('ustore');
          } else {
            pushToast(
              isEn
                ? 'Shared app or game was not found.'
                : 'لم يُعثر على التطبيق أو اللعبة المشارَكة.',
              'negative',
              { force: true }
            );
          }
        });
        return () => {
          cancelled = true;
        };
      }
      handledShareKeyRef.current = shareKey;
      clearIncomingShareParam();
      pushToast(
        isEn
          ? 'Sign in with Google to view and buy this shared item.'
          : 'سجّل الدخول بحساب Google لعرض وشراء هذا العنصر المشارَك.',
        'negative',
        { force: true }
      );
      return;
    }

    // incoming.kind === 'product'
    const localProd =
      (storeRef.current.digitalProducts ?? []).find((p) => p.id === incoming.id) ??
      remoteDigitalProducts.find((p) => p.id === incoming.id) ??
      null;
    if (localProd) {
      openProduct(localProd);
      return;
    }
    if (activeUser.authProvider === 'google') {
      if (!auth.currentUser?.uid) return;
      let cancelled = false;
      handledShareKeyRef.current = shareKey;
      void fetchDigitalProductByIdFirestore(incoming.id).then((fetched) => {
        if (cancelled) return;
        clearIncomingShareParam();
        if (fetched) {
          setExternalDigitalProduct(fetched);
          setExternalUStoreFocus({ kind: 'product', id: fetched.id, nonce: Date.now() });
          setActiveTab('ustore');
        } else {
          pushToast(
            isEn
              ? 'Shared product was not found.'
              : 'لم يُعثر على المنتج المشارَك.',
            'negative',
            { force: true }
          );
        }
      });
      return () => {
        cancelled = true;
      };
    }
    handledShareKeyRef.current = shareKey;
    clearIncomingShareParam();
    pushToast(
      isEn
        ? 'Sign in with Google to view and buy this shared product.'
        : 'سجّل الدخول بحساب Google لعرض وشراء هذا المنتج المشارَك.',
      'negative',
      { force: true }
    );
  }, [
    activeUser?.id,
    activeUser?.authProvider,
    remoteArticles.length,
    remoteDevGames.length,
    remoteDigitalProducts.length,
  ]);

  // Subscribe to direct chat messages when inspecting an accepted Google friend
  useEffect(() => {
    if (
      activeUser?.authProvider !== 'google' ||
      !selectedMemberUid ||
      !isFirebaseMemberUid(selectedMemberUid)
    ) {
      setRemoteFriendMessages([]);
      return;
    }
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || activeUser.id !== `google-${fbUid}`) return;

    const canonicalId = buildCanonicalFriendshipId(fbUid, selectedMemberUid);
    const accepted = remoteFriendships.find(
      (f) => f.id === canonicalId && f.status === 'accepted'
    );
    if (!accepted) {
      setRemoteFriendMessages([]);
      return;
    }

    const unsubMessages = subscribeFriendMessages(accepted.id, setRemoteFriendMessages);
    return () => unsubMessages();
  }, [activeUser?.id, activeUser?.authProvider, selectedMemberUid, remoteFriendships]);

  // Auto-reconcile refunds for declined remote friend challenges owned by current Google user
  useEffect(() => {
    if (activeUser?.authProvider !== 'google') return;
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || activeUser.id !== `google-${fbUid}`) return;

    const pendingRefunds = remoteFriendChallenges.filter(
      (c) =>
        c.fromUid === fbUid &&
        c.status === 'declined' &&
        !c.senderRefunded &&
        !reconciledChallengeIdsRef.current.has(c.id)
    );
    if (pendingRefunds.length === 0) return;

    let totalRefund = 0;
    const refundTxs: TransactionRecord[] = [];
    for (const c of pendingRefunds) {
      reconciledChallengeIdsRef.current.add(c.id);
      const amt = roundU(c.reward);
      totalRefund = roundU(totalRefund + amt);
      refundTxs.push(
        makeTransaction({
          title: isEn
            ? `Refund: @${c.toUsername} declined "${c.title}"`
            : `استرداد: رفض @${c.toUsername} "${c.title}"`,
          type: 'conditional_in',
          amount: amt,
          counterparty: c.toUsername,
        })
      );
      void claimFriendChallengeRefundFirestore(c.id).catch(console.error);
    }

    if (totalRefund > 0) {
      const nextUser: UserAccount = {
        ...activeUser,
        balance: roundU(activeUser.balance + totalRefund),
        transactions: [...refundTxs, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, refundTxs);
      pushToast(
        isEn
          ? `Refunded +${formatU(totalRefund)} U from declined friend challenge(s)`
          : `تم استرداد +${formatU(totalRefund)} U من طلب/تحدي مرفوض`,
        'neutral'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteFriendChallenges, activeUser?.id]);

  // Auto-reconcile +100 U referral bonuses for every new visitor who signed up via current user's link
  useEffect(() => {
    if (activeUser?.authProvider !== 'google') return;
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || activeUser.id !== `google-${fbUid}`) return;

    const existingTxIds = new Set(activeUser.transactions.map((t) => t.id));
    const pendingReferrals = remoteReferrals.filter(
      (r) =>
        r.referrerUid === fbUid &&
        !r.referrerPaid &&
        !reconciledReferralIdsRef.current.has(r.id)
    );
    if (pendingReferrals.length === 0) return;

    let totalBonus = 0;
    const bonusTxs: TransactionRecord[] = [];
    for (const r of pendingReferrals) {
      reconciledReferralIdsRef.current.add(r.id);
      const txId = `ref-bonus-${r.referredUid}`.slice(0, 128);
      if (!existingTxIds.has(txId)) {
        const amt = roundU(r.rewardAmount || APP_SHARE_REWARD);
        totalBonus = roundU(totalBonus + amt);
        bonusTxs.push({
          id: txId,
          title: isEn
            ? `Referral bonus: @${r.referredUsername} joined`
            : `مكافأة دعوة: سجّل @${r.referredUsername} حساباً جديداً`,
          type: 'task',
          amount: amt,
          counterparty: r.referredUsername,
          timestamp: new Date().toISOString(),
        });
      }
      void markReferralPaidFirestore(r.referredUid).catch(console.error);
    }

    if (totalBonus > 0 && bonusTxs.length > 0) {
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + totalBonus),
        transactions: [...bonusTxs, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, bonusTxs);
      playSoundEffect('reward', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? `New signup via your link! +${formatU(totalBonus)} U earned.`
          : `زائر جديد سجّل عبر رابطك! ربحت +${formatU(totalBonus)} بوينتس.`,
        'positive',
        { force: true }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteReferrals, activeUser?.id]);

  // Auto-reconcile escrow refunds & completed payouts for remote Freelance orders
  useEffect(() => {
    if (activeUser?.authProvider !== 'google') return;
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || activeUser.id !== `google-${fbUid}`) return;

    const pendingRefunds = remoteFreelanceOrders.filter(
      (o) =>
        o.clientUid === fbUid &&
        (o.status === 'cancelled' ||
          (o.status === 'completed' && o.paymentMethod === 'real_money')) &&
        !o.clientRefunded &&
        !reconciledFreelanceOrderIdsRef.current.has(`refund_${o.id}`)
    );
    const pendingPayouts = remoteFreelanceOrders.filter(
      (o) =>
        o.freelancerUid === fbUid &&
        o.status === 'completed' &&
        (!o.paymentMethod || o.paymentMethod === 'uollar') &&
        !o.freelancerPaid &&
        !reconciledFreelanceOrderIdsRef.current.has(`payout_${o.id}`)
    );
    if (pendingRefunds.length === 0 && pendingPayouts.length === 0) return;

    let uollarDelta = 0;
    const txs: TransactionRecord[] = [];

    for (const o of pendingRefunds) {
      reconciledFreelanceOrderIdsRef.current.add(`refund_${o.id}`);
      const amt = roundU(o.priceUollar);
      uollarDelta = roundU(uollarDelta + amt);
      const isRealMoneyRefund =
        o.status === 'completed' && o.paymentMethod === 'real_money';
      txs.push(
        makeTransaction({
          title: isRealMoneyRefund
            ? isEn
              ? `Freelance escrow refund (paid via real money): ${o.title} (+${formatU(amt)} uollar)`
              : `استرداد ضمان فري لانس (تم الدفع بفلوس حقيقية): ${o.title} (+${formatU(amt)} uollar)`
            : isEn
            ? `Freelance refund: ${o.title} (+${formatU(amt)} uollar)`
            : `استرداد فري لانس: ${o.title} (+${formatU(amt)} uollar)`,
          type: 'transfer_in',
          amount: amt,
          note: 'uollar',
          counterparty: o.freelancerUsername,
        })
      );
      void updateFreelanceOrderFirestore(o.id, { clientRefunded: true }).catch(
        console.error
      );
    }

    for (const o of pendingPayouts) {
      reconciledFreelanceOrderIdsRef.current.add(`payout_${o.id}`);
      const amt = roundU(o.priceUollar);
      uollarDelta = roundU(uollarDelta + amt);
      txs.push(
        makeTransaction({
          title: isEn
            ? `Freelance payout: ${o.title} (+${formatU(amt)} uollar)`
            : `أرباح فري لانس: ${o.title} (+${formatU(amt)} uollar)`,
          type: 'transfer_in',
          amount: amt,
          note: 'uollar',
          counterparty: o.clientUsername,
        })
      );
      void updateFreelanceOrderFirestore(o.id, { freelancerPaid: true }).catch(
        console.error
      );
      if (o.serviceId) {
        void incrementFreelanceServiceCompletedFirestore(o.serviceId);
      }
    }

    if (uollarDelta > 0) {
      const nextUser: UserAccount = {
        ...activeUser,
        uollarBalance: roundU((activeUser.uollarBalance ?? 0) + uollarDelta),
        transactions: [...txs, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, txs);
      playSoundEffect('reward', activeUser.preferences?.soundEnabled ?? true);
      pushToast(
        isEn
          ? `Credited +${formatU(uollarDelta)} uollar from Freelance orders!`
          : `تم إضافة +${formatU(uollarDelta)} uollar من طلبات فري لانس!`,
        'positive'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteFreelanceOrders, activeUser?.id]);

  // Auto-reconcile seller payouts for Digital Products orders
  useEffect(() => {
    if (activeUser?.authProvider !== 'google') return;
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || activeUser.id !== `google-${fbUid}`) return;

    const pendingSales = remoteDigitalOrders.filter(
      (o) =>
        o.sellerUid === fbUid &&
        !o.sellerPaid &&
        !reconciledDigitalOrderIdsRef.current.has(o.id)
    );
    if (pendingSales.length === 0) return;

    let uollarDelta = 0;
    const txs: TransactionRecord[] = [];
    for (const o of pendingSales) {
      reconciledDigitalOrderIdsRef.current.add(o.id);
      const amt = roundU(o.priceUollar);
      uollarDelta = roundU(uollarDelta + amt);
      txs.push(
        makeTransaction({
          title: isEn
            ? `Digital product sale: ${o.title} (+${formatU(amt)} uollar)`
            : `بيع منتج رقمي: ${o.title} (+${formatU(amt)} uollar)`,
          type: 'transfer_in',
          amount: amt,
          note: 'uollar',
          counterparty: o.buyerUsername,
        })
      );
      void markDigitalOrderSellerPaidFirestore(o.id).catch(console.error);
    }

    if (uollarDelta > 0) {
      const nextUser: UserAccount = {
        ...activeUser,
        uollarBalance: roundU((activeUser.uollarBalance ?? 0) + uollarDelta),
        transactions: [...txs, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, txs);
      playSoundEffect('reward', activeUser.preferences?.soundEnabled ?? true);
      pushToast(
        isEn
          ? `Earned +${formatU(uollarDelta)} uollar from digital product sales!`
          : `مبروك! تم إضافة +${formatU(uollarDelta)} uollar من مبيعات منتجاتك الرقمية!`,
        'positive'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteDigitalOrders, activeUser?.id]);

  // Auto-reconcile seller payouts for Dev Games Marketplace orders
  useEffect(() => {
    if (activeUser?.authProvider !== 'google') return;
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || activeUser.id !== `google-${fbUid}`) return;

    const pendingSales = remoteDevGameOrders.filter(
      (o) =>
        o.sellerUid === fbUid &&
        !o.sellerPaid &&
        !reconciledDevGameOrderIdsRef.current.has(o.id)
    );
    if (pendingSales.length === 0) return;

    let uollarDelta = 0;
    const txs: TransactionRecord[] = [];
    for (const o of pendingSales) {
      reconciledDevGameOrderIdsRef.current.add(o.id);
      const amt = roundU(o.priceUollar);
      uollarDelta = roundU(uollarDelta + amt);
      txs.push(
        makeTransaction({
          title: isEn
            ? `Game sale: ${o.title} (+${formatU(amt)} uollar)`
            : `بيع لعبة: ${o.title} (+${formatU(amt)} uollar)`,
          type: 'transfer_in',
          amount: amt,
          note: 'uollar',
          counterparty: o.buyerUsername,
        })
      );
      void markDevGameOrderSellerPaidFirestore(o.id).catch(console.error);
    }

    if (uollarDelta > 0) {
      const nextUser: UserAccount = {
        ...activeUser,
        uollarBalance: roundU((activeUser.uollarBalance ?? 0) + uollarDelta),
        transactions: [...txs, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, txs);
      playSoundEffect('reward', activeUser.preferences?.soundEnabled ?? true);
      pushToast(
        isEn
          ? `Earned +${formatU(uollarDelta)} uollar from your game sales!`
          : `مبروك! تم إضافة +${formatU(uollarDelta)} uollar من مبيعات ألعابك!`,
        'positive'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteDevGameOrders, activeUser?.id]);

  const updateActiveUser = (updater: (user: UserAccount) => UserAccount) => {
    if (adminSession) {
      setAdminSession((prev) => {
        if (!prev) return prev;
        const updated = updater(prev);
        return {
          ...updated,
          isAdmin: true,
          balance: prev.balance,
        };
      });
      return;
    }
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
    if (isAdminUsername(username)) {
      const loginResult = attemptAdminLogin(username, password);
      setAdminSecurity(loginResult.config);
      if (!loginResult.ok) {
        playSoundEffect('penalty', userPrefs.soundEnabled);
        if (loginResult.reason === 'locked') {
          const secs = loginResult.remainingSeconds ?? 60;
          const mins = Math.ceil(secs / 60);
          return isEn
            ? `Admin login temporarily locked after repeated failures. Try again in ${
                secs >= 60 ? `${mins}m` : `${secs}s`
              }.`
            : `تم قفل دخول الأدمن مؤقتاً لكثرة المحاولات الخاطئة. حاول بعد ${
                secs >= 60 ? `${mins} دقيقة` : `${secs} ثانية`
              }.`;
        }
        return isEn
          ? `Incorrect admin password (${loginResult.attemptsRemaining ?? 0} attempt(s) left before lock).`
          : `كلمة مرور الأدمن غير صحيحة (متبقي ${loginResult.attemptsRemaining ?? 0} محاولة قبل الحظر المؤقت).`;
      }
      const adminAccount = buildInMemoryAdminAccount(
        {
          ...DEFAULT_PREFERENCES,
          language: uiPrefs.language,
          theme: uiPrefs.theme,
          fontSize: uiPrefs.fontSize,
          notificationsEnabled: uiPrefs.notificationsEnabled,
          soundEnabled: uiPrefs.soundEnabled,
        },
        loginResult.config
      );
      lastAdminActivityRef.current = Date.now();
      setAdminSession(adminAccount);
      setStore((prev) => ({ ...prev, activeUserId: null }));
      setActiveTab('admin');
      playSoundEffect('notify', uiPrefs.language ? userPrefs.soundEnabled : true);
      pushToast(
        isEn
          ? 'Signed in as AdminUnknown (Infinite U)'
          : 'تم الدخول إلى حساب الأدمن AdminUnknown (رصيد لا نهائي)',
        'positive'
      );
      return null;
    }

    return isEn
      ? 'Sign-in and account creation are available exclusively with Google.'
      : 'تسجيل الدخول وإنشاء الحساب متاح عبر جوجل فقط.';
  };

  const handleGoogleSignIn = async (): Promise<string | null> => {
    googleAuthBusyRef.current = true;
    try {
      const fbUser = await signInWithGoogleNativeOrWeb(currentLang);
      setAdminSession(null);
      const account = await hydrateGoogleAccount(fbUser);
      setUnlockedWalletIds((prev) => {
        const next = { ...prev };
        delete next[account.id];
        return next;
      });
      setActiveTab('overview');
      playSoundEffect('notify', account.preferences?.soundEnabled ?? userPrefs.soundEnabled);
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
    // Always require verification (never launch Google popup automatically or skip password check)
    setUnlockedWalletIds((prev) => {
      const next = { ...prev };
      delete next[userId];
      return next;
    });
    setAdminSession(null);
    setStore((prev) => ({ ...prev, activeUserId: userId }));
    setActiveTab('overview');
    playSoundEffect('tap', target.preferences?.soundEnabled ?? userPrefs.soundEnabled);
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
    setAdminSession(null);
    setUnlockedWalletIds({});
    setStore((prev) => ({ ...prev, activeUserId: null }));
    setActiveTab('overview');
    setPendingOath(null);
    setIsTransferOpen(false);
  };

  // Prayers + Oath Flow
  const handleRequestCompletePrayer = (prayerKey: PrayerKey, label: string) => {
    const reward = activeUser ? getPrayerRewardForBalance(activeUser.balance) : 55;
    playSoundEffect('tap', userPrefs.soundEnabled);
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
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(isEn ? 'Task added successfully' : 'تمت إضافة المهمة بنجاح', 'positive');
  };

  const completePersonalTask = (
    taskId: string,
    reward: number,
    method: 'questions' | 'photo' | 'confirm'
  ): { completed: boolean; hitMilestone: boolean; reward: number } => {
    if (!activeUser) return { completed: false, hitMilestone: false, reward: 0 };
    const targetTask = activeUser.tasks.find((t) => t.id === taskId);
    if (!targetTask || targetTask.completed) {
      return { completed: false, hitMilestone: false, reward: 0 };
    }

    const cleanReward = roundU(reward);
    const prevCompletedTotal =
      activeUser.completedTasksTotal ??
      activeUser.tasks.filter((t) => t.completed).length;
    const nextCompletedTotal = prevCompletedTotal + 1;
    const hitMilestone = nextCompletedTotal % TASKS_MILESTONE_STEP === 0;
    const milestoneBonus = hitMilestone ? TASKS_MILESTONE_REWARD : 0;

    const newTx = makeTransaction({
      title:
        method === 'photo'
          ? isEn
            ? `Task verified by camera: ${targetTask.message.slice(0, 38)}`
            : `إتمام مهمة (تحقق بالكاميرا): ${targetTask.message.slice(0, 36)}`
          : method === 'questions'
          ? isEn
            ? `Task verified by answers: ${targetTask.message.slice(0, 36)}`
            : `إتمام مهمة (أسئلة تحقق): ${targetTask.message.slice(0, 36)}`
          : isEn
          ? `Task completed: ${targetTask.message.slice(0, 42)}`
          : `إتمام مهمة: ${targetTask.message.slice(0, 42)}`,
      type: 'task',
      amount: cleanReward,
    });

    const milestoneTx = hitMilestone
      ? makeTransaction({
          title: isEn
            ? `10-task milestone bonus (${nextCompletedTotal} tasks)`
            : `مكافأة إتمام ${TASKS_MILESTONE_STEP} مهمات (الإجمالي ${nextCompletedTotal})`,
          type: 'task',
          amount: TASKS_MILESTONE_REWARD,
        })
      : null;

    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.isAdmin
        ? activeUser.balance
        : roundU(activeUser.balance + cleanReward + milestoneBonus),
      completedTasksTotal: nextCompletedTotal,
      tasks: activeUser.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: true, reward: cleanReward } : t
      ),
      transactions: milestoneTx
        ? [milestoneTx, newTx, ...activeUser.transactions]
        : [newTx, ...activeUser.transactions],
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, milestoneTx ? [newTx, milestoneTx] : [newTx]);

    return { completed: true, hitMilestone, reward: cleanReward };
  };

  const handleRequestVerifyTaskWithPhoto = (task: TaskItem) => {
    playSoundEffect('tap', userPrefs.soundEnabled);
    setPhotoVerifyTask(task);
  };

  const handleRequestCompleteTask = (task: TaskItem) => {
    playSoundEffect('tap', userPrefs.soundEnabled);
    setPhotoVerifyTask(task);
  };

  const handleTaskVerified = (task: TaskItem, method: TaskVerifyMethod) => {
    const reward = activeUser ? getTaskRewardForBalance(activeUser.balance) : 25;
    const outcome = completePersonalTask(task.id, reward, method);
    if (!outcome.completed) return;

    playSoundEffect('reward', userPrefs.soundEnabled);
    const viaLabelAr = method === 'photo' ? 'بالكاميرا' : 'بإجاباتك';
    const viaLabelEn = method === 'photo' ? 'Photo' : 'Answers';
    if (outcome.hitMilestone) {
      pushToast(
        isEn
          ? `${viaLabelEn} verified! +${formatU(outcome.reward)} U + ${TASKS_MILESTONE_REWARD} U (10-task milestone!)`
          : `تم التحقق ${viaLabelAr}! +${formatU(outcome.reward)} U و+${TASKS_MILESTONE_REWARD} U مكافأة إتمام 10 مهمات!`,
        'positive'
      );
    } else {
      pushToast(
        isEn
          ? `${viaLabelEn} verified! Task completed (+${formatU(outcome.reward)} U)`
          : `تم التحقق ${viaLabelAr} وإتمام المهمة (+${formatU(outcome.reward)} U)`,
        'positive'
      );
    }
  };

  const handleDishonestVerificationPenalty = (
    task: TaskItem,
    method: TaskVerifyMethod
  ): number => {
    if (!activeUser) return 0;

    const nextBalance = activeUser.isAdmin
      ? activeUser.balance
      : roundU(Math.max(0, activeUser.balance - OATH_PENALTY));
    const appliedDeduction = activeUser.isAdmin
      ? 0
      : roundU(activeUser.balance - nextBalance);

    const taskLabel = (task.title || task.message || '').trim().slice(0, 32);
    const txTitle =
      method === 'photo'
        ? isEn
          ? `Fake camera proof penalty${taskLabel ? ` (${taskLabel})` : ''}`
          : `خصم كذب في إثبات الكاميرا${taskLabel ? ` (${taskLabel})` : ''}`
        : isEn
        ? `Dishonest explanation penalty${taskLabel ? ` (${taskLabel})` : ''}`
        : `خصم شرح غير صادق${taskLabel ? ` (${taskLabel})` : ''}`;

    const newTx = makeTransaction({
      title: txTitle,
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
      activeUser.isAdmin
        ? method === 'photo'
          ? isEn
            ? 'Fake photo flagged (Admin ∞ balance unaffected)'
            : 'تم رصد صورة غير صادقة (رصيد الأدمن ∞ لا ينقص)'
          : isEn
          ? 'Dishonest explanation flagged (Admin ∞ balance unaffected)'
          : 'تم رصد شرح غير صادق (رصيد الأدمن ∞ لا ينقص)'
        : appliedDeduction < OATH_PENALTY
        ? method === 'photo'
          ? isEn
            ? `Fake photo detected: applied -${OATH_PENALTY} U penalty (balance floored at 0 U)`
            : `تم رصد صورة مزيفة: خصم -${OATH_PENALTY} U وتثبيت الرصيد عند 0 U`
          : isEn
          ? `Dishonest explanation detected: applied -${OATH_PENALTY} U penalty (balance floored at 0 U)`
          : `تم رصد شرح كاذب: خصم -${OATH_PENALTY} U وتثبيت الرصيد عند 0 U`
        : method === 'photo'
        ? isEn
          ? `Deducted -${OATH_PENALTY} U for fake camera proof`
          : `تم خصم -${OATH_PENALTY} U بسبب صورة غير صادقة`
        : isEn
        ? `Deducted -${OATH_PENALTY} U for dishonest explanation`
        : `تم خصم -${OATH_PENALTY} U بسبب شرح غير صادق`,
      'negative'
    );

    return appliedDeduction;
  };

  const handleDeleteTask = (taskId: string) => {
    updateActiveUser((user) => ({
      ...user,
      tasks: user.tasks.filter((t) => t.id !== taskId),
    }));
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(isEn ? 'Task deleted' : 'تم حذف المهمة', 'neutral');
  };

  // Admin Control Center Handlers
  const handleAdminSendCoins = (params: {
    recipientUsername: string;
    amount: number;
    note: string;
    highlighted: boolean;
    actionPin?: string;
  }): string | null => {
    if (!adminSession?.isAdmin) {
      return isEn ? 'Admin privileges required.' : 'يتطلب صلاحية الأدمن.';
    }
    if (adminSecurity.requireActionPinForGrants) {
      if (!params.actionPin || !verifyAdminActionPin(params.actionPin, adminSecurity)) {
        playSoundEffect('penalty', userPrefs.soundEnabled);
        return isEn
          ? 'Invalid Admin Action PIN. Coin transfer cancelled.'
          : 'رمز تأكيد عمليات الأدمن غير صحيح. تم إلغاء الإرسال.';
      }
    }
    const cleanTarget = params.recipientUsername.trim().replace(/^@/, '').toLowerCase();
    if (!cleanTarget || isAdminUsername(cleanTarget)) {
      return isEn ? 'Enter a valid recipient username.' : 'يرجى إدخال اسم مستخدم صحيح.';
    }
    const cleanAmount = roundU(params.amount);
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      return isEn ? 'Enter a valid amount greater than 0 U.' : 'يرجى إدخال مبلغ أكبر من 0 U.';
    }
    if (adminSecurity.requireActionPinForGrants) {
      setAdminSecurity(
        recordAdminSecurityEvent(
          'grant_authorized',
          `Authorized +${formatU(cleanAmount)} U grant to @${cleanTarget}`
        )
      );
    }

    const targetUser = Object.values(store.users).find(
      (u) => u.username.toLowerCase() === cleanTarget
    );

    const txOut = makeTransaction({
      title: isEn
        ? `Admin grant to @${targetUser?.username || cleanTarget}${
            params.note ? ` (${params.note})` : ''
          }`
        : `إرسال من الأدمن إلى @${targetUser?.username || cleanTarget}${
            params.note ? ` (${params.note})` : ''
          }`,
      type: 'transfer_out',
      amount: -cleanAmount,
      counterparty: targetUser?.username || cleanTarget,
    });

    const allowPublicPost = params.highlighted && !adminSecurity.hideAdminFromPublicFeed;
    const publicPost: CommunityPost | null = allowPublicPost
      ? {
          id: `post-admin-tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'public_transfer',
          authorName: adminSession.name,
          authorUsername: adminSession.username,
          authorFace: adminSession.cosmetics?.equippedFace,
          authorBadges: adminSession.cosmetics?.equippedBadges,
          body: isEn
            ? `Admin sent ${formatU(cleanAmount)} U to @${targetUser?.username || cleanTarget}${
                params.note ? ` · ${params.note}` : ''
              }`
            : `أرسل الأدمن ${formatU(cleanAmount)} U إلى @${targetUser?.username || cleanTarget}${
                params.note ? ` · ${params.note}` : ''
              }`,
          highlighted: true,
          amount: cleanAmount,
          recipientUsername: targetUser?.username || cleanTarget,
          createdAt: new Date().toISOString(),
        }
      : null;

    const shouldCreditLocally = Boolean(targetUser && targetUser.authProvider !== 'google');

    if (shouldCreditLocally && targetUser) {
      const incomingTx = makeTransaction({
        title: isEn
          ? params.note
            ? `Admin gift from @${ADMIN_USERNAME} (${params.note})`
            : `Admin gift from @${ADMIN_USERNAME}`
          : params.note
          ? `هدية من الأدمن @${ADMIN_USERNAME} (${params.note})`
          : `هدية عملات من الأدمن @${ADMIN_USERNAME}`,
        type: 'transfer_in',
        amount: cleanAmount,
        counterparty: ADMIN_USERNAME,
      });

      setStore((prev) => {
        const receiver = prev.users[targetUser.id];
        if (!receiver) return prev;
        const curCommunity = prev.community ?? DEFAULT_COMMUNITY_STATE;
        return {
          ...prev,
          community: publicPost
            ? {
                ...curCommunity,
                posts: [publicPost, ...curCommunity.posts].slice(0, 80),
              }
            : curCommunity,
          users: {
            ...prev.users,
            [receiver.id]: {
              ...receiver,
              balance: roundU(receiver.balance + cleanAmount),
              transactions: [incomingTx, ...receiver.transactions],
            },
          },
        };
      });
    } else {
      const queuedTransfer: PendingDirectTransfer = {
        id: `pdt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromUsername: ADMIN_USERNAME,
        toUsername: targetUser?.username || cleanTarget,
        amount: cleanAmount,
        note: params.note || undefined,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => {
        const curCommunity = prev.community ?? DEFAULT_COMMUNITY_STATE;
        return {
          ...prev,
          pendingDirectTransfers: [queuedTransfer, ...prev.pendingDirectTransfers],
          community: publicPost
            ? {
                ...curCommunity,
                posts: [publicPost, ...curCommunity.posts].slice(0, 80),
              }
            : curCommunity,
        };
      });
    }

    setAdminSession((prev) =>
      prev ? { ...prev, transactions: [txOut, ...prev.transactions] } : prev
    );
    playSoundEffect('transfer', userPrefs.soundEnabled);
    pushToast(
      shouldCreditLocally && targetUser
        ? isEn
          ? `Sent +${formatU(cleanAmount)} U to @${targetUser.username}`
          : `تم إرسال +${formatU(cleanAmount)} U إلى @${targetUser.username}`
        : isEn
        ? `Queued +${formatU(cleanAmount)} U for @${targetUser?.username || cleanTarget} (delivered on next sign-in)`
        : `تم تسجيل +${formatU(cleanAmount)} U لـ @${targetUser?.username || cleanTarget} (تُضاف عند دخوله)`,
      'positive'
    );
    return null;
  };

  const handleCreateAdminChallenge = (input: {
    title: string;
    description: string;
    category: string;
    reward: number;
  }): string | null => {
    if (!adminSession?.isAdmin) {
      return isEn ? 'Admin privileges required.' : 'يتطلب صلاحية الأدمن.';
    }
    const cleanReward = roundU(input.reward);
    if (!input.title.trim() || !input.description.trim() || !Number.isFinite(cleanReward) || cleanReward <= 0) {
      return isEn ? 'Please enter valid challenge details.' : 'يرجى إدخال تفاصيل التحدي بشكل صحيح.';
    }
    const newChallenge: AdminChallenge = {
      id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category.trim() || (isEn ? 'Challenge' : 'تحدي'),
      reward: cleanReward,
      active: true,
      completedByUserIds: [],
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      adminChallenges: [newChallenge, ...(prev.adminChallenges ?? [])],
    }));
    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn ? `Challenge "${newChallenge.title}" published` : `تم نشر التحدي "${newChallenge.title}"`,
      'positive'
    );
    return null;
  };

  const handleToggleAdminChallenge = (challengeId: string) => {
    if (!adminSession?.isAdmin) return;
    setStore((prev) => ({
      ...prev,
      adminChallenges: (prev.adminChallenges ?? []).map((c) =>
        c.id === challengeId ? { ...c, active: !c.active } : c
      ),
    }));
  };

  const handleDeleteAdminChallenge = (challengeId: string) => {
    if (!adminSession?.isAdmin) return;
    setStore((prev) => ({
      ...prev,
      adminChallenges: (prev.adminChallenges ?? []).filter((c) => c.id !== challengeId),
    }));
    pushToast(isEn ? 'Challenge deleted' : 'تم حذف التحدي', 'neutral');
  };

  const handleLockAdminNow = () => {
    if (!adminSession?.isAdmin) return;
    const cfg = recordAdminSecurityEvent('session_locked', 'Admin session locked manually');
    setAdminSecurity(cfg);
    playSoundEffect('tap', userPrefs.soundEnabled);
    if (adminSession.preferences?.passcodeEnabled && adminSession.preferences?.passcodeHash) {
      setUnlockedWalletIds((prev) => ({ ...prev, [adminSession.id]: false }));
      pushToast(isEn ? 'Admin session locked' : 'تم قفل جلسة الأدمن', 'neutral');
    } else {
      setAdminSession(null);
      setActiveTab('overview');
      pushToast(isEn ? 'Admin signed out & locked' : 'تم إغلاق جلسة الأدمن بأمان', 'neutral');
    }
  };

  const handleRotateAdminPassword = (
    currentPassword: string,
    newPassword: string
  ): string | null => {
    if (!adminSession?.isAdmin) {
      return isEn ? 'Admin privileges required.' : 'يتطلب صلاحية الأدمن.';
    }
    const res = rotateAdminPassword(currentPassword, newPassword);
    if (res.error === 'INVALID_CURRENT_PASSWORD') {
      return isEn ? 'Current admin password is incorrect.' : 'كلمة مرور الأدمن الحالية غير صحيحة.';
    }
    if (res.error === 'PASSWORD_TOO_SHORT') {
      return isEn
        ? 'New admin password must be at least 8 characters.'
        : 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.';
    }
    if (res.config) {
      setAdminSecurity(res.config);
      playSoundEffect('notify', userPrefs.soundEnabled);
      pushToast(
        isEn ? 'Admin password updated' : 'تم تحديث كلمة مرور الأدمن',
        'positive'
      );
    }
    return null;
  };

  const handleResetDefaultAdminPassword = (currentPassword: string): string | null => {
    if (!adminSession?.isAdmin) {
      return isEn ? 'Admin privileges required.' : 'يتطلب صلاحية الأدمن.';
    }
    const res = resetAdminPasswordToDefault(currentPassword);
    if (res.error) {
      return isEn ? 'Current admin password is incorrect.' : 'كلمة مرور الأدمن الحالية غير صحيحة.';
    }
    if (res.config) {
      setAdminSecurity(res.config);
      playSoundEffect('notify', userPrefs.soundEnabled);
      pushToast(
        isEn ? 'Default admin password restored' : 'تمت استعادة كلمة المرور الافتراضية',
        'neutral'
      );
    }
    return null;
  };

  const handleUpdateAdminPasscode = (
    enabled: boolean,
    newPasscode?: string
  ): string | null => {
    if (!adminSession?.isAdmin) {
      return isEn ? 'Admin privileges required.' : 'يتطلب صلاحية الأدمن.';
    }
    const res = updateAdminPasscodeConfig({ enabled, newPasscode });
    if (res.error === 'PASSCODE_LENGTH') {
      return isEn
        ? 'Passcode must be between 4 and 16 characters.'
        : 'يجب أن يكون رمز الحماية من 4 إلى 16 حرفاً أو رقماً.';
    }
    if (res.config) {
      const nextCfg = res.config;
      setAdminSecurity(nextCfg);
      setAdminSession((prev) =>
        prev
          ? {
              ...prev,
              preferences: {
                ...DEFAULT_PREFERENCES,
                ...prev.preferences,
                passcodeEnabled: nextCfg.passcodeEnabled,
                passcodeHash: nextCfg.passcodeHash,
              },
            }
          : prev
      );
      if (nextCfg.passcodeEnabled) {
        setUnlockedWalletIds((prev) => ({ ...prev, [adminSession.id]: true }));
      }
      playSoundEffect('notify', userPrefs.soundEnabled);
      pushToast(
        nextCfg.passcodeEnabled
          ? isEn
            ? 'Admin entry passcode enabled'
            : 'تم تفعيل قفل دخول الأدمن'
          : isEn
          ? 'Admin entry passcode disabled'
          : 'تم إيقاف قفل دخول الأدمن',
        'positive'
      );
    }
    return null;
  };

  const handleUpdateAdminActionPin = (params: {
    currentPassword: string;
    enabled: boolean;
    newPin?: string;
  }): string | null => {
    if (!adminSession?.isAdmin) {
      return isEn ? 'Admin privileges required.' : 'يتطلب صلاحية الأدمن.';
    }
    const res = updateAdminActionPin(params);
    if (res.error === 'INVALID_CURRENT_PASSWORD') {
      return isEn ? 'Current admin password is incorrect.' : 'كلمة مرور الأدمن الحالية غير صحيحة.';
    }
    if (res.error === 'PIN_LENGTH') {
      return isEn
        ? 'Action PIN must be 4 to 12 characters.'
        : 'يجب أن يتكون رمز العمليات من 4 إلى 12 حرفاً أو رقماً.';
    }
    if (res.error === 'PIN_REQUIRED') {
      return isEn
        ? 'Please enter a new Action PIN first.'
        : 'يرجى إدخال رمز عمليات جديد أولاً.';
    }
    if (res.config) {
      setAdminSecurity(res.config);
      playSoundEffect('notify', userPrefs.soundEnabled);
      pushToast(
        res.config.requireActionPinForGrants
          ? isEn
            ? 'Admin Action PIN enabled'
            : 'تم تفعيل رمز تأكيد عمليات الأدمن'
          : isEn
          ? 'Admin Action PIN disabled'
          : 'تم إيقاف رمز تأكيد عمليات الأدمن',
        'positive'
      );
    }
    return null;
  };

  const handleUpdateAdminPolicy = (patch: {
    autoLockMinutes?: AdminSecurityConfig['autoLockMinutes'];
    maxFailedAttempts?: AdminSecurityConfig['maxFailedAttempts'];
    lockoutMinutes?: AdminSecurityConfig['lockoutMinutes'];
    hideAdminFromPublicFeed?: boolean;
  }) => {
    if (!adminSession?.isAdmin) return;
    const nextCfg = updateAdminSecurityPolicy(patch);
    setAdminSecurity(nextCfg);
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn ? 'Admin security policy saved' : 'تم حفظ سياسة أمان الأدمن',
      'positive'
    );
  };

  const handleClearAdminSecurityLog = (currentPassword: string): string | null => {
    if (!adminSession?.isAdmin) {
      return isEn ? 'Admin privileges required.' : 'يتطلب صلاحية الأدمن.';
    }
    const res = clearAdminSecurityLog(currentPassword);
    if (res.error) {
      return isEn ? 'Current admin password is incorrect.' : 'كلمة مرور الأدمن الحالية غير صحيحة.';
    }
    if (res.config) {
      setAdminSecurity(res.config);
      pushToast(
        isEn ? 'Admin security log cleared' : 'تم مسح سجل أمان الأدمن',
        'neutral'
      );
    }
    return null;
  };

  const handleRequestCompleteChallenge = (challenge: AdminChallenge) => {
    if (!activeUser || activeUser.isAdmin || !challenge.active) return;
    if (challenge.completedByUserIds.includes(activeUser.id)) return;
    playSoundEffect('tap', userPrefs.soundEnabled);
    setPendingOath({
      kind: 'admin_challenge',
      challengeId: challenge.id,
      label: challenge.title,
      reward: roundU(challenge.reward),
    });
  };

  const handleRequestClaimConditional = (transfer: ConditionalTransfer) => {
    playSoundEffect('tap', userPrefs.soundEnabled);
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

  const handleRequestClaimEfbDonation = () => {
    playSoundEffect('tap', userPrefs.soundEnabled);
    setPendingOath({
      kind: 'efb_donation',
      label: isEn
        ? 'Donated to Egyptian Food Bank (General Donation)'
        : 'التبرع لبنك الطعام المصري (التبرع العام)',
      reward: EFB_DONATION_REWARD,
    });
  };

  const handleRequestClaimGazaRelief = () => {
    playSoundEffect('tap', userPrefs.soundEnabled);
    setPendingOath({
      kind: 'efb_donation',
      label: isEn
        ? 'Urgent Relief for Gaza - Egyptian Food Bank'
        : 'إغاثة أهل غزة - بنك الطعام المصري',
      reward: GAZA_RELIEF_REWARD,
    });
  };

  const myReferralUid =
    activeUser?.authProvider === 'google'
      ? activeUser.id.replace(/^google-/, '')
      : null;
  const myReferralShareUrl = buildReferralShareUrl(myReferralUid);
  const referralInvitedCount = remoteReferrals.length;
  const referralEarnedTotal = roundU(
    remoteReferrals.reduce((sum, r) => sum + (Number(r.rewardAmount) || APP_SHARE_REWARD), 0)
  );

  // Habit Challenge Handlers (30..90 days, good & bad habits, 1 U per day)
  const handleCreateHabitChallenge = (input: {
    title: string;
    targetDays: number;
    goodHabits: string[];
    badHabits: string[];
  }) => {
    if (!activeUser) return;
    const rawDays = Number(input.targetDays);
    const days = Math.max(
      HABIT_CHALLENGE_MIN_DAYS,
      Math.min(
        HABIT_CHALLENGE_MAX_DAYS,
        Number.isFinite(rawDays) ? Math.floor(rawDays) : HABIT_CHALLENGE_MIN_DAYS
      )
    );
    const newChallenge: HabitChallenge = {
      id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title.trim().slice(0, 120),
      targetDays: days,
      goodHabits: input.goodHabits.slice(0, 8),
      badHabits: input.badHabits.slice(0, 8),
      completedDayKeys: [],
      rewardAmount: days,
      rewardClaimed: false,
      createdAt: new Date().toISOString(),
    };
    const nextList = normalizeHabitChallenges([
      newChallenge,
      ...(activeUser.habitChallenges ?? []),
    ]);
    const nextUser: UserAccount = { ...activeUser, habitChallenges: nextList };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Started "${newChallenge.title}" (${days} days · +${days} U reward)`
        : `تم بدء "${newChallenge.title}" (${days} يوم · مكافأة +${days} U)`,
      'positive'
    );
  };

  const handleCheckInHabitChallenge = (challengeId: string) => {
    if (!activeUser) return;
    const today = getTodayDateKey();
    const list = normalizeHabitChallenges(activeUser.habitChallenges);
    const target = list.find((c) => c.id === challengeId);
    if (
      !target ||
      target.rewardClaimed ||
      target.completedDayKeys.includes(today) ||
      target.completedDayKeys.length >= target.targetDays
    ) {
      return;
    }
    const nextDays = [...target.completedDayKeys, today];
    const reachedGoal = nextDays.length >= target.targetDays;
    const nextList = list.map((c) =>
      c.id === challengeId ? { ...c, completedDayKeys: nextDays } : c
    );
    const nextUser: UserAccount = { ...activeUser, habitChallenges: nextList };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    playSoundEffect(reachedGoal ? 'reward' : 'task', userPrefs.soundEnabled);
    pushToast(
      reachedGoal
        ? isEn
          ? `All ${target.targetDays} days completed! Claim your +${target.rewardAmount} U reward`
          : `أتممت كل ${target.targetDays} يوماً! اضغط لاستلام +${target.rewardAmount} U`
        : isEn
        ? `Day ${nextDays.length}/${target.targetDays} recorded!`
        : `تم تسجيل التزام اليوم (${nextDays.length}/${target.targetDays})`,
      'positive'
    );
  };

  const handleClaimHabitChallengeReward = (challenge: HabitChallenge) => {
    if (
      challenge.rewardClaimed ||
      challenge.completedDayKeys.length < challenge.targetDays
    ) {
      return;
    }
    playSoundEffect('tap', userPrefs.soundEnabled);
    setPendingOath({
      kind: 'habit_challenge',
      challengeId: challenge.id,
      label: `${challenge.title} (${challenge.targetDays} ${isEn ? 'days' : 'يوم'})`,
      reward: challenge.rewardAmount,
    });
  };

  const handleDeleteHabitChallenge = (challengeId: string) => {
    if (!activeUser) return;
    const nextList = normalizeHabitChallenges(activeUser.habitChallenges).filter(
      (c) => c.id !== challengeId
    );
    const nextUser: UserAccount = { ...activeUser, habitChallenges: nextList };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn ? 'Habit challenge deleted' : 'تم حذف تحدي العادات',
      'neutral'
    );
  };

  const handleResetHabitChallenge = (challengeId: string) => {
    if (!activeUser) return;
    const list = normalizeHabitChallenges(activeUser.habitChallenges);
    const target = list.find((c) => c.id === challengeId);
    if (!target || target.rewardClaimed) return;
    const nextRelapseCount = (target.relapseCount ?? 0) + 1;
    const nowIso = new Date().toISOString();
    const nextList = list.map((c) =>
      c.id === challengeId
        ? {
            ...c,
            completedDayKeys: [],
            relapseCount: nextRelapseCount,
            lastResetAt: nowIso,
          }
        : c
    );
    const nextUser: UserAccount = { ...activeUser, habitChallenges: nextList };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    playSoundEffect('penalty', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `"${target.title}" reset to Day 0 (${target.targetDays} days countdown restarted). Keep going!`
        : `تمت إعادة تعيين "${target.title}" إلى اليوم 0 (${target.targetDays} يوماً). كل تعثر بداية أقوى!`,
      'negative'
    );
  };

  // Mandatory Oath Handlers
  const handleConfirmOath = () => {
    if (!pendingOath || !activeUser) return;
    const current = pendingOath;
    setPendingOath(null);

    let customToastMessage: string | null = null;

    if (current.kind === 'prayer') {
      if (activeUser.prayers[current.prayerKey]) return;
      const newTx = makeTransaction({
        title: isEn ? `Completed ${current.label}` : `إتمام ${current.label}`,
        type: 'prayer',
        amount: current.reward,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + current.reward),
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
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + current.reward),
        transactions: [newTx, ...activeUser.transactions],
      };
      setStore((prev) => ({
        ...prev,
        conditionalTransfers: prev.conditionalTransfers.map((t) =>
          t.id === current.transferId
            ? { ...t, status: 'claimed', claimedAt: new Date().toISOString() }
            : t
        ),
        users: activeUser.isAdmin
          ? prev.users
          : {
              ...prev.users,
              [activeUser.id]: nextUser,
            },
      }));
      if (activeUser.isAdmin) {
        setAdminSession(nextUser);
      }
      syncGoogleUser(nextUser, [newTx]);
    } else if (current.kind === 'admin_challenge') {
      const challenge = (store.adminChallenges ?? []).find(
        (c) => c.id === current.challengeId
      );
      if (
        !challenge ||
        !challenge.active ||
        challenge.completedByUserIds.includes(activeUser.id)
      ) {
        return;
      }
      const newTx = makeTransaction({
        title: isEn
          ? `Admin challenge: ${challenge.title}`
          : `إتمام تحدي الأدمن: ${challenge.title}`,
        type: 'task',
        amount: roundU(current.reward),
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + current.reward),
        transactions: [newTx, ...activeUser.transactions],
      };
      setStore((prev) => ({
        ...prev,
        adminChallenges: (prev.adminChallenges ?? []).map((c) =>
          c.id === challenge.id
            ? { ...c, completedByUserIds: [...c.completedByUserIds, activeUser.id] }
            : c
        ),
        users: activeUser.isAdmin
          ? prev.users
          : {
              ...prev.users,
              [activeUser.id]: nextUser,
            },
      }));
      if (activeUser.isAdmin) {
        setAdminSession(nextUser);
      }
      syncGoogleUser(nextUser, [newTx]);
    } else if (current.kind === 'friend_challenge') {
      const currentUid = toMemberUid(activeUser.id);
      const isRemote = remoteFriendChallenges.some((c) => c.id === current.challengeId);
      const targetChallenge =
        remoteFriendChallenges.find((c) => c.id === current.challengeId) ??
        (store.friendChallenges ?? []).find((c) => c.id === current.challengeId);

      if (
        !targetChallenge ||
        targetChallenge.status !== 'active' ||
        targetChallenge.toUid !== currentUid
      ) {
        return;
      }

      if (isRemote) {
        void updateFriendChallengeStatusFirestore(targetChallenge.id, 'completed').catch(
          (err) => {
            console.error(err);
          }
        );
      }

      const cleanReward = roundU(current.reward);
      const newTx = makeTransaction({
        title: isEn
          ? `Friend ${targetChallenge.kind === 'challenge' ? 'challenge' : 'request'} from @${targetChallenge.fromUsername}: ${targetChallenge.title}`
          : `إتمام ${targetChallenge.kind === 'challenge' ? 'تحدي' : 'طلب'} من @${targetChallenge.fromUsername}: ${targetChallenge.title}`,
        type: 'task',
        amount: cleanReward,
        counterparty: targetChallenge.fromUsername,
      });

      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + cleanReward),
        transactions: [newTx, ...activeUser.transactions],
      };

      setStore((prev) => ({
        ...prev,
        friendChallenges: isRemote
          ? prev.friendChallenges ?? []
          : (prev.friendChallenges ?? []).map((c) =>
              c.id === targetChallenge.id
                ? { ...c, status: 'completed', updatedAt: new Date().toISOString() }
                : c
            ),
        users: activeUser.isAdmin
          ? prev.users
          : {
              ...prev.users,
              [activeUser.id]: nextUser,
            },
      }));
      if (activeUser.isAdmin) {
        setAdminSession(nextUser);
      }
      syncGoogleUser(nextUser, [newTx]);
    } else if (current.kind === 'group_task') {
      const currentUid = toMemberUid(activeUser.id);
      const isRemoteGroup = remoteGroups.some((g) => g.id === current.groupId);
      const targetGroup =
        remoteGroups.find((g) => g.id === current.groupId) ??
        (store.groups ?? []).find((g) => g.id === current.groupId);
      const targetTask =
        (isRemoteGroup
          ? remoteGroupTasks.find((t) => t.id === current.taskId)
          : (store.groupTasks ?? []).find((t) => t.id === current.taskId));

      if (
        !targetGroup ||
        !targetTask ||
        !targetTask.active ||
        targetTask.createdByUid === currentUid ||
        targetTask.completedByUids.includes(currentUid) ||
        targetGroup.treasuryBalance < targetTask.reward
      ) {
        return;
      }

      const cleanReward = roundU(targetTask.reward);
      const nextCompletedBy = [...targetTask.completedByUids, currentUid];
      const nextTreasury = roundU(Math.max(0, targetGroup.treasuryBalance - cleanReward));

      if (isRemoteGroup) {
        void completeGroupTaskFirestore(
          targetGroup.id,
          targetTask.id,
          nextCompletedBy,
          nextTreasury
        ).catch(console.error);
      }

      const newTx = makeTransaction({
        title: isEn
          ? `Group ${targetTask.kind === 'challenge' ? 'challenge' : 'task'} (${targetGroup.name}): ${targetTask.title}`
          : `${targetTask.kind === 'challenge' ? 'تحدي' : 'مهمة'} جروب (${targetGroup.name}): ${targetTask.title}`,
        type: 'task',
        amount: cleanReward,
      });

      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + cleanReward),
        completedTasksTotal: (activeUser.completedTasksTotal ?? 0) + 1,
        transactions: [newTx, ...activeUser.transactions],
      };

      setStore((prev) => ({
        ...prev,
        groups: isRemoteGroup
          ? prev.groups ?? []
          : (prev.groups ?? []).map((g) =>
              g.id === targetGroup.id
                ? { ...g, treasuryBalance: nextTreasury, updatedAt: new Date().toISOString() }
                : g
            ),
        groupTasks: isRemoteGroup
          ? prev.groupTasks ?? []
          : (prev.groupTasks ?? []).map((t) =>
              t.id === targetTask.id
                ? {
                    ...t,
                    completedByUids: nextCompletedBy,
                    updatedAt: new Date().toISOString(),
                  }
                : t
            ),
        users: activeUser.isAdmin
          ? prev.users
          : {
              ...prev.users,
              [activeUser.id]: nextUser,
            },
      }));
      if (activeUser.isAdmin) {
        setAdminSession(nextUser);
      }
      syncGoogleUser(nextUser, [newTx]);
    } else if (current.kind === 'task') {
      const outcome = completePersonalTask(current.taskId, current.reward, 'confirm');
      if (!outcome.completed) return;

      if (outcome.hitMilestone) {
        customToastMessage = isEn
          ? `Confirmed! +${formatU(outcome.reward)} U + ${TASKS_MILESTONE_REWARD} U (10-task milestone!)`
          : `تم التأكيد! +${formatU(outcome.reward)} U و+${TASKS_MILESTONE_REWARD} U مكافأة إتمام 10 مهمات!`;
      }
    }

    if (current.kind === 'efb_donation') {
      const cleanReward = roundU(current.reward);
      const isGazaRelief =
        current.label.includes('غزة') || current.label.includes('Gaza');
      const newTx = makeTransaction({
        title: isGazaRelief
          ? isEn
            ? `Urgent Relief for Gaza - EFB (+${formatU(cleanReward)} U)`
            : `إغاثة أهل غزة - بنك الطعام المصري (+${formatU(cleanReward)} U)`
          : isEn
          ? 'Egyptian Food Bank Donation (+10,000 U)'
          : 'تبرع لبنك الطعام المصري (+10,000 U)',
        type: 'task',
        amount: cleanReward,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + cleanReward),
        transactions: [newTx, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, [newTx]);
      customToastMessage = isEn
        ? `May Allah accept your donation! +${formatU(cleanReward)} U added to your wallet`
        : `تقبل الله تبرعك! تمت إضافة +${formatU(cleanReward)} U إلى محفظتك`;
    }

    if (current.kind === 'habit_challenge') {
      const list = normalizeHabitChallenges(activeUser.habitChallenges);
      const target = list.find((c) => c.id === current.challengeId);
      if (
        !target ||
        target.rewardClaimed ||
        target.completedDayKeys.length < target.targetDays
      ) {
        return;
      }
      const cleanReward = roundU(target.rewardAmount);
      const newTx = makeTransaction({
        title: isEn
          ? `Habit Challenge Completed (${target.targetDays}d): ${target.title}`
          : `إتمام تحدي العادات (${target.targetDays} يوم): ${target.title}`,
        type: 'task',
        amount: cleanReward,
      });
      const nextList = list.map((c) =>
        c.id === target.id
          ? { ...c, rewardClaimed: true, claimedAt: new Date().toISOString() }
          : c
      );
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + cleanReward),
        habitChallenges: nextList,
        transactions: [newTx, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, [newTx]);
      customToastMessage = isEn
        ? `Habit challenge completed! +${formatU(cleanReward)} U added to your balance`
        : `مبروك إتمام التحدي! تمت إضافة +${formatU(cleanReward)} عملة U إلى رصيدك`;
    }

    const oathSound =
      current.kind === 'conditional_transfer'
        ? 'transfer'
        : current.kind === 'efb_donation' ||
          current.kind === 'habit_challenge' ||
          (current.kind === 'task' && customToastMessage)
        ? 'reward'
        : 'task';
    playSoundEffect(oathSound, userPrefs.soundEnabled);
    pushToast(
      customToastMessage ||
        (isEn
          ? `Confirmed! +${formatU(current.reward)} U added to your balance`
          : `تم التأكيد وإضافة +${formatU(current.reward)} U إلى رصيدك`),
      'positive'
    );
  };

  const handleUncertainPenalty = () => {
    if (!pendingOath || !activeUser) return;
    const current = pendingOath;
    setPendingOath(null);

    const nextBalance = activeUser.isAdmin
      ? activeUser.balance
      : roundU(Math.max(0, activeUser.balance - OATH_PENALTY));
    const appliedDeduction = activeUser.isAdmin
      ? 0
      : roundU(activeUser.balance - nextBalance);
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
      activeUser.isAdmin
        ? isEn
          ? 'Uncertainty logged (Admin ∞ balance unaffected)'
          : 'تم تسجيل عدم التأكد (رصيد الأدمن ∞ لا ينقص)'
        : appliedDeduction < OATH_PENALTY
        ? isEn
          ? `Applied -${OATH_PENALTY} U penalty and floored balance at 0 U`
          : `تم تطبيق خصم -${OATH_PENALTY} U وتثبيت الرصيد عند 0 U`
        : isEn
        ? `Deducted -${OATH_PENALTY} U for uncertainty`
        : `تم خصم -${OATH_PENALTY} U لعدم التأكد`,
      'negative'
    );
  };

  // Quran Memorization Spin Wheel Bonus Handler (fixed bonus awarded once for assigned target only)
  const handleAwardQuranMemorizedBonus = (
    surah: { number: number; arabicName: string; startPage: number },
    bonusU: number
  ) => {
    if (!activeUser || bonusU <= 0) return;
    const rewardTx = makeTransaction({
      title: isEn
        ? `Memorized Surah ${surah.arabicName} (p. ${surah.startPage})`
        : `حفظ سورة ${surah.arabicName} (صفحة ${surah.startPage})`,
      type: 'task',
      amount: bonusU,
      note: 'quran_spin_wheel · pending_sync',
    });
    updateActiveUser((user) => ({
      ...user,
      balance: user.isAdmin ? user.balance : roundU(user.balance + bonusU),
      transactions: [rewardTx, ...user.transactions],
    }));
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
      balance:
        hitMilestone && !activeUser.isAdmin
          ? roundU(activeUser.balance + TASBIH_REWARD)
          : activeUser.balance,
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
    const reward = getGameRewardForBalance(activeUser.balance);
    const newTx = makeTransaction({
      title: isEn ? `Won in ${gameName}` : `فوز في ${gameName}`,
      type: 'game',
      amount: reward,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.isAdmin
        ? activeUser.balance
        : roundU(activeUser.balance + reward),
      transactions: [newTx, ...activeUser.transactions],
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [newTx]);
    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn ? `Victory! Added +${reward} U` : `مبارك الفوز! أُضيف +${reward} U`,
      'positive'
    );
  };

  // Pomodoro & Study Session Completion Handler
  const handleCompletePomodoro = (durationMinutes: number, subject: string) => {
    if (!activeUser) return;
    const safeMinutes = Math.max(MIN_FOCUS_MINUTES, Math.min(240, Math.floor(durationMinutes)));
    if (safeMinutes < MIN_FOCUS_MINUTES) return;
    const reward = calculatePomodoroReward(safeMinutes);
    const cleanSubject = subject.trim().slice(0, 60) || (isEn ? 'Study Session' : 'مذاكرة عامة');
    const nowIso = new Date().toISOString();

    const newSession: PomodoroSessionRecord = {
      id: `pomo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      subject: cleanSubject,
      durationMinutes: safeMinutes,
      reward,
      completedAt: nowIso,
    };

    const newTx = makeTransaction({
      title: isEn
        ? `Pomodoro Focus (${safeMinutes}m)`
        : `جلسة بومودورو (عمل/مذاكرة) (${safeMinutes} دقيقة)`,
      type: 'task',
      amount: reward,
      note: cleanSubject,
    });

    const prevPrefs: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...activeUser.preferences,
    };
    const nextHistory = [newSession, ...(prevPrefs.pomodoroHistory ?? [])].slice(0, 30);
    const nextPrefs: UserPreferences = {
      ...prevPrefs,
      pomodoroHistory: nextHistory,
      pomodoroTotalMinutes: (prevPrefs.pomodoroTotalMinutes ?? 0) + safeMinutes,
      pomodoroCompletedCount: (prevPrefs.pomodoroCompletedCount ?? 0) + 1,
    };

    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.isAdmin
        ? activeUser.balance
        : roundU(activeUser.balance + reward),
      transactions: [newTx, ...activeUser.transactions],
      preferences: nextPrefs,
    };

    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [newTx]);
    playSoundEffect('reward', nextPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Great focus session! Earned +${reward} U (${safeMinutes}m)`
        : `جلسة تركيز موفّقة! كسبت +${reward} بوينت (${safeMinutes} دقيقة)`,
      'positive'
    );
  };

  // Quiz Creation, Submission & Deletion Handlers
  const handleCreateQuiz = async (input: CreateQuizInput): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    const isGoogleSender = activeUser.authProvider === 'google';
    const isGoogleSiteOwner =
      isGoogleSender &&
      (auth.currentUser?.email || activeUser.email || '').toLowerCase() ===
        OFFICIAL_CONTACT_EMAIL.toLowerCase();
    const isBroadcast = input.recipientUid === 'all';
    const canSendBroadcast = Boolean(activeUser.isAdmin || isGoogleSiteOwner);

    if (isBroadcast && !canSendBroadcast) {
      return isEn
        ? 'Only the admin can broadcast quizzes to everyone.'
        : 'الأدمن فقط يمكنه إرسال كويز عام لجميع المستخدمين.';
    }

    const cleanReward = roundU(input.reward);
    if (!Number.isFinite(cleanReward) || cleanReward < 1 || cleanReward > 100000) {
      return isEn
        ? 'Reward must be between 1 and 100,000 U.'
        : 'يجب أن تكون المكافأة بين 1 و 100,000 U.';
    }

    if (!isBroadcast && input.recipientUid === myUid) {
      return isEn
        ? 'You cannot send a quiz to yourself.'
        : 'لا يمكنك إرسال كويز لنفسك.';
    }

    if (!activeUser.isAdmin && !isBroadcast && activeUser.balance < cleanReward) {
      return isEn
        ? `Insufficient balance. Need ${formatU(cleanReward)} U.`
        : `رصيدك غير كافٍ. تحتاج ${formatU(cleanReward)} U.`;
    }

    const nowIso = new Date().toISOString();
    const newQuiz: QuizRecord = {
      id: `quiz-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      fromUid: myUid,
      fromName: activeUser.name,
      fromUsername: activeUser.username,
      isAdminQuiz: Boolean(activeUser.isAdmin || isGoogleSiteOwner),
      toUid: input.recipientUid,
      toUsername: input.recipientUsername,
      toName: input.recipientName,
      participantUids: isBroadcast ? [myUid] : [myUid, input.recipientUid],
      title: input.title.trim().slice(0, 100),
      description: input.description.trim().slice(0, 300),
      questions: input.questions.slice(0, 10),
      totalQuestions: input.questions.slice(0, 10).length,
      reward: cleanReward,
      status: 'pending',
      completedByUids: [],
      shareEnabled: Boolean(input.shareEnabled ?? isBroadcast),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const shouldSyncFirestore =
      isGoogleSender &&
      Boolean(auth.currentUser?.uid) &&
      activeUser.id === `google-${auth.currentUser?.uid}` &&
      ((isBroadcast && isGoogleSiteOwner) ||
        (!isBroadcast && isFirebaseMemberUid(input.recipientUid)));

    if (shouldSyncFirestore) {
      try {
        await createQuizFirestore(newQuiz);
      } catch (err) {
        console.error('Create quiz Firestore error:', err);
        return isEn
          ? 'Could not send quiz to the cloud right now. Please try again.'
          : 'تعذر إرسال الكويز عبر السحابة حالياً. حاول مرة أخرى.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        quizzes: [newQuiz, ...(prev.quizzes ?? [])].slice(0, 100),
      }));
    }

    if (!activeUser.isAdmin && !isBroadcast) {
      const escrowTx = makeTransaction({
        title: isEn
          ? `Quiz Escrow: ${newQuiz.title}`
          : `ضمان كويز: ${newQuiz.title}`,
        type: 'transfer_out',
        amount: cleanReward,
        counterparty: newQuiz.toUsername,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: roundU(Math.max(0, activeUser.balance - cleanReward)),
        transactions: [escrowTx, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, [escrowTx]);
    }

    playSoundEffect('transfer', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Quiz "${newQuiz.title}" sent!`
        : `تم إرسال الكويز «${newQuiz.title}» بنجاح!`,
      'positive'
    );
    return null;
  };

  const handleSubmitQuiz = async (
    quiz: QuizRecord,
    userAnswers: QuizUserAnswer[]
  ): Promise<QuizSubmitOutcome> => {
    if (!activeUser) {
      return {
        error: isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.',
        score: 0,
        totalQuestions: quiz.questions.length,
        earnedPoints: 0,
      };
    }

    const myUid = toMemberUid(activeUser.id);
    if (quiz.fromUid === myUid) {
      return {
        error: isEn ? 'You cannot solve your own quiz.' : 'لا يمكنك حل الكويز الخاص بك.',
        score: 0,
        totalQuestions: quiz.questions.length,
        earnedPoints: 0,
      };
    }
    if (
      quiz.completedByUids.includes(myUid) ||
      (quiz.toUid !== 'all' && quiz.status === 'completed')
    ) {
      return {
        error: isEn
          ? 'You have already completed this quiz.'
          : 'لقد حللت هذا الكويز مسبقاً.',
        score: 0,
        totalQuestions: quiz.questions.length,
        earnedPoints: 0,
      };
    }

    const total = quiz.questions.length;
    const graded = gradeAllQuizQuestions(quiz.questions, userAnswers);
    const score = graded.correctCount;
    const earnedPoints = calculateQuizEarnedPoints(
      total,
      graded.weightedScore,
      quiz.reward
    );

    const isRemote = remoteQuizzes.some((q) => q.id === quiz.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        if (quiz.toUid === 'all') {
          await claimBroadcastQuizFirestore(
            quiz.id,
            quiz.completedByUids,
            auth.currentUser.uid
          );
        } else {
          await submitTargetedQuizFirestore(
            quiz.id,
            auth.currentUser.uid,
            score,
            earnedPoints
          );
        }
      } catch (err) {
        console.error('Submit quiz Firestore error:', err);
        return {
          error: isEn
            ? 'Could not save quiz submission right now.'
            : 'تعذر حفظ نتيجة الكويز حالياً. حاول مرة أخرى.',
          score: 0,
          totalQuestions: total,
          earnedPoints: 0,
        };
      }
    } else {
      setStore((prev) => ({
        ...prev,
        quizzes: (prev.quizzes ?? []).map((q) => {
          if (q.id !== quiz.id) return q;
          if (q.toUid === 'all') {
            return {
              ...q,
              completedByUids: q.completedByUids.includes(myUid)
                ? q.completedByUids
                : [...q.completedByUids, myUid],
              updatedAt: new Date().toISOString(),
            };
          }
          return {
            ...q,
            status: 'completed',
            completedByUids: [myUid],
            score,
            earnedPoints,
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    }

    if (earnedPoints > 0) {
      const rewardTx = makeTransaction({
        title: isEn
          ? `Quiz Reward (${score}/${total}): ${quiz.title}`
          : `مكافأة كويز (${score}/${total}): ${quiz.title}`,
        type: 'task',
        amount: earnedPoints,
        counterparty: quiz.fromUsername,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: activeUser.isAdmin
          ? activeUser.balance
          : roundU(activeUser.balance + earnedPoints),
        transactions: [rewardTx, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, [rewardTx]);
      playSoundEffect('reward', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? `Scored ${score}/${total} — earned +${formatU(earnedPoints)} U!`
          : `النتيجة ${score}/${total} — كسبت +${formatU(earnedPoints)} U!`,
        'positive'
      );
    } else {
      playSoundEffect('tap', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? `Scored 0/${total}. Better luck next time!`
          : `النتيجة 0/${total}. حظاً أوفر في المرة القادمة!`,
        'neutral'
      );
    }

    return { score, totalQuestions: total, earnedPoints, results: graded.results };
  };

  const handleDeleteQuiz = async (quiz: QuizRecord): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    const isGoogleSiteOwner =
      activeUser.authProvider === 'google' &&
      (auth.currentUser?.email || activeUser.email || '').toLowerCase() ===
        OFFICIAL_CONTACT_EMAIL.toLowerCase();
    const canDelete =
      Boolean(activeUser.isAdmin || isGoogleSiteOwner) ||
      (quiz.fromUid === myUid && quiz.status === 'pending');

    if (!canDelete) {
      return isEn
        ? 'You cannot delete this quiz.'
        : 'لا يمكنك حذف هذا الكويز.';
    }

    const isRemote = remoteQuizzes.some((q) => q.id === quiz.id);
    if (isRemote && activeUser.authProvider === 'google') {
      try {
        await deleteQuizFirestore(quiz.id);
      } catch (err) {
        console.error('Delete quiz Firestore error:', err);
        return isEn
          ? 'Could not delete quiz right now.'
          : 'تعذر حذف الكويز حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        quizzes: (prev.quizzes ?? []).filter((q) => q.id !== quiz.id),
      }));
    }

    // Refund escrow when sender deletes their own pending targeted quiz
    if (
      !activeUser.isAdmin &&
      quiz.fromUid === myUid &&
      quiz.toUid !== 'all' &&
      quiz.status === 'pending' &&
      !quiz.escrowRefunded
    ) {
      const refundTx = makeTransaction({
        title: isEn
          ? `Quiz Escrow Refund: ${quiz.title}`
          : `استرداد ضمان كويز: ${quiz.title}`,
        type: 'task',
        amount: quiz.reward,
        counterparty: quiz.toUsername,
      });
      const nextUser: UserAccount = {
        ...activeUser,
        balance: roundU(activeUser.balance + quiz.reward),
        transactions: [refundTx, ...activeUser.transactions],
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser, [refundTx]);
    }

    pushToast(
      isEn ? 'Quiz deleted.' : 'تم حذف الكويز.',
      'neutral'
    );
    return null;
  };

  const handleToggleShareQuiz = async (
    quiz: QuizRecord,
    shareEnabled: boolean
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const isRemote = remoteQuizzes.some((q) => q.id === quiz.id);
    if (isRemote && activeUser.authProvider === 'google') {
      try {
        await setQuizShareEnabledFirestore(quiz.id, shareEnabled);
      } catch (err) {
        console.error('Toggle quiz share error:', err);
        pushToast(
          isEn
            ? 'Could not update share setting right now.'
            : 'تعذر تحديث إعداد المشاركة حالياً.',
          'negative'
        );
        return isEn ? 'Update failed' : 'تعذر التحديث';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        quizzes: (prev.quizzes ?? []).map((q) =>
          q.id === quiz.id
            ? { ...q, shareEnabled, updatedAt: new Date().toISOString() }
            : q
        ),
      }));
    }
    pushToast(
      shareEnabled
        ? isEn
          ? 'Share link enabled!'
          : 'تم تفعيل رابط المشاركة!'
        : isEn
        ? 'Share link disabled.'
        : 'تم تعطيل رابط المشاركة.',
      'positive'
    );
    return null;
  };

  const handleLookupQuizById = async (quizId: string): Promise<QuizRecord | null> => {
    const local =
      (storeRef.current.quizzes ?? []).find((q) => q.id === quizId) ??
      remoteQuizzes.find((q) => q.id === quizId) ??
      null;
    if (local) return local;
    if (activeUser?.authProvider === 'google' && auth.currentUser?.uid) {
      return await fetchQuizByIdFirestore(quizId);
    }
    return null;
  };

  // Knowledge Articles Handlers
  const handleCreateArticle = async (input: CreateArticleInput): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const cleanTitle = input.title.trim().slice(0, 120);
    const cleanContent = input.content.trim().slice(0, 20000);
    if (cleanTitle.length < 3) {
      return isEn
        ? 'Please enter an article title (at least 3 characters).'
        : 'يرجى كتابة عنوان للمقال (3 أحرف على الأقل).';
    }
    const analysis = analyzeArticleText(cleanContent);
    if (analysis.wordCount < ARTICLE_MIN_WORDS) {
      return isEn
        ? `Article must be at least ${ARTICLE_MIN_WORDS} words.`
        : `يجب أن لا يقل المقال عن ${ARTICLE_MIN_WORDS} كلمة.`;
    }
    if (analysis.uniqueWordCount < ARTICLE_MIN_UNIQUE_WORDS) {
      return isEn
        ? `Please use at least ${ARTICLE_MIN_UNIQUE_WORDS} distinct words.`
        : `يرجى كتابة محتوى متنوع (${ARTICLE_MIN_UNIQUE_WORDS} كلمة مختلفة على الأقل).`;
    }

    const myUid = toMemberUid(activeUser.id);
    const nowIso = new Date().toISOString();
    const reward = analysis.reward;
    const cleanByline = input.byline?.trim().slice(0, ARTICLE_MAX_BYLINE_LENGTH);
    const safeCover =
      input.coverImage && isValidArticleCoverImage(input.coverImage)
        ? input.coverImage.trim()
        : undefined;
    const safeSources = Array.isArray(input.sources)
      ? input.sources
          .filter((s) => s && isValidSafeHttpsUrl(s.url) && s.url.trim().startsWith('https://'))
          .slice(0, 8)
          .map((s) => ({
            title: s.title.trim().slice(0, 80) || 'Source',
            url: s.url.trim(),
          }))
      : [];
    const newArticle: ArticleRecord = {
      id: `art-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      authorUid: myUid,
      authorName: activeUser.name,
      authorUsername: activeUser.username,
      authorAvatar:
        activeUser.avatar && activeUser.avatar.length <= 32000
          ? activeUser.avatar
          : undefined,
      byline: cleanByline || undefined,
      coverImage: safeCover,
      titleFont: input.titleFont ?? 'default',
      title: cleanTitle,
      category: input.category,
      content: cleanContent,
      sources: safeSources.length > 0 ? safeSources : undefined,
      wordCount: analysis.wordCount,
      reward,
      visibility: input.visibility === 'private' ? 'private' : 'public',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const isGoogleAuthor = activeUser.authProvider === 'google' && Boolean(auth.currentUser?.uid);
    if (isGoogleAuthor) {
      try {
        await createArticleFirestore(newArticle);
      } catch (err) {
        console.error('createArticleFirestore error:', err);
        return isEn
          ? 'Could not publish article right now. Please try again.'
          : 'تعذر حفظ المقال حالياً، حاول مرة أخرى.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        articles: [newArticle, ...(prev.articles ?? [])].slice(0, 100),
      }));
    }

    const rewardTx = makeTransaction({
      title: isEn
        ? `Knowledge Article (${analysis.wordCount} words)`
        : `مقال معرفي (${analysis.wordCount} كلمة)`,
      type: 'task',
      amount: reward,
      note: cleanTitle,
    });

    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.isAdmin
        ? activeUser.balance
        : roundU(activeUser.balance + reward),
      transactions: [rewardTx, ...activeUser.transactions],
    };

    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [rewardTx]);
    playSoundEffect('reward', activeUser.preferences?.soundEnabled ?? true);
    pushToast(
      newArticle.visibility === 'public'
        ? isEn
          ? `Published publicly! Earned +${formatU(reward)} U`
          : `تم نشر المقال للجميع! كسبت +${formatU(reward)} U`
        : isEn
        ? `Saved privately! Earned +${formatU(reward)} U`
        : `تم حفظ المقال كخاص! كسبت +${formatU(reward)} U`,
      'positive'
    );
    return null;
  };

  const handleToggleArticleVisibility = async (
    article: ArticleRecord,
    nextVisibility: ArticleVisibility
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    if (article.authorUid !== myUid) {
      return isEn
        ? 'Only the author can change article visibility.'
        : 'كاتب المقال فقط يمكنه تغيير الخصوصية.';
    }

    const isRemote = remoteArticles.some((a) => a.id === article.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateArticleVisibilityFirestore(article.id, nextVisibility);
      } catch (err) {
        console.error('updateArticleVisibilityFirestore error:', err);
        return isEn
          ? 'Could not update visibility right now.'
          : 'تعذر تحديث الخصوصية حالياً.';
      }
    } else {
      const nowIso = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        articles: (prev.articles ?? []).map((a) =>
          a.id === article.id ? { ...a, visibility: nextVisibility, updatedAt: nowIso } : a
        ),
      }));
    }
    pushToast(
      nextVisibility === 'public'
        ? isEn
          ? 'Article is now public for everyone.'
          : 'أصبح المقال عاماً ومتاحاً للجميع.'
        : isEn
        ? 'Article is now private (only you).'
        : 'أصبح المقال خاصاً بك فقط.',
      'positive'
    );
    return null;
  };

  const handleDeleteArticle = async (article: ArticleRecord): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    const isGoogleSiteOwner =
      activeUser.authProvider === 'google' &&
      (auth.currentUser?.email || activeUser.email || '').toLowerCase() ===
        OFFICIAL_CONTACT_EMAIL.toLowerCase();
    const canDelete =
      article.authorUid === myUid || Boolean(activeUser.isAdmin || isGoogleSiteOwner);
    if (!canDelete) {
      return isEn
        ? 'You do not have permission to delete this article.'
        : 'لا تملك صلاحية حذف هذا المقال.';
    }

    const isRemote = remoteArticles.some((a) => a.id === article.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await deleteArticleFirestore(article.id);
      } catch (err) {
        console.error('deleteArticleFirestore error:', err);
        return isEn
          ? 'Could not delete article right now.'
          : 'تعذر حذف المقال حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        articles: (prev.articles ?? []).filter((a) => a.id !== article.id),
      }));
    }
    pushToast(isEn ? 'Article deleted.' : 'تم حذف المقال.', 'positive');
    return null;
  };

  // Freelance Marketplace Handlers (Khamsat + Mostaql style, max 100 uollar)
  const handleSubscribeFreelanceBids = useCallback(
    (requestId: string, onUpdate: (bids: FreelanceBidRecord[]) => void) => {
      if (activeUser?.authProvider === 'google' && auth.currentUser?.uid) {
        return subscribeFreelanceRequestBids(requestId, onUpdate);
      }
      onUpdate(
        (storeRef.current.freelanceBids ?? []).filter((b) => b.requestId === requestId)
      );
      return () => {};
    },
    [activeUser?.authProvider]
  );

  const handleCreateFreelanceService = async (
    input: CreateFreelanceServiceInput
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const price = roundU(input.priceUollar);
    const days = Math.round(input.deliveryDays);
    if (price < FREELANCE_MIN_UOLLAR || price > FREELANCE_MAX_UOLLAR) {
      return isEn
        ? `Service price must be between 1 and ${FREELANCE_MAX_UOLLAR} uollar.`
        : `سعر الخدمة يجب أن يكون بين 1 و ${FREELANCE_MAX_UOLLAR} uollar.`;
    }
    if (input.portfolioUrl && !isValidSafeHttpsUrl(input.portfolioUrl)) {
      return isEn
        ? 'Portfolio link must start with https://'
        : 'رابط الأعمال يجب أن يبدأ بـ https://';
    }
    const cleanTelegram = normalizeTelegramInput(input.telegramUrl);
    if (input.telegramUrl?.trim() && !cleanTelegram) {
      return isEn
        ? 'Please enter a valid Telegram link or @username.'
        : 'يرجى إدخال رابط تيليجرام أو @username صحيح.';
    }
    const cleanWhatsapp = normalizeWhatsappInput(input.whatsappUrl);
    if (input.whatsappUrl?.trim() && !cleanWhatsapp) {
      return isEn
        ? 'Please enter a valid WhatsApp link or phone number.'
        : 'يرجى إدخال رابط واتساب أو رقم هاتف صحيح.';
    }
    if (!cleanTelegram && !cleanWhatsapp) {
      return isEn
        ? 'Please add at least a Telegram or WhatsApp contact link.'
        : 'يرجى إضافة رابط تواصل تيليجرام أو واتساب على الأقل.';
    }
    const cleanWallet = input.walletUrl.trim();
    if (!cleanWallet || !isValidSafeHttpsUrl(cleanWallet)) {
      return isEn
        ? 'A valid wallet link starting with https:// is required.'
        : 'رابط محفظتك مطلوب ويجب أن يبدأ بـ https://.';
    }

    const myUid = toMemberUid(activeUser.id);
    const nowIso = new Date().toISOString();
    const newSrv: FreelanceServiceRecord = {
      id: `fsrv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      sellerUid: myUid,
      sellerName: activeUser.name,
      sellerUsername: activeUser.username,
      sellerAvatar:
        activeUser.avatar && activeUser.avatar.length <= 32000
          ? activeUser.avatar
          : undefined,
      title: input.title.trim().slice(0, 100),
      category: input.category,
      description: input.description.trim().slice(0, 1000),
      priceUollar: price,
      deliveryDays: Math.max(1, Math.min(30, days)),
      portfolioUrl: input.portfolioUrl?.trim() || undefined,
      telegramUrl: cleanTelegram ?? undefined,
      whatsappUrl: cleanWhatsapp ?? undefined,
      walletUrl: cleanWallet,
      active: true,
      completedCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await createFreelanceServiceFirestore(newSrv);
      } catch (err) {
        console.error('createFreelanceServiceFirestore error:', err);
        return isEn ? 'Could not publish service right now.' : 'تعذر نشر الخدمة حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceServices: [newSrv, ...(prev.freelanceServices ?? [])].slice(0, 100),
      }));
    }
    pushToast(isEn ? 'Service published!' : 'تم نشر خدمتك في فري لانس!', 'positive');
    return null;
  };

  const handleToggleFreelanceServiceActive = async (
    service: FreelanceServiceRecord,
    active: boolean
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFreelanceServices.some((s) => s.id === service.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await toggleFreelanceServiceActiveFirestore(service.id, active);
      } catch (err) {
        console.error('toggleFreelanceServiceActiveFirestore error:', err);
        return isEn ? 'Could not update service.' : 'تعذر تحديث الخدمة.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceServices: (prev.freelanceServices ?? []).map((s) =>
          s.id === service.id ? { ...s, active, updatedAt: new Date().toISOString() } : s
        ),
      }));
    }
    pushToast(
      active
        ? isEn
          ? 'Service activated.'
          : 'تم تفعيل الخدمة.'
        : isEn
        ? 'Service paused.'
        : 'تم إيقاف الخدمة مؤقتاً.',
      'positive'
    );
    return null;
  };

  const handleDeleteFreelanceService = async (
    service: FreelanceServiceRecord
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFreelanceServices.some((s) => s.id === service.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await deleteFreelanceServiceFirestore(service.id);
      } catch (err) {
        console.error('deleteFreelanceServiceFirestore error:', err);
        return isEn ? 'Could not delete service.' : 'تعذر حذف الخدمة.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceServices: (prev.freelanceServices ?? []).filter((s) => s.id !== service.id),
      }));
    }
    pushToast(isEn ? 'Service deleted.' : 'تم حذف الخدمة.', 'positive');
    return null;
  };

  const handleOrderFreelanceService = async (
    service: FreelanceServiceRecord,
    brief: string,
    clientTelegramUrl?: string,
    clientWhatsappUrl?: string
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    if (service.sellerUid === myUid) {
      return isEn ? 'You cannot order your own service.' : 'لا يمكنك طلب خدمتك بنفسك.';
    }
    const price = roundU(service.priceUollar);
    if (price < FREELANCE_MIN_UOLLAR || price > FREELANCE_MAX_UOLLAR) {
      return isEn ? 'Invalid service price.' : 'سعر الخدمة غير صالح.';
    }
    const cleanClientTg = normalizeTelegramInput(clientTelegramUrl);
    if (clientTelegramUrl?.trim() && !cleanClientTg) {
      return isEn
        ? 'Please enter a valid Telegram link or @username.'
        : 'يرجى إدخال رابط تيليجرام أو @username صحيح.';
    }
    const cleanClientWa = normalizeWhatsappInput(clientWhatsappUrl);
    if (clientWhatsappUrl?.trim() && !cleanClientWa) {
      return isEn
        ? 'Please enter a valid WhatsApp link or phone number.'
        : 'يرجى إدخال رابط واتساب أو رقم هاتف صحيح.';
    }
    const curUollar = roundU(activeUser.uollarBalance ?? 0);
    if (!activeUser.isAdmin && curUollar < price) {
      return isEn
        ? `Insufficient uollar balance (need ${formatU(price)} uollar). Convert U points first!`
        : `رصيد uollar غير كافٍ (تحتاج ${formatU(price)} uollar). حوّل نقاط U إلى uollar أولاً!`;
    }

    const nowIso = new Date().toISOString();
    const order: FreelanceOrderRecord = {
      id: `ford-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      serviceId: service.id,
      title: service.title,
      category: service.category,
      clientUid: myUid,
      clientName: activeUser.name,
      clientUsername: activeUser.username,
      freelancerUid: service.sellerUid,
      freelancerName: service.sellerName,
      freelancerUsername: service.sellerUsername,
      participantUids: [myUid, service.sellerUid],
      priceUollar: price,
      deliveryDays: service.deliveryDays,
      brief: brief.trim().slice(0, 1000),
      clientTelegramUrl: cleanClientTg ?? undefined,
      clientWhatsappUrl: cleanClientWa ?? undefined,
      freelancerTelegramUrl: service.telegramUrl,
      freelancerWhatsappUrl: service.whatsappUrl,
      freelancerWalletUrl: service.walletUrl,
      status: 'pending',
      clientRefunded: false,
      freelancerPaid: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const isRemote =
      activeUser.authProvider === 'google' &&
      Boolean(auth.currentUser?.uid) &&
      remoteFreelanceServices.some((s) => s.id === service.id);

    if (isRemote) {
      try {
        await createFreelanceOrderFirestore(order);
      } catch (err) {
        console.error('createFreelanceOrderFirestore error:', err);
        return isEn ? 'Could not create order right now.' : 'تعذر إنشاء الطلب حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceOrders: [order, ...(prev.freelanceOrders ?? [])].slice(0, 100),
      }));
    }

    const tx = makeTransaction({
      title: isEn
        ? `Freelance order: ${service.title} (-${formatU(price)} uollar)`
        : `طلب خدمة فري لانس: ${service.title} (-${formatU(price)} uollar)`,
      type: 'transfer_out',
      amount: -price,
      note: 'uollar',
      counterparty: service.sellerUsername,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      uollarBalance: activeUser.isAdmin ? curUollar : roundU(curUollar - price),
      transactions: [tx, ...activeUser.transactions],
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [tx]);
    pushToast(
      isEn ? 'Order placed in escrow!' : 'تم حجز المبلغ وإرسال طلبك للمستقل!',
      'positive'
    );
    return null;
  };

  const handleCreateFreelanceRequest = async (
    input: CreateFreelanceRequestInput
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const budget = roundU(input.budgetUollar);
    if (budget < FREELANCE_MIN_UOLLAR || budget > FREELANCE_MAX_UOLLAR) {
      return isEn
        ? `Budget must be between 1 and ${FREELANCE_MAX_UOLLAR} uollar.`
        : `الميزانية يجب أن تكون بين 1 و ${FREELANCE_MAX_UOLLAR} uollar.`;
    }
    const cleanTelegram = normalizeTelegramInput(input.telegramUrl);
    if (input.telegramUrl?.trim() && !cleanTelegram) {
      return isEn
        ? 'Please enter a valid Telegram link or @username.'
        : 'يرجى إدخال رابط تيليجرام أو @username صحيح.';
    }
    const cleanWhatsapp = normalizeWhatsappInput(input.whatsappUrl);
    if (input.whatsappUrl?.trim() && !cleanWhatsapp) {
      return isEn
        ? 'Please enter a valid WhatsApp link or phone number.'
        : 'يرجى إدخال رابط واتساب أو رقم هاتف صحيح.';
    }
    if (!cleanTelegram && !cleanWhatsapp) {
      return isEn
        ? 'Please add at least a Telegram or WhatsApp contact link.'
        : 'يرجى إضافة رابط تواصل تيليجرام أو واتساب على الأقل.';
    }
    const myUid = toMemberUid(activeUser.id);
    const nowIso = new Date().toISOString();
    const newReq: FreelanceRequestRecord = {
      id: `freq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      clientUid: myUid,
      clientName: activeUser.name,
      clientUsername: activeUser.username,
      clientAvatar:
        activeUser.avatar && activeUser.avatar.length <= 32000
          ? activeUser.avatar
          : undefined,
      title: input.title.trim().slice(0, 100),
      category: input.category,
      description: input.description.trim().slice(0, 1000),
      budgetUollar: budget,
      deliveryDays: Math.max(1, Math.min(30, Math.round(input.deliveryDays))),
      telegramUrl: cleanTelegram ?? undefined,
      whatsappUrl: cleanWhatsapp ?? undefined,
      status: 'open',
      bidCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await createFreelanceRequestFirestore(newReq);
      } catch (err) {
        console.error('createFreelanceRequestFirestore error:', err);
        return isEn ? 'Could not post project right now.' : 'تعذر نشر المشروع حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceRequests: [newReq, ...(prev.freelanceRequests ?? [])].slice(0, 100),
      }));
    }
    pushToast(isEn ? 'Project posted!' : 'تم نشر مشروعك بنجاح!', 'positive');
    return null;
  };

  const handleDeleteFreelanceRequest = async (
    reqItem: FreelanceRequestRecord
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFreelanceRequests.some((r) => r.id === reqItem.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await deleteFreelanceRequestFirestore(reqItem.id);
      } catch (err) {
        console.error('deleteFreelanceRequestFirestore error:', err);
        return isEn ? 'Could not delete project.' : 'تعذر حذف المشروع.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceRequests: (prev.freelanceRequests ?? []).filter((r) => r.id !== reqItem.id),
      }));
    }
    pushToast(isEn ? 'Project deleted.' : 'تم حذف المشروع.', 'positive');
    return null;
  };

  const handleSubmitFreelanceBid = async (
    input: SubmitFreelanceBidInput
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    if (input.request.clientUid === myUid) {
      return isEn ? 'You cannot bid on your own request.' : 'لا يمكنك التقديم على مشروعك.';
    }
    const price = roundU(input.priceUollar);
    if (price < FREELANCE_MIN_UOLLAR || price > FREELANCE_MAX_UOLLAR) {
      return isEn
        ? `Price must be 1–${FREELANCE_MAX_UOLLAR} uollar.`
        : `السعر بين 1 و ${FREELANCE_MAX_UOLLAR} uollar.`;
    }

    const cleanTelegram = normalizeTelegramInput(input.telegramUrl);
    if (input.telegramUrl?.trim() && !cleanTelegram) {
      return isEn
        ? 'Please enter a valid Telegram link or @username.'
        : 'يرجى إدخال رابط تيليجرام أو @username صحيح.';
    }
    const cleanWhatsapp = normalizeWhatsappInput(input.whatsappUrl);
    if (input.whatsappUrl?.trim() && !cleanWhatsapp) {
      return isEn
        ? 'Please enter a valid WhatsApp link or phone number.'
        : 'يرجى إدخال رابط واتساب أو رقم هاتف صحيح.';
    }
    const cleanWallet = input.walletUrl.trim();
    if (!cleanWallet || !isValidSafeHttpsUrl(cleanWallet)) {
      return isEn
        ? 'A valid wallet link starting with https:// is required.'
        : 'رابط محفظتك مطلوب ويجب أن يبدأ بـ https://.';
    }

    const bid: FreelanceBidRecord = {
      id: myUid,
      requestId: input.request.id,
      freelancerUid: myUid,
      freelancerName: activeUser.name,
      freelancerUsername: activeUser.username,
      priceUollar: price,
      deliveryDays: Math.max(1, Math.min(30, Math.round(input.deliveryDays))),
      message: input.message.trim().slice(0, 500),
      telegramUrl: cleanTelegram ?? undefined,
      whatsappUrl: cleanWhatsapp ?? undefined,
      walletUrl: cleanWallet,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const isRemote =
      activeUser.authProvider === 'google' &&
      Boolean(auth.currentUser?.uid) &&
      remoteFreelanceRequests.some((r) => r.id === input.request.id);

    if (isRemote) {
      try {
        await submitFreelanceBidFirestore(bid);
      } catch (err) {
        console.error('submitFreelanceBidFirestore error:', err);
        return isEn ? 'Could not submit proposal.' : 'تعذر إرسال العرض حالياً.';
      }
    } else {
      setStore((prev) => {
        const prevBids = prev.freelanceBids ?? [];
        const exists = prevBids.some(
          (b) => b.requestId === bid.requestId && b.id === bid.id
        );
        const nextBids = exists
          ? prevBids.map((b) =>
              b.requestId === bid.requestId && b.id === bid.id ? bid : b
            )
          : [bid, ...prevBids];
        return {
          ...prev,
          freelanceBids: nextBids.slice(0, 200),
          freelanceRequests: (prev.freelanceRequests ?? []).map((r) =>
            r.id === bid.requestId && !exists ? { ...r, bidCount: r.bidCount + 1 } : r
          ),
        };
      });
    }
    pushToast(isEn ? 'Proposal submitted!' : 'تم إرسال عرضك للعميل!', 'positive');
    return null;
  };

  const handleAcceptFreelanceBid = async (
    reqItem: FreelanceRequestRecord,
    bid: FreelanceBidRecord
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    if (reqItem.clientUid !== myUid) {
      return isEn ? 'Only the project owner can accept bids.' : 'صاحب المشروع فقط يقبل العروض.';
    }
    const price = roundU(bid.priceUollar);
    const curUollar = roundU(activeUser.uollarBalance ?? 0);
    if (!activeUser.isAdmin && curUollar < price) {
      return isEn
        ? `Insufficient uollar balance (need ${formatU(price)} uollar).`
        : `رصيد uollar غير كافٍ (تحتاج ${formatU(price)} uollar).`;
    }

    const nowIso = new Date().toISOString();
    const order: FreelanceOrderRecord = {
      id: `ford-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      requestId: reqItem.id,
      title: reqItem.title,
      category: reqItem.category,
      clientUid: myUid,
      clientName: activeUser.name,
      clientUsername: activeUser.username,
      freelancerUid: bid.freelancerUid,
      freelancerName: bid.freelancerName,
      freelancerUsername: bid.freelancerUsername,
      participantUids: [myUid, bid.freelancerUid],
      priceUollar: price,
      deliveryDays: bid.deliveryDays,
      brief: reqItem.description,
      clientTelegramUrl: reqItem.telegramUrl,
      clientWhatsappUrl: reqItem.whatsappUrl,
      freelancerTelegramUrl: bid.telegramUrl,
      freelancerWhatsappUrl: bid.whatsappUrl,
      freelancerWalletUrl: bid.walletUrl,
      status: 'pending',
      clientRefunded: false,
      freelancerPaid: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const isRemote =
      activeUser.authProvider === 'google' &&
      Boolean(auth.currentUser?.uid) &&
      remoteFreelanceRequests.some((r) => r.id === reqItem.id);

    if (isRemote) {
      try {
        await createFreelanceOrderFirestore(order);
        await updateFreelanceBidStatusFirestore(reqItem.id, bid.id, 'accepted');
        await updateFreelanceRequestStatusFirestore(reqItem.id, 'assigned');
      } catch (err) {
        console.error('handleAcceptFreelanceBid error:', err);
        return isEn ? 'Could not accept proposal right now.' : 'تعذر قبول العرض حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceOrders: [order, ...(prev.freelanceOrders ?? [])].slice(0, 100),
        freelanceRequests: (prev.freelanceRequests ?? []).map((r) =>
          r.id === reqItem.id ? { ...r, status: 'assigned', updatedAt: nowIso } : r
        ),
        freelanceBids: (prev.freelanceBids ?? []).map((b) =>
          b.requestId === reqItem.id && b.id === bid.id ? { ...b, status: 'accepted' } : b
        ),
      }));
    }

    const tx = makeTransaction({
      title: isEn
        ? `Freelance project: ${reqItem.title} (-${formatU(price)} uollar)`
        : `ترسية مشروع فري لانس: ${reqItem.title} (-${formatU(price)} uollar)`,
      type: 'transfer_out',
      amount: -price,
      note: 'uollar',
      counterparty: bid.freelancerUsername,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      uollarBalance: activeUser.isAdmin ? curUollar : roundU(curUollar - price),
      transactions: [tx, ...activeUser.transactions],
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [tx]);
    pushToast(isEn ? 'Bid accepted & funds reserved!' : 'تم قبول العرض وحجز المبلغ بأمان!', 'positive');
    return null;
  };

  const handleFreelancerAcceptOrder = async (
    order: FreelanceOrderRecord
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFreelanceOrders.some((o) => o.id === order.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateFreelanceOrderFirestore(order.id, { status: 'in_progress' });
      } catch (err) {
        console.error('accept order error:', err);
        return isEn ? 'Could not accept order.' : 'تعذر قبول الطلب.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceOrders: (prev.freelanceOrders ?? []).map((o) =>
          o.id === order.id
            ? { ...o, status: 'in_progress', updatedAt: new Date().toISOString() }
            : o
        ),
      }));
    }
    return null;
  };

  const handleCancelFreelanceOrder = async (
    order: FreelanceOrderRecord
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFreelanceOrders.some((o) => o.id === order.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateFreelanceOrderFirestore(order.id, { status: 'cancelled' });
      } catch (err) {
        console.error('cancel order error:', err);
        return isEn ? 'Could not cancel order.' : 'تعذر إلغاء الطلب.';
      }
    } else {
      setStore((prev) => {
        const nextUsers = { ...prev.users };
        const clientAcc = Object.values(nextUsers).find(
          (u) => toMemberUid(u.id) === order.clientUid
        );
        if (clientAcc && !clientAcc.isAdmin) {
          const amt = roundU(order.priceUollar);
          const refundTx = makeTransaction({
            title: isEn
              ? `Freelance refund: ${order.title} (+${formatU(amt)} uollar)`
              : `استرداد فري لانس: ${order.title} (+${formatU(amt)} uollar)`,
            type: 'transfer_in',
            amount: amt,
            note: 'uollar',
            counterparty: order.freelancerUsername,
          });
          nextUsers[clientAcc.id] = {
            ...clientAcc,
            uollarBalance: roundU((clientAcc.uollarBalance ?? 0) + amt),
            transactions: [refundTx, ...clientAcc.transactions],
          };
        }
        return {
          ...prev,
          users: nextUsers,
          freelanceOrders: (prev.freelanceOrders ?? []).map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status: 'cancelled',
                  clientRefunded: true,
                  updatedAt: new Date().toISOString(),
                }
              : o
          ),
        };
      });
    }
    return null;
  };

  const handleDeliverFreelanceOrder = async (
    input: DeliverFreelanceOrderInput
  ): Promise<string | null> => {
    if (!activeUser) return null;
    if (!input.watermarkConfirmed) {
      return isEn
        ? 'You must confirm the delivered preview carries a watermark.'
        : 'يجب التأكيد أن النسخة المرسلة للمعاينة تحتوي على علامة مائية.';
    }
    const cleanPreviewLink = input.previewLink?.trim() || undefined;
    const cleanPreviewImage = input.previewImage?.trim() || undefined;
    if (!cleanPreviewImage && !cleanPreviewLink) {
      return isEn
        ? 'Upload a watermarked preview image or provide a preview link.'
        : 'ارفع صورة معاينة بعلامة مائية أو أضف رابط معاينة.';
    }
    if (cleanPreviewLink && !isValidSafeHttpsUrl(cleanPreviewLink)) {
      return isEn
        ? 'Preview link must start with https://'
        : 'رابط المعاينة يجب أن يبدأ بـ https://';
    }
    if (cleanPreviewImage && cleanPreviewImage.length > 48000) {
      return isEn
        ? 'Watermarked preview image is too large.'
        : 'حجم صورة المعاينة كبير جداً.';
    }
    const cleanWallet = input.walletUrl.trim();
    if (!cleanWallet || !isValidSafeHttpsUrl(cleanWallet)) {
      return isEn
        ? 'A valid wallet link starting with https:// is required.'
        : 'رابط محفظتك مطلوب ويجب أن يبدأ بـ https://.';
    }

    const isRemote = remoteFreelanceOrders.some((o) => o.id === input.order.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateFreelanceOrderFirestore(input.order.id, {
          status: 'delivered',
          deliveryNote: input.note,
          previewImage: cleanPreviewImage,
          previewLink: cleanPreviewLink,
          watermarkConfirmed: true,
          freelancerWalletUrl: cleanWallet,
        });
      } catch (err) {
        console.error('deliver order error:', err);
        return isEn ? 'Could not deliver preview.' : 'تعذر إرسال المعاينة.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceOrders: (prev.freelanceOrders ?? []).map((o) =>
          o.id === input.order.id
            ? {
                ...o,
                status: 'delivered',
                deliveryNote: input.note,
                previewImage: cleanPreviewImage,
                previewLink: cleanPreviewLink,
                watermarkConfirmed: true,
                freelancerWalletUrl: cleanWallet,
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      }));
    }
    pushToast(
      isEn
        ? 'Watermarked preview sent to client!'
        : 'تم إرسال المعاينة بالعلامة المائية لصاحب الخدمة!',
      'positive'
    );
    return null;
  };

  const handleApproveFreelanceOrderUollar = async (
    order: FreelanceOrderRecord
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFreelanceOrders.some((o) => o.id === order.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateFreelanceOrderFirestore(order.id, {
          status: 'completed',
          paymentMethod: 'uollar',
        });
      } catch (err) {
        console.error('approve uollar order error:', err);
        return isEn ? 'Could not complete order.' : 'تعذر اعتماد الدفع بـ uollar.';
      }
    } else {
      setStore((prev) => {
        const nextUsers = { ...prev.users };
        const sellerAcc = Object.values(nextUsers).find(
          (u) => toMemberUid(u.id) === order.freelancerUid
        );
        if (sellerAcc && !sellerAcc.isAdmin) {
          const amt = roundU(order.priceUollar);
          const payoutTx = makeTransaction({
            title: isEn
              ? `Freelance payout: ${order.title} (+${formatU(amt)} uollar)`
              : `أرباح فري لانس: ${order.title} (+${formatU(amt)} uollar)`,
            type: 'transfer_in',
            amount: amt,
            note: 'uollar',
            counterparty: order.clientUsername,
          });
          nextUsers[sellerAcc.id] = {
            ...sellerAcc,
            uollarBalance: roundU((sellerAcc.uollarBalance ?? 0) + amt),
            transactions: [payoutTx, ...sellerAcc.transactions],
          };
        }
        return {
          ...prev,
          users: nextUsers,
          freelanceOrders: (prev.freelanceOrders ?? []).map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status: 'completed',
                  paymentMethod: 'uollar',
                  freelancerPaid: true,
                  updatedAt: new Date().toISOString(),
                }
              : o
          ),
          freelanceServices: order.serviceId
            ? (prev.freelanceServices ?? []).map((s) =>
                s.id === order.serviceId
                  ? { ...s, completedCount: s.completedCount + 1 }
                  : s
              )
            : prev.freelanceServices,
        };
      });
    }
    pushToast(
      isEn
        ? 'Paid in uollar! Ask the freelancer for the clean final file.'
        : 'تم الدفع بـ uollar وتحويل المبلغ للمستقل! انتظر رابط النسخة النهائية بدون علامة مائية.',
      'positive'
    );
    return null;
  };

  const handleSubmitRealMoneyPayment = async (
    order: FreelanceOrderRecord,
    proofNote: string
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const cleanProof = proofNote.trim().slice(0, 400);
    const isRemote = remoteFreelanceOrders.some((o) => o.id === order.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateFreelanceOrderFirestore(order.id, {
          status: 'payment_pending_confirm',
          paymentMethod: 'real_money',
          paymentProofNote: cleanProof || undefined,
        });
      } catch (err) {
        console.error('submit real money payment error:', err);
        return isEn
          ? 'Could not record payment notice.'
          : 'تعذر إرسال إشعار التحويل حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceOrders: (prev.freelanceOrders ?? []).map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'payment_pending_confirm',
                paymentMethod: 'real_money',
                paymentProofNote: cleanProof || undefined,
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      }));
    }
    pushToast(
      isEn
        ? 'Sent! Waiting for freelancer to confirm real-money transfer.'
        : 'تم إرسال إشعار التحويل! بانتظار تأكيد استلام الفلوس الحقيقية من صاحب المهمة.',
      'positive'
    );
    return null;
  };

  const handleConfirmRealMoneyReceived = async (
    order: FreelanceOrderRecord,
    finalLink?: string
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const cleanLink = finalLink?.trim() || undefined;
    if (cleanLink && !isValidSafeHttpsUrl(cleanLink)) {
      return isEn
        ? 'Final delivery link must start with https://'
        : 'رابط النسخة النهائية يجب أن يبدأ بـ https://';
    }
    const isRemote = remoteFreelanceOrders.some((o) => o.id === order.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateFreelanceOrderFirestore(order.id, {
          status: 'completed',
          freelancerPaid: true,
          deliveryLink: cleanLink,
        });
        if (order.serviceId) {
          void incrementFreelanceServiceCompletedFirestore(order.serviceId);
        }
      } catch (err) {
        console.error('confirm real money received error:', err);
        return isEn
          ? 'Could not confirm receipt.'
          : 'تعذر تأكيد استلام المبلغ حالياً.';
      }
    } else {
      setStore((prev) => {
        const nextUsers = { ...prev.users };
        const clientAcc = Object.values(nextUsers).find(
          (u) => toMemberUid(u.id) === order.clientUid
        );
        if (clientAcc && !clientAcc.isAdmin) {
          const amt = roundU(order.priceUollar);
          const refundTx = makeTransaction({
            title: isEn
              ? `Freelance escrow refund (paid via real money): ${order.title} (+${formatU(amt)} uollar)`
              : `استرداد ضمان فري لانس (تم الدفع بفلوس حقيقية): ${order.title} (+${formatU(amt)} uollar)`,
            type: 'transfer_in',
            amount: amt,
            note: 'uollar',
            counterparty: order.freelancerUsername,
          });
          nextUsers[clientAcc.id] = {
            ...clientAcc,
            uollarBalance: roundU((clientAcc.uollarBalance ?? 0) + amt),
            transactions: [refundTx, ...clientAcc.transactions],
          };
        }
        return {
          ...prev,
          users: nextUsers,
          freelanceOrders: (prev.freelanceOrders ?? []).map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status: 'completed',
                  freelancerPaid: true,
                  clientRefunded: true,
                  deliveryLink: cleanLink ?? o.deliveryLink,
                  updatedAt: new Date().toISOString(),
                }
              : o
          ),
          freelanceServices: order.serviceId
            ? (prev.freelanceServices ?? []).map((s) =>
                s.id === order.serviceId
                  ? { ...s, completedCount: s.completedCount + 1 }
                  : s
              )
            : prev.freelanceServices,
        };
      });
    }
    pushToast(
      isEn
        ? 'Confirmed! Client escrow uollar will be refunded automatically.'
        : 'تم التأكيد! سيتم رد uollar المحجوز لصاحب الخدمة تلقائياً.',
      'positive'
    );
    return null;
  };

  const handleRejectRealMoneyReceived = async (
    order: FreelanceOrderRecord
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFreelanceOrders.some((o) => o.id === order.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateFreelanceOrderFirestore(order.id, { status: 'delivered' });
      } catch (err) {
        console.error('reject real money received error:', err);
        return isEn ? 'Could not update order status.' : 'تعذر تحديث حالة الطلب.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceOrders: (prev.freelanceOrders ?? []).map((o) =>
          o.id === order.id
            ? { ...o, status: 'delivered', updatedAt: new Date().toISOString() }
            : o
        ),
      }));
    }
    pushToast(
      isEn
        ? 'Order returned to preview state until payment is verified.'
        : 'تم إعادة الطلب لحالة المعاينة لحين التحقق من التحويل.',
      'neutral'
    );
    return null;
  };

  const handleSendFinalDeliveryLink = async (
    order: FreelanceOrderRecord,
    finalLink: string
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const cleanLink = finalLink.trim();
    if (!cleanLink || !isValidSafeHttpsUrl(cleanLink)) {
      return isEn
        ? 'Final delivery link must start with https://'
        : 'رابط النسخة النهائية يجب أن يبدأ بـ https://';
    }
    const isRemote = remoteFreelanceOrders.some((o) => o.id === order.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await updateFreelanceOrderFirestore(order.id, { deliveryLink: cleanLink });
      } catch (err) {
        console.error('send final delivery link error:', err);
        return isEn ? 'Could not send final link.' : 'تعذر إرسال الرابط النهائي.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        freelanceOrders: (prev.freelanceOrders ?? []).map((o) =>
          o.id === order.id
            ? { ...o, deliveryLink: cleanLink, updatedAt: new Date().toISOString() }
            : o
        ),
      }));
    }
    pushToast(
      isEn
        ? 'Clean final delivery link shared!'
        : 'تم إرسال رابط النسخة النهائية بدون علامة مائية!',
      'positive'
    );
    return null;
  };

  // Digital Products Storefront Handlers
  const handleCreateDigitalProduct = async (
    input: CreateDigitalProductInput
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const price = roundU(input.priceUollar);
    if (price < DIGITAL_PRODUCT_MIN_UOLLAR || price > DIGITAL_PRODUCT_MAX_UOLLAR) {
      return isEn
        ? `Price must be between ${DIGITAL_PRODUCT_MIN_UOLLAR} and ${DIGITAL_PRODUCT_MAX_UOLLAR} uollar.`
        : `السعر يجب أن يكون بين ${DIGITAL_PRODUCT_MIN_UOLLAR} و ${DIGITAL_PRODUCT_MAX_UOLLAR} uollar.`;
    }
    const cleanDownload = input.downloadUrl.trim();
    if (!cleanDownload || !isValidSafeHttpsUrl(cleanDownload)) {
      return isEn
        ? 'A valid download link starting with https:// is required.'
        : 'رابط التحميل مطلوب ويجب أن يبدأ بـ https://.';
    }
    if (input.previewUrl && !isValidSafeHttpsUrl(input.previewUrl)) {
      return isEn
        ? 'Preview link must start with https://'
        : 'رابط المعاينة يجب أن يبدأ بـ https://';
    }
    if (input.coverImage && input.coverImage.length > 48000) {
      return isEn ? 'Cover image is too large.' : 'حجم الصورة المصغرة كبير جداً.';
    }

    const myUid = toMemberUid(activeUser.id);
    const nowIso = new Date().toISOString();
    const productId = `dprd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const product: DigitalProductRecord = {
      id: productId,
      sellerUid: myUid,
      sellerName: activeUser.name,
      sellerUsername: activeUser.username,
      sellerAvatar:
        activeUser.avatar && activeUser.avatar.length <= 32000
          ? activeUser.avatar
          : undefined,
      storeName: activeUser.storeName?.trim().slice(0, 60) || undefined,
      title: input.title.trim().slice(0, 100),
      category: input.category,
      description: input.description.trim().slice(0, 1000),
      priceUollar: price,
      coverImage: input.coverImage,
      previewUrl: input.previewUrl?.trim() || undefined,
      active: true,
      salesCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const secret: DigitalProductSecret = {
      productId,
      sellerUid: myUid,
      downloadUrl: cleanDownload,
      accessNote: input.accessNote?.trim().slice(0, 500) || undefined,
      updatedAt: nowIso,
    };

    if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await createDigitalProductFirestore(product, secret);
      } catch (err) {
        console.error('createDigitalProductFirestore error:', err);
        return isEn
          ? 'Could not publish product right now.'
          : 'تعذر نشر المنتج الرقمي حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        digitalProducts: [product, ...(prev.digitalProducts ?? [])].slice(0, 100),
        digitalProductSecrets: {
          ...(prev.digitalProductSecrets ?? {}),
          [productId]: secret,
        },
      }));
    }
    pushToast(
      isEn ? 'Digital product published in store!' : 'تم نشر منتجك الرقمي في المتجر!',
      'positive'
    );
    return null;
  };

  const handleToggleDigitalProductActive = async (
    product: DigitalProductRecord,
    active: boolean
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteDigitalProducts.some((p) => p.id === product.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await toggleDigitalProductActiveFirestore(product.id, active);
      } catch (err) {
        console.error('toggleDigitalProductActiveFirestore error:', err);
        return isEn ? 'Could not update product.' : 'تعذر تحديث المنتج.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        digitalProducts: (prev.digitalProducts ?? []).map((p) =>
          p.id === product.id
            ? { ...p, active, updatedAt: new Date().toISOString() }
            : p
        ),
      }));
    }
    pushToast(
      active
        ? isEn
          ? 'Product activated.'
          : 'تم تفعيل عرض المنتج.'
        : isEn
        ? 'Product paused.'
        : 'تم إيقاف عرض المنتج مؤقتاً.',
      'positive'
    );
    return null;
  };

  const handleDeleteDigitalProduct = async (
    product: DigitalProductRecord
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteDigitalProducts.some((p) => p.id === product.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await deleteDigitalProductFirestore(product.id);
      } catch (err) {
        console.error('deleteDigitalProductFirestore error:', err);
        return isEn ? 'Could not delete product.' : 'تعذر حذف المنتج.';
      }
    } else {
      setStore((prev) => {
        const nextSecrets = { ...(prev.digitalProductSecrets ?? {}) };
        delete nextSecrets[product.id];
        return {
          ...prev,
          digitalProducts: (prev.digitalProducts ?? []).filter((p) => p.id !== product.id),
          digitalProductSecrets: nextSecrets,
        };
      });
    }
    pushToast(isEn ? 'Product removed.' : 'تم حذف المنتج من المتجر.', 'positive');
    return null;
  };

  const handlePurchaseDigitalProduct = async (
    product: DigitalProductRecord
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    if (product.sellerUid === myUid) {
      return isEn
        ? 'You cannot buy your own product.'
        : 'لا يمكنك شراء منتجك بنفسك.';
    }
    const orderId = `${myUid}_${product.id}`;
    const alreadyOwned =
      remoteDigitalOrders.some((o) => o.id === orderId) ||
      (storeRef.current.digitalOrders ?? []).some((o) => o.id === orderId);
    if (alreadyOwned) {
      return isEn
        ? 'You already own this product.'
        : 'أنت تمتلك هذا المنتج بالفعل.';
    }
    const price = roundU(product.priceUollar);
    const curUollar = roundU(activeUser.uollarBalance ?? 0);
    if (!activeUser.isAdmin && curUollar < price) {
      return isEn
        ? `Insufficient uollar balance (need ${formatU(price)} uollar).`
        : `رصيد uollar غير كافٍ (تحتاج ${formatU(price)} uollar).`;
    }

    const nowIso = new Date().toISOString();
    const order: DigitalOrderRecord = {
      id: orderId,
      productId: product.id,
      title: product.title,
      category: product.category,
      buyerUid: myUid,
      buyerName: activeUser.name,
      buyerUsername: activeUser.username,
      sellerUid: product.sellerUid,
      sellerName: product.sellerName,
      sellerUsername: product.sellerUsername,
      participantUids: [myUid, product.sellerUid],
      priceUollar: price,
      sellerPaid: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const isRemote =
      activeUser.authProvider === 'google' &&
      Boolean(auth.currentUser?.uid) &&
      remoteDigitalProducts.some((p) => p.id === product.id);

    if (isRemote) {
      try {
        await purchaseDigitalProductFirestore(order);
      } catch (err) {
        console.error('purchaseDigitalProductFirestore error:', err);
        return isEn
          ? 'Could not complete purchase right now.'
          : 'تعذر إتمام الشراء حالياً.';
      }
    } else {
      setStore((prev) => {
        const nextUsers = { ...prev.users };
        const sellerAcc = Object.values(nextUsers).find(
          (u) => toMemberUid(u.id) === product.sellerUid
        );
        if (sellerAcc && !sellerAcc.isAdmin) {
          const saleTx = makeTransaction({
            title: isEn
              ? `Digital product sale: ${product.title} (+${formatU(price)} uollar)`
              : `بيع منتج رقمي: ${product.title} (+${formatU(price)} uollar)`,
            type: 'transfer_in',
            amount: price,
            note: 'uollar',
            counterparty: activeUser.username,
          });
          nextUsers[sellerAcc.id] = {
            ...sellerAcc,
            uollarBalance: roundU((sellerAcc.uollarBalance ?? 0) + price),
            transactions: [saleTx, ...sellerAcc.transactions],
          };
        }
        return {
          ...prev,
          users: nextUsers,
          digitalProducts: (prev.digitalProducts ?? []).map((p) =>
            p.id === product.id
              ? { ...p, salesCount: p.salesCount + 1, updatedAt: nowIso }
              : p
          ),
          digitalOrders: [{ ...order, sellerPaid: true }, ...(prev.digitalOrders ?? [])].slice(
            0,
            120
          ),
        };
      });
    }

    const buyTx = makeTransaction({
      title: isEn
        ? `Digital product: ${product.title} (-${formatU(price)} uollar)`
        : `شراء منتج رقمي: ${product.title} (-${formatU(price)} uollar)`,
      type: 'transfer_out',
      amount: -price,
      note: 'uollar',
      counterparty: product.sellerUsername,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      uollarBalance: activeUser.isAdmin ? curUollar : roundU(curUollar - price),
      transactions: [buyTx, ...activeUser.transactions],
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [buyTx]);
    playSoundEffect('reward', activeUser.preferences?.soundEnabled ?? true);
    pushToast(
      isEn
        ? 'Purchased! Opening your download link...'
        : 'تم الشراء بنجاح! تم فتح رابط التحميل في مشترياتك.',
      'positive'
    );
    return null;
  };

  const handleFetchDigitalProductSecret = async (
    productId: string
  ): Promise<DigitalProductSecret | null> => {
    const isRemote = remoteDigitalProducts.some((p) => p.id === productId);
    if (isRemote && activeUser?.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        return await fetchDigitalProductSecretFirestore(productId);
      } catch (err) {
        console.error('fetchDigitalProductSecretFirestore error:', err);
        return null;
      }
    }
    return storeRef.current.digitalProductSecrets?.[productId] ?? null;
  };

  // Developer Games Marketplace Handlers
  const handleCreateDevGame = async (
    input: CreateDevGameInput
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const langMeta = getDevGameLanguageMeta(input.language);
    const price = roundU(input.priceUollar);
    if (!Number.isFinite(price) || price < 1 || price > langMeta.maxUollar) {
      return isEn
        ? `Price for ${langMeta.en} must be between 1 and ${langMeta.maxUollar} uollar.`
        : `السعر للغة ${langMeta.ar} يجب أن يكون بين 1 و ${langMeta.maxUollar} uollar.`;
    }
    const cleanCode = input.sourceCode?.trim() || '';
    const cleanDownload = input.downloadUrl?.trim() || '';
    const cleanApkUrl = input.apkUrl?.trim() || '';
    const cleanExeUrl = input.exeUrl?.trim() || '';
    if (!cleanCode && !cleanDownload && !cleanApkUrl && !cleanExeUrl) {
      return isEn
        ? 'Provide an APK link, an EXE link, inline source code, or a protected download link.'
        : 'يجب إدخال رابط ملف APK أو EXE أو الكود المصدري أو رابط تحميل محمي.';
    }
    if (cleanCode && (cleanCode.length < 10 || cleanCode.length > 60000)) {
      return isEn
        ? 'Source code length must be between 10 and 60,000 characters.'
        : 'طول الكود يجب أن يكون بين 10 و 60,000 حرف.';
    }
    if (cleanDownload && !isValidSafeHttpsUrl(cleanDownload)) {
      return isEn
        ? 'Protected download link must start with https://'
        : 'رابط التحميل المحمي يجب أن يبدأ بـ https://';
    }
    if (cleanApkUrl && !isValidSafeHttpsUrl(cleanApkUrl)) {
      return isEn
        ? 'Protected APK download link must start with https://'
        : 'رابط تحميل ملف APK يجب أن يبدأ بـ https://';
    }
    if (cleanExeUrl && !isValidSafeHttpsUrl(cleanExeUrl)) {
      return isEn
        ? 'Protected EXE download link must start with https://'
        : 'رابط تحميل ملف EXE يجب أن يبدأ بـ https://';
    }
    if (
      input.apkPackageName &&
      !/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(input.apkPackageName.trim())
    ) {
      return isEn
        ? 'Invalid Android package ID (example: com.studio.mygame).'
        : 'معرّف الحزمة غير صالح (مثال: com.studio.mygame).';
    }
    if (input.demoUrl && !isValidSafeHttpsUrl(input.demoUrl)) {
      return isEn
        ? 'Demo link must start with https://'
        : 'رابط التجربة يجب أن يبدأ بـ https://';
    }
    if (input.coverImage && input.coverImage.length > 48000) {
      return isEn ? 'Profile image is too large.' : 'حجم صورة البروفايل كبير جداً.';
    }

    const itemType = input.itemType === 'app' ? 'app' : 'game';
    const releaseFormat =
      input.releaseFormat ||
      (cleanApkUrl && cleanExeUrl
        ? 'both'
        : cleanApkUrl
        ? 'apk'
        : cleanExeUrl
        ? 'exe'
        : 'source');

    const myUid = toMemberUid(activeUser.id);
    const nowIso = new Date().toISOString();
    const gameId = `dgam-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const game: DevGameRecord = {
      id: gameId,
      sellerUid: myUid,
      sellerName: activeUser.name,
      sellerUsername: activeUser.username,
      sellerAvatar:
        activeUser.avatar && activeUser.avatar.length <= 32000
          ? activeUser.avatar
          : undefined,
      title: input.title.trim().slice(0, 100),
      itemType,
      releaseFormat,
      language: input.language,
      description: input.description.trim().slice(0, 1000),
      controlsNote: input.controlsNote?.trim().slice(0, 240) || undefined,
      priceUollar: price,
      coverImage: input.coverImage,
      demoUrl: input.demoUrl?.trim() || undefined,
      hasInlineCode: Boolean(cleanCode),
      hasDownloadLink: Boolean(cleanDownload),
      hasApk: Boolean(cleanApkUrl),
      apkFileName: cleanApkUrl ? input.apkFileName?.trim().slice(0, 120) || undefined : undefined,
      apkSizeBytes: cleanApkUrl && input.apkSizeBytes ? Math.floor(input.apkSizeBytes) : undefined,
      apkVersion: cleanApkUrl ? input.apkVersion?.trim().slice(0, 32) || undefined : undefined,
      apkPackageName: cleanApkUrl
        ? input.apkPackageName?.trim().slice(0, 120) || undefined
        : undefined,
      apkSha256:
        cleanApkUrl && input.apkSha256 && /^[a-fA-F0-9]{64}$/.test(input.apkSha256)
          ? input.apkSha256.toLowerCase()
          : undefined,
      hasExe: Boolean(cleanExeUrl),
      exeFileName: cleanExeUrl ? input.exeFileName?.trim().slice(0, 120) || undefined : undefined,
      exeSizeBytes: cleanExeUrl && input.exeSizeBytes ? Math.floor(input.exeSizeBytes) : undefined,
      exeVersion: cleanExeUrl ? input.exeVersion?.trim().slice(0, 32) || undefined : undefined,
      exeSha256:
        cleanExeUrl && input.exeSha256 && /^[a-fA-F0-9]{64}$/.test(input.exeSha256)
          ? input.exeSha256.toLowerCase()
          : undefined,
      active: true,
      salesCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const secret: DevGameSecret = {
      gameId,
      sellerUid: myUid,
      sourceCode: cleanCode || undefined,
      downloadUrl: cleanDownload || undefined,
      apkUrl: cleanApkUrl || undefined,
      exeUrl: cleanExeUrl || undefined,
      accessNote: input.accessNote?.trim().slice(0, 500) || undefined,
      updatedAt: nowIso,
    };

    if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await createDevGameFirestore(game, secret);
      } catch (err) {
        console.error('createDevGameFirestore error:', err);
        return isEn
          ? 'Could not publish right now.'
          : 'تعذر النشر حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        devGames: [game, ...(prev.devGames ?? [])].slice(0, 100),
        devGameSecrets: {
          ...(prev.devGameSecrets ?? {}),
          [gameId]: secret,
        },
      }));
    }
    pushToast(
      itemType === 'app'
        ? isEn
          ? 'Your app is now live in the store!'
          : 'تم نشر تطبيقك في المتجر!'
        : isEn
        ? 'Your game is now live in the store!'
        : 'تم نشر لعبتك في المتجر!',
      'positive'
    );
    return null;
  };

  const handleToggleDevGameActive = async (
    game: DevGameRecord,
    active: boolean
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteDevGames.some((g) => g.id === game.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await toggleDevGameActiveFirestore(game.id, active);
      } catch (err) {
        console.error('toggleDevGameActiveFirestore error:', err);
        return isEn ? 'Could not update game.' : 'تعذر تحديث حالة اللعبة.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        devGames: (prev.devGames ?? []).map((g) =>
          g.id === game.id ? { ...g, active, updatedAt: new Date().toISOString() } : g
        ),
      }));
    }
    pushToast(
      active
        ? isEn
          ? 'Game listing activated.'
          : 'تم تفعيل عرض اللعبة.'
        : isEn
        ? 'Game listing paused.'
        : 'تم إيقاف عرض اللعبة مؤقتاً.',
      'positive'
    );
    return null;
  };

  const handleDeleteDevGame = async (game: DevGameRecord): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteDevGames.some((g) => g.id === game.id);
    if (isRemote && activeUser.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        await deleteDevGameFirestore(game.id);
      } catch (err) {
        console.error('deleteDevGameFirestore error:', err);
        return isEn ? 'Could not delete game.' : 'تعذر حذف اللعبة.';
      }
    } else {
      setStore((prev) => {
        const nextSecrets = { ...(prev.devGameSecrets ?? {}) };
        delete nextSecrets[game.id];
        return {
          ...prev,
          devGames: (prev.devGames ?? []).filter((g) => g.id !== game.id),
          devGameSecrets: nextSecrets,
        };
      });
    }
    pushToast(isEn ? 'Game removed from store.' : 'تم حذف اللعبة من السوق.', 'positive');
    return null;
  };

  const handlePurchaseDevGame = async (game: DevGameRecord): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    if (game.sellerUid === myUid) {
      return isEn
        ? 'You cannot buy your own game.'
        : 'لا يمكنك شراء لعبتك بنفسك.';
    }
    const orderId = `${myUid}_${game.id}`;
    const alreadyOwned =
      remoteDevGameOrders.some((o) => o.id === orderId) ||
      (storeRef.current.devGameOrders ?? []).some((o) => o.id === orderId);
    if (alreadyOwned) {
      return isEn ? 'You already own this game.' : 'أنت تمتلك هذه اللعبة بالفعل.';
    }
    const price = roundU(game.priceUollar);
    const curUollar = roundU(activeUser.uollarBalance ?? 0);
    if (!activeUser.isAdmin && curUollar < price) {
      return isEn
        ? `Insufficient uollar balance (need ${formatU(price)} uollar).`
        : `رصيد uollar غير كافٍ (تحتاج ${formatU(price)} uollar).`;
    }

    const nowIso = new Date().toISOString();
    const order: DevGameOrderRecord = {
      id: orderId,
      gameId: game.id,
      title: game.title,
      language: game.language,
      buyerUid: myUid,
      buyerName: activeUser.name,
      buyerUsername: activeUser.username,
      sellerUid: game.sellerUid,
      sellerName: game.sellerName,
      sellerUsername: game.sellerUsername,
      participantUids: [myUid, game.sellerUid],
      priceUollar: price,
      sellerPaid: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const isRemote =
      activeUser.authProvider === 'google' &&
      Boolean(auth.currentUser?.uid) &&
      remoteDevGames.some((g) => g.id === game.id);

    if (isRemote) {
      try {
        await purchaseDevGameFirestore(order);
      } catch (err) {
        console.error('purchaseDevGameFirestore error:', err);
        return isEn
          ? 'Could not complete purchase right now.'
          : 'تعذر إتمام شراء اللعبة حالياً.';
      }
    } else {
      setStore((prev) => {
        const nextUsers = { ...prev.users };
        const sellerAcc = Object.values(nextUsers).find(
          (u) => toMemberUid(u.id) === game.sellerUid
        );
        if (sellerAcc && !sellerAcc.isAdmin) {
          const saleTx = makeTransaction({
            title: isEn
              ? `Game sale: ${game.title} (+${formatU(price)} uollar)`
              : `بيع لعبة: ${game.title} (+${formatU(price)} uollar)`,
            type: 'transfer_in',
            amount: price,
            note: 'uollar',
            counterparty: activeUser.username,
          });
          nextUsers[sellerAcc.id] = {
            ...sellerAcc,
            uollarBalance: roundU((sellerAcc.uollarBalance ?? 0) + price),
            transactions: [saleTx, ...sellerAcc.transactions],
          };
        }
        return {
          ...prev,
          users: nextUsers,
          devGames: (prev.devGames ?? []).map((g) =>
            g.id === game.id
              ? { ...g, salesCount: g.salesCount + 1, updatedAt: nowIso }
              : g
          ),
          devGameOrders: [{ ...order, sellerPaid: true }, ...(prev.devGameOrders ?? [])].slice(
            0,
            120
          ),
        };
      });
    }

    const buyTx = makeTransaction({
      title: isEn
        ? `Bought game: ${game.title} (-${formatU(price)} uollar)`
        : `شراء لعبة: ${game.title} (-${formatU(price)} uollar)`,
      type: 'transfer_out',
      amount: -price,
      note: 'uollar',
      counterparty: game.sellerUsername,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      uollarBalance: activeUser.isAdmin ? curUollar : roundU(curUollar - price),
      transactions: [buyTx, ...activeUser.transactions],
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [buyTx]);
    playSoundEffect('reward', activeUser.preferences?.soundEnabled ?? true);
    pushToast(
      isEn
        ? 'Game purchased! Unlocked in your library.'
        : 'تم شراء اللعبة! الكود والتشغيل الفوري متاحان في مكتبتك.',
      'positive'
    );
    return null;
  };

  const handleFetchDevGameSecret = async (
    gameId: string
  ): Promise<DevGameSecret | null> => {
    const isRemote = remoteDevGames.some((g) => g.id === gameId);
    if (isRemote && activeUser?.authProvider === 'google' && auth.currentUser?.uid) {
      try {
        return await fetchDevGameSecretFirestore(gameId);
      } catch (err) {
        console.error('fetchDevGameSecretFirestore error:', err);
        return null;
      }
    }
    return storeRef.current.devGameSecrets?.[gameId] ?? null;
  };

  // Transfer Handler
  const handleSubmitTransfer = async (
    params: TransferPayload
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const cleanTarget = params.recipientUsername.replace(/^@/, '').trim().toLowerCase();
    const isAdminSender = Boolean(activeUser.isAdmin);
    const cleanAmount = roundU(params.amount);

    if (!cleanTarget || isAdminUsername(cleanTarget)) {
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
    const totalSenderDeduction = roundU(cleanAmount + extraHighlightFee);

    if (!isAdminSender && totalSenderDeduction > activeUser.balance) {
      return isEn ? 'Insufficient available balance.' : 'الرصيد المتاح غير كافٍ.';
    }

    const targetUser = Object.values(store.users).find(
      (u) => u.username.toLowerCase() === cleanTarget
    );
    const targetRemoteMember = !targetUser
      ? remoteMemberProfiles.find((m) => m.username.toLowerCase() === cleanTarget)
      : undefined;

    if (!targetUser && !targetRemoteMember && !isAdminSender) {
      return isEn
        ? `Transfer failed: Account @${cleanTarget} was not found. Please verify the username first.`
        : `تعذر الإرسال: الحساب @${cleanTarget} غير موجود. يرجى التحقق من وجود الحساب أولاً.`;
    }

    const recipientLabel = targetUser?.username || targetRemoteMember?.username || cleanTarget;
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
          ? `Sent ${formatU(cleanAmount)} U to @${recipientLabel} (video watch required)${
              params.note ? ` · ${params.note}` : ''
            }`
          : `Sent ${formatU(cleanAmount)} U to @${recipientLabel}${
              params.note ? ` · ${params.note}` : ''
            }`
        : isConditional
        ? `أرسل ${formatU(cleanAmount)} U إلى @${recipientLabel} بشرط مشاهدة فيديو${
            params.note ? ` · ${params.note}` : ''
          }`
        : `أرسل ${formatU(cleanAmount)} U إلى @${recipientLabel}${
            params.note ? ` · ${params.note}` : ''
          }`,
      highlighted: Boolean(params.highlighted),
      amount: cleanAmount,
      recipientUsername: recipientLabel,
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
        toUserId: targetUser?.id,
        toUsername: recipientLabel,
        toName: targetUser?.name || targetRemoteMember?.name || recipientLabel,
        amount: cleanAmount,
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
          ? `Conditional video transfer to @${recipientLabel}${
              extraHighlightFee > 0 ? ' + Public highlight' : ''
            }`
          : `تحويل مشروط بمشاهدة فيديو إلى @${recipientLabel}${
              extraHighlightFee > 0 ? ' + تمييز عام' : ''
            }`,
        type: 'conditional_out',
        amount: -totalSenderDeduction,
        counterparty: recipientLabel,
      });

      const nextSender: UserAccount = {
        ...activeUser,
        balance: isAdminSender
          ? activeUser.balance
          : roundU(activeUser.balance - totalSenderDeduction),
        cosmetics: nextCosmetics,
        transactions: [txOut, ...activeUser.transactions],
      };

      const publicPost = buildPublicTransferPost(true);

      setStore((prev) => {
        const curCommunity = prev.community ?? DEFAULT_COMMUNITY_STATE;
        if (isAdminSender) {
          return {
            ...prev,
            conditionalTransfers: [newConditional, ...prev.conditionalTransfers],
            community: {
              ...curCommunity,
              posts: [publicPost, ...curCommunity.posts].slice(0, 80),
            },
          };
        }
        const sender = prev.users[activeUser.id];
        if (!sender || sender.balance < totalSenderDeduction) return prev;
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

      if (isAdminSender) {
        setAdminSession(nextSender);
      } else {
        syncGoogleUser(nextSender, [txOut]);
        if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
          void publishCommunityPostToFirestore(auth.currentUser.uid, publicPost).catch(
            console.error
          );
        }
      }
      playSoundEffect('transfer', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? `Sent ${formatU(cleanAmount)} U to @${recipientLabel} (video watch required)`
          : `تم إرسال ${formatU(cleanAmount)} U إلى @${recipientLabel} بشرط مشاهدة الفيديو`,
        'positive'
      );
      return null;
    }

    const txOut = makeTransaction({
      title: isEn
        ? params.note
          ? `Transfer to @${recipientLabel} (${params.note})${
              extraHighlightFee > 0 ? ' + Public highlight' : ''
            }`
          : `Sent U to @${recipientLabel}${
              extraHighlightFee > 0 ? ' + Public highlight' : ''
            }`
        : params.note
        ? `تحويل إلى @${recipientLabel} (${params.note})${
            extraHighlightFee > 0 ? ' + تمييز عام' : ''
          }`
        : `تحويل U إلى @${recipientLabel}${
            extraHighlightFee > 0 ? ' + تمييز عام' : ''
          }`,
      type: 'transfer_out',
      amount: -totalSenderDeduction,
      counterparty: recipientLabel,
    });
    const nextSender: UserAccount = {
      ...activeUser,
      balance: isAdminSender
        ? activeUser.balance
        : roundU(activeUser.balance - totalSenderDeduction),
      cosmetics: nextCosmetics,
      transactions: [txOut, ...activeUser.transactions],
    };

    const publicPost = buildPublicTransferPost(false);

    if (!targetUser || targetUser?.authProvider === 'google') {
      const queued: PendingDirectTransfer = {
        id: `pdt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromUsername: activeUser.username,
        toUsername: recipientLabel,
        amount: cleanAmount,
        note: params.note || undefined,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => {
        const curCommunity = prev.community ?? DEFAULT_COMMUNITY_STATE;
        if (isAdminSender) {
          return {
            ...prev,
            pendingDirectTransfers: [queued, ...prev.pendingDirectTransfers],
            community: {
              ...curCommunity,
              posts: [publicPost, ...curCommunity.posts].slice(0, 80),
            },
          };
        }
        const sender = prev.users[activeUser.id];
        if (!sender || sender.balance < totalSenderDeduction) return prev;
        return {
          ...prev,
          pendingDirectTransfers: [queued, ...prev.pendingDirectTransfers],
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
      if (isAdminSender) {
        setAdminSession(nextSender);
      } else {
        syncGoogleUser(nextSender, [txOut]);
        if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
          void publishCommunityPostToFirestore(auth.currentUser.uid, publicPost).catch(
            console.error
          );
        }
      }
      playSoundEffect('transfer', userPrefs.soundEnabled);
      pushToast(
        isEn
          ? `Queued +${formatU(cleanAmount)} U for @${recipientLabel} (delivered on next sign-in)`
          : `تم إرسال +${formatU(cleanAmount)} U لـ @${recipientLabel} (تُضاف فور دخوله)`,
        'positive'
      );
      return null;
    }

    if (!targetUser) return null;

    setStore((prev) => {
      const receiver = prev.users[targetUser.id];
      if (!receiver) return prev;
      const curCommunity = prev.community ?? DEFAULT_COMMUNITY_STATE;
      const receiverTx = makeTransaction({
        title: isEn
          ? params.note
            ? `Received from @${activeUser.username} (${params.note})`
            : `Received U from @${activeUser.username}`
          : params.note
          ? `استلام من @${activeUser.username} (${params.note})`
          : `استلام U من @${activeUser.username}`,
        type: 'transfer_in',
        amount: cleanAmount,
        counterparty: activeUser.username,
      });

      if (isAdminSender) {
        return {
          ...prev,
          community: {
            ...curCommunity,
            posts: [publicPost, ...curCommunity.posts].slice(0, 80),
          },
          users: {
            ...prev.users,
            [receiver.id]: {
              ...receiver,
              balance: roundU(receiver.balance + cleanAmount),
              transactions: [receiverTx, ...receiver.transactions],
            },
          },
        };
      }

      const sender = prev.users[activeUser.id];
      if (!sender || sender.balance < totalSenderDeduction) return prev;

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
            balance: roundU(receiver.balance + cleanAmount),
            transactions: [receiverTx, ...receiver.transactions],
          },
        },
      };
    });

    if (isAdminSender) {
      setAdminSession(nextSender);
    } else {
      syncGoogleUser(nextSender, [txOut]);
      if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
        void publishCommunityPostToFirestore(auth.currentUser.uid, publicPost).catch(
          console.error
        );
      }
    }
    playSoundEffect('transfer', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Sent ${formatU(cleanAmount)} U to @${targetUser.username}`
        : `تم إرسال ${formatU(cleanAmount)} U إلى @${targetUser.username} بنجاح`,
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
    } else if (item.kind === 'collectible_3d') {
      next.show67Companion = true;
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

    if (item.adminOnly && !activeUser.isAdmin) {
      return isEn
        ? 'This item is exclusive to the platform admin.'
        : 'هذا العنصر حصري للأدمن فقط ولا يمكن شراؤه.';
    }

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

    const curUollarBalance = roundU(activeUser.uollarBalance ?? 0);
    if (!activeUser.isAdmin && curUollarBalance < item.price) {
      return isEn
        ? 'Insufficient uollar balance. Convert U points to uollar first.'
        : 'رصيد uollar المتاح غير كافٍ. حوّل نقاط U إلى uollar أولاً.';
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
      uollarBalance: activeUser.isAdmin
        ? curUollarBalance
        : roundU(curUollarBalance - item.price),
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
      users: activeUser.isAdmin
        ? prev.users
        : {
            ...prev.users,
            [nextUser.id]: nextUser,
          },
    }));
    if (activeUser.isAdmin) {
      setAdminSession(nextUser);
    }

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

    playSoundEffect('purchase', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Purchased & activated "${localizedItem.name}" (-${formatU(item.price)} uollar)`
        : `تم شراء وتفعيل "${localizedItem.name}" (-${formatU(item.price)} uollar)`,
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
    const curUollarBalance = roundU(activeUser.uollarBalance ?? 0);
    if (!activeUser.isAdmin && curUollarBalance < MYSTERY_DROP_PRICE) {
      return {
        error: isEn
          ? `You need ${formatU(MYSTERY_DROP_PRICE)} uollar to open a Mystery Drop.`
          : `تحتاج ${formatU(MYSTERY_DROP_PRICE)} uollar لفتح صندوق الغموض.`,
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
        uollarBalance: activeUser.isAdmin
          ? curUollarBalance
          : roundU(curUollarBalance - MYSTERY_DROP_PRICE),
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

    const refund = 10;
    const netCost = roundU(MYSTERY_DROP_PRICE - refund);
    const passName = isEn ? 'Transfer Highlight Pass' : 'بطاقة تمييز تحويل';
    const tx = makeTransaction({
      title: isEn
        ? 'Mystery Drop: Transfer Highlight Pass + 10 uollar refund'
        : 'صندوق الغموض: بطاقة تمييز تحويل + استرداد 10 uollar',
      type: 'store_purchase',
      amount: -netCost,
    });
    const nextUser: UserAccount = {
      ...activeUser,
      uollarBalance: activeUser.isAdmin ? curUollarBalance : roundU(curUollarBalance - netCost),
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

  const handleOpenProverbsBox = (proverbTitle: string): string | null => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const curUollarBalance = roundU(activeUser.uollarBalance ?? 0);
    if (!activeUser.isAdmin && curUollarBalance < EGYPTIAN_PROVERBS_BOX_PRICE) {
      return isEn
        ? `You need ${formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar to open the Egyptian Proverbs Box.`
        : `تحتاج ${formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar لفتح box أمثال مصريه.`;
    }

    const tx = makeTransaction({
      title: isEn
        ? `Egyptian Proverbs Box: ${proverbTitle}`
        : `box أمثال مصريه: ${proverbTitle}`,
      type: 'store_purchase',
      amount: -EGYPTIAN_PROVERBS_BOX_PRICE,
    });

    const nextUser: UserAccount = {
      ...activeUser,
      uollarBalance: activeUser.isAdmin
        ? curUollarBalance
        : roundU(curUollarBalance - EGYPTIAN_PROVERBS_BOX_PRICE),
      transactions: [tx, ...activeUser.transactions],
    };

    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [tx]);
    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Egyptian Proverb unlocked (-${formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar)`
        : `تم فتح مثل مصري ومعناه (-${formatU(EGYPTIAN_PROVERBS_BOX_PRICE)} uollar)`,
      'positive'
    );
    return null;
  };

  const handleConvertToUollar = (uAmount: number): string | null => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const safeU = roundU(uAmount);
    const uollarGain = roundU(safeU / UOLLAR_EXCHANGE_RATE);
    if (!Number.isFinite(safeU) || safeU < 1 || uollarGain < 0.01) {
      return isEn
        ? 'Minimum conversion is 1 U (0.01 uollar).'
        : 'أقل مبلغ للتحويل هو 1 U (0.01 uollar).';
    }
    if (!activeUser.isAdmin && safeU > activeUser.balance) {
      return isEn
        ? 'Insufficient U balance for this conversion.'
        : 'رصيد نقاط U المتاح غير كافٍ لإتمام التحويل.';
    }

    const tx = makeTransaction({
      title: isEn
        ? `Converted ${formatU(safeU)} U to ${formatU(uollarGain)} uollar`
        : `تحويل ${formatU(safeU)} U إلى ${formatU(uollarGain)} uollar`,
      type: 'convert_uollar',
      amount: -safeU,
    });

    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.isAdmin ? activeUser.balance : roundU(activeUser.balance - safeU),
      uollarBalance: roundU((activeUser.uollarBalance ?? 0) + uollarGain),
      transactions: [tx, ...activeUser.transactions],
    };

    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser, [tx]);
    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Converted ${formatU(safeU)} U → +${formatU(uollarGain)} uollar`
        : `تم تحويل ${formatU(safeU)} U إلى +${formatU(uollarGain)} uollar`,
      'positive'
    );
    return null;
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
    playSoundEffect('tap', userPrefs.soundEnabled);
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

  // Friends, Communication & P2P Challenges Handlers
  const handleRefreshMembers = async () => {
    if (!activeUser) return;
    try {
      if (activeUser.authProvider === 'google' && auth.currentUser?.uid) {
        await syncMemberProfileToFirestore(auth.currentUser.uid, activeUser);
      }
      const profiles = await fetchMemberProfilesFromFirestore();
      setRemoteMemberProfiles(profiles);
      playSoundEffect('tap', userPrefs.soundEnabled);
      pushToast(
        isEn ? 'Members directory refreshed' : 'تم تحديث قائمة الأعضاء',
        'positive'
      );
    } catch (err) {
      console.error('Could not refresh member profiles:', err);
      pushToast(
        isEn ? 'Could not refresh members list right now' : 'تعذر تحديث قائمة الأعضاء حالياً',
        'negative'
      );
    }
  };

  const canUseRemoteFriendGraph = (targetUid: string): boolean => {
    if (!activeUser || activeUser.authProvider !== 'google') return false;
    const fbUid = auth.currentUser?.uid;
    if (!fbUid || activeUser.id !== `google-${fbUid}`) return false;
    return isFirebaseMemberUid(targetUid);
  };

  const handleSendFriendRequest = async (
    targetMember: MemberProfile
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const myUid = toMemberUid(activeUser.id);
    if (targetMember.uid === myUid) {
      return isEn ? 'You cannot add yourself.' : 'لا يمكنك إضافة نفسك.';
    }
    const myCosmetics = normalizeCosmetics(activeUser.cosmetics);
    const friendshipId = buildCanonicalFriendshipId(myUid, targetMember.uid);

    if (canUseRemoteFriendGraph(targetMember.uid)) {
      try {
        await sendFriendRequestFirestore({
          requesterUid: myUid,
          requesterName: activeUser.name,
          requesterUsername: activeUser.username,
          requesterFace: myCosmetics.equippedFace,
          recipientUid: targetMember.uid,
          recipientName: targetMember.name,
          recipientUsername: targetMember.username,
          recipientFace: targetMember.face,
        });
        playSoundEffect('tap', userPrefs.soundEnabled);
        pushToast(
          isEn
            ? `Friend request sent to @${targetMember.username}`
            : `تم إرسال طلب صداقة إلى @${targetMember.username}`,
          'positive'
        );
        return null;
      } catch (err) {
        console.error(err);
        return isEn
          ? 'Could not send friend request right now.'
          : 'تعذر إرسال طلب الصداقة حالياً.';
      }
    }

    const now = new Date().toISOString();
    const record: FriendshipRecord = {
      id: friendshipId,
      requesterUid: myUid,
      recipientUid: targetMember.uid,
      participantUids: [myUid, targetMember.uid].sort() as [string, string],
      requesterName: activeUser.name,
      requesterUsername: activeUser.username,
      requesterFace: myCosmetics.equippedFace,
      recipientName: targetMember.name,
      recipientUsername: targetMember.username,
      recipientFace: targetMember.face,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    setStore((prev) => {
      const existingList = prev.friendships ?? [];
      const existing = existingList.find((f) => f.id === friendshipId);
      if (existing && (existing.status === 'accepted' || existing.status === 'pending')) {
        return prev;
      }
      return {
        ...prev,
        friendships: [record, ...existingList.filter((f) => f.id !== friendshipId)],
      };
    });
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Friend request sent to @${targetMember.username}`
        : `تم إرسال طلب صداقة إلى @${targetMember.username}`,
      'positive'
    );
    return null;
  };

  const handleRespondFriendRequest = async (
    friendshipId: string,
    accept: boolean
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const nextStatus = accept ? 'accepted' : 'declined';
    const isRemote = remoteFriendships.some((f) => f.id === friendshipId);

    if (isRemote) {
      try {
        await respondFriendRequestFirestore(friendshipId, nextStatus);
      } catch (err) {
        console.error(err);
        return isEn
          ? 'Could not update friend request right now.'
          : 'تعذر الرد على طلب الصداقة حالياً.';
      }
    } else {
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        friendships: (prev.friendships ?? []).map((f) =>
          f.id === friendshipId ? { ...f, status: nextStatus, updatedAt: now } : f
        ),
      }));
    }

    playSoundEffect(accept ? 'reward' : 'tap', userPrefs.soundEnabled);
    pushToast(
      accept
        ? isEn
          ? 'Friend request accepted!'
          : 'تمت الموافقة على الصداقة!'
        : isEn
        ? 'Friend request declined'
        : 'تم رفض طلب الصداقة',
      accept ? 'positive' : 'neutral'
    );
    return null;
  };

  const handleRemoveFriendship = async (friendshipId: string): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFriendships.some((f) => f.id === friendshipId);
    if (isRemote) {
      try {
        await removeFriendshipFirestore(friendshipId);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not remove friend.' : 'تعذر إزالة الصداقة حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        friendships: (prev.friendships ?? []).filter((f) => f.id !== friendshipId),
      }));
    }
    pushToast(isEn ? 'Updated friend status' : 'تم تحديث حالة الصداقة', 'neutral');
    return null;
  };

  const handleSendFriendMessage = async (
    friendship: FriendshipRecord,
    body: string
  ): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const cleanBody = body.trim().slice(0, 300);
    if (!cleanBody) return isEn ? 'Message cannot be empty.' : 'اكتب رسالة أولاً.';

    const myUid = toMemberUid(activeUser.id);
    const msg: FriendMessageRecord = {
      id: `fmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      friendshipId: friendship.id,
      senderUid: myUid,
      senderName: activeUser.name,
      senderUsername: activeUser.username,
      body: cleanBody,
      createdAt: new Date().toISOString(),
    };

    const isRemote = remoteFriendships.some((f) => f.id === friendship.id);
    if (isRemote) {
      try {
        await sendFriendMessageFirestore(friendship.id, msg);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not send message.' : 'تعذر إرسال الرسالة حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        friendMessages: [...(prev.friendMessages ?? []), msg].slice(-250),
      }));
    }
    playSoundEffect('tap', userPrefs.soundEnabled);
    return null;
  };

  const handleCreateFriendChallenge = async (input: {
    friendship: FriendshipRecord;
    recipient: MemberProfile;
    kind: FriendChallengeKind;
    title: string;
    description: string;
    reward: number;
  }): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const cleanTitle = input.title.trim().slice(0, 100);
    const cleanDesc = input.description.trim().slice(0, 300);
    const cleanReward = roundU(input.reward);

    if (!cleanTitle || !cleanDesc) {
      return isEn ? 'Please enter title and details.' : 'يرجى إدخال العنوان والتفاصيل.';
    }
    if (!Number.isFinite(cleanReward) || cleanReward <= 0 || cleanReward > 1000000) {
      return isEn ? 'Enter a valid U reward amount.' : 'أدخل قيمة عملة صحيحة.';
    }
    if (!activeUser.isAdmin && cleanReward > activeUser.balance) {
      return isEn ? 'Insufficient available balance.' : 'الرصيد المتاح غير كافٍ.';
    }

    const myUid = toMemberUid(activeUser.id);
    const now = new Date().toISOString();
    const challenge: FriendChallengeRecord = {
      id: `fch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      friendshipId: input.friendship.id,
      fromUid: myUid,
      fromUsername: activeUser.username,
      fromName: activeUser.name,
      toUid: input.recipient.uid,
      toUsername: input.recipient.username,
      toName: input.recipient.name,
      participantUids: [myUid, input.recipient.uid].sort() as [string, string],
      kind: input.kind,
      title: cleanTitle,
      description: cleanDesc,
      reward: cleanReward,
      status: 'pending_accept',
      senderRefunded: false,
      createdAt: now,
      updatedAt: now,
    };

    const isRemote =
      remoteFriendships.some((f) => f.id === input.friendship.id) &&
      canUseRemoteFriendGraph(input.recipient.uid);

    if (isRemote) {
      try {
        await createFriendChallengeFirestore(challenge);
      } catch (err) {
        console.error(err);
        return isEn
          ? 'Could not send challenge right now.'
          : 'تعذر إرسال الطلب/التحدي حالياً.';
      }
    }

    const txOut = makeTransaction({
      title: isEn
        ? `${input.kind === 'challenge' ? 'Friend challenge' : 'Friend request'} to @${input.recipient.username}: ${cleanTitle}`
        : `إرسال ${input.kind === 'challenge' ? 'تحدي' : 'طلب'} إلى @${input.recipient.username}: ${cleanTitle}`,
      type: 'conditional_out',
      amount: -cleanReward,
      counterparty: input.recipient.username,
    });

    const nextSender: UserAccount = {
      ...activeUser,
      balance: activeUser.isAdmin
        ? activeUser.balance
        : roundU(activeUser.balance - cleanReward),
      transactions: [txOut, ...activeUser.transactions],
    };

    setStore((prev) => ({
      ...prev,
      friendChallenges: isRemote
        ? prev.friendChallenges ?? []
        : [challenge, ...(prev.friendChallenges ?? [])],
      users: activeUser.isAdmin
        ? prev.users
        : {
            ...prev.users,
            [activeUser.id]: nextSender,
          },
    }));
    if (activeUser.isAdmin) {
      setAdminSession(nextSender);
    } else {
      syncGoogleUser(nextSender, [txOut]);
    }

    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Sent ${formatU(cleanReward)} U ${input.kind} to @${input.recipient.username}`
        : `تم إرسال ${input.kind === 'challenge' ? 'تحدي' : 'طلب'} بقيمة ${formatU(cleanReward)} U إلى @${input.recipient.username}`,
      'positive'
    );
    return null;
  };

  const handleRespondFriendChallenge = async (
    challengeId: string,
    accept: boolean
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFriendChallenges.some((c) => c.id === challengeId);
    const target =
      remoteFriendChallenges.find((c) => c.id === challengeId) ??
      (store.friendChallenges ?? []).find((c) => c.id === challengeId);
    if (!target || target.status !== 'pending_accept') return null;

    if (isRemote) {
      try {
        await updateFriendChallengeStatusFirestore(
          challengeId,
          accept ? 'active' : 'declined'
        );
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not update challenge.' : 'تعذر تحديث التحدي حالياً.';
      }
    } else {
      const now = new Date().toISOString();
      setStore((prev) => {
        const nextUsers = { ...prev.users };
        let senderRefunded = false;
        if (!accept && !target.senderRefunded) {
          const localSender = nextUsers[target.fromUid];
          if (localSender) {
            const refundTx = makeTransaction({
              title: isEn
                ? `Refund: @${target.toUsername} declined "${target.title}"`
                : `استرداد: رفض @${target.toUsername} "${target.title}"`,
              type: 'conditional_in',
              amount: roundU(target.reward),
              counterparty: target.toUsername,
            });
            nextUsers[localSender.id] = {
              ...localSender,
              balance: roundU(localSender.balance + target.reward),
              transactions: [refundTx, ...localSender.transactions],
            };
          }
          senderRefunded = true;
        }

        return {
          ...prev,
          users: nextUsers,
          friendChallenges: (prev.friendChallenges ?? []).map((c) =>
            c.id === challengeId
              ? {
                  ...c,
                  status: accept ? 'active' : 'declined',
                  senderRefunded: accept ? c.senderRefunded : senderRefunded,
                  updatedAt: now,
                }
              : c
          ),
        };
      });
    }

    playSoundEffect(accept ? 'reward' : 'tap', userPrefs.soundEnabled);
    pushToast(
      accept
        ? isEn
          ? 'Challenge accepted! Complete it when ready to earn U.'
          : 'تم قبول التحدي! أتممه للحصول على العملة.'
        : isEn
        ? 'Declined. Escrowed U will be refunded to sender.'
        : 'تم الرفض واسترداد العملة للمُرسل.',
      accept ? 'positive' : 'neutral'
    );
    return null;
  };

  const handleCancelFriendChallenge = async (
    challengeId: string
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const isRemote = remoteFriendChallenges.some((c) => c.id === challengeId);
    const target =
      remoteFriendChallenges.find((c) => c.id === challengeId) ??
      (store.friendChallenges ?? []).find((c) => c.id === challengeId);
    if (!target || target.status !== 'pending_accept') return null;

    if (isRemote) {
      try {
        await updateFriendChallengeStatusFirestore(challengeId, 'cancelled', true);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not cancel challenge.' : 'تعذر إلغاء الطلب حالياً.';
      }
    }

    const cleanReward = roundU(target.reward);
    const refundTx = makeTransaction({
      title: isEn
        ? `Cancelled ${target.kind} to @${target.toUsername}: ${target.title}`
        : `استرداد إلغاء ${target.kind === 'challenge' ? 'تحدي' : 'طلب'} @${target.toUsername}: ${target.title}`,
      type: 'conditional_in',
      amount: cleanReward,
      counterparty: target.toUsername,
    });

    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.isAdmin
        ? activeUser.balance
        : roundU(activeUser.balance + cleanReward),
      transactions: [refundTx, ...activeUser.transactions],
    };

    setStore((prev) => ({
      ...prev,
      friendChallenges: isRemote
        ? prev.friendChallenges ?? []
        : (prev.friendChallenges ?? []).map((c) =>
            c.id === challengeId
              ? {
                  ...c,
                  status: 'cancelled',
                  senderRefunded: true,
                  updatedAt: new Date().toISOString(),
                }
              : c
          ),
      users: activeUser.isAdmin
        ? prev.users
        : {
            ...prev.users,
            [activeUser.id]: nextUser,
          },
    }));
    if (activeUser.isAdmin) {
      setAdminSession(nextUser);
    } else {
      syncGoogleUser(nextUser, [refundTx]);
    }

    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Cancelled & refunded +${formatU(cleanReward)} U`
        : `تم الإلغاء واسترداد +${formatU(cleanReward)} U`,
      'neutral'
    );
    return null;
  };

  const handleRequestCompleteFriendChallenge = (challenge: FriendChallengeRecord) => {
    if (!activeUser || challenge.status !== 'active') return;
    playSoundEffect('tap', userPrefs.soundEnabled);
    setPendingOath({
      kind: 'friend_challenge',
      challengeId: challenge.id,
      label: challenge.title,
      reward: roundU(challenge.reward),
      fromUsername: challenge.fromUsername,
    });
  };

  // Groups (Study / Task Squads with 1000 U treasury, limited leader, optional co-mod) Handlers
  const handleCreateGroup = async (input: {
    name: string;
    description: string;
    category: GroupCategory;
    initialMemberUids: string[];
    coModUid: string;
  }): Promise<string | null> => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const cleanName = input.name.trim().slice(0, 80);
    if (!cleanName) {
      return isEn ? 'Please enter a group name.' : 'يرجى إدخال اسم الجروب.';
    }
    const myUid = toMemberUid(activeUser.id);
    const myCosmetics = normalizeCosmetics(activeUser.cosmetics);
    const now = new Date().toISOString();
    const groupId = `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const useCloudGroup =
      activeUser.authProvider === 'google' &&
      Boolean(auth.currentUser?.uid) &&
      activeUser.id === `google-${auth.currentUser?.uid}` &&
      input.initialMemberUids.every((uid) => isFirebaseMemberUid(uid));

    const memberUids = Array.from(
      new Set([myUid, ...input.initialMemberUids])
    ).slice(0, 50);

    const safeCoModUid =
      input.coModUid &&
      input.coModUid !== myUid &&
      memberUids.includes(input.coModUid)
        ? input.coModUid
        : '';

    const groupRecord: GroupRecord = {
      id: groupId,
      name: cleanName,
      description: input.description.trim().slice(0, 300),
      category: input.category,
      leaderUid: myUid,
      leaderName: activeUser.name,
      leaderUsername: activeUser.username,
      coModUid: safeCoModUid,
      memberUids,
      treasuryBalance: GROUP_INITIAL_TREASURY,
      initialGrant: GROUP_INITIAL_TREASURY,
      createdAt: now,
      updatedAt: now,
    };

    const memberMap = new Map<string, MemberProfile>();
    allMemberProfiles.forEach((m) => memberMap.set(m.uid, m));

    const memberDocs: GroupMemberRecord[] = memberUids.map((uid) => {
      if (uid === myUid) {
        return {
          uid,
          groupId,
          name: activeUser.name,
          username: activeUser.username,
          face: myCosmetics.equippedFace || '·‿·',
          role: 'leader',
          joinedAt: now,
        };
      }
      const prof = memberMap.get(uid);
      return {
        uid,
        groupId,
        name: prof?.name || 'Member',
        username: prof?.username || 'member',
        face: prof?.face || '·‿·',
        role: uid === safeCoModUid ? 'co_mod' : 'member',
        joinedAt: now,
      };
    });

    if (useCloudGroup) {
      try {
        await createGroupFirestore({ group: groupRecord, members: memberDocs });
      } catch (err) {
        console.error(err);
        return isEn
          ? 'Could not create group right now.'
          : 'تعذر إنشاء الجروب حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        groups: [groupRecord, ...(prev.groups ?? [])],
        groupMembers: [...memberDocs, ...(prev.groupMembers ?? [])],
      }));
    }

    setActiveGroupId(groupId);
    playSoundEffect('reward', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Group "${cleanName}" created with 1,000 U treasury!`
        : `تم إنشاء جروب "${cleanName}" برصيد 1,000 U!`,
      'positive'
    );
    return null;
  };

  const handleAddGroupMember = async (
    group: GroupRecord,
    member: MemberProfile
  ): Promise<string | null> => {
    if (!activeUser) return null;
    if (group.memberUids.includes(member.uid)) {
      return isEn ? 'Member is already in this group.' : 'العضو موجود بالفعل في الجروب.';
    }
    if (group.memberUids.length >= 50) {
      return isEn ? 'Group has reached the 50-member limit.' : 'وصل الجروب للحد الأقصى (50 عضو).';
    }

    const isRemote = remoteGroups.some((g) => g.id === group.id);
    if (isRemote && !isFirebaseMemberUid(member.uid)) {
      return isEn
        ? 'This member profile is offline-only and cannot join synced groups yet.'
        : 'هذا العضو مسجل محلياً فقط ولا يمكن إضافته لجروب متزامن.';
    }

    const now = new Date().toISOString();
    const nextUids = [...group.memberUids, member.uid];
    const memberDoc: GroupMemberRecord = {
      uid: member.uid,
      groupId: group.id,
      name: member.name,
      username: member.username,
      face: member.face || '·‿·',
      role: 'member',
      joinedAt: now,
    };

    if (isRemote) {
      try {
        await addGroupMemberFirestore(group.id, nextUids, memberDoc);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not add member.' : 'تعذر إضافة العضو للجروب.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        groups: (prev.groups ?? []).map((g) =>
          g.id === group.id ? { ...g, memberUids: nextUids, updatedAt: now } : g
        ),
        groupMembers: [...(prev.groupMembers ?? []), memberDoc],
      }));
    }

    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn ? `Added @${member.username} to group` : `تمت إضافة @${member.username} للجروب`,
      'positive'
    );
    return null;
  };

  const handleRemoveGroupMember = async (
    group: GroupRecord,
    targetUid: string
  ): Promise<string | null> => {
    if (!activeUser) return null;
    if (targetUid === group.leaderUid) {
      return isEn ? 'The group leader cannot be removed.' : 'لا يمكن إخراج مدير الجروب.';
    }
    const nextUids = group.memberUids.filter((id) => id !== targetUid);
    const nextCoModUid = group.coModUid === targetUid ? '' : group.coModUid;
    const isRemote = remoteGroups.some((g) => g.id === group.id);

    if (isRemote) {
      try {
        await removeGroupMemberFirestore(
          group.id,
          nextUids,
          targetUid,
          nextCoModUid
        );
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not remove member.' : 'تعذر إخراج العضو من الجروب.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        groups: (prev.groups ?? []).map((g) =>
          g.id === group.id
            ? {
                ...g,
                memberUids: nextUids,
                coModUid: nextCoModUid,
                updatedAt: new Date().toISOString(),
              }
            : g
        ),
        groupMembers: (prev.groupMembers ?? []).filter(
          (m) => !(m.groupId === group.id && m.uid === targetUid)
        ),
      }));
    }

    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn ? 'Member removed from group' : 'تم إخراج العضو من الجروب',
      'neutral'
    );
    return null;
  };

  const handleLeaveGroup = async (group: GroupRecord): Promise<string | null> => {
    if (!activeUser) return null;
    const myUid = toMemberUid(activeUser.id);
    if (myUid === group.leaderUid) {
      return isEn
        ? 'Leader cannot leave their own group (you may delete it).'
        : 'لا يمكن لمدير الجروب المغادرة (يمكنك حذف الجروب).';
    }
    const err = await handleRemoveGroupMember(group, myUid);
    if (!err) {
      setActiveGroupId(null);
    }
    return err;
  };

  const handleSetGroupCoMod = async (
    group: GroupRecord,
    nextCoModUid: string
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const myUid = toMemberUid(activeUser.id);
    if (group.leaderUid !== myUid) {
      return isEn
        ? 'Only the group leader can assign an assistant moderator.'
        : 'مدير الجروب فقط يمكنه تعيين أو إلغاء المساعد المشرف.';
    }

    const isRemote = remoteGroups.some((g) => g.id === group.id);
    if (isRemote) {
      try {
        await setGroupCoModFirestore(group.id, nextCoModUid, group.coModUid);
      } catch (err) {
        console.error(err);
        return isEn
          ? 'Could not update assistant moderator.'
          : 'تعذر تحديث المساعد المشرف.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        groups: (prev.groups ?? []).map((g) =>
          g.id === group.id
            ? {
                ...g,
                coModUid: nextCoModUid,
                updatedAt: new Date().toISOString(),
              }
            : g
        ),
        groupMembers: (prev.groupMembers ?? []).map((m) => {
          if (m.groupId !== group.id || m.role === 'leader') return m;
          if (m.uid === nextCoModUid) return { ...m, role: 'co_mod' };
          return { ...m, role: 'member' };
        }),
      }));
    }

    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      nextCoModUid
        ? isEn
          ? 'Assistant moderator assigned'
          : 'تم تعيين مساعد المشرف'
        : isEn
        ? 'Assistant moderator removed'
        : 'تم إلغاء تعيين المساعد المشرف',
      'positive'
    );
    return null;
  };

  const handleTopUpGroupTreasury = async (
    group: GroupRecord,
    amount: number
  ): Promise<string | null> => {
    if (!activeUser) return null;
    const cleanAmt = roundU(amount);
    if (!Number.isFinite(cleanAmt) || cleanAmt <= 0) {
      return isEn ? 'Enter a valid U amount.' : 'أدخل مبلغاً صحيحاً.';
    }
    if (!activeUser.isAdmin && cleanAmt > activeUser.balance) {
      return isEn ? 'Insufficient balance.' : 'الرصيد غير كافٍ.';
    }

    const nextTreasury = roundU(group.treasuryBalance + cleanAmt);
    const isRemote = remoteGroups.some((g) => g.id === group.id);
    if (isRemote) {
      try {
        await topUpGroupTreasuryFirestore(group.id, nextTreasury);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not top up treasury.' : 'تعذر دعم خزينة الجروب حالياً.';
      }
    }

    const txOut = makeTransaction({
      title: isEn
        ? `Topped up group "${group.name}" treasury`
        : `دعم خزينة جروب "${group.name}"`,
      type: 'transfer_out',
      amount: -cleanAmt,
    });

    const nextUser: UserAccount = {
      ...activeUser,
      balance: activeUser.isAdmin
        ? activeUser.balance
        : roundU(activeUser.balance - cleanAmt),
      transactions: [txOut, ...activeUser.transactions],
    };

    setStore((prev) => ({
      ...prev,
      groups: isRemote
        ? prev.groups ?? []
        : (prev.groups ?? []).map((g) =>
            g.id === group.id
              ? {
                  ...g,
                  treasuryBalance: nextTreasury,
                  updatedAt: new Date().toISOString(),
                }
              : g
          ),
      users: activeUser.isAdmin
        ? prev.users
        : {
            ...prev.users,
            [activeUser.id]: nextUser,
          },
    }));
    if (activeUser.isAdmin) {
      setAdminSession(nextUser);
    } else {
      syncGoogleUser(nextUser, [txOut]);
    }

    playSoundEffect('transfer', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? `Added +${formatU(cleanAmt)} U to group treasury`
        : `تمت إضافة +${formatU(cleanAmt)} U إلى خزينة الجروب`,
      'positive'
    );
    return null;
  };

  const handleDeleteGroup = async (group: GroupRecord): Promise<string | null> => {
    if (!activeUser) return null;
    const myUid = toMemberUid(activeUser.id);
    if (group.leaderUid !== myUid) {
      return isEn
        ? 'Only the group leader can delete this group.'
        : 'مدير الجروب فقط يمكنه حذف الجروب.';
    }
    const isRemote = remoteGroups.some((g) => g.id === group.id);
    if (isRemote) {
      try {
        const taskIds = remoteGroupTasks
          .filter((t) => t.groupId === group.id)
          .map((t) => t.id);
        await deleteGroupFirestore(group.id, group.memberUids, taskIds);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not delete group.' : 'تعذر حذف الجروب حالياً.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        groups: (prev.groups ?? []).filter((g) => g.id !== group.id),
        groupMembers: (prev.groupMembers ?? []).filter((m) => m.groupId !== group.id),
        groupTasks: (prev.groupTasks ?? []).filter((t) => t.groupId !== group.id),
      }));
    }
    setActiveGroupId(null);
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(isEn ? 'Group deleted' : 'تم حذف الجروب', 'neutral');
    return null;
  };

  const handleCreateGroupTask = async (input: {
    group: GroupRecord;
    kind: GroupTaskKind;
    title: string;
    description: string;
    reward: number;
  }): Promise<string | null> => {
    if (!activeUser) return null;
    const myUid = toMemberUid(activeUser.id);
    const now = new Date().toISOString();
    const task: GroupTaskRecord = {
      id: `gtask-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      groupId: input.group.id,
      createdByUid: myUid,
      createdByName: activeUser.name,
      createdByUsername: activeUser.username,
      kind: input.kind,
      title: input.title.trim().slice(0, 100),
      description: input.description.trim().slice(0, 300),
      reward: roundU(input.reward),
      active: true,
      completedByUids: [],
      createdAt: now,
      updatedAt: now,
    };

    const isRemote = remoteGroups.some((g) => g.id === input.group.id);
    if (isRemote) {
      try {
        await createGroupTaskFirestore(input.group.id, task);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not publish group task.' : 'تعذر إضافة المهمة للجروب.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        groupTasks: [task, ...(prev.groupTasks ?? [])],
      }));
    }

    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      input.kind === 'challenge'
        ? isEn
          ? 'Group challenge published'
          : 'تم نشر التحدي في الجروب'
        : isEn
        ? 'Group task published'
        : 'تمت إضافة المهمة للجروب',
      'positive'
    );
    return null;
  };

  const handleToggleGroupTaskActive = async (
    group: GroupRecord,
    task: GroupTaskRecord
  ): Promise<string | null> => {
    const isRemote = remoteGroups.some((g) => g.id === group.id);
    const nextActive = !task.active;
    if (isRemote) {
      try {
        await toggleGroupTaskActiveFirestore(group.id, task.id, nextActive);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not update task.' : 'تعذر تحديث حالة المهمة.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        groupTasks: (prev.groupTasks ?? []).map((t) =>
          t.id === task.id
            ? { ...t, active: nextActive, updatedAt: new Date().toISOString() }
            : t
        ),
      }));
    }
    playSoundEffect('tap', userPrefs.soundEnabled);
    return null;
  };

  const handleDeleteGroupTask = async (
    group: GroupRecord,
    taskId: string
  ): Promise<string | null> => {
    const isRemote = remoteGroups.some((g) => g.id === group.id);
    if (isRemote) {
      try {
        await deleteGroupTaskFirestore(group.id, taskId);
      } catch (err) {
        console.error(err);
        return isEn ? 'Could not delete task.' : 'تعذر حذف المهمة.';
      }
    } else {
      setStore((prev) => ({
        ...prev,
        groupTasks: (prev.groupTasks ?? []).filter((t) => t.id !== taskId),
      }));
    }
    playSoundEffect('tap', userPrefs.soundEnabled);
    return null;
  };

  const handleRequestCompleteGroupTask = (
    group: GroupRecord,
    task: GroupTaskRecord
  ) => {
    if (!activeUser || !task.active) return;
    playSoundEffect('tap', userPrefs.soundEnabled);
    setPendingOath({
      kind: 'group_task',
      groupId: group.id,
      groupName: group.name,
      taskId: task.id,
      taskKind: task.kind,
      label: `${group.name}: ${task.title}`,
      reward: roundU(task.reward),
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

  const handleUpdateAccountAndStore = (
    updates: AccountAndStoreUpdateInput
  ): string | null => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const nextName =
      typeof updates.name === 'string'
        ? updates.name.trim().slice(0, 100) || activeUser.name
        : activeUser.name;
    const nextBio =
      updates.bio !== undefined
        ? updates.bio.trim().slice(0, 200) || undefined
        : activeUser.bio;
    const nextStoreNameRaw =
      updates.storeName !== undefined
        ? updates.storeName.trim().slice(0, 60)
        : activeUser.storeName;
    if (nextStoreNameRaw && nextStoreNameRaw.length < 2) {
      return isEn
        ? 'Store name must be at least 2 characters.'
        : 'اسم المتجر يجب أن لا يقل عن حرفين.';
    }
    const nextStoreName = nextStoreNameRaw || undefined;
    const nextStoreHandle =
      updates.storeHandle !== undefined
        ? sanitizeStoreHandleInput(updates.storeHandle) || undefined
        : activeUser.storeHandle;
    const nextStoreBio =
      updates.storeBio !== undefined
        ? updates.storeBio.trim().slice(0, 240) || undefined
        : activeUser.storeBio;
    const nextStoreType =
      updates.storeType !== undefined
        ? normalizeStoreType(updates.storeType)
        : activeUser.storeType;
    const nextStoreTheme =
      updates.storeTheme !== undefined
        ? normalizeStoreTheme(updates.storeTheme)
        : activeUser.storeTheme;

    const nextUser: UserAccount = {
      ...activeUser,
      name: nextName,
      bio: nextBio,
      storeName: nextStoreName,
      storeHandle: nextStoreHandle,
      storeBio: nextStoreBio,
      storeType: nextStoreType,
      storeTheme: nextStoreTheme,
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);

    const myUid = toMemberUid(activeUser.id);
    setRemoteMemberProfiles((prev) =>
      prev.map((p) =>
        p.uid === myUid
          ? {
              ...p,
              name: nextName,
              bio: nextBio,
              storeName: nextStoreName,
              storeHandle: nextStoreHandle,
              storeBio: nextStoreBio,
              storeType: nextStoreType,
              storeTheme: nextStoreTheme,
            }
          : p
      )
    );

    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      nextStoreName && updates.storeName !== undefined
        ? isEn
          ? `Store "${nextStoreName}" saved!`
          : `تم حفظ متجرك "${nextStoreName}" بنجاح!`
        : isEn
        ? 'Account & store profile updated'
        : 'تم تحديث بيانات حسابك ومتجرك بنجاح',
      'positive'
    );
    return null;
  };

  const handleUpdateEmail = (email: string): string | null => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    const clean = email.trim();
    if (!clean || !isValidEmailAddress(clean)) {
      return isEn
        ? 'A valid email address is required.'
        : 'البريد الإلكتروني إجباري، يرجى إدخال بريد إلكتروني صحيح.';
    }
    const nextUser: UserAccount = {
      ...activeUser,
      email: clean,
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      isEn
        ? 'Email address linked to your account'
        : 'تم ربط البريد الإلكتروني بحسابك',
      'positive'
    );
    return null;
  };

  const handleUpdateAvatar = (avatar: string | undefined) => {
    if (!activeUser) return;
    const nextUser: UserAccount = { ...activeUser, avatar };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    playSoundEffect('tap', userPrefs.soundEnabled);
    pushToast(
      avatar
        ? isEn
          ? 'Profile picture updated'
          : 'تم تحديث صورة البروفايل'
        : isEn
        ? 'Profile picture removed'
        : 'تمت إزالة صورة البروفايل',
      'positive'
    );
  };

  const handleUpdatePassword = (
    currentPassword: string,
    newPassword: string
  ): string | null => {
    if (!activeUser) return isEn ? 'Please sign in first.' : 'يرجى تسجيل الدخول أولاً.';
    if (activeUser.isAdmin) {
      return isEn
        ? 'Use Admin Security Settings to rotate the admin password.'
        : 'يرجى استخدام إعدادات الأمان الخاصة بالأدمن لتغيير كلمة مرور الأدمن.';
    }

    const strength = evaluatePasswordStrength(newPassword);

    if (activeUser.authProvider === 'google') {
      const existingSalt = activeUser.preferences?.securityPasswordSalt;
      const existingHash = activeUser.preferences?.securityPasswordHash;
      if (existingSalt && existingHash) {
        if (!currentPassword) {
          return isEn
            ? 'Please enter your current password.'
            : 'يرجى إدخال كلمة المرور الحالية.';
        }
        if (!verifySaltedSecret(currentPassword, existingSalt, existingHash)) {
          return isEn
            ? 'Current password is incorrect.'
            : 'كلمة المرور الحالية غير صحيحة.';
        }
      }
      if (!strength.isStrong) {
        return isEn
          ? 'New password must be 8+ chars with uppercase, lowercase, number, and symbol.'
          : 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف كبير وصغير ورقم ورمز.';
      }
      if (currentPassword && newPassword === currentPassword) {
        return isEn
          ? 'New password must be different from your current password.'
          : 'يجب أن تكون كلمة المرور الجديدة مختلفة عن الحالية.';
      }
      const { salt, hash } = hashSaltedSecret(newPassword);
      const nextUser: UserAccount = {
        ...activeUser,
        preferences: {
          ...DEFAULT_PREFERENCES,
          ...activeUser.preferences,
          securityPasswordSalt: salt,
          securityPasswordHash: hash,
        },
      };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser);
      playSoundEffect('notify', userPrefs.soundEnabled);
      pushToast(
        isEn ? 'Password updated & synced' : 'تم تغيير كلمة المرور بنجاح',
        'positive'
      );
      return null;
    }

    if (activeUser.password !== currentPassword) {
      return isEn ? 'Current password is incorrect.' : 'كلمة المرور الحالية غير صحيحة.';
    }
    if (newPassword.trim().length < 6) {
      return isEn
        ? 'New password must be at least 6 characters.'
        : 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.';
    }
    if (newPassword === currentPassword) {
      return isEn
        ? 'New password must be different from your current password.'
        : 'يجب أن تكون كلمة المرور الجديدة مختلفة عن الحالية.';
    }
    const nextPrefs = activeUser.preferences?.securityPasswordHash
      ? (() => {
          const { salt, hash } = hashSaltedSecret(newPassword);
          return {
            ...DEFAULT_PREFERENCES,
            ...activeUser.preferences,
            securityPasswordSalt: salt,
            securityPasswordHash: hash,
          };
        })()
      : activeUser.preferences;
    updateActiveUser((user) => ({
      ...user,
      password: newPassword,
      ...(nextPrefs ? { preferences: nextPrefs } : {}),
    }));
    playSoundEffect('notify', userPrefs.soundEnabled);
    pushToast(isEn ? 'Password updated' : 'تم تغيير كلمة المرور بنجاح', 'positive');
    return null;
  };

  const handleUpdatePreferences = (prefs: UserPreferences) => {
    const nextFontSize: AppFontSize =
      prefs.fontSize === 'small' || prefs.fontSize === 'large'
        ? prefs.fontSize
        : 'normal';
    const nextNotifications =
      typeof prefs.notificationsEnabled === 'boolean'
        ? prefs.notificationsEnabled
        : true;
    const nextSound =
      typeof prefs.soundEnabled === 'boolean' ? prefs.soundEnabled : true;
    const nextAppearance = normalizeAppAppearance(prefs);
    setUiPrefs({
      language: prefs.language === 'en' ? 'en' : 'ar',
      theme: prefs.theme === 'light' ? 'light' : 'dark',
      fontSize: nextFontSize,
      notificationsEnabled: nextNotifications,
      soundEnabled: nextSound,
      ...nextAppearance,
    });
    if (!activeUser) return;
    if (activeUser.isAdmin) {
      const updated = updateAdminPasscodeConfig({
        enabled: Boolean(prefs.passcodeEnabled),
      });
      if (updated.config) {
        const syncedCfg =
          prefs.passcodeHash && prefs.passcodeHash !== updated.config.passcodeHash
            ? saveAdminSecurityConfig({
                ...updated.config,
                passcodeHash: prefs.passcodeHash,
                passcodeEnabled: Boolean(prefs.passcodeEnabled),
              })
            : updated.config;
        setAdminSecurity(syncedCfg);
      }
    }
    if (prefs.passcodeEnabled && prefs.passcodeHash) {
      setUnlockedWalletIds((prev) => ({ ...prev, [activeUser.id]: true }));
    }
    const nextUser: UserAccount = {
      ...activeUser,
      preferences: {
        ...prefs,
        fontSize: nextFontSize,
        notificationsEnabled: nextNotifications,
        soundEnabled: nextSound,
        ...nextAppearance,
      },
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
  };

  const handleResetPreferences = () => {
    setUiPrefs({ ...DEFAULT_UI_PREFS });
    if (activeUser) {
      const preserved = activeUser.preferences || DEFAULT_PREFERENCES;
      const resetPrefs: UserPreferences = {
        ...preserved,
        language: DEFAULT_UI_PREFS.language,
        theme: DEFAULT_UI_PREFS.theme,
        fontSize: DEFAULT_UI_PREFS.fontSize,
        notificationsEnabled: DEFAULT_UI_PREFS.notificationsEnabled,
        soundEnabled: DEFAULT_UI_PREFS.soundEnabled,
        coinAutoSpin: DEFAULT_PREFERENCES.coinAutoSpin,
        showStatusBar: DEFAULT_PREFERENCES.showStatusBar,
        ...DEFAULT_APP_APPEARANCE,
      };
      const nextUser: UserAccount = { ...activeUser, preferences: resetPrefs };
      updateActiveUser(() => nextUser);
      syncGoogleUser(nextUser);
    }
    pushToast(
      'تمت إعادة تعيين الإعدادات إلى الوضع الافتراضي',
      'positive',
      { force: true }
    );
  };

  const handleClearLocalData = () => {
    const isLocalOnlyUser = Boolean(
      activeUser && !activeUser.isAdmin && activeUser.authProvider !== 'google'
    );
    const removedCount = clearLocalAppData(isLocalOnlyUser);
    setUiPrefs({ ...DEFAULT_UI_PREFS });
    saveUiPrefs({ ...DEFAULT_UI_PREFS });

    if (activeUser && !activeUser.isAdmin) {
      const preserved = activeUser.preferences || DEFAULT_PREFERENCES;
      const resetUser: UserAccount = {
        ...activeUser,
        preferences: {
          ...preserved,
          language: DEFAULT_UI_PREFS.language,
          theme: DEFAULT_UI_PREFS.theme,
          fontSize: DEFAULT_UI_PREFS.fontSize,
          notificationsEnabled: DEFAULT_UI_PREFS.notificationsEnabled,
          soundEnabled: DEFAULT_UI_PREFS.soundEnabled,
          coinAutoSpin: DEFAULT_PREFERENCES.coinAutoSpin,
          showStatusBar: DEFAULT_PREFERENCES.showStatusBar,
          ...DEFAULT_APP_APPEARANCE,
        },
      };
      setStore((prev) => ({
        ...prev,
        users: { [resetUser.id]: resetUser },
        activeUserId: resetUser.id,
        conditionalTransfers: isLocalOnlyUser ? prev.conditionalTransfers : [],
        pendingDirectTransfers: isLocalOnlyUser ? prev.pendingDirectTransfers : [],
        adminChallenges: isLocalOnlyUser ? prev.adminChallenges : [],
        community: isLocalOnlyUser ? prev.community : { ...DEFAULT_COMMUNITY_STATE },
        friendships: isLocalOnlyUser ? prev.friendships : [],
        friendMessages: isLocalOnlyUser ? prev.friendMessages : [],
        friendChallenges: isLocalOnlyUser ? prev.friendChallenges : [],
        groups: isLocalOnlyUser ? prev.groups : [],
        groupMembers: isLocalOnlyUser ? prev.groupMembers : [],
        groupTasks: isLocalOnlyUser ? prev.groupTasks : [],
        feedbackNotes: isLocalOnlyUser ? prev.feedbackNotes : [],
        quizzes: isLocalOnlyUser ? prev.quizzes : [],
        articles: isLocalOnlyUser ? prev.articles : [],
        freelanceServices: isLocalOnlyUser ? prev.freelanceServices : [],
        freelanceRequests: isLocalOnlyUser ? prev.freelanceRequests : [],
        freelanceBids: isLocalOnlyUser ? prev.freelanceBids : [],
        freelanceOrders: isLocalOnlyUser ? prev.freelanceOrders : [],
      }));
      syncGoogleUser(resetUser);
    } else if (activeUser?.isAdmin) {
      const preserved = activeUser.preferences || DEFAULT_PREFERENCES;
      setAdminSession({
        ...activeUser,
        preferences: {
          ...preserved,
          language: DEFAULT_UI_PREFS.language,
          theme: DEFAULT_UI_PREFS.theme,
          fontSize: DEFAULT_UI_PREFS.fontSize,
          notificationsEnabled: DEFAULT_UI_PREFS.notificationsEnabled,
          soundEnabled: DEFAULT_UI_PREFS.soundEnabled,
          coinAutoSpin: DEFAULT_PREFERENCES.coinAutoSpin,
          showStatusBar: DEFAULT_PREFERENCES.showStatusBar,
          ...DEFAULT_APP_APPEARANCE,
        },
      });
    }

    pushToast(
      `تم مسح البيانات المحفوظة محلياً (${removedCount} عنصر)`,
      'positive',
      { force: true }
    );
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
    link.download = `uwallet-${activeUser.username}.json`;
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
    if (activeUser.isAdmin) {
      handleLogout();
      return;
    }
    if (tasbihSyncTimerRef.current !== null) {
      window.clearTimeout(tasbihSyncTimerRef.current);
      tasbihSyncTimerRef.current = null;
    }
    const deletedId = activeUser.id;
    const isGoogle = activeUser.authProvider === 'google';
    const fbUid = auth.currentUser?.uid;

    if (isGoogle && fbUid && deletedId === `google-${fbUid}`) {
      void Promise.all([
        deleteDoc(doc(db, 'wallets', fbUid)).catch(console.error),
        deleteDoc(doc(db, 'member_profiles', fbUid)).catch(console.error),
      ]).finally(() => {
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
    setUnlockedWalletIds((prev) => {
      const next = { ...prev };
      delete next[deletedId];
      return next;
    });
    setActiveTab('overview');
    pushToast(isEn ? 'Account permanently deleted' : 'تم حذف الحساب نهائياً', 'neutral');
  };

  const handleCompleteProfileSetup = (payload: ProfileSetupCompletionPayload) => {
    if (!activeUser || activeUser.isAdmin) return;
    const nextPrefs: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...activeUser.preferences,
      profileSetupCompleted: true,
      ...(payload.securityPasswordSalt && payload.securityPasswordHash
        ? {
            securityPasswordSalt: payload.securityPasswordSalt,
            securityPasswordHash: payload.securityPasswordHash,
          }
        : {}),
      ...(payload.passkeyCredentialId
        ? {
            passkeyCredentialId: payload.passkeyCredentialId,
            passkeyLabel: payload.passkeyLabel || 'Device Passkey',
            passkeyCreatedAt: payload.passkeyCreatedAt || new Date().toISOString(),
          }
        : {}),
      ...(payload.walletPasscodePin && /^\d{4}$/.test(payload.walletPasscodePin)
        ? {
            passcodeEnabled: true,
            passcodeHash: hashWalletPasscode(payload.walletPasscodePin),
          }
        : {}),
    };
    const nextUser: UserAccount = {
      ...activeUser,
      name: payload.fullName,
      avatar: payload.avatar,
      ...(payload.newLocalPassword ? { password: payload.newLocalPassword } : {}),
      preferences: nextPrefs,
    };
    updateActiveUser(() => nextUser);
    syncGoogleUser(nextUser);
    setUnlockedWalletIds((prev) => ({ ...prev, [activeUser.id]: true }));
    playSoundEffect('notify', nextPrefs.soundEnabled);
    pushToast(
      isEn ? 'Profile setup saved successfully' : 'تم حفظ بيانات الحساب وتأمينه بنجاح',
      'positive'
    );
  };

  const isApkAuthBridge =
    !isNativeApp() &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('apkAuth') === '1';

  if (isApkAuthBridge) {
    return <ApkAuthBridge lang={currentLang} />;
  }

  if (!activeUser) {
    if (isRestoringSession) {
      return (
        <div
          role="status"
          aria-live="polite"
          className="min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white flex flex-col items-center justify-center gap-4 px-6 text-center transition-colors"
        >
          <BrandMark size="lg" />
          <div
            className="w-10 h-10 rounded-full border-[3px] border-zinc-300 border-t-zinc-950 dark:border-white/20 dark:border-t-white animate-spin"
            aria-hidden="true"
          />
          <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
            {isEn ? 'Restoring your wallet session...' : 'جاري استعادة جلستك وتحميل المحفظة...'}
          </p>
          <ToastStack toasts={toasts} />
        </div>
      );
    }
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
          onGoogleSignIn={handleGoogleSignIn}
          onQuickSwitch={handleQuickSwitch}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const isGoogleAccount = !activeUser.isAdmin && activeUser.authProvider === 'google';
  const hasGoogleSecurityPassword = Boolean(
    activeUser.preferences?.securityPasswordSalt &&
      activeUser.preferences?.securityPasswordHash
  );

  if (
    !activeUser.isAdmin &&
    (!activeUser.preferences?.profileSetupCompleted ||
      (isGoogleAccount && !hasGoogleSecurityPassword))
  ) {
    return (
      <>
        <ProfileSetupScreen
          user={activeUser}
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
          onComplete={handleCompleteProfileSetup}
          onLogout={handleLogout}
          onDeleteAccount={handleDeleteAccount}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const isPasscodeActive = Boolean(
    activeUser.preferences?.passcodeEnabled && activeUser.preferences?.passcodeHash
  );
  const mustEnterGooglePassword = isGoogleAccount && hasGoogleSecurityPassword;

  if ((mustEnterGooglePassword || isPasscodeActive) && !unlockedWalletIds[activeUser.id]) {
    const passkeyCredId = activeUser.preferences?.passkeyCredentialId;
    return (
      <>
        <PasscodeLockScreen
          user={activeUser}
          lang={currentLang}
          theme={currentTheme}
          mode={mustEnterGooglePassword ? 'password' : 'pin'}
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
          onUnlock={(candidate) => {
            const strongPwOk = Boolean(
              activeUser.preferences?.securityPasswordSalt &&
                activeUser.preferences?.securityPasswordHash &&
                verifySaltedSecret(
                  candidate,
                  activeUser.preferences.securityPasswordSalt,
                  activeUser.preferences.securityPasswordHash
                )
            );
            const passcodeOk =
              !mustEnterGooglePassword &&
              verifyWalletPasscode(candidate, activeUser.preferences?.passcodeHash);
            if (strongPwOk || passcodeOk) {
              playSoundEffect('notify', userPrefs.soundEnabled);
              setUnlockedWalletIds((prev) => ({ ...prev, [activeUser.id]: true }));
              pushToast(
                isEn ? 'Wallet unlocked' : 'تم فتح المحفظة بنجاح',
                'positive'
              );
              return true;
            }
            playSoundEffect('penalty', userPrefs.soundEnabled);
            return false;
          }}
          onUnlockWithPasskey={
            !mustEnterGooglePassword && passkeyCredId
              ? async () => {
                  const ok = await verifyPasskeyCredential(passkeyCredId);
                  if (ok) {
                    playSoundEffect('notify', userPrefs.soundEnabled);
                    setUnlockedWalletIds((prev) => ({
                      ...prev,
                      [activeUser.id]: true,
                    }));
                    pushToast(
                      isEn ? 'Wallet unlocked with Passkey' : 'تم فتح المحفظة باستخدام Passkey',
                      'positive'
                    );
                    return true;
                  }
                  playSoundEffect('penalty', userPrefs.soundEnabled);
                  return false;
                }
              : undefined
          }
          onLogout={handleLogout}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const isAdmin = Boolean(activeUser.isAdmin);
  const completedTasksTotal =
    activeUser.completedTasksTotal ?? activeUser.tasks.filter((t) => t.completed).length;
  const adminChallenges = store.adminChallenges ?? [];
  const otherUsers = Object.values(store.users).filter((u) => u.id !== activeUser.id);
  const tierMultiplier = getTierMultiplierForBalance(activeUser.balance);
  const currentPrayerReward = getPrayerRewardForBalance(activeUser.balance);
  const currentTaskReward = getTaskRewardForBalance(activeUser.balance);
  const currentGameReward = getGameRewardForBalance(activeUser.balance);
  const completedPrayersCount = Object.values(activeUser.prayers).filter(Boolean).length;
  const pendingTasksCount = activeUser.tasks.filter((t) => !t.completed).length;
  const pendingIncomingConditional = store.conditionalTransfers.filter(
    (t) =>
      (t.toUserId === activeUser.id ||
        t.toUsername.toLowerCase() === activeUser.username.toLowerCase()) &&
      t.status === 'pending'
  );
  const pendingIncomingConditionalCount = pendingIncomingConditional.length;
  const pendingIncomingConditionalTotal = Math.round(
    pendingIncomingConditional.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  );

  const rawActiveCosmetics = normalizeCosmetics(activeUser.cosmetics);
  const activeCosmetics: UserCosmetics = isAdmin
    ? rawActiveCosmetics
    : {
        ...rawActiveCosmetics,
        ownedItems: rawActiveCosmetics.ownedItems.filter(
          (id) => id !== VERIFIED_GOLD_BADGE_ID && id !== ADMIN_ELGAMED_TITLE_ID
        ),
        equippedBadges: rawActiveCosmetics.equippedBadges.filter(
          (id) => id !== VERIFIED_GOLD_BADGE_ID
        ),
        equippedTitleId:
          rawActiveCosmetics.equippedTitleId === ADMIN_ELGAMED_TITLE_ID
            ? null
            : rawActiveCosmetics.equippedTitleId,
      };
  const activeAvatar =
    !isAdmin && activeUser.avatar === ADMIN_ROYAL_AVATAR_PRESET
      ? undefined
      : activeUser.avatar;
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
  const navItems = getNavItems(currentLang, isAdmin);

  // Merged Members, Friendships, Challenges & Direct Messages
  const currentMemberUid = toMemberUid(activeUser.id);
  const allMemberProfiles: MemberProfile[] = (() => {
    const byUid = new Map<string, MemberProfile>();
    for (const remote of remoteMemberProfiles) {
      byUid.set(remote.uid, remote);
    }
    for (const localU of Object.values(store.users)) {
      const uid = toMemberUid(localU.id);
      const cosm = normalizeCosmetics(localU.cosmetics);
      const existingRemote = byUid.get(uid);
      byUid.set(uid, {
        ...(existingRemote || {}),
        uid,
        name: localU.name,
        username: localU.username,
        face: cosm.equippedFace,
        avatar: localU.avatar || existingRemote?.avatar,
        bio: localU.bio ?? existingRemote?.bio,
        storeName: localU.storeName ?? existingRemote?.storeName,
        storeHandle: localU.storeHandle ?? existingRemote?.storeHandle,
        storeBio: localU.storeBio ?? existingRemote?.storeBio,
        storeType: localU.storeType ?? existingRemote?.storeType,
        storeTheme: localU.storeTheme ?? existingRemote?.storeTheme,
        titleId: cosm.equippedTitleId,
        badges: cosm.equippedBadges,
        frame: cosm.equippedFrame,
        accent: cosm.equippedAccent,
        pixelNameEnabled: cosm.pixelNameEnabled,
        source: localU.authProvider === 'google' ? 'google' : 'local',
        updatedAt: localU.createdAt,
      });
    }
    if (isAdmin || activeUser.email?.trim().toLowerCase() === OFFICIAL_CONTACT_EMAIL.toLowerCase()) {
      byUid.set(currentMemberUid, {
        uid: currentMemberUid,
        name: activeUser.name,
        username: activeUser.username,
        face: activeCosmetics.equippedFace,
        avatar: activeAvatar,
        bio: activeUser.bio,
        storeName: activeUser.storeName,
        storeHandle: activeUser.storeHandle,
        storeBio: activeUser.storeBio,
        storeType: activeUser.storeType,
        storeTheme: activeUser.storeTheme,
        titleId: activeCosmetics.equippedTitleId,
        badges: activeCosmetics.equippedBadges,
        frame: activeCosmetics.equippedFrame,
        accent: activeCosmetics.equippedAccent,
        pixelNameEnabled: activeCosmetics.pixelNameEnabled,
        isAdmin,
        source: isAdmin ? 'admin' : 'google',
        updatedAt: activeUser.createdAt,
      });
    }
    return Array.from(byUid.values());
  })();

  const mergedFriendships: FriendshipRecord[] = (() => {
    const map = new Map<string, FriendshipRecord>();
    for (const f of store.friendships ?? []) {
      if (f.participantUids.includes(currentMemberUid)) {
        map.set(f.id, f);
      }
    }
    for (const f of remoteFriendships) {
      map.set(f.id, f);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  })();

  const mergedFriendChallenges: FriendChallengeRecord[] = (() => {
    const map = new Map<string, FriendChallengeRecord>();
    for (const c of store.friendChallenges ?? []) {
      if (c.participantUids.includes(currentMemberUid)) {
        map.set(c.id, c);
      }
    }
    for (const c of remoteFriendChallenges) {
      map.set(c.id, c);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const activeFriendshipForSelected = selectedMemberUid
    ? mergedFriendships.find(
        (f) =>
          f.id === buildCanonicalFriendshipId(currentMemberUid, selectedMemberUid) &&
          f.status === 'accepted'
      ) ?? null
    : null;

  const activeFriendMessages: FriendMessageRecord[] = activeFriendshipForSelected
    ? remoteFriendships.some((f) => f.id === activeFriendshipForSelected.id)
      ? remoteFriendMessages
      : (store.friendMessages ?? []).filter(
          (m) => m.friendshipId === activeFriendshipForSelected.id
        )
    : [];

  const incomingFriendRequests = mergedFriendships.filter(
    (f) => f.status === 'pending' && f.recipientUid === currentMemberUid
  );
  const incomingPendingFriendChallenges = mergedFriendChallenges.filter(
    (c) => c.toUid === currentMemberUid && c.status === 'pending_accept'
  );
  const pendingFriendAlertsCount =
    incomingFriendRequests.length + incomingPendingFriendChallenges.length;

  const isCurrentGoogleSiteOwner =
    activeUser.authProvider === 'google' &&
    (auth.currentUser?.email || activeUser.email || '').toLowerCase() ===
      OFFICIAL_CONTACT_EMAIL.toLowerCase();

  const mergedQuizzes: QuizRecord[] = (() => {
    const map = new Map<string, QuizRecord>();
    for (const q of store.quizzes ?? []) {
      const visible =
        isAdmin ||
        isCurrentGoogleSiteOwner ||
        q.fromUid === currentMemberUid ||
        q.toUid === currentMemberUid ||
        q.toUid === 'all';
      if (visible) map.set(q.id, q);
    }
    for (const q of remoteQuizzes) {
      map.set(q.id, q);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const pendingIncomingQuizzes = mergedQuizzes.filter((q) => {
    if (q.fromUid === currentMemberUid) return false;
    const alreadyDone = q.completedByUids.includes(currentMemberUid);
    if (q.toUid === 'all') return !alreadyDone;
    return q.toUid === currentMemberUid && q.status === 'pending' && !alreadyDone;
  });
  const pendingIncomingQuizCount = pendingIncomingQuizzes.length;

  const mergedArticles: ArticleRecord[] = (() => {
    const map = new Map<string, ArticleRecord>();
    for (const a of store.articles ?? []) {
      if (
        isAdmin ||
        isCurrentGoogleSiteOwner ||
        a.visibility === 'public' ||
        a.authorUid === currentMemberUid
      ) {
        map.set(a.id, a);
      }
    }
    for (const a of remoteArticles) {
      map.set(a.id, a);
    }
    if (externalArticleToOpen && !map.has(externalArticleToOpen.id)) {
      map.set(externalArticleToOpen.id, externalArticleToOpen);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const mergedFreelanceServices: FreelanceServiceRecord[] = (() => {
    const map = new Map<string, FreelanceServiceRecord>();
    for (const s of store.freelanceServices ?? []) map.set(s.id, s);
    for (const s of remoteFreelanceServices) map.set(s.id, s);
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const mergedFreelanceRequests: FreelanceRequestRecord[] = (() => {
    const map = new Map<string, FreelanceRequestRecord>();
    for (const r of store.freelanceRequests ?? []) map.set(r.id, r);
    for (const r of remoteFreelanceRequests) map.set(r.id, r);
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const mergedFreelanceOrders: FreelanceOrderRecord[] = (() => {
    const map = new Map<string, FreelanceOrderRecord>();
    for (const o of store.freelanceOrders ?? []) {
      if (isAdmin || isCurrentGoogleSiteOwner || o.participantUids.includes(currentMemberUid)) {
        map.set(o.id, o);
      }
    }
    for (const o of remoteFreelanceOrders) map.set(o.id, o);
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const pendingFreelanceBadgeCount = mergedFreelanceOrders.filter(
    (o) =>
      (o.freelancerUid === currentMemberUid &&
        (o.status === 'pending' || o.status === 'payment_pending_confirm')) ||
      (o.clientUid === currentMemberUid && o.status === 'delivered')
  ).length;

  const mergedDigitalProducts: DigitalProductRecord[] = (() => {
    const map = new Map<string, DigitalProductRecord>();
    for (const p of store.digitalProducts ?? []) map.set(p.id, p);
    for (const p of remoteDigitalProducts) map.set(p.id, p);
    if (externalDigitalProduct && !map.has(externalDigitalProduct.id)) {
      map.set(externalDigitalProduct.id, externalDigitalProduct);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const mergedDigitalOrders: DigitalOrderRecord[] = (() => {
    const map = new Map<string, DigitalOrderRecord>();
    for (const o of store.digitalOrders ?? []) {
      if (isAdmin || isCurrentGoogleSiteOwner || o.participantUids.includes(currentMemberUid)) {
        map.set(o.id, o);
      }
    }
    for (const o of remoteDigitalOrders) map.set(o.id, o);
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const mergedDevGames: DevGameRecord[] = (() => {
    const map = new Map<string, DevGameRecord>();
    for (const g of store.devGames ?? []) map.set(g.id, g);
    for (const g of remoteDevGames) map.set(g.id, g);
    if (externalDevGame && !map.has(externalDevGame.id)) {
      map.set(externalDevGame.id, externalDevGame);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  const mergedDevGameOrders: DevGameOrderRecord[] = (() => {
    const map = new Map<string, DevGameOrderRecord>();
    for (const o of store.devGameOrders ?? []) {
      if (isAdmin || isCurrentGoogleSiteOwner || o.participantUids.includes(currentMemberUid)) {
        map.set(o.id, o);
      }
    }
    for (const o of remoteDevGameOrders) map.set(o.id, o);
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  })();

  // Merged Groups, Members & Group Tasks
  const mergedGroups: GroupRecord[] = (() => {
    const map = new Map<string, GroupRecord>();
    for (const g of store.groups ?? []) {
      if (g.memberUids.includes(currentMemberUid)) {
        map.set(g.id, g);
      }
    }
    for (const g of remoteGroups) {
      map.set(g.id, g);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  })();

  const selectedGroupObj =
    mergedGroups.find((g) => g.id === activeGroupId) ?? mergedGroups[0] ?? null;

  const activeGroupMembers: GroupMemberRecord[] = selectedGroupObj
    ? remoteGroups.some((g) => g.id === selectedGroupObj.id)
      ? remoteGroupMembers
      : (store.groupMembers ?? []).filter((m) => m.groupId === selectedGroupObj.id)
    : [];

  const activeGroupTasks: GroupTaskRecord[] = selectedGroupObj
    ? remoteGroups.some((g) => g.id === selectedGroupObj.id)
      ? remoteGroupTasks
      : (store.groupTasks ?? []).filter((t) => t.groupId === selectedGroupObj.id)
    : [];

  const navigateToTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setIsMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const tabMetaMap: Record<ActiveTab, { title: string; subtitle: string }> = {
    overview: {
      title: isEn ? 'Home' : 'الرئيسية',
      subtitle: isEn ? 'Your wallet overview' : 'ملخص محفظتك',
    },
    deeni: {
      title: isEn ? 'Deeni' : 'ديني',
      subtitle: isEn
        ? 'Daily five prayers, Quran memorization wheel & electronic tasbih'
        : 'الصلوات الخمس، عجلة حفظ القرآن، والسبحة الإلكترونية',
    },
    donations: {
      title: isEn ? 'Donations' : 'تبرعات',
      subtitle: isEn
        ? 'Support Egyptian Food Bank & earn +10,000 U'
        : 'التبرع لبنك الطعام المصري ومكافأة 10,000 نقطة',
    },
    tasks: {
      title: isEn ? 'Tasks & Habits' : 'مهام',
      subtitle: isEn
        ? 'Daily tasks & 30–90 day habit challenges'
        : 'المهام اليومية وتحديات العادات',
    },
    pomodoro: {
      title: isEn ? 'Pomodoro (Work & Study)' : 'بومودورو (عمل ومذاكرة)',
      subtitle: isEn
        ? 'Min 30m work/study = 25+ pts • Longer focus earns more • Min 20m break'
        : 'أقل جلسة عمل أو مذاكرة 30 دقيقة (+25 بوينت) • كل ما تركز أكتر تكسب أكتر • بريك 20 دقيقة+',
    },
    articles: {
      title: isEn ? 'Knowledge Articles' : 'مقالات المعرفة',
      subtitle: isEn
        ? 'Write what you learned in any field, earn U per word, keep private or share publicly'
        : 'اكتب مقالاً عن اللي ذاكرته أو فهمته واكسب بوينتس على حسب عدد الكلمات — خاص أو عام',
    },
    freelance: {
      title: isEn ? 'Freelance (Youth Hub)' : 'فري لانس (مساحة الشباب)',
      subtitle: isEn
        ? 'Offer skills or hire talent — no age barrier, max 100 uollar per service'
        : 'خدمات ومشاريع زي خمسات ومستقل بدون شرط سن — أقصى سعر 100 uollar',
    },
    quizzes: {
      title: isEn ? 'Quizzes' : 'كويزات',
      subtitle: isEn
        ? 'Create quizzes, challenge friends & earn U points'
        : 'أنشئ كويز وأرسله للآخرين أو حل الكويزات واكسب نقاط U',
    },
    games: {
      title: isEn ? 'Games' : 'ألعاب',
      subtitle: isEn
        ? 'Mini-games & U rewards'
        : 'الألعاب المصغّرة وجوائز النقاط',
    },
    finance: {
      title: isEn ? 'Financial Transactions' : 'معاملات مادية',
      subtitle: isEn
        ? 'Send U, convert to uollar, conditional transfers & history'
        : 'إرسال U، التحويل إلى uollar، التحويلات المشروطة والسجل',
    },
    friends: {
      title: isEn ? 'Friends' : 'الأصدقاء',
      subtitle: isEn
        ? 'Friend requests, chats & challenges'
        : 'طلبات الصداقة، المحادثات والتحديات',
    },
    groups: {
      title: isEn ? 'Groups' : 'الجروبات',
      subtitle: isEn
        ? 'Shared groups & challenges'
        : 'المجموعات والمهام الجماعية',
    },
    ustore: {
      title: 'ustore',
      subtitle: isEn
        ? 'Digital products, apps, books, booklets, games & more'
        : 'منتجات رقمية، تطبيقات، كتب، ملازم، ألعاب والمزيد',
    },
    store: {
      title: isEn ? 'Store & Community' : 'المتجر والمجتمع',
      subtitle: isEn
        ? 'Shop with uollar & community polls'
        : 'متجر التخصيص وساحة المجتمع',
    },
    feedback: {
      title: isEn ? 'Send Feedback & Email' : 'إرسال ملاحظات',
      subtitle: isEn
        ? `Share notes or contact ${OFFICIAL_CONTACT_EMAIL}`
        : `أرسل ملاحظاتك واقتراحاتك أو تواصل عبر ${OFFICIAL_CONTACT_EMAIL}`,
    },
    settings: {
      title: isEn ? 'Settings' : 'الإعدادات',
      subtitle: isEn
        ? 'Language, appearance, notifications, camera & privacy'
        : 'اللغة، المظهر، الإشعارات، الكاميرا والخصوصية',
    },
    admin: {
      title: isEn ? 'Admin Control' : 'لوحة الأدمن',
      subtitle: isEn ? 'Platform administration' : 'إدارة المنصة والتحديات',
    },
  };

  const hamburgerGroups: {
    heading: string;
    items: {
      id: ActiveTab;
      label: string;
      hint?: string;
      icon: typeof LayoutGrid;
      badgeCount?: number;
    }[];
  }[] = [
    {
      heading: isEn ? 'Main' : 'الرئيسية',
      items: [
        {
          id: 'overview',
          label: isEn ? 'Home' : 'الرئيسية',
          hint: isEn ? 'Clean balance overview' : 'نظرة عامة نظيفة على رصيدك',
          icon: LayoutGrid,
        },
      ],
    },
    {
      heading: isEn ? 'Faith & Charity' : 'العبادات والخير',
      items: [
        {
          id: 'deeni',
          label: isEn ? 'Deeni' : 'ديني',
          hint: isEn ? 'Prayers & Tasbih' : 'الصلوات الخمس والسبحة',
          icon: MoonStar,
        },
        {
          id: 'donations',
          label: isEn ? 'Donations' : 'تبرعات',
          hint: isEn ? 'Egyptian Food Bank (+10,000 U)' : 'بنك الطعام المصري (+10,000 U)',
          icon: HeartHandshake,
        },
      ],
    },
    {
      heading: isEn ? 'Productivity & Play' : 'المهام والترفيه',
      items: [
        {
          id: 'tasks',
          label: isEn ? 'Tasks' : 'مهام',
          hint: isEn ? 'Tasks & habit challenges' : 'المهام وتحدي العادات',
          icon: CheckSquare,
        },
        {
          id: 'pomodoro',
          label: isEn ? 'Pomodoro (Work & Study)' : 'بومودورو (عمل ومذاكرة)',
          hint: isEn ? 'Work or study 30m+ (+25 pts) • 20m+ break' : 'عمل أو مذاكرة 30د+ (+25 بوينت) وبريك 20د+',
          icon: Timer,
        },
        {
          id: 'articles',
          label: isEn ? 'Articles' : 'مقالات المعرفة',
          hint: isEn ? 'Write summaries & earn U' : 'اكتب مقالاً واكسب U',
          icon: BookOpenText,
        },
        {
          id: 'freelance',
          label: isEn ? 'Freelance' : 'فري لانس',
          hint: isEn ? 'Services & jobs (max 100 uollar)' : 'خدمات وشغل بدون شرط سن (حتى 100 uollar)',
          icon: Briefcase,
          badgeCount: pendingFreelanceBadgeCount,
        },
        {
          id: 'quizzes',
          label: isEn ? 'Quizzes' : 'كويزات',
          hint: isEn ? 'Create, send & solve for U' : 'أنشئ أو حل كويز واكسب U',
          icon: ClipboardCheck,
          badgeCount: pendingIncomingQuizCount,
        },
        {
          id: 'games',
          label: isEn ? 'Games' : 'ألعاب',
          hint: isEn ? 'Play & earn U' : 'العب واكسب نقاط U',
          icon: Gamepad2,
        },
      ],
    },
    {
      heading: isEn ? 'Money & Community' : 'المعاملات والمجتمع',
      items: [
        {
          id: 'finance',
          label: isEn ? 'Financial Transactions' : 'معاملات مادية',
          hint: isEn
            ? 'Send U, convert to uollar & activity'
            : 'إرسال وتحويل نقاط وسجل المعاملات',
          icon: ArrowLeftRight,
          badgeCount: pendingIncomingConditionalCount,
        },
        {
          id: 'friends',
          label: isEn ? 'Friends' : 'الأصدقاء',
          icon: Users,
          badgeCount: pendingFriendAlertsCount,
        },
        {
          id: 'groups',
          label: isEn ? 'Groups' : 'الجروبات',
          icon: BookOpen,
        },
        {
          id: 'ustore',
          label: 'ustore',
          hint: isEn
            ? 'Digital products, apps, books, booklets & games'
            : 'منتجات رقمية، تطبيقات، كتب، ملازم وألعاب',
          icon: Store,
        },
        {
          id: 'store',
          label: isEn ? 'Store & Community' : 'المتجر والمجتمع',
          icon: ShoppingBag,
        },
      ],
    },
    {
      heading: isEn ? 'Account & Support' : 'الحساب والدعم',
      items: [
        {
          id: 'feedback',
          label: isEn ? 'Send Feedback' : 'إرسال ملاحظات',
          hint: isEn ? 'Send directly via email' : 'إرسال عبر البريد الإلكتروني',
          icon: MessageSquarePlus,
        },
        {
          id: 'settings',
          label: isEn ? 'Settings' : 'الإعدادات',
          icon: Settings,
        },
        ...(isAdmin
          ? [
              {
                id: 'admin' as ActiveTab,
                label: isEn ? 'Admin Control' : 'لوحة الأدمن',
                icon: ShieldCheck,
              },
            ]
          : []),
      ],
    },
  ];

  return (
    <div className="min-h-dvh bg-white text-zinc-950 dark:bg-black dark:text-white pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-12 transition-colors">
      {/* 3-Zone Top Bar Contract with Hamburger Menu */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-black/90 backdrop-blur-md border-b border-zinc-200 dark:border-[#1d1d1d] pt-[env(safe-area-inset-top)] transition-colors">
        <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between gap-2 sm:gap-6">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSoundEffect('tap', userPrefs.soundEnabled);
                setIsMenuOpen(true);
              }}
              aria-expanded={isMenuOpen}
              aria-controls="main-hamburger-drawer"
              aria-label={isEn ? 'Open navigation menu' : 'فتح القائمة'}
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] hover:border-zinc-950 dark:hover:border-white/60 text-zinc-950 dark:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
              <span className="hidden sm:inline text-xs font-bold whitespace-nowrap">
                {isEn ? 'Menu' : 'القائمة'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('overview')}
              className="cursor-pointer shrink-0"
              aria-label={isEn ? 'Back to Home' : 'العودة للرئيسية'}
            >
              <BrandMark size="md" face={activeCosmetics.equippedFace} />
            </button>
          </div>

          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                className={`text-sm font-semibold whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === item.id
                    ? 'text-zinc-950 border-zinc-950 dark:text-white dark:border-white'
                    : 'text-zinc-500 border-transparent hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isPasscodeActive && (
              <button
                type="button"
                onClick={() => {
                  playSoundEffect('tap', userPrefs.soundEnabled);
                  setUnlockedWalletIds((prev) => ({ ...prev, [activeUser.id]: false }));
                }}
                aria-label={isEn ? 'Lock Wallet' : 'قفل المحفظة'}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-bold text-zinc-950 dark:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isEn ? 'Lock' : 'قفل'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              aria-label={isEn ? 'Switch / Log Out' : 'تبديل / خروج'}
              className="min-h-[40px] min-w-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-300 dark:border-[#2a2a2a] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-bold text-zinc-950 dark:text-white transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Switch / Log Out' : 'تبديل / خروج'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Over Hamburger Navigation Drawer */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Main Navigation Menu' : 'القائمة الرئيسية'}
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setIsMenuOpen(false)}
          />
          <aside
            id="main-hamburger-drawer"
            className="relative z-10 w-80 max-w-[86vw] h-full bg-white dark:bg-[#0b0b0b] border-e border-zinc-200 dark:border-[#242424] flex flex-col justify-between overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-2xl"
          >
            <div className="p-4 sm:p-5 space-y-5">
              {/* Drawer Header */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-[#222222]">
                <BrandMark size="sm" face={activeCosmetics.equippedFace} />
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  aria-label={isEn ? 'Close menu' : 'إغلاق القائمة'}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-zinc-100 dark:bg-[#161616] text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Compact Account Balance Row */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-[#121212] border border-zinc-200 dark:border-[#242424]">
                <UserAvatar
                  avatar={activeAvatar}
                  face={activeCosmetics.equippedFace}
                  name={activeUser.name}
                  size="sm"
                  isAdmin={isAdmin}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                    {activeUser.name}
                  </p>
                  <p className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 truncate">
                    {isAdmin ? '∞ U' : `${formatU(activeUser.balance)} U`} ·{' '}
                    {formatU(activeUser.uollarBalance ?? 0)} uollar
                  </p>
                </div>
              </div>

              {/* Organized Categorized Sections */}
              <nav className="space-y-4">
                {hamburgerGroups.map((group) => (
                  <div key={group.heading} className="space-y-1.5">
                    <p className="px-2 text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                      {group.heading}
                    </p>
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => navigateToTab(item.id)}
                            className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-start transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                                : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#161616]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Icon className="w-4 h-4 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold truncate">
                                  {item.label}
                                </p>
                                {item.hint && (
                                  <p
                                    className={`text-[11px] truncate ${
                                      isActive
                                        ? 'opacity-75'
                                        : 'text-zinc-500 dark:text-zinc-400'
                                    }`}
                                  >
                                    {item.hint}
                                  </p>
                                )}
                              </div>
                            </div>
                            {Boolean(item.badgeCount && item.badgeCount > 0) && (
                              <span
                                className={`font-mono-num text-xs font-bold shrink-0 ${
                                  isActive
                                    ? 'text-white dark:text-black'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {item.badgeCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-zinc-200 dark:border-[#222222] space-y-2">
              {isPasscodeActive && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    playSoundEffect('tap', userPrefs.soundEnabled);
                    setUnlockedWalletIds((prev) => ({ ...prev, [activeUser.id]: false }));
                  }}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-zinc-100 dark:bg-[#161616] text-zinc-900 dark:text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isEn ? 'Lock Wallet' : 'قفل المحفظة'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  handleLogout();
                }}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-zinc-800 dark:text-zinc-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{isEn ? 'Switch / Log Out' : 'تبديل / تسجيل الخروج'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Dashboard Container */}
      <main className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 xl:px-10 pt-4 sm:pt-6 space-y-5 sm:space-y-6">
        {/* Pending Incoming Friend Requests / Coin Challenges Notification Banner */}
        {pendingFriendAlertsCount > 0 && activeTab !== 'friends' && (
          <div className="bg-zinc-950 text-white dark:bg-white dark:text-black rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm min-w-0">
              <UserPlus className="w-4 h-4 shrink-0" />
              <span className="font-bold">
                {incomingFriendRequests.length > 0
                  ? isEn
                    ? `${incomingFriendRequests[0].requesterName} (@${incomingFriendRequests[0].requesterUsername}) wants to be your friend`
                    : `${incomingFriendRequests[0].requesterName} (@${incomingFriendRequests[0].requesterUsername}) يريد إضافتك كصديق`
                  : isEn
                  ? `You have ${incomingPendingFriendChallenges.length} friend challenge/request waiting`
                  : `لديك ${incomingPendingFriendChallenges.length} طلب/تحدي جديد من صديق`}
              </span>
              {pendingFriendAlertsCount > 1 && (
                <span className="text-xs opacity-75 font-mono-num">
                  (+{pendingFriendAlertsCount - 1})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (incomingFriendRequests.length > 0) {
                  setSelectedMemberUid(incomingFriendRequests[0].requesterUid);
                }
                setActiveTab('friends');
              }}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white text-black dark:bg-black dark:text-white text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              {isEn ? 'Review & Respond' : 'عرض والموافقة'}
            </button>
          </div>
        )}

        {/* Pending Incoming Quiz Notification Banner */}
        {pendingIncomingQuizCount > 0 && activeTab !== 'quizzes' && (
          <div className="bg-emerald-600 text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm min-w-0">
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span className="font-bold">
                {isEn
                  ? `You have ${pendingIncomingQuizCount} quiz(zes) waiting — earn up to +${formatU(pendingIncomingQuizzes[0].reward)} U!`
                  : `لديك ${pendingIncomingQuizCount} كويز جديد بانتظار الحل — اكسب حتى +${formatU(pendingIncomingQuizzes[0].reward)} U!`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigateToTab('quizzes')}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white text-emerald-700 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              {isEn ? 'Solve Now' : 'حل الآن'}
            </button>
          </div>
        )}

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

        {/* Compact Sub-Page Header when navigating outside Home */}
        {activeTab !== 'overview' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-[#222222]">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigateToTab('overview')}
                className="min-h-[40px] px-3 rounded-xl bg-zinc-100 dark:bg-[#141414] border border-zinc-200 dark:border-[#282828] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-bold text-zinc-900 dark:text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {isEn ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                <span>{isEn ? 'Home' : 'الرئيسية'}</span>
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white truncate">
                  {tabMetaMap[activeTab].title}
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {tabMetaMap[activeTab].subtitle}
                </p>
              </div>
            </div>

            <div className="text-xs font-mono-num font-bold text-zinc-700 dark:text-zinc-300 shrink-0">
              <span>{isAdmin ? '∞ U' : `${formatU(activeUser.balance)} U`}</span>
              <span className="mx-1.5 opacity-40">·</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {formatU(activeUser.uollarBalance ?? 0)} uollar
              </span>
            </div>
          </div>
        )}

        {/* Clean Home Screen (Overview) */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* PayPal-Style Balance Hero + 3D Banknote + Status Bar */}
            <section
              className={`rounded-2xl p-4 sm:p-6 lg:p-8 xl:p-10 bg-dotted-grid space-y-5 sm:space-y-6 transition-colors ${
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
                <div className="lg:col-span-7 space-y-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                      <UserAvatar
                        avatar={activeAvatar}
                        face={activeCosmetics.equippedFace}
                        name={activeUser.name}
                        size="md"
                        isAdmin={isAdmin}
                      />
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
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
                    </div>

                    {equippedTitleText && (
                      <p
                        className={`text-xs ${
                          activeCosmetics.equippedTitleId === ADMIN_ELGAMED_TITLE_ID
                            ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 font-extrabold text-amber-600 dark:text-amber-300 tracking-wide'
                            : activeCosmetics.equippedAccent === 'crimson'
                            ? 'font-bold text-red-700 dark:text-red-300'
                            : 'font-bold text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {equippedTitleText}
                      </p>
                    )}

                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-mono-num text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-950 dark:text-white">
                        {isAdmin ? '∞' : formatU(activeUser.balance)}
                      </span>
                      <span className="font-mono-num text-2xl sm:text-3xl font-bold text-zinc-500 dark:text-zinc-400">
                        U
                      </span>
                    </div>

                    <div className="inline-flex flex-wrap items-center gap-2.5 px-3 py-2 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626]">
                      <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        {isEn ? 'uollar Balance' : 'رصيد uollar'}
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono-num text-sm sm:text-base font-bold text-emerald-600 dark:text-emerald-400"
                      >
                        {formatU(activeUser.uollarBalance ?? 0)} uollar
                      </span>
                      <span className="text-zinc-300 dark:text-zinc-700">|</span>
                      <span dir="ltr" className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                        100 U = 1 uollar
                      </span>
                    </div>

                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isEn
                        ? `uwallet · ${completedPrayersCount}/5 prayers today · ${pendingTasksCount} open tasks`
                        : `محفظة uwallet · ${completedPrayersCount}/5 صلوات اليوم · ${pendingTasksCount} مهام متاحة`}
                      {pendingIncomingConditionalCount > 0
                        ? isEn
                          ? ` · ${pendingIncomingConditionalCount} video transfer(s) waiting`
                          : ` · ${pendingIncomingConditionalCount} تحويل مشروط في المعاملات المالية`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSoundEffect('tap', userPrefs.soundEnabled);
                        setIsMenuOpen(true);
                      }}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Menu className="w-4 h-4" />
                      <span>{isEn ? 'Browse Sections' : 'تصفح الأقسام'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateToTab('finance')}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#161616] border border-zinc-300 dark:border-[#343434] hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      <span>{isEn ? 'Financial Transactions' : 'المعاملات المالية'}</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-wrap items-center justify-center lg:justify-end gap-4">
                  {activeCosmetics.ownedItems.includes(COLLECTIBLE_67_ID) &&
                    activeCosmetics.show67Companion !== false && (
                      <Figure67ThreeD
                        size={148}
                        lang={currentLang}
                        soundEnabled={userPrefs.soundEnabled}
                        showHint={true}
                      />
                    )}
                  <Coin3D
                    size={164}
                    interactiveHint={true}
                    autoSpin={userPrefs.coinAutoSpin}
                    lang={currentLang}
                  />
                </div>
              </div>

              {userPrefs.showStatusBar && (
                <BalanceStatusBar
                  balance={activeUser.balance}
                  isInfinite={isAdmin}
                  lang={currentLang}
                />
              )}

              {prayerReminderSettings.enabled &&
                prayerReminderRuntime.dismissedDateKey !== getTodayDateKey() &&
                prayerReminderRuntime.snoozeUntil <= Date.now() &&
                prayerSnoozeTick >= 0 && (
                  <PrayerReminderBanner
                    prayers={activeUser.prayers}
                    prayerReward={currentPrayerReward}
                    settings={prayerReminderSettings}
                    rotationIndex={prayerReminderRuntime.rotationIndex}
                    lang={currentLang}
                    onLogPrayer={handleRequestCompletePrayer}
                    onOpenDeeni={() => navigateToTab('deeni')}
                    onSnooze={handleSnoozePrayerReminder}
                    onNextMessage={handleNextPrayerReminderMessage}
                    onDismissToday={handleDismissPrayerReminderToday}
                  />
                )}

              <CharacterStatusBar
                prayers={activeUser.prayers}
                tasks={activeUser.tasks}
                completedTasksTotal={completedTasksTotal}
                habitChallenges={normalizeHabitChallenges(activeUser.habitChallenges)}
                pomodoroCompletedCount={activeUser.preferences?.pomodoroCompletedCount ?? 0}
                pomodoroTotalMinutes={activeUser.preferences?.pomodoroTotalMinutes ?? 0}
                tasbihTotal={activeUser.tasbihTotal}
                transactions={activeUser.transactions}
                lang={currentLang}
                onNavigate={(tab) => navigateToTab(tab)}
              />
            </section>

            {/* Invite Friends via Permanent Referral Link (+100 U per new signup) */}
            <AppShareCard
              lang={currentLang}
              referralUrl={myReferralShareUrl}
              invitedCount={referralInvitedCount}
              earnedTotal={referralEarnedTotal}
              isGoogleSignedIn={activeUser.authProvider === 'google'}
              onNotify={(msg, tone) => pushToast(msg, tone, { force: true })}
            />

            {/* Recent Transactions Snapshot */}
            <ActivityFeed
              transactions={activeUser.transactions}
              limit={4}
              lang={currentLang}
              onViewAll={() => navigateToTab('finance')}
            />
          </div>
        )}

        {/* Admin View */}
        {activeTab === 'admin' && isAdmin && (
          <AdminPanel
            users={Object.values(store.users)}
            challenges={adminChallenges}
            pendingDirectCount={store.pendingDirectTransfers.length}
            adminSecurity={adminSecurity}
            initialSubTab={adminPanelSubTab}
            lang={currentLang}
            onOpenQuizzes={() => navigateToTab('quizzes')}
            onAdminSendCoins={handleAdminSendCoins}
            onCreateChallenge={handleCreateAdminChallenge}
            onToggleChallenge={handleToggleAdminChallenge}
            onDeleteChallenge={handleDeleteAdminChallenge}
            onRotateAdminPassword={handleRotateAdminPassword}
            onResetDefaultAdminPassword={handleResetDefaultAdminPassword}
            onUpdateAdminPasscode={handleUpdateAdminPasscode}
            onUpdateAdminActionPin={handleUpdateAdminActionPin}
            onUpdateAdminPolicy={handleUpdateAdminPolicy}
            onClearAdminSecurityLog={handleClearAdminSecurityLog}
            onLockAdminNow={handleLockAdminNow}
          />
        )}

        {/* Deeni Section (Organized into Cards: Prayers, Quran Wheel & Tasbih) */}
        {activeTab === 'deeni' && (
          <SectionHubLayout
            hubKey="deeni"
            lang={currentLang}
            soundEnabled={userPrefs.soundEnabled}
            title={isEn ? 'Spiritual Hub' : 'ديني والعبادات'}
            subtitle={
              isEn
                ? 'Choose a card to track daily prayers, Quran memorization, or tasbih.'
                : 'اختر البطاقة التي تريدها لمتابعة الصلوات أو حفظ القرآن أو التسبيح.'
            }
            cards={[
              {
                id: 'prayers',
                title: isEn ? 'Daily Prayers' : 'الصلوات الخمس',
                description: isEn
                  ? 'Log your 5 daily prayers and earn daily rewards.'
                  : 'سجّل صلواتك الخمس اليومية واحصل على مكافآتك.',
                status: isEn
                  ? `${completedPrayersCount}/5 completed today · +${currentPrayerReward} U`
                  : `${completedPrayersCount}/5 صلوات اليوم · +${currentPrayerReward} U`,
                icon: MoonStar,
                accentClass:
                  'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
                render: () => (
                  <PrayersModule
                    prayers={activeUser.prayers}
                    lastPrayerDate={activeUser.lastPrayerDate}
                    prayerReward={currentPrayerReward}
                    tierMultiplier={tierMultiplier}
                    lang={currentLang}
                    onCompletePrayer={handleRequestCompletePrayer}
                    onResetPrayersForTest={handleResetPrayersForTest}
                    reminderControlsSlot={
                      <PrayerReminderControls
                        settings={prayerReminderSettings}
                        lang={currentLang}
                        onChange={handleUpdatePrayerReminderSettings}
                        onEnableBrowser={() => void handleToggleBrowserPrayerAlerts()}
                        onTestReminder={handleTestPrayerReminder}
                      />
                    }
                  />
                ),
              },
              {
                id: 'quran',
                title: isEn ? 'Quran Memorization Wheel' : 'القرآن الكريم وعجلة الحفظ',
                description: isEn
                  ? 'Spin to pick a surah, track memorization, and earn +100 U per surah.'
                  : 'دوّر العجلة لاختيار سورة جديدة، تابع حفظك واكسب +100 U لكل سورة.',
                status: isEn ? '+100 U per surah' : '+100 U لكل سورة يتم حفظها',
                icon: BookOpenText,
                accentClass:
                  'bg-green-600/10 text-green-700 dark:text-green-400 border-green-600/25',
                render: () => (
                  <QuranSpinWheelModule
                    userId={activeUser.id}
                    lang={currentLang}
                    defaultSoundEnabled={userPrefs.soundEnabled}
                    onAwardMemorizedBonus={handleAwardQuranMemorizedBonus}
                    onNotify={(msg, tone) => pushToast(msg, tone)}
                  />
                ),
              },
              {
                id: 'tasbih',
                title: isEn ? 'Tasbih & Dhikr' : 'التسبيح والأذكار',
                description: isEn
                  ? 'Interactive digital tasbih counter with instant progress tracking.'
                  : 'سبحة إلكترونية تفاعلية مع احتساب مجموع تسبيحاتك تلقائياً.',
                status: isEn
                  ? `${formatU(activeUser.tasbihTotal)} total tasbih`
                  : `${formatU(activeUser.tasbihTotal)} تسبيحة مسجّلة`,
                icon: Sparkles,
                accentClass:
                  'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
                render: () => (
                  <TasbihModule
                    tasbihTotal={activeUser.tasbihTotal}
                    lang={currentLang}
                    onTapTasbih={handleTapTasbih}
                  />
                ),
              },
            ]}
          />
        )}

        {/* Donations Section (Gaza Urgent Relief & Egyptian Food Bank +10,000 U) */}
        {activeTab === 'donations' && (
          <SectionHubLayout
            hubKey="donations"
            lang={currentLang}
            soundEnabled={userPrefs.soundEnabled}
            title={isEn ? 'Charity & Donations' : 'التبرعات والخير'}
            subtitle={
              isEn
                ? 'Choose a campaign card to contribute and earn charity rewards.'
                : 'اختر حملة التبرع المناسبة للمساهمة ودعم الخير.'
            }
            cards={[
              {
                id: 'gaza',
                title: isEn ? 'Gaza Urgent Relief' : 'إغاثة فلسطين وغزة',
                description: isEn
                  ? 'Urgent humanitarian relief support — Free Palestine.'
                  : 'دعم الإغاثة الإنسانية العاجلة — فلسطين حره.',
                status: isEn ? 'Free Palestine · +10,000 U' : 'فلسطين حره · +10,000 U',
                icon: HeartHandshake,
                accentClass:
                  'bg-green-600/10 text-green-700 dark:text-green-400 border-green-600/25',
                render: () => (
                  <GazaReliefCard
                    userId={activeUser.id}
                    transactions={activeUser.transactions}
                    lang={currentLang}
                    onClaimReward={handleRequestClaimGazaRelief}
                    onNotify={(msg, tone) => pushToast(msg, tone)}
                  />
                ),
              },
              {
                id: 'efb',
                title: isEn ? 'Egyptian Food Bank' : 'بنك الطعام المصري',
                description: isEn
                  ? 'Help feed families through the Egyptian Food Bank.'
                  : 'ساهم في إطعام الأسر المستحقة عبر بنك الطعام المصري.',
                status: isEn ? 'Charity reward · +10,000 U' : 'مكافأة الخير · +10,000 U',
                icon: HeartHandshake,
                accentClass:
                  'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/25',
                render: () => (
                  <EgyptianFoodBankCard
                    transactions={activeUser.transactions}
                    lang={currentLang}
                    onClaimReward={handleRequestClaimEfbDonation}
                  />
                ),
              },
            ]}
          />
        )}

        {/* Tasks & Habit Challenges Section */}
        {activeTab === 'tasks' && (() => {
          const habitList = normalizeHabitChallenges(activeUser.habitChallenges);
          const activeHabitsCount = habitList.filter((h) => !h.rewardClaimed).length;
          return (
            <SectionHubLayout
              hubKey="tasks"
              lang={currentLang}
              soundEnabled={userPrefs.soundEnabled}
              headerContent={
                <CharacterStatusBar
                  prayers={activeUser.prayers}
                  tasks={activeUser.tasks}
                  completedTasksTotal={completedTasksTotal}
                  habitChallenges={habitList}
                  pomodoroCompletedCount={activeUser.preferences?.pomodoroCompletedCount ?? 0}
                  pomodoroTotalMinutes={activeUser.preferences?.pomodoroTotalMinutes ?? 0}
                  tasbihTotal={activeUser.tasbihTotal}
                  transactions={activeUser.transactions}
                  lang={currentLang}
                  onNavigate={(tab) => navigateToTab(tab)}
                />
              }
              title={isEn ? 'Tasks & Habits' : 'المهام والعادات'}
              subtitle={
                isEn
                  ? 'Open daily tasks or manage your long-term habit challenges.'
                  : 'اختر بين إدارة مهامك اليومية أو تحديات بناء العادات.'
              }
              cards={[
                {
                  id: 'tasks_list',
                  title: isEn ? 'Daily Tasks & Challenges' : 'المهام اليومية والتحديات',
                  description: isEn
                    ? 'Create tasks, verify completion with photo proof, and earn U.'
                    : 'أنشئ مهامك، أكملها بصورة إثبات، واربح نقاط U.',
                  status: isEn
                    ? `${pendingTasksCount} open · ${completedTasksTotal} completed`
                    : `${pendingTasksCount} متاحة · ${completedTasksTotal} مكتملة`,
                  icon: CheckSquare,
                  accentClass:
                    'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
                  render: () => (
                    <TasksModule
                      tasks={activeUser.tasks}
                      currentUserId={activeUser.id}
                      isAdmin={isAdmin}
                      completedTasksTotal={completedTasksTotal}
                      taskReward={currentTaskReward}
                      tierMultiplier={tierMultiplier}
                      adminChallenges={adminChallenges}
                      lang={currentLang}
                      onCreateTask={handleCreateTask}
                      onRequestCompleteTask={handleRequestCompleteTask}
                      onRequestVerifyTaskWithPhoto={handleRequestVerifyTaskWithPhoto}
                      onDeleteTask={handleDeleteTask}
                      onRequestCompleteChallenge={handleRequestCompleteChallenge}
                    />
                  ),
                },
                {
                  id: 'habits',
                  title: isEn ? 'Habit Challenges' : 'تحديات العادات اليومية',
                  description: isEn
                    ? 'Build streaks for good habits or quit bad ones day by day.'
                    : 'التزم بعادات إيجابية أو تخلّص من عادات سلبية يوماً بيوم.',
                  status: isEn
                    ? `${activeHabitsCount} active challenge(s)`
                    : `${activeHabitsCount} تحدي نشط حالياً`,
                  icon: Flame,
                  accentClass:
                    'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25',
                  render: () => (
                    <HabitChallengesModule
                      challenges={habitList}
                      lang={currentLang}
                      onCreateChallenge={handleCreateHabitChallenge}
                      onCheckInToday={handleCheckInHabitChallenge}
                      onClaimReward={handleClaimHabitChallengeReward}
                      onResetChallenge={handleResetHabitChallenge}
                      onDeleteChallenge={handleDeleteHabitChallenge}
                    />
                  ),
                },
              ]}
            />
          );
        })()}

        {/* Pomodoro (Work & Study) Section */}
        {activeTab === 'pomodoro' && (
          <PomodoroModule
            userId={activeUser.id}
            lang={currentLang}
            soundEnabled={userPrefs.soundEnabled}
            history={activeUser.preferences?.pomodoroHistory ?? []}
            totalMinutes={activeUser.preferences?.pomodoroTotalMinutes ?? 0}
            completedCount={activeUser.preferences?.pomodoroCompletedCount ?? 0}
            onCompleteFocus={handleCompletePomodoro}
          />
        )}

        {/* Knowledge Articles Section */}
        {activeTab === 'articles' && (
          <ArticlesModule
            currentMemberUid={currentMemberUid}
            defaultAuthorName={activeUser.name}
            isAdmin={isAdmin}
            canModerate={isAdmin || isCurrentGoogleSiteOwner}
            articles={mergedArticles}
            lang={currentLang}
            onCreateArticle={handleCreateArticle}
            onToggleVisibility={handleToggleArticleVisibility}
            onDeleteArticle={handleDeleteArticle}
            initialArticleId={externalArticleToOpen?.id ?? null}
            openArticleNonce={externalArticleOpenNonce}
            onNotify={(msg, tone) => pushToast(msg, tone, { force: true })}
          />
        )}

        {/* Freelance Marketplace Section */}
        {activeTab === 'freelance' && (
          <FreelanceModule
            currentMemberUid={currentMemberUid}
            currentUsername={activeUser.username}
            uollarBalance={activeUser.uollarBalance ?? 0}
            isAdmin={isAdmin}
            canModerate={isAdmin || isCurrentGoogleSiteOwner}
            lang={currentLang}
            services={mergedFreelanceServices}
            requests={mergedFreelanceRequests}
            orders={mergedFreelanceOrders}
            localBids={store.freelanceBids ?? []}
            onOpenConvertModal={() => setIsConvertOpen(true)}
            onCreateService={handleCreateFreelanceService}
            onToggleServiceActive={handleToggleFreelanceServiceActive}
            onDeleteService={handleDeleteFreelanceService}
            onOrderService={handleOrderFreelanceService}
            onCreateRequest={handleCreateFreelanceRequest}
            onDeleteRequest={handleDeleteFreelanceRequest}
            onSubscribeBids={handleSubscribeFreelanceBids}
            onSubmitBid={handleSubmitFreelanceBid}
            onAcceptBid={handleAcceptFreelanceBid}
            onFreelancerAcceptOrder={handleFreelancerAcceptOrder}
            onCancelOrder={handleCancelFreelanceOrder}
            onDeliverOrder={handleDeliverFreelanceOrder}
            onApproveOrderUollar={handleApproveFreelanceOrderUollar}
            onSubmitRealMoneyPayment={handleSubmitRealMoneyPayment}
            onConfirmRealMoneyReceived={handleConfirmRealMoneyReceived}
            onRejectRealMoneyReceived={handleRejectRealMoneyReceived}
            onSendFinalDeliveryLink={handleSendFinalDeliveryLink}
          />
        )}

        {/* Quizzes Section */}
        {activeTab === 'quizzes' && (
          <QuizModule
            currentMemberUid={currentMemberUid}
            currentUsername={activeUser.username}
            userBalance={activeUser.balance}
            isAdmin={isAdmin}
            canBroadcast={isAdmin || isCurrentGoogleSiteOwner}
            allMembers={allMemberProfiles}
            quizzes={mergedQuizzes}
            lang={currentLang}
            externalQuizToOpen={externalQuizToOpen}
            onClearExternalQuiz={() => setExternalQuizToOpen(null)}
            onCreateQuiz={handleCreateQuiz}
            onSubmitQuiz={handleSubmitQuiz}
            onDeleteQuiz={handleDeleteQuiz}
            onToggleShareQuiz={handleToggleShareQuiz}
            onLookupQuizById={handleLookupQuizById}
            onNotify={(msg, tone) => pushToast(msg, tone, { force: true })}
          />
        )}

        {/* Games Section */}
        {activeTab === 'games' && (
          <GamesModule
            lang={currentLang}
            soundEnabled={userPrefs.soundEnabled}
            gameReward={currentGameReward}
            tierMultiplier={tierMultiplier}
            ownedItems={activeCosmetics.ownedItems}
            onOpenStore={() => navigateToTab('store')}
            onWinGame={handleWinGame}
          />
        )}

        {/* Financial Transactions Section (Organized into Cards: Transfers, Conditional & History) */}
        {activeTab === 'finance' && (
          <SectionHubLayout
            hubKey="finance"
            lang={currentLang}
            soundEnabled={userPrefs.soundEnabled}
            headerContent={
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn ? 'Available U Points' : 'رصيد نقاط U المتاح'}
                  </p>
                  <p className="text-2xl font-mono-num font-bold text-zinc-950 dark:text-white mt-1">
                    {isAdmin ? '∞ U' : `${formatU(activeUser.balance)} U`}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn ? 'uollar Balance (100 U = 1 uollar)' : 'رصيد uollar (100 U = 1 uollar)'}
                  </p>
                  <p
                    dir="ltr"
                    className="text-2xl font-mono-num font-bold text-emerald-600 dark:text-emerald-400 mt-1 text-start"
                  >
                    {formatU(activeUser.uollarBalance ?? 0)} uollar
                  </p>
                </div>
              </div>
            }
            title={isEn ? 'Financial Transactions' : 'المعاملات المالية'}
            subtitle={
              isEn
                ? 'Choose a card to send U, convert to uollar, manage conditional transfers, or view history.'
                : 'اختر البطاقة المناسبة للتحويل، أو استلام المكافآت المشروطة، أو عرض سجل معاملاتك.'
            }
            cards={[
              {
                id: 'transfers',
                title: isEn ? 'Send & Convert' : 'التحويل والإرسال',
                description: isEn
                  ? 'Send U points to any user or convert U to uollar (100 U = 1).'
                  : 'أرسل نقاط U لأي مستخدم أو حوّل نقاطك إلى uollar فوراً.',
                status: isEn ? 'Direct transfer & conversion' : 'تحويل مباشر · 100 U = 1 uollar',
                icon: Send,
                accentClass:
                  'bg-zinc-950/5 dark:bg-white/10 text-zinc-950 dark:text-white border-zinc-300/70 dark:border-white/15',
                render: () => (
                  <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-5 h-5 text-zinc-950 dark:text-white shrink-0" />
                          <h2 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white">
                            {isEn ? 'Transfers & Conversion' : 'التحويل والإرسال'}
                          </h2>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {isEn
                            ? 'Send U points to other users, send conditional video rewards, or convert U into uollar'
                            : 'أرسل نقاط U للمستخدمين أو أنشئ تحويلاً مشروطاً بفيديو أو حوّل نقاطك إلى uollar'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            playSoundEffect('tap', userPrefs.soundEnabled);
                            setIsTransferOpen(true);
                          }}
                          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>{isEn ? 'Send / Transfer U' : 'إرسال / تحويل U'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            playSoundEffect('tap', userPrefs.soundEnabled);
                            setIsConvertOpen(true);
                          }}
                          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950 text-xs sm:text-sm font-bold hover:bg-emerald-700 dark:hover:bg-emerald-400 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                        >
                          <ArrowLeftRight className="w-4 h-4" />
                          <span>{isEn ? 'Convert to uollar' : 'تحويل إلى uollar'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626]">
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {isEn ? 'Available U Points' : 'رصيد نقاط U المتاح'}
                        </p>
                        <p className="text-2xl font-mono-num font-bold text-zinc-950 dark:text-white mt-1">
                          {isAdmin ? '∞ U' : `${formatU(activeUser.balance)} U`}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626]">
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {isEn ? 'uollar Balance (100 U = 1 uollar)' : 'رصيد uollar (100 U = 1 uollar)'}
                        </p>
                        <p
                          dir="ltr"
                          className="text-2xl font-mono-num font-bold text-emerald-600 dark:text-emerald-400 mt-1 text-start"
                        >
                          {formatU(activeUser.uollarBalance ?? 0)} uollar
                        </p>
                      </div>
                    </div>
                  </section>
                ),
              },
              {
                id: 'conditional',
                title: isEn ? 'Conditional Transfers' : 'التحويلات المشروطة',
                description: isEn
                  ? 'Claim video-conditional transfers sent to you or track outgoing ones.'
                  : 'استلم التحويلات المشروطة بفيديو أو تابع التحويلات الصادرة.',
                badge:
                  pendingIncomingConditionalCount > 0
                    ? `${pendingIncomingConditionalCount}`
                    : undefined,
                status:
                  pendingIncomingConditionalCount > 0
                    ? isEn
                      ? `${pendingIncomingConditionalCount} waiting for you`
                      : `${pendingIncomingConditionalCount} بانتظارك الآن`
                    : isEn
                    ? `${store.conditionalTransfers.length} total`
                    : `${store.conditionalTransfers.length} تحويل`,
                icon: Video,
                accentClass:
                  'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
                render: () => (
                  <ConditionalTransfersPanel
                    currentUserId={activeUser.id}
                    currentUsername={activeUser.username}
                    transfers={store.conditionalTransfers}
                    lang={currentLang}
                    onRequestClaim={handleRequestClaimConditional}
                  />
                ),
              },
              {
                id: 'activity',
                title: isEn ? 'Transaction History' : 'سجل المعاملات',
                description: isEn
                  ? 'Review all earned rewards, transfers, conversions, and deductions.'
                  : 'استعرض كل المكافآت والتحويلات وعمليات التحويل والخصومات.',
                status: isEn
                  ? `${activeUser.transactions.length} operation(s)`
                  : `${activeUser.transactions.length} عملية مسجّلة`,
                icon: History,
                accentClass:
                  'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
                render: () => (
                  <ActivityFeed transactions={activeUser.transactions} lang={currentLang} />
                ),
              },
            ]}
          />
        )}

        {activeTab === 'friends' && (
          <FriendsHub
            currentMemberUid={currentMemberUid}
            currentUsername={activeUser.username}
            currentBalance={activeUser.balance}
            isAdmin={isAdmin}
            members={allMemberProfiles}
            friendships={mergedFriendships}
            friendChallenges={mergedFriendChallenges}
            activeMessages={activeFriendMessages}
            selectedMemberUid={selectedMemberUid}
            lang={currentLang}
            onRefreshMembers={handleRefreshMembers}
            onSelectMember={setSelectedMemberUid}
            onSendFriendRequest={handleSendFriendRequest}
            onRespondFriendRequest={handleRespondFriendRequest}
            onRemoveFriendship={handleRemoveFriendship}
            onSendFriendMessage={handleSendFriendMessage}
            onCreateFriendChallenge={handleCreateFriendChallenge}
            onRespondFriendChallenge={handleRespondFriendChallenge}
            onCancelFriendChallenge={handleCancelFriendChallenge}
            onRequestCompleteFriendChallenge={handleRequestCompleteFriendChallenge}
          />
        )}

        {activeTab === 'groups' && (
          <GroupsHub
            currentMemberUid={currentMemberUid}
            currentBalance={activeUser.balance}
            isAdmin={isAdmin}
            allMembers={allMemberProfiles}
            groups={mergedGroups}
            activeGroupId={selectedGroupObj?.id ?? null}
            activeGroupMembers={activeGroupMembers}
            activeGroupTasks={activeGroupTasks}
            lang={currentLang}
            onSelectGroup={setActiveGroupId}
            onCreateGroup={handleCreateGroup}
            onAddGroupMember={handleAddGroupMember}
            onRemoveGroupMember={handleRemoveGroupMember}
            onLeaveGroup={handleLeaveGroup}
            onSetGroupCoMod={handleSetGroupCoMod}
            onTopUpTreasury={handleTopUpGroupTreasury}
            onDeleteGroup={handleDeleteGroup}
            onCreateGroupTask={handleCreateGroupTask}
            onToggleGroupTaskActive={handleToggleGroupTaskActive}
            onDeleteGroupTask={handleDeleteGroupTask}
            onRequestCompleteGroupTask={handleRequestCompleteGroupTask}
          />
        )}

        {activeTab === 'ustore' && (
          <UStoreHub
            currentMemberUid={currentMemberUid}
            uollarBalance={activeUser?.uollarBalance ?? 0}
            isAdmin={isAdmin}
            canModerate={isAdmin || isCurrentGoogleSiteOwner}
            lang={currentLang}
            onOpenConvertUollar={() => setIsConvertOpen(true)}
            digitalProducts={mergedDigitalProducts}
            digitalOrders={mergedDigitalOrders}
            onCreateDigitalProduct={handleCreateDigitalProduct}
            onToggleDigitalProductActive={handleToggleDigitalProductActive}
            onDeleteDigitalProduct={handleDeleteDigitalProduct}
            onPurchaseDigitalProduct={handlePurchaseDigitalProduct}
            onFetchDigitalProductSecret={handleFetchDigitalProductSecret}
            devGames={mergedDevGames}
            devGameOrders={mergedDevGameOrders}
            onCreateDevGame={handleCreateDevGame}
            onToggleDevGameActive={handleToggleDevGameActive}
            onDeleteDevGame={handleDeleteDevGame}
            onPurchaseDevGame={handlePurchaseDevGame}
            onFetchDevGameSecret={handleFetchDevGameSecret}
            focusTarget={externalUStoreFocus}
            currentUser={activeUser}
            memberProfiles={allMemberProfiles}
            onUpdateAccountAndStore={handleUpdateAccountAndStore}
            openMyStoreNonce={openMyStoreNonce}
            onNotify={(msg, tone) => pushToast(msg, tone, { force: true })}
          />
        )}

        {activeTab === 'store' && (
          <StoreCommunityHub
            user={activeUser}
            cosmetics={activeCosmetics}
            community={communityState}
            lang={currentLang}
            soundEnabled={userPrefs.soundEnabled}
            currentMemberUid={currentMemberUid}
            canModerate={isAdmin || isCurrentGoogleSiteOwner}
            digitalProducts={mergedDigitalProducts}
            digitalOrders={mergedDigitalOrders}
            onCreateDigitalProduct={handleCreateDigitalProduct}
            onToggleDigitalProductActive={handleToggleDigitalProductActive}
            onDeleteDigitalProduct={handleDeleteDigitalProduct}
            onPurchaseDigitalProduct={handlePurchaseDigitalProduct}
            onFetchDigitalProductSecret={handleFetchDigitalProductSecret}
            onPurchaseItem={handlePurchaseStoreItem}
            onOpenMysteryDrop={handleOpenMysteryDrop}
            onOpenProverbsBox={handleOpenProverbsBox}
            onOpenGames={() => navigateToTab('games')}
            onOpenConvertUollar={() => setIsConvertOpen(true)}
            onUpdateCosmetics={handleUpdateCosmetics}
            onCastPollVote={handleCastPollVote}
            onToggleUpvotePost={handleToggleUpvotePost}
          />
        )}

        {activeTab === 'feedback' && (
          <FeedbackModule
            user={activeUser}
            lang={currentLang}
            onEmailOpened={() => {
              playSoundEffect('notify', userPrefs.soundEnabled);
              pushToast(
                isEn
                  ? `Opened email draft to ${OFFICIAL_CONTACT_EMAIL}`
                  : `تم فتح تطبيق البريد لإرسال الملاحظة إلى ${OFFICIAL_CONTACT_EMAIL}`,
                'positive'
              );
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsModule
            user={activeUser}
            googlePhotoUrl={auth.currentUser?.photoURL || null}
            adminSecurity={isAdmin ? adminSecurity : undefined}
            onUpdateProfile={handleUpdateProfile}
            onUpdateAccountAndStore={handleUpdateAccountAndStore}
            onOpenMyStore={() => {
              setOpenMyStoreNonce((n) => n + 1);
              navigateToTab('ustore');
            }}
            onUpdateEmail={handleUpdateEmail}
            onLinkGoogleAccount={handleGoogleSignIn}
            onUpdateAvatar={handleUpdateAvatar}
            onUpdatePassword={handleUpdatePassword}
            onUpdatePreferences={handleUpdatePreferences}
            onResetPreferences={handleResetPreferences}
            onClearLocalData={handleClearLocalData}
            onNotify={(message, tone) => pushToast(message, tone, { force: true })}
            onLockWallet={() => {
              playSoundEffect('tap', userPrefs.soundEnabled);
              setUnlockedWalletIds((prev) => ({ ...prev, [activeUser.id]: false }));
            }}
            onOpenAdminSecurity={
              isAdmin
                ? () => {
                    setAdminPanelSubTab('security');
                    navigateToTab('admin');
                  }
                : undefined
            }
            onOpenFeedback={() => navigateToTab('feedback')}
            onExportData={handleExportData}
            onClearHistory={handleClearHistory}
            onDeleteAccount={handleDeleteAccount}
            prayerReminderSlot={
              <PrayerReminderControls
                settings={prayerReminderSettings}
                lang={currentLang}
                onChange={handleUpdatePrayerReminderSettings}
                onEnableBrowser={() => void handleToggleBrowserPrayerAlerts()}
                onTestReminder={handleTestPrayerReminder}
              />
            }
          />
        )}

        <AboutProjectFooter
          lang={currentLang}
          className="pt-5"
          onOpenFeedback={() => navigateToTab('feedback')}
        />
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation (5 clean destinations incl. Menu) */}
      <nav
        aria-label={isEn ? 'Bottom Navigation' : 'التنقل السفلي'}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-black/95 backdrop-blur-md border-t border-zinc-200 dark:border-[#222222] pb-[env(safe-area-inset-bottom)] transition-colors"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-5 h-14 sm:h-16 items-center">
          {[
            { id: 'overview' as const, label: isEn ? 'Home' : 'الرئيسية', icon: LayoutGrid },
            { id: 'deeni' as const, label: isEn ? 'Deeni' : 'ديني', icon: MoonStar },
            { id: 'tasks' as const, label: isEn ? 'Tasks' : 'مهام', icon: CheckSquare },
            { id: 'finance' as const, label: isEn ? 'Money' : 'معاملات', icon: ArrowLeftRight },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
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

          <button
            type="button"
            onClick={() => {
              playSoundEffect('tap', userPrefs.soundEnabled);
              setIsMenuOpen(true);
            }}
            className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              isMenuOpen
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
            }`}
          >
            <Menu className="w-4 h-4" />
            {pendingFriendAlertsCount > 0 && (
              <span className="absolute top-1.5 end-3 w-2 h-2 rounded-full bg-zinc-950 dark:bg-white" />
            )}
            <span className="truncate max-w-full px-0.5">
              {isEn ? 'Menu' : 'القائمة'}
            </span>
          </button>
        </div>
      </nav>

      {/* Smart Questions & Camera Proof Task Verification Modal */}
      <TaskPhotoVerifyModal
        task={photoVerifyTask}
        reward={currentTaskReward}
        lang={currentLang}
        onClose={() => setPhotoVerifyTask(null)}
        onVerified={(verifiedTask, method) => handleTaskVerified(verifiedTask, method)}
        onPenalty={(flaggedTask, method) => handleDishonestVerificationPenalty(flaggedTask, method)}
      />

      {/* Completion Confirmation Modal */}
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
        isInfinite={isAdmin}
        currentUsername={activeUser.username}
        highlightPasses={activeCosmetics.highlightTransferPasses}
        recipients={allMemberProfiles
          .filter(
            (m) =>
              m.uid !== currentMemberUid &&
              m.username.toLowerCase() !== activeUser.username.toLowerCase()
          )
          .map((m) => ({ id: m.uid, username: m.username, name: m.name }))}
        soundEnabled={userPrefs.soundEnabled}
        lang={currentLang}
        onClose={() => setIsTransferOpen(false)}
        onSubmitTransfer={handleSubmitTransfer}
      />

      {/* U Points -> uollar Conversion Modal */}
      <ConvertUollarModal
        isOpen={isConvertOpen}
        currentBalance={activeUser.balance}
        currentUollarBalance={activeUser.uollarBalance ?? 0}
        isInfinite={isAdmin}
        soundEnabled={userPrefs.soundEnabled}
        lang={currentLang}
        onClose={() => setIsConvertOpen(false)}
        onConvert={handleConvertToUollar}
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
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 start-3.5 end-3.5 sm:start-auto sm:end-6 z-50 flex flex-col gap-2 pointer-events-none sm:max-w-sm"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`animate-toast-in px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold shadow-xl backdrop-blur-md flex items-center gap-2.5 ${
            toast.tone === 'positive'
              ? 'bg-emerald-50/95 border-emerald-300 text-emerald-900 dark:bg-[#101c14]/95 dark:border-emerald-700/70 dark:text-emerald-200'
              : toast.tone === 'negative'
              ? 'bg-red-50/95 border-red-300 text-red-900 dark:bg-[#1f1010]/95 dark:border-red-700/70 dark:text-red-200'
              : 'bg-white/95 border-zinc-300 text-zinc-950 dark:bg-[#141414]/95 dark:border-[#333333] dark:text-white'
          }`}
        >
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full shrink-0 ${
              toast.tone === 'positive'
                ? 'bg-emerald-500'
                : toast.tone === 'negative'
                ? 'bg-red-500'
                : 'bg-zinc-500 dark:bg-zinc-300'
            }`}
          />
          <span className="leading-snug">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
