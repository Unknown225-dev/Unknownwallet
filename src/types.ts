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

export interface UserPreferences {
  soundEnabled: boolean;
  coinAutoSpin: boolean;
  showStatusBar: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  balance: number;
  tasbihTotal: number;
  lastPrayerDate: string;
  prayers: PrayersMap;
  tasks: TaskItem[];
  transactions: TransactionRecord[];
  preferences?: UserPreferences;
  createdAt: string;
}

export interface WalletStore {
  users: Record<string, UserAccount>;
  activeUserId: string | null;
  conditionalTransfers: ConditionalTransfer[];
  pendingDirectTransfers: PendingDirectTransfer[];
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
