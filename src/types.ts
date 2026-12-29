import type { StoreThemeConfig, StoreTypeId } from './storeTheme';
import type {
  AppAccentColor,
  AppBgStyle,
  AppButtonShape,
  AppCardShape,
  AppFontFamily,
} from './appAppearance';

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayersMap = Record<PrayerKey, boolean>;

export type TaskKind = 'message' | 'video';

export type MediaPlatform = 'youtube' | 'tiktok' | 'x' | 'mp4' | 'link' | 'none';

export interface TaskItem {
  id: string;
  title: string;
  message: string;
  kind: TaskKind;
  mediaUrl?: string;
  localFileName?: string;
  reward: number;
  completed: boolean;
  createdAt: string;
}

export interface AdminChallenge {
  id: string;
  title: string;
  description: string;
  category: string;
  reward: number;
  active: boolean;
  completedByUserIds: string[];
  createdAt: string;
}

export interface HabitChallenge {
  id: string;
  title: string;
  targetDays: number;
  goodHabits: string[];
  badHabits: string[];
  completedDayKeys: string[];
  rewardAmount: number;
  rewardClaimed: boolean;
  relapseCount?: number;
  lastResetAt?: string;
  createdAt: string;
  claimedAt?: string;
}

export type TransactionType =
  | 'prayer'
  | 'game'
  | 'task'
  | 'tasbih'
  | 'penalty'
  | 'transfer_out'
  | 'transfer_in'
  | 'conditional_out'
  | 'conditional_in'
  | 'store_purchase'
  | 'convert_uollar'
  | 'welcome';

export interface TransactionRecord {
  id: string;
  title: string;
  type: TransactionType;
  amount: number;
  timestamp: string;
  note?: string;
  counterparty?: string;
}

export type ProfileFrameStyle = 'none' | 'dashed_white';
export type ProfileAccentTheme = 'mono' | 'crimson';

export interface RedeemedPerkReceipt {
  id: string;
  perkId: string;
  title: string;
  code: string;
  detail: string;
  createdAt: string;
}

export interface UserCosmetics {
  ownedItems: string[];
  equippedBadges: string[];
  equippedTitleId: string | null;
  equippedFrame: ProfileFrameStyle;
  pixelNameEnabled: boolean;
  equippedAccent: ProfileAccentTheme;
  equippedFace: string;
  highlightTransferPasses: number;
  pinnedNotePasses: number;
  suggestionPasses: number;
  hasVoteBoost2x: boolean;
  backstageUnlocked: boolean;
  show67Companion?: boolean;
  redeemedPerks: RedeemedPerkReceipt[];
}

export type CommunityPostKind =
  | 'pinned_note'
  | 'public_transfer'
  | 'suggestion'
  | 'perk_shoutout'
  | 'perk_topic';

export interface CommunityPost {
  id: string;
  ownerUid?: string;
  kind: CommunityPostKind;
  authorName: string;
  authorUsername: string;
  authorFace?: string;
  authorTitle?: string;
  authorBadges?: string[];
  body: string;
  highlighted?: boolean;
  amount?: number;
  recipientUsername?: string;
  upvotes?: number;
  expiresAtMs?: number;
  createdAt: string;
}

export interface PollVoteRecord {
  pollId: string;
  voterKey: string;
  optionId: string;
  weight: 1 | 2;
  createdAt: string;
}

export interface CommunityState {
  posts: CommunityPost[];
  pollVotes: PollVoteRecord[];
  dropClaims: Record<string, string[]>; // dropId -> array of claiming usernames/keys
  upvotedPostIds: string[];
}

export interface ConditionalTransfer {
  id: string;
  fromUserId: string;
  fromUsername: string;
  fromName: string;
  toUserId?: string;
  toUsername: string;
  toName: string;
  amount: number;
  note?: string;
  mediaSource: 'url' | 'storage';
  mediaUrl?: string;
  videoStorageId?: string;
  fileName?: string;
  status: 'pending' | 'claimed';
  createdAt: string;
  claimedAt?: string;
}

export interface PendingDirectTransfer {
  id: string;
  fromUsername: string;
  toUsername: string;
  amount: number;
  note?: string;
  createdAt: string;
}

