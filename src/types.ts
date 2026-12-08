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

export interface UserPreferences {
  soundEnabled: boolean;
  coinAutoSpin: boolean;
  showStatusBar: boolean;
  language: AppLanguage;
  theme: AppTheme;
}

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  authProvider?: 'local' | 'google';
  email?: string;
  balance: number;
  tasbihTotal: number;
  lastPrayerDate: string;
  prayers: PrayersMap;
  tasks: TaskItem[];
  transactions: TransactionRecord[];
  preferences?: UserPreferences;
  cosmetics?: UserCosmetics;
  createdAt: string;
}

export interface WalletStore {
  users: Record<string, UserAccount>;
  activeUserId: string | null;
  conditionalTransfers: ConditionalTransfer[];
  pendingDirectTransfers: PendingDirectTransfer[];
  community?: CommunityState;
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
      kind: 'conditional_transfer';
      transferId: string;
      label: string;
      reward: number;
      fromUsername: string;
    };

export type ActiveTab =
  | 'overview'
  | 'store'
  | 'prayers'
  | 'tasks'
  | 'games'
  | 'tasbih'
  | 'history'
  | 'settings';

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'positive' | 'negative' | 'neutral';
}