export type AppLanguage = 'ar' | 'en';
export type AppTheme = 'dark' | 'light';
export type AppFontSize = 'small' | 'normal' | 'large';

export interface PomodoroSessionRecord {
  id: string;
  subject: string;
  durationMinutes: number;
  reward: number;
  completedAt: string;
}

export interface UserPreferences {
  soundEnabled: boolean;
  notificationsEnabled?: boolean;
  coinAutoSpin: boolean;
  showStatusBar: boolean;
  language: AppLanguage;
  theme: AppTheme;
  fontSize?: AppFontSize;
  buttonShape?: AppButtonShape;
  cardShape?: AppCardShape;
  accentColor?: AppAccentColor;
  fontFamily?: AppFontFamily;
  bgStyle?: AppBgStyle;
  reduceMotion?: boolean;
  passcodeEnabled?: boolean;
  passcodeHash?: string;
  profileSetupCompleted?: boolean;
  securityPasswordSalt?: string;
  securityPasswordHash?: string;
  passkeyCredentialId?: string;
  passkeyLabel?: string;
  passkeyCreatedAt?: string;
  pomodoroHistory?: PomodoroSessionRecord[];
  pomodoroTotalMinutes?: number;
  pomodoroCompletedCount?: number;
}

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  isAdmin?: boolean;
  authProvider?: 'local' | 'google';
  email?: string;
  avatar?: string;
  bio?: string;
  storeName?: string;
  storeHandle?: string;
  storeBio?: string;
  storeType?: StoreTypeId;
  storeTheme?: StoreThemeConfig;
  balance: number;
  uollarBalance?: number;
  tasbihTotal: number;
  completedTasksTotal?: number;
  lastPrayerDate: string;
  prayers: PrayersMap;
  tasks: TaskItem[];
  habitChallenges?: HabitChallenge[];
  transactions: TransactionRecord[];
  preferences?: UserPreferences;
  cosmetics?: UserCosmetics;
  createdAt: string;
}

export interface MemberProfile {
  uid: string;
  name: string;
  username: string;
  face: string;
  avatar?: string;
  bio?: string;
  storeName?: string;
  storeHandle?: string;
  storeBio?: string;
  storeType?: StoreTypeId;
  storeTheme?: StoreThemeConfig;
  titleId?: string | null;
  badges: string[];
  frame: ProfileFrameStyle;
  accent: ProfileAccentTheme;
  pixelNameEnabled: boolean;
  isAdmin?: boolean;
  source: 'google' | 'local' | 'admin';
  updatedAt: string;
}

export type FriendshipStatus = 'pending' | 'accepted' | 'declined';

export interface FriendshipRecord {
  id: string;
  requesterUid: string;
  recipientUid: string;
  participantUids: [string, string];
  requesterName: string;
  requesterUsername: string;
  requesterFace?: string;
  recipientName: string;
  recipientUsername: string;
  recipientFace?: string;
  status: FriendshipStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FriendMessageRecord {
  id: string;
  friendshipId: string;
  senderUid: string;
  senderName: string;
  senderUsername: string;
  body: string;
  createdAt: string;
}

export type FriendChallengeKind = 'request' | 'challenge';
export type FriendChallengeStatus =
  | 'pending_accept'
  | 'active'
  | 'completed'
  | 'declined'
  | 'cancelled';

export interface FriendChallengeRecord {
  id: string;
  friendshipId: string;
  fromUid: string;
  fromUsername: string;
  fromName: string;
  toUid: string;
  toUsername: string;
  toName: string;
  participantUids: [string, string];
  kind: FriendChallengeKind;
  title: string;
  description: string;
  reward: number;
  status: FriendChallengeStatus;
  senderRefunded: boolean;
  createdAt: string;
  updatedAt: string;
}

export type GroupCategory = 'students' | 'tasks' | 'challenges';
export type GroupRole = 'leader' | 'co_mod' | 'member';
export type GroupTaskKind = 'task' | 'challenge';

export interface GroupRecord {
  id: string;
  name: string;
  description: string;
  category: GroupCategory;
  leaderUid: string;
  leaderName: string;
  leaderUsername: string;
  coModUid: string;
  memberUids: string[];
  treasuryBalance: number;
  initialGrant: number;
  createdAt: string;
  updatedAt: string;
}

export interface GroupMemberRecord {
  uid: string;
  groupId: string;
  name: string;
  username: string;
  face: string;
  role: GroupRole;
  joinedAt: string;
}

export interface GroupTaskRecord {
  id: string;
  groupId: string;
  createdByUid: string;
  createdByName: string;
  createdByUsername: string;
  kind: GroupTaskKind;
  title: string;
  description: string;
  reward: number;
  active: boolean;
  completedByUids: string[];
  createdAt: string;
  updatedAt: string;
}

export type FeedbackCategory = 'general' | 'feature' | 'bug' | 'praise';
export type FeedbackStatus = 'new' | 'reviewed';

export interface FeedbackNoteRecord {
  id: string;
  ownerUid: string;
  authorName: string;
  authorUsername: string;
  replyEmail?: string;
  category: FeedbackCategory;
  subject: string;
  message: string;
  status: FeedbackStatus;
  source: 'google' | 'local';
  createdAt: string;
  updatedAt: string;
}

export type QuizQuestionType = 'mcq' | 'essay' | 'fill_blank';

export interface QuizQuestion {
  id: string;
  type?: QuizQuestionType; // defaults to 'mcq' for backward compatibility
  prompt: string;
  options: string[]; // 2-4 options for 'mcq', empty array for 'essay' / 'fill_blank'
  correctIndex: number; // primary correct index for single-choice 'mcq'
  correctIndices?: number[]; // used when allowMultiple is true on 'mcq'
  allowMultiple?: boolean; // multi-select checkbox mode for 'mcq'
  expectedAnswer?: string; // accepted/model answer for 'fill_blank' or 'essay'
  acceptedKeywords?: string[]; // alternative answers for 'fill_blank' or grading keywords for 'essay'
}

export interface QuizUserAnswer {
  selectedIndices?: number[];
  text?: string;
}

export type QuizStatus = 'pending' | 'completed';

export interface QuizRecord {
  id: string;
  fromUid: string;
  fromName: string;
  fromUsername: string;
  isAdminQuiz?: boolean;
  toUid: string; // recipient memberUid OR 'all' for admin broadcast
  toUsername: string; // recipient username OR 'all'
  toName: string;
  participantUids: string[];
  title: string;
  description: string;
  questions: QuizQuestion[];
  totalQuestions: number;
  reward: number;
  status: QuizStatus;
  completedByUids: string[];
  score?: number;
  earnedPoints?: number;
  escrowRefunded?: boolean;
  shareEnabled?: boolean;
  isSharedPractice?: boolean; // true for imported UWQ: practice copies (no U payout)
  createdAt: string;
  updatedAt: string;
}

export type ArticleCategory =
  | 'satirical'
  | 'science'
  | 'news'
  | 'opinion'
  | 'literary'
  | 'educational'
  | 'programming'
  | 'math'
  | 'physics'
  | 'history'
  | 'culture'
  | 'sports'
  | 'economy'
  | 'religion'
  | 'self_dev'
  | 'other';

export type ArticleVisibility = 'public' | 'private';

export type ArticleTitleFont =
  | 'default'
  | 'amiri'
  | 'kufi'
  | 'ruqaa'
  | 'changa'
  | 'tajawal'
  | 'pixel';

export interface ArticleSource {
  title: string;
  url: string;
}

export interface ArticleRecord {
  id: string;
  authorUid: string;
  authorName: string;
  authorUsername: string;
  authorAvatar?: string;
  byline?: string;
  coverImage?: string;
  titleFont?: ArticleTitleFont;
  title: string;
  category: ArticleCategory;
  content: string;
  sources?: ArticleSource[];
  wordCount: number;
  reward: number;
  visibility: ArticleVisibility;
  createdAt: string;
  updatedAt: string;
}

export type FreelanceRoleMode = 'client' | 'freelancer';

export type FreelanceCategory =
  | 'video_editing'
  | 'programming'
  | 'design'
  | 'writing'
  | 'audio'
  | 'marketing'
  | 'tutoring'
  | 'other';

export interface FreelanceServiceRecord {
  id: string;
  sellerUid: string;
  sellerName: string;
  sellerUsername: string;
  sellerAvatar?: string;
  title: string;
  category: FreelanceCategory;
  description: string;
  priceUollar: number; // 1..100 uollar
  deliveryDays: number; // 1..30
  portfolioUrl?: string;
  telegramUrl?: string;
  whatsappUrl?: string;
  walletUrl?: string; // Mandatory on new services for real-money fallback / payouts
  active: boolean;
  completedCount: number;
  createdAt: string;
  updatedAt: string;
}

export type FreelanceRequestStatus = 'open' | 'assigned' | 'closed';

export interface FreelanceRequestRecord {
  id: string;
  clientUid: string;
  clientName: string;
  clientUsername: string;
  clientAvatar?: string;
  title: string;
  category: FreelanceCategory;
  description: string;
  budgetUollar: number; // 1..100 uollar
  deliveryDays: number; // 1..30
  telegramUrl?: string;
  whatsappUrl?: string;
  status: FreelanceRequestStatus;
  bidCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FreelanceBidRecord {
  id: string; // freelancerUid
  requestId: string;
  freelancerUid: string;
  freelancerName: string;
  freelancerUsername: string;
  priceUollar: number; // 1..100 uollar
  deliveryDays: number; // 1..30
  message: string;
  telegramUrl?: string;
  whatsappUrl?: string;
  walletUrl?: string; // Mandatory on new bids
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export type FreelanceOrderStatus =
  | 'pending'
  | 'in_progress'
  | 'delivered'
  | 'payment_pending_confirm'
  | 'completed'
  | 'cancelled';

export type FreelancePaymentMethod = 'uollar' | 'real_money';

export interface FreelanceOrderRecord {
  id: string;
  serviceId?: string;
  requestId?: string;
  title: string;
  category: FreelanceCategory;
  clientUid: string;
  clientName: string;
  clientUsername: string;
  clientTelegramUrl?: string;
  clientWhatsappUrl?: string;
  freelancerUid: string;
  freelancerName: string;
  freelancerUsername: string;
  freelancerTelegramUrl?: string;
  freelancerWhatsappUrl?: string;
  freelancerWalletUrl?: string;
  participantUids: [string, string];
  priceUollar: number; // 1..100 uollar
  deliveryDays: number;
  brief: string;
  deliveryNote?: string;
  previewImage?: string; // Auto-watermarked compressed JPEG data URL (<= 48000 chars)
  previewLink?: string; // Watermarked external preview link (https://...)
  watermarkConfirmed?: boolean;
  deliveryLink?: string; // Clean final unwatermarked file link (released after payment)
  paymentMethod?: FreelancePaymentMethod;
  paymentProofNote?: string;
  status: FreelanceOrderStatus;
  clientRefunded: boolean;
  freelancerPaid: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WalletStore {
  users: Record<string, UserAccount>;
  activeUserId: string | null;
  conditionalTransfers: ConditionalTransfer[];
  pendingDirectTransfers: PendingDirectTransfer[];
  adminChallenges?: AdminChallenge[];
  community?: CommunityState;
  friendships?: FriendshipRecord[];
  friendMessages?: FriendMessageRecord[];
  friendChallenges?: FriendChallengeRecord[];
  groups?: GroupRecord[];
  groupMembers?: GroupMemberRecord[];
  groupTasks?: GroupTaskRecord[];
  feedbackNotes?: FeedbackNoteRecord[];
  quizzes?: QuizRecord[];
  articles?: ArticleRecord[];
  freelanceServices?: FreelanceServiceRecord[];
  freelanceRequests?: FreelanceRequestRecord[];
  freelanceBids?: FreelanceBidRecord[];
  freelanceOrders?: FreelanceOrderRecord[];
  digitalProducts?: DigitalProductRecord[];
  digitalProductSecrets?: Record<string, DigitalProductSecret>;
  digitalOrders?: DigitalOrderRecord[];
  devGames?: DevGameRecord[];
  devGameSecrets?: Record<string, DevGameSecret>;
  devGameOrders?: DevGameOrderRecord[];
}

export type DevGameLanguage =
  | 'html_js'
  | 'typescript'
  | 'python'
  | 'lua'
  | 'gdscript'
  | 'csharp'
  | 'cpp'
  | 'scratch'
  | 'other';

export type DevItemType = 'game' | 'app';

export type DevReleaseFormat = 'apk' | 'exe' | 'both' | 'source';

export interface DevGameRecord {
  id: string;
  sellerUid: string;
  sellerName: string;
  sellerUsername: string;
  sellerAvatar?: string;
  title: string;
  itemType?: DevItemType; // 'game' (default) or 'app'
  releaseFormat?: DevReleaseFormat; // 'apk', 'exe', 'both', or 'source'
  language: DevGameLanguage;
  description: string;
  controlsNote?: string;
  priceUollar: number; // Bounded by programming language max
  coverImage?: string; // Compressed JPEG data URL (<= 48000 chars) — App/Game profile image
  demoUrl?: string; // Optional safe https:// live demo link
  hasInlineCode: boolean; // True when playable/viewable code is stored inside secret doc
  hasDownloadLink: boolean; // True when external download link is stored inside secret doc
  hasApk?: boolean; // True when a protected Android APK download link is attached
  apkFileName?: string; // Verified .apk filename (<= 120 chars)
  apkSizeBytes?: number; // File size in bytes
  apkVersion?: string; // Optional version label (e.g. 1.0.0)
  apkPackageName?: string; // Optional Android package ID (e.g. com.dev.game)
  apkSha256?: string; // SHA-256 integrity hash (64 hex chars)
  hasExe?: boolean; // True when a protected Windows EXE download link is attached
  exeFileName?: string; // Verified .exe filename (<= 120 chars)
  exeSizeBytes?: number; // File size in bytes
  exeVersion?: string; // Optional version label (e.g. 1.0.0)
  exeSha256?: string; // SHA-256 integrity hash (64 hex chars)
  active: boolean;
  salesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DevGameSecret {
  gameId: string;
  sellerUid: string;
  sourceCode?: string; // Up to 60000 chars (protected until purchased)
  downloadUrl?: string; // Safe https:// download link (protected until purchased)
  apkUrl?: string; // Safe https:// Android APK download link (protected until purchased)
  exeUrl?: string; // Safe https:// Windows EXE download link (protected until purchased)
  accessNote?: string; // Setup/run instructions (<= 500 chars)
  updatedAt: string;
}

export interface DevGameOrderRecord {
  id: string; // Deterministic: `${buyerUid}_${gameId}`
  gameId: string;
  title: string;
  language: DevGameLanguage;
  buyerUid: string;
  buyerName: string;
  buyerUsername: string;
  sellerUid: string;
  sellerName: string;
  sellerUsername: string;
  participantUids: [string, string];
  priceUollar: number;
  sellerPaid: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DigitalProductCategory =
  | 'ebook'
  | 'booklet'
  | 'sticker'
  | 'template'
  | 'course'
  | 'software'
  | 'media'
  | 'resource'
  | 'other';

export interface DigitalProductRecord {
  id: string;
  sellerUid: string;
  sellerName: string;
  sellerUsername: string;
  sellerAvatar?: string;
  storeName?: string;
  title: string;
  category: DigitalProductCategory;
  description: string;
  priceUollar: number; // 1..500 uollar
  coverImage?: string; // Compressed JPEG data URL (<= 48000 chars)
  previewUrl?: string; // Optional safe https:// preview/demo link
  active: boolean;
  salesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DigitalProductSecret {
  productId: string;
  sellerUid: string;
  downloadUrl: string; // Safe https:// download/access link (protected until purchased)
  accessNote?: string; // Optional instructions, password, or license note
  updatedAt: string;
}

export interface DigitalOrderRecord {
  id: string; // Deterministic: `${buyerUid}_${productId}`
  productId: string;
  title: string;
  category: DigitalProductCategory;
  buyerUid: string;
  buyerName: string;
  buyerUsername: string;
  sellerUid: string;
  sellerName: string;
  sellerUsername: string;
  participantUids: [string, string];
  priceUollar: number;
  sellerPaid: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PendingOathAction =
  | {
      kind: 'prayer';
      prayerKey: PrayerKey;
      label: string;
      reward: number;
    }
  | {
      kind: 'task';
      taskId: string;
      label: string;
      reward: number;
    }
  | {
      kind: 'admin_challenge';
      challengeId: string;
      label: string;
      reward: number;
    }
  | {
      kind: 'friend_challenge';
      challengeId: string;
      label: string;
      reward: number;
      fromUsername: string;
    }
  | {
      kind: 'group_task';
      groupId: string;
      groupName: string;
      taskId: string;
      taskKind: GroupTaskKind;
      label: string;
      reward: number;
    }
  | {
      kind: 'conditional_transfer';
      transferId: string;
      label: string;
      reward: number;
      fromUsername: string;
    }
  | {
      kind: 'efb_donation';
      label: string;
      reward: number;
    }
  | {
      kind: 'habit_challenge';
      challengeId: string;
      label: string;
      reward: number;
    };

export type ActiveTab =
  | 'overview'
  | 'admin'
  | 'deeni'
  | 'donations'
  | 'tasks'
  | 'pomodoro'
  | 'articles'
  | 'freelance'
  | 'quizzes'
  | 'games'
  | 'finance'
  | 'friends'
  | 'groups'
  | 'ustore'
  | 'store'
  | 'feedback'
  | 'settings';

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface ReferralRecord {
  id: string; // referredUid
  referredUid: string;
  referredName: string;
  referredUsername: string;
  referrerUid: string;
  rewardAmount: number;
  referrerPaid: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AdminSecurityEventKind =
  | 'login_success'
  | 'login_failed'
  | 'login_locked'
  | 'password_updated'
  | 'password_reset'
  | 'passcode_updated'
  | 'action_pin_updated'
  | 'policy_updated'
  | 'session_locked'
  | 'grant_authorized';

export interface AdminSecurityEvent {
  id: string;
  kind: AdminSecurityEventKind;
  detail: string;
  timestamp: string;
}

export interface AdminSecurityConfig {
  customPasswordSalt?: string;
  customPasswordHash?: string;
  passcodeEnabled: boolean;
  passcodeHash?: string;
  requireActionPinForGrants: boolean;
  actionPinSalt?: string;
  actionPinHash?: string;
  autoLockMinutes: 0 | 2 | 5 | 15 | 30;
  maxFailedAttempts: 3 | 5 | 10;
  lockoutMinutes: 1 | 5 | 15;
  failedLoginAttempts: number;
  lockedUntilMs?: number;
  hideAdminFromPublicFeed?: boolean;
  securityLog: AdminSecurityEvent[];
}

export type PointsLedgerType = 'earn' | 'spend' | 'bonus' | 'adjustment' | 'refund';
export type PointsLedgerStatus = 'completed' | 'pending' | 'reversed';

export interface PointsLedgerEntry {
  id: string;
  type: PointsLedgerType;
  /** Signed integer delta: positive adds points, negative deducts points */
  amount: number;
  title: string;
  note: string;
  timestamp: string;
  status: PointsLedgerStatus;
  /** Set on a reversal entry pointing back to the reversed manual adjustment */
  reversesId?: string;
  /** Set on a manual adjustment entry once it has been undone/reversed */
  reversedById?: string;
  /** True when this entry was created by an admin adjustment allowed to go negative */
  allowNegative?: boolean;
  /** True when recorded locally offline and awaiting Firestore sync */
  offlinePending?: boolean;
}

export interface UollarWalletState {
  currentBalance: number;
  pendingBalance: number;
  totalEarned: number;
  totalSpent: number;
  lastUpdated: string;
}

export interface PendingPointsMutation {
  entry: PointsLedgerEntry;
  direction: 'add' | 'deduct' | 'reverse';
  targetEntryId?: string;
  allowNegative?: boolean;
  queuedAt: string;
}
