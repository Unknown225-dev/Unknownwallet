import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  buildCanonicalFriendshipId,
  createEmptyPrayers,
  DEFAULT_COSMETICS,
  DEFAULT_PREFERENCES,
  getTodayDateKey,
  GROUP_INITIAL_TREASURY,
  makeTransaction,
  normalizeCosmetics,
  normalizeHabitChallenges,
  roundU,
  STARTING_BALANCE,
} from './storage';
import {
  ArticleCategory,
  ArticleRecord,
  ArticleTitleFont,
  ArticleVisibility,
  CommunityPost,
  FeedbackCategory,
  FeedbackNoteRecord,
  FriendChallengeRecord,
  FriendMessageRecord,
  FriendshipRecord,
  GroupCategory,
  GroupMemberRecord,
  GroupRecord,
  GroupTaskRecord,
  MemberProfile,
  PollVoteRecord,
  QuizQuestion,
  QuizQuestionType,
  QuizRecord,
  TransactionRecord,
  UserAccount,
} from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export const APK_AUTH_CALLBACK_PREFIX = 'com.unknown.wallet://auth-callback';

interface ApkGoogleAuthPlugin {
  startServer(): Promise<{ port: number }>;
  consumeResult(): Promise<{ idToken: string | null; error: string | null }>;
  stopServer(): Promise<void>;
}

const ApkGoogleAuth = registerPlugin<ApkGoogleAuthPlugin>('ApkGoogleAuth');

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function extractAuthResultFromDeepLink(rawUrl: string): {
  idToken: string | null;
  errorCode: string | null;
} {
  if (!rawUrl || !rawUrl.startsWith('com.unknown.wallet://')) {
    return { idToken: null, errorCode: null };
  }
  try {
    const hashIndex = rawUrl.indexOf('#');
    const queryIndex = rawUrl.indexOf('?');
    const hashPart = hashIndex >= 0 ? rawUrl.slice(hashIndex + 1) : '';
    const queryPart =
      queryIndex >= 0
        ? rawUrl.slice(queryIndex + 1, hashIndex > queryIndex ? hashIndex : undefined)
        : '';
    const params = new URLSearchParams(hashPart || queryPart);
    return {
      idToken: params.get('idToken'),
      errorCode: params.get('error'),
    };
  } catch {
    return { idToken: null, errorCode: null };
  }
}

export async function signInWithGoogleIdToken(idToken: string): Promise<FirebaseUser> {
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  return result.user;
}

export async function getPendingLaunchAuthUrl(): Promise<string | null> {
  if (!isNativeApp()) return null;
  try {
    const launched = await CapApp.getLaunchUrl();
    if (launched?.url && launched.url.startsWith(APK_AUTH_CALLBACK_PREFIX)) {
      return launched.url;
    }
  } catch {
    // Ignore when unavailable
  }
  return null;
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

const APK_AUTH_BRIDGE_BASE_URL =
  import.meta.env.VITE_APK_AUTH_BRIDGE_URL || 'https://unknownwallet.ai.studio/';

export async function signInWithGoogleNativeOrWeb(
  lang: 'ar' | 'en' = 'ar'
): Promise<FirebaseUser> {
  if (!isNativeApp()) {
    return signInWithGooglePopup();
  }

  let callbackPort: number | null = null;
  try {
    const server = await ApkGoogleAuth.startServer();
    if (server?.port) {
      callbackPort = server.port;
    }
  } catch {
    // Deep link callback still completes auth without local loopback server
  }

  const bridgeUrl = new URL(APK_AUTH_BRIDGE_BASE_URL);
  bridgeUrl.searchParams.set('apkAuth', '1');
  bridgeUrl.searchParams.set('lang', lang);
  if (callbackPort) {
    bridgeUrl.searchParams.set('callbackPort', String(callbackPort));
  }
  const authLaunchUrl = bridgeUrl.toString();

  return new Promise<FirebaseUser>((resolve, reject) => {
    let settled = false;
    let closeGraceTimer: number | null = null;
    let urlHandle: { remove: () => Promise<void> } | null = null;
    let finishedHandle: { remove: () => Promise<void> } | null = null;

    const cleanup = () => {
      if (closeGraceTimer !== null) {
        window.clearTimeout(closeGraceTimer);
        closeGraceTimer = null;
      }
      if (urlHandle) {
        void urlHandle.remove().catch(() => undefined);
        urlHandle = null;
      }
      if (finishedHandle) {
        void finishedHandle.remove().catch(() => undefined);
        finishedHandle = null;
      }
      if (callbackPort !== null) {
        void ApkGoogleAuth.stopServer().catch(() => undefined);
      }
    };

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const completeWithToken = async (idToken: string | null, errorCode: string | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      void Browser.close().catch(() => undefined);

      if (errorCode) {
        const authErr = new Error(errorCode) as Error & { code?: string };
        authErr.code = errorCode;
        reject(authErr);
        return;
      }
      if (!idToken) {
        const cancelErr = new Error('Missing idToken') as Error & { code?: string };
        cancelErr.code = 'auth/popup-closed-by-user';
        reject(cancelErr);
        return;
      }
      try {
        const user = await signInWithGoogleIdToken(idToken);
        resolve(user);
      } catch (err) {
        reject(err);
      }
    };

    void (async () => {
      try {
        urlHandle = await CapApp.addListener('appUrlOpen', ({ url }) => {
          if (settled || !url.startsWith(APK_AUTH_CALLBACK_PREFIX)) return;
          const { idToken, errorCode } = extractAuthResultFromDeepLink(url);
          void completeWithToken(idToken, errorCode);
        });
        finishedHandle = await Browser.addListener('browserFinished', () => {
          if (settled) return;
          closeGraceTimer = window.setTimeout(async () => {
            if (settled) return;
            if (callbackPort !== null) {
              try {
                const polled = await ApkGoogleAuth.consumeResult();
                if (polled?.idToken || polled?.error) {
                  await completeWithToken(polled.idToken, polled.error);
                  return;
                }
              } catch {
                // Ignore consume errors and fall through to cancel
              }
            }
            const cancelErr = new Error('Browser closed') as Error & { code?: string };
            cancelErr.code = 'auth/popup-closed-by-user';
            fail(cancelErr);
          }, 350);
        });

        await Browser.open({
          url: authLaunchUrl,
          presentationStyle: 'popover',
        });
      } catch (err) {
        fail(err);
      }
    })();
  });
}

export async function consumeBridgeRedirectIdToken(): Promise<string | null> {
  try {
    const result = await getRedirectResult(auth);
    if (!result) return null;
    const cred = GoogleAuthProvider.credentialFromResult(result);
    return cred?.idToken || null;
  } catch {
    return null;
  }
}

export async function signInWithGoogleForBridge(): Promise<{
  idToken: string | null;
  redirected: boolean;
}> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const cred = GoogleAuthProvider.credentialFromResult(result);
    return {
      idToken: cred?.idToken || null,
      redirected: false,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return { idToken: null, redirected: true };
    }
    throw err;
  }
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

function sanitizeUsernameFromEmail(email: string | null, uid: string): string {
  const base = (email?.split('@')[0] || `user_${uid.slice(0, 6)}`)
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '_');
  return base.slice(0, 48) || `user_${uid.slice(0, 6)}`;
}

export async function loadOrCreateGoogleWallet(
  fbUser: FirebaseUser,
  existingLocal?: UserAccount
): Promise<UserAccount> {
  const uid = fbUser.uid;
  const walletPath = `wallets/${uid}`;
  const walletRef = doc(db, 'wallets', uid);

  let snap;
  try {
    snap = await getDoc(walletRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, walletPath);
  }

  const today = getTodayDateKey();
  const displayName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'مستخدم جوجل').slice(
    0,
    100
  );
  const username = existingLocal?.username || sanitizeUsernameFromEmail(fbUser.email, uid);

  if (!snap.exists()) {
    const initialBalance = existingLocal?.balance ?? STARTING_BALANCE;
    const initialUollarBalance = Math.max(
      0,
      Math.min(1000000000, Math.round(Number(existingLocal?.uollarBalance ?? 0) * 100) / 100)
    );
    const initialTasbih = existingLocal?.tasbihTotal ?? 0;
    const initialPrayers =
      existingLocal && existingLocal.lastPrayerDate === today
        ? existingLocal.prayers
        : createEmptyPrayers();
    const initialPrefs = { ...DEFAULT_PREFERENCES, ...existingLocal?.preferences };
    const initialCosmetics = normalizeCosmetics(existingLocal?.cosmetics);
    const initialHabitChallenges = normalizeHabitChallenges(existingLocal?.habitChallenges);
    const initialAvatar =
      existingLocal?.avatar ??
      (fbUser.photoURL && fbUser.photoURL.startsWith('https://')
        ? fbUser.photoURL.slice(0, 500)
        : '');

    const welcomeTx = makeTransaction({
      title: 'رصيد البداية عند الدخول بحساب جوجل',
      type: 'welcome',
      amount: initialBalance,
    });

    try {
      await setDoc(walletRef, {
        uid,
        name: displayName,
        username,
        ...(fbUser.email ? { email: fbUser.email.slice(0, 160) } : {}),
        ...(initialAvatar ? { avatar: initialAvatar.slice(0, 32000) } : {}),
        balance: initialBalance,
        uollarBalance: initialUollarBalance,
        tasbihTotal: initialTasbih,
        completedTasksTotal: Math.max(0, Math.floor(Number(existingLocal?.completedTasksTotal ?? 0))),
        lastPrayerDate: today,
        prayers: initialPrayers,
        habitChallenges: initialHabitChallenges,
        preferences: initialPrefs,
        cosmetics: initialCosmetics,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const txPath = `wallets/${uid}/transactions/${welcomeTx.id}`;
      try {
        await setDoc(doc(db, 'wallets', uid, 'transactions', welcomeTx.id), {
          id: welcomeTx.id,
          ownerUid: uid,
          title: welcomeTx.title.slice(0, 200),
          type: welcomeTx.type,
          amount: welcomeTx.amount,
          createdAt: serverTimestamp(),
        });
      } catch (txError) {
        handleFirestoreError(txError, OperationType.CREATE, txPath);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, walletPath);
    }

    return {
      id: `google-${uid}`,
      name: displayName,
      username,
      password: '',
      authProvider: 'google',
      email: fbUser.email || undefined,
      avatar: initialAvatar || undefined,
      balance: initialBalance,
      uollarBalance: initialUollarBalance,
      tasbihTotal: initialTasbih,
      completedTasksTotal: existingLocal?.completedTasksTotal ?? 0,
      lastPrayerDate: today,
      prayers: initialPrayers,
      tasks: existingLocal?.tasks ?? [],
      habitChallenges: initialHabitChallenges,
      preferences: initialPrefs,
      cosmetics: initialCosmetics,
      transactions: existingLocal?.transactions?.length
        ? existingLocal.transactions
        : [welcomeTx],
      createdAt: new Date().toISOString(),
    };
  }

  const data = snap.data();
  const isSameDay = data.lastPrayerDate === today;
  const prayers = isSameDay && data.prayers ? data.prayers : createEmptyPrayers();

  if (!isSameDay) {
    try {
      await updateDoc(walletRef, {
        lastPrayerDate: today,
        prayers,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, walletPath);
    }
  }

  // Load recent transactions from Firestore
  const txCollectionPath = `wallets/${uid}/transactions`;
  let loadedTxs: TransactionRecord[] = existingLocal?.transactions ?? [];
  try {
    const q = query(
      collection(db, 'wallets', uid, 'transactions'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const txSnap = await getDocs(q);
    if (!txSnap.empty) {
      loadedTxs = txSnap.docs.map((d) => {
        const row = d.data();
        const ts =
          row.createdAt && typeof row.createdAt.toDate === 'function'
            ? row.createdAt.toDate().toISOString()
            : new Date().toISOString();
        return {
          id: String(row.id || d.id),
          title: String(row.title || ''),
          type: row.type,
          amount: Number(row.amount || 0),
          timestamp: ts,
        } as TransactionRecord;
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, txCollectionPath);
  }

  return {
    id: `google-${uid}`,
    name: String(data.name || displayName),
    username: String(data.username || username),
    password: '',
    authProvider: 'google',
    email: fbUser.email || (data.email ? String(data.email) : undefined),
    avatar:
      typeof data.avatar === 'string'
        ? data.avatar || undefined
        : existingLocal?.avatar,
    balance: Number(data.balance ?? STARTING_BALANCE),
    uollarBalance: Math.max(
      0,
      Math.round(Number(data.uollarBalance ?? existingLocal?.uollarBalance ?? 0) * 100) / 100
    ),
    tasbihTotal: Number(data.tasbihTotal ?? 0),
    completedTasksTotal:
      typeof data.completedTasksTotal === 'number'
        ? data.completedTasksTotal
        : existingLocal?.completedTasksTotal ?? 0,
    lastPrayerDate: today,
    prayers,
    tasks: existingLocal?.tasks ?? [],
    habitChallenges: normalizeHabitChallenges(
      data.habitChallenges ?? existingLocal?.habitChallenges
    ),
    preferences: { ...DEFAULT_PREFERENCES, ...(data.preferences || {}) },
    cosmetics: normalizeCosmetics(data.cosmetics || existingLocal?.cosmetics),
    transactions: loadedTxs,
    createdAt: existingLocal?.createdAt || new Date().toISOString(),
  };
}

export async function syncWalletToFirestore(
  uid: string,
  account: UserAccount
): Promise<void> {
  const walletPath = `wallets/${uid}`;
  try {
    await updateDoc(doc(db, 'wallets', uid), {
      name: account.name.slice(0, 100),
      username: account.username.slice(0, 64),
      ...(account.email ? { email: account.email.trim().slice(0, 160) } : {}),
      avatar: typeof account.avatar === 'string' ? account.avatar.slice(0, 32000) : '',
      balance: Math.max(0, Math.min(1000000000, Number(account.balance))),
      uollarBalance: Math.max(
        0,
        Math.min(1000000000, Math.round(Number(account.uollarBalance ?? 0) * 100) / 100)
      ),
      tasbihTotal: Math.max(0, Math.floor(Number(account.tasbihTotal))),
      completedTasksTotal: Math.max(0, Math.floor(Number(account.completedTasksTotal ?? 0))),
      lastPrayerDate: account.lastPrayerDate,
      prayers: account.prayers,
      habitChallenges: normalizeHabitChallenges(account.habitChallenges),
      preferences: account.preferences || DEFAULT_PREFERENCES,
      cosmetics: account.cosmetics || DEFAULT_COSMETICS,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, walletPath);
  }
}

export async function addTransactionToFirestore(
  uid: string,
  tx: TransactionRecord
): Promise<void> {
  const safeId = tx.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const txPath = `wallets/${uid}/transactions/${safeId}`;
  try {
    await setDoc(doc(db, 'wallets', uid, 'transactions', safeId), {
      id: safeId,
      ownerUid: uid,
      title: tx.title.slice(0, 200),
      type: tx.type,
      amount: Math.max(-1000000000, Math.min(1000000000, Number(tx.amount))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, txPath);
  }
}

export async function publishCommunityPostToFirestore(
  uid: string,
  post: CommunityPost
): Promise<void> {
  const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const postPath = `community_posts/${safeId}`;
  const cleanBadges = (post.authorBadges || []).slice(0, 6).map((b) => String(b).slice(0, 24));
  const payload: Record<string, unknown> = {
    id: safeId,
    ownerUid: uid,
    kind: post.kind,
    authorName: post.authorName.slice(0, 100),
    authorUsername: post.authorUsername.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 64),
    body: post.body.slice(0, 400),
    isPublic: true,
    createdAt: serverTimestamp(),
  };
  if (post.authorFace) payload.authorFace = post.authorFace.slice(0, 16);
  if (post.authorTitle) payload.authorTitle = post.authorTitle.slice(0, 80);
  if (cleanBadges.length > 0) payload.authorBadges = cleanBadges;
  if (typeof post.expiresAtMs === 'number') payload.expiresAtMs = post.expiresAtMs;
  if (post.highlighted !== undefined || post.amount !== undefined || post.recipientUsername) {
    payload.meta = {
      highlighted: Boolean(post.highlighted),
      ...(typeof post.amount === 'number' ? { amount: post.amount } : {}),
      ...(post.recipientUsername ? { recipientUsername: post.recipientUsername.slice(0, 64) } : {}),
    };
  }

  try {
    await setDoc(doc(db, 'community_posts', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, postPath);
  }
}

export async function castPollVoteToFirestore(
  uid: string,
  vote: PollVoteRecord
): Promise<void> {
  const safePollId = vote.pollId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const voteId = `${safePollId}_${uid}`;
  const votePath = `poll_votes/${voteId}`;
  try {
    await setDoc(doc(db, 'poll_votes', voteId), {
      id: voteId,
      pollId: safePollId,
      ownerUid: uid,
      optionId: vote.optionId.slice(0, 64),
      weight: vote.weight === 2 ? 2 : 1,
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, votePath);
  }
}

export async function claimLimitedDropToFirestore(
  uid: string,
  dropId: string,
  username: string
): Promise<void> {
  const safeDropId = dropId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const claimId = `${safeDropId}_${uid}`;
  const claimPath = `drop_claims/${claimId}`;
  try {
    await setDoc(doc(db, 'drop_claims', claimId), {
      id: claimId,
      dropId: safeDropId,
      ownerUid: uid,
      authorUsername: username.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 64),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, claimPath);
  }
}

export async function fetchSharedCommunityData(): Promise<{
  posts: CommunityPost[];
  pollVotes: PollVoteRecord[];
  dropClaims: Record<string, string[]>;
}> {
  const posts: CommunityPost[] = [];
  const pollVotes: PollVoteRecord[] = [];
  const dropClaims: Record<string, string[]> = {};

  try {
    const postsQuery = query(
      collection(db, 'community_posts'),
      where('isPublic', '==', true),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const postsSnap = await getDocs(postsQuery);
    postsSnap.docs.forEach((d) => {
      const row = d.data();
      const ts =
        row.createdAt && typeof row.createdAt.toDate === 'function'
          ? row.createdAt.toDate().toISOString()
          : new Date().toISOString();
      const meta = (row.meta || {}) as Record<string, unknown>;
      posts.push({
        id: String(row.id || d.id),
        ownerUid: row.ownerUid ? String(row.ownerUid) : undefined,
        kind: row.kind,
        authorName: String(row.authorName || ''),
        authorUsername: String(row.authorUsername || ''),
        authorFace: row.authorFace ? String(row.authorFace) : undefined,
        authorTitle: row.authorTitle ? String(row.authorTitle) : undefined,
        authorBadges: Array.isArray(row.authorBadges)
          ? row.authorBadges.map((b: unknown) => String(b))
          : [],
        body: String(row.body || ''),
        highlighted: Boolean(meta.highlighted),
        amount: typeof meta.amount === 'number' ? meta.amount : undefined,
        recipientUsername:
          typeof meta.recipientUsername === 'string' ? meta.recipientUsername : undefined,
        expiresAtMs: typeof row.expiresAtMs === 'number' ? row.expiresAtMs : undefined,
        createdAt: ts,
      });
    });

    const votesQuery = query(
      collection(db, 'poll_votes'),
      where('isPublic', '==', true),
      limit(100)
    );
    const votesSnap = await getDocs(votesQuery);
    votesSnap.docs.forEach((d) => {
      const row = d.data();
      const ts =
        row.createdAt && typeof row.createdAt.toDate === 'function'
          ? row.createdAt.toDate().toISOString()
          : new Date().toISOString();
      pollVotes.push({
        pollId: String(row.pollId),
        voterKey: `google-${String(row.ownerUid)}`,
        optionId: String(row.optionId),
        weight: row.weight === 2 ? 2 : 1,
        createdAt: ts,
      });
    });

    const claimsQuery = query(
      collection(db, 'drop_claims'),
      where('isPublic', '==', true),
      limit(50)
    );
    const claimsSnap = await getDocs(claimsQuery);
    claimsSnap.docs.forEach((d) => {
      const row = d.data();
      const dropId = String(row.dropId);
      const claimer = String(row.authorUsername || row.ownerUid);
      if (!dropClaims[dropId]) dropClaims[dropId] = [];
      if (!dropClaims[dropId].includes(claimer)) {
        dropClaims[dropId].push(claimer);
      }
    });
  } catch (error) {
    console.warn('Could not fetch shared community data:', error);
  }

  return { posts, pollVotes, dropClaims };
}

function sanitizeSafeId(value: string, maxLen = 128): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen) || 'id';
}

function sanitizeSafeUsername(value: string): string {
  return value.trim().replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 64) || 'member';
}

function tsToIso(value: unknown): string {
  if (value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function syncMemberProfileToFirestore(
  uid: string,
  account: UserAccount
): Promise<void> {
  const safeUid = sanitizeSafeId(uid);
  const path = `member_profiles/${safeUid}`;
  const cosmetics = normalizeCosmetics(account.cosmetics);
  const cleanBadges = cosmetics.equippedBadges.slice(0, 6).map((b) => String(b).slice(0, 24));
  const payload: Record<string, unknown> = {
    uid: safeUid,
    name: account.name.trim().slice(0, 100) || 'Member',
    username: sanitizeSafeUsername(account.username),
    face: (cosmetics.equippedFace || '·‿·').slice(0, 16),
    avatar: typeof account.avatar === 'string' ? account.avatar.slice(0, 32000) : '',
    badges: cleanBadges,
    frame: cosmetics.equippedFrame === 'dashed_white' ? 'dashed_white' : 'none',
    accent: cosmetics.equippedAccent === 'crimson' ? 'crimson' : 'mono',
    pixelNameEnabled: Boolean(cosmetics.pixelNameEnabled),
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
  if (cosmetics.equippedTitleId) {
    payload.titleId = String(cosmetics.equippedTitleId).slice(0, 64);
  }

  try {
    await setDoc(doc(db, 'member_profiles', safeUid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapDocToMemberProfile(id: string, row: Record<string, unknown>): MemberProfile {
  return {
    uid: String(row.uid || id),
    name: String(row.name || 'Member'),
    username: String(row.username || 'member'),
    face: String(row.face || '·‿·'),
    avatar: typeof row.avatar === 'string' && row.avatar ? String(row.avatar) : undefined,
    titleId: row.titleId ? String(row.titleId) : null,
    badges: Array.isArray(row.badges) ? row.badges.map((b: unknown) => String(b)) : [],
    frame: row.frame === 'dashed_white' ? 'dashed_white' : 'none',
    accent: row.accent === 'crimson' ? 'crimson' : 'mono',
    pixelNameEnabled: Boolean(row.pixelNameEnabled),
    source: 'google',
    updatedAt: tsToIso(row.updatedAt),
  };
}

export async function fetchMemberProfilesFromFirestore(): Promise<MemberProfile[]> {
  try {
    const q = query(
      collection(db, 'member_profiles'),
      where('isPublic', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    const profiles = snap.docs.map((d) =>
      mapDocToMemberProfile(d.id, d.data() as Record<string, unknown>)
    );
    profiles.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return profiles;
  } catch (error) {
    console.warn('Could not fetch member profiles:', error);
    return [];
  }
}

export function subscribeMemberProfilesFromFirestore(
  onUpdate: (profiles: MemberProfile[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'member_profiles'),
    where('isPublic', '==', true),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const profiles = snap.docs.map((d) =>
        mapDocToMemberProfile(d.id, d.data() as Record<string, unknown>)
      );
      profiles.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      onUpdate(profiles);
    },
    (error) => {
      console.warn('Member profiles subscription warning:', error);
    }
  );
}

export function subscribeFriendshipsForUser(
  uid: string,
  onUpdate: (friendships: FriendshipRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friendships'),
    where('participantUids', 'array-contains', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: FriendshipRecord[] = snap.docs.map((d) => {
        const row = d.data();
        const participants: [string, string] =
          Array.isArray(row.participantUids) && row.participantUids.length >= 2
            ? [String(row.participantUids[0]), String(row.participantUids[1])]
            : [String(row.requesterUid), String(row.recipientUid)];
        return {
          id: String(row.id || d.id),
          requesterUid: String(row.requesterUid),
          recipientUid: String(row.recipientUid),
          participantUids: participants,
          requesterName: String(row.requesterName || ''),
          requesterUsername: String(row.requesterUsername || ''),
          requesterFace: row.requesterFace ? String(row.requesterFace) : '·‿·',
          recipientName: String(row.recipientName || ''),
          recipientUsername: String(row.recipientUsername || ''),
          recipientFace: row.recipientFace ? String(row.recipientFace) : '·‿·',
          status:
            row.status === 'accepted' || row.status === 'declined' ? row.status : 'pending',
          createdAt: tsToIso(row.createdAt),
          updatedAt: tsToIso(row.updatedAt),
        };
      });
      list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      onUpdate(list);
    },
    (error) => {
      console.warn('Friendships subscription warning:', error);
    }
  );
}

export async function sendFriendRequestFirestore(params: {
  requesterUid: string;
  requesterName: string;
  requesterUsername: string;
  requesterFace?: string;
  recipientUid: string;
  recipientName: string;
  recipientUsername: string;
  recipientFace?: string;
}): Promise<void> {
  const safeReqUid = sanitizeSafeId(params.requesterUid);
  const safeRecUid = sanitizeSafeId(params.recipientUid);
  const friendshipId = buildCanonicalFriendshipId(safeReqUid, safeRecUid);
  const path = `friendships/${friendshipId}`;
  const ref = doc(db, 'friendships', friendshipId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      if (existingData.status === 'accepted' || existingData.status === 'pending') {
        return;
      }
      // Remove previous declined entry so a clean pending request can be created
      await deleteDoc(ref);
    }

    await setDoc(ref, {
      id: friendshipId,
      requesterUid: safeReqUid,
      recipientUid: safeRecUid,
      participantUids: [safeReqUid, safeRecUid].sort(),
      requesterName: params.requesterName.trim().slice(0, 100) || 'Member',
      requesterUsername: sanitizeSafeUsername(params.requesterUsername),
      requesterFace: (params.requesterFace || '·‿·').slice(0, 16),
      recipientName: params.recipientName.trim().slice(0, 100) || 'Member',
      recipientUsername: sanitizeSafeUsername(params.recipientUsername),
      recipientFace: (params.recipientFace || '·‿·').slice(0, 16),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function respondFriendRequestFirestore(
  friendshipId: string,
  status: 'accepted' | 'declined'
): Promise<void> {
  const safeId = sanitizeSafeId(friendshipId);
  const path = `friendships/${safeId}`;
  try {
    await updateDoc(doc(db, 'friendships', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeFriendshipFirestore(friendshipId: string): Promise<void> {
  const safeId = sanitizeSafeId(friendshipId);
  const path = `friendships/${safeId}`;
  try {
    await deleteDoc(doc(db, 'friendships', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeFriendMessages(
  friendshipId: string,
  onUpdate: (messages: FriendMessageRecord[]) => void
): Unsubscribe {
  const safeId = sanitizeSafeId(friendshipId);
  const q = query(
    collection(db, 'friendships', safeId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs: FriendMessageRecord[] = snap.docs.map((d) => {
        const row = d.data();
        return {
          id: String(row.id || d.id),
          friendshipId: String(row.friendshipId || safeId),
          senderUid: String(row.senderUid),
          senderName: String(row.senderName || ''),
          senderUsername: String(row.senderUsername || ''),
          body: String(row.body || ''),
          createdAt: tsToIso(row.createdAt),
        };
      });
      onUpdate(msgs);
    },
    (error) => {
      console.warn('Friend messages subscription warning:', error);
    }
  );
}

export async function sendFriendMessageFirestore(
  friendshipId: string,
  message: FriendMessageRecord
): Promise<void> {
  const safeFriendshipId = sanitizeSafeId(friendshipId);
  const safeMsgId = sanitizeSafeId(message.id);
  const path = `friendships/${safeFriendshipId}/messages/${safeMsgId}`;
  try {
    await setDoc(doc(db, 'friendships', safeFriendshipId, 'messages', safeMsgId), {
      id: safeMsgId,
      friendshipId: safeFriendshipId,
      senderUid: sanitizeSafeId(message.senderUid),
      senderName: message.senderName.trim().slice(0, 100) || 'Member',
      senderUsername: sanitizeSafeUsername(message.senderUsername),
      body: message.body.trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeFriendChallengesForUser(
  uid: string,
  onUpdate: (challenges: FriendChallengeRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friend_challenges'),
    where('participantUids', 'array-contains', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: FriendChallengeRecord[] = snap.docs.map((d) => {
        const row = d.data();
        const participants: [string, string] =
          Array.isArray(row.participantUids) && row.participantUids.length >= 2
            ? [String(row.participantUids[0]), String(row.participantUids[1])]
            : [String(row.fromUid), String(row.toUid)];
        return {
          id: String(row.id || d.id),
          friendshipId: String(row.friendshipId),
          fromUid: String(row.fromUid),
          fromUsername: String(row.fromUsername || ''),
          fromName: String(row.fromName || ''),
          toUid: String(row.toUid),
          toUsername: String(row.toUsername || ''),
          toName: String(row.toName || ''),
          participantUids: participants,
          kind: row.kind === 'request' ? 'request' : 'challenge',
          title: String(row.title || ''),
          description: String(row.description || ''),
          reward: roundU(Number(row.reward || 0)),
          status:
            row.status === 'active' ||
            row.status === 'completed' ||
            row.status === 'declined' ||
            row.status === 'cancelled'
              ? row.status
              : 'pending_accept',
          senderRefunded: Boolean(row.senderRefunded),
          createdAt: tsToIso(row.createdAt),
          updatedAt: tsToIso(row.updatedAt),
        };
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(items);
    },
    (error) => {
      console.warn('Friend challenges subscription warning:', error);
    }
  );
}

export async function createFriendChallengeFirestore(
  challenge: FriendChallengeRecord
): Promise<void> {
  const safeId = sanitizeSafeId(challenge.id);
  const safeFriendshipId = sanitizeSafeId(challenge.friendshipId);
  const safeFromUid = sanitizeSafeId(challenge.fromUid);
  const safeToUid = sanitizeSafeId(challenge.toUid);
  const path = `friend_challenges/${safeId}`;
  try {
    await setDoc(doc(db, 'friend_challenges', safeId), {
      id: safeId,
      friendshipId: safeFriendshipId,
      fromUid: safeFromUid,
      fromUsername: sanitizeSafeUsername(challenge.fromUsername),
      fromName: challenge.fromName.trim().slice(0, 100) || 'Member',
      toUid: safeToUid,
      toUsername: sanitizeSafeUsername(challenge.toUsername),
      toName: challenge.toName.trim().slice(0, 100) || 'Member',
      participantUids: [safeFromUid, safeToUid].sort(),
      kind: challenge.kind === 'request' ? 'request' : 'challenge',
      title: challenge.title.trim().slice(0, 100),
      description: challenge.description.trim().slice(0, 300),
      reward: Math.max(0.01, Math.min(1000000, roundU(challenge.reward))),
      status: 'pending_accept',
      senderRefunded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFriendChallengeStatusFirestore(
  challengeId: string,
  status: 'active' | 'declined' | 'completed' | 'cancelled',
  senderRefunded?: boolean
): Promise<void> {
  const safeId = sanitizeSafeId(challengeId);
  const path = `friend_challenges/${safeId}`;
  const patch: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (typeof senderRefunded === 'boolean') {
    patch.senderRefunded = senderRefunded;
  }
  try {
    await updateDoc(doc(db, 'friend_challenges', safeId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function claimFriendChallengeRefundFirestore(
  challengeId: string
): Promise<void> {
  const safeId = sanitizeSafeId(challengeId);
  const path = `friend_challenges/${safeId}`;
  try {
    await updateDoc(doc(db, 'friend_challenges', safeId), {
      senderRefunded: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeGroupsForUser(
  uid: string,
  onUpdate: (groups: GroupRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'groups'),
    where('memberUids', 'array-contains', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: GroupRecord[] = snap.docs.map((d) => {
        const row = d.data();
        return {
          id: String(row.id || d.id),
          name: String(row.name || 'Group'),
          description: String(row.description || ''),
          category:
            row.category === 'tasks' || row.category === 'challenges'
              ? row.category
              : 'students',
          leaderUid: String(row.leaderUid || ''),
          leaderName: String(row.leaderName || ''),
          leaderUsername: String(row.leaderUsername || ''),
          coModUid: row.coModUid ? String(row.coModUid) : '',
          memberUids: Array.isArray(row.memberUids)
            ? row.memberUids.map((u: unknown) => String(u))
            : [],
          treasuryBalance: roundU(Number(row.treasuryBalance ?? 0)),
          initialGrant: Number(row.initialGrant ?? GROUP_INITIAL_TREASURY),
          createdAt: tsToIso(row.createdAt),
          updatedAt: tsToIso(row.updatedAt),
        };
      });
      list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      onUpdate(list);
    },
    (error) => {
      console.warn('Groups subscription warning:', error);
    }
  );
}

export function subscribeGroupMembers(
  groupId: string,
  onUpdate: (members: GroupMemberRecord[]) => void
): Unsubscribe {
  const safeGroupId = sanitizeSafeId(groupId);
  const q = query(collection(db, 'groups', safeGroupId, 'members'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const members: GroupMemberRecord[] = snap.docs.map((d) => {
        const row = d.data();
        return {
          uid: String(row.uid || d.id),
          groupId: String(row.groupId || safeGroupId),
          name: String(row.name || 'Member'),
          username: String(row.username || 'member'),
          face: String(row.face || '·‿·'),
          role:
            row.role === 'leader' || row.role === 'co_mod' ? row.role : 'member',
          joinedAt: tsToIso(row.joinedAt),
        };
      });
      const roleOrder = { leader: 0, co_mod: 1, member: 2 };
      members.sort((a, b) => roleOrder[a.role] - roleOrder[b.role]);
      onUpdate(members);
    },
    (error) => {
      console.warn('Group members subscription warning:', error);
    }
  );
}

export function subscribeGroupTasks(
  groupId: string,
  onUpdate: (tasks: GroupTaskRecord[]) => void
): Unsubscribe {
  const safeGroupId = sanitizeSafeId(groupId);
  const q = query(
    collection(db, 'groups', safeGroupId, 'tasks'),
    orderBy('createdAt', 'desc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const tasks: GroupTaskRecord[] = snap.docs.map((d) => {
        const row = d.data();
        return {
          id: String(row.id || d.id),
          groupId: String(row.groupId || safeGroupId),
          createdByUid: String(row.createdByUid || ''),
          createdByName: String(row.createdByName || ''),
          createdByUsername: String(row.createdByUsername || ''),
          kind: row.kind === 'challenge' ? 'challenge' : 'task',
          title: String(row.title || ''),
          description: String(row.description || ''),
          reward: roundU(Number(row.reward || 0)),
          active: row.active !== false,
          completedByUids: Array.isArray(row.completedByUids)
            ? row.completedByUids.map((u: unknown) => String(u))
            : [],
          createdAt: tsToIso(row.createdAt),
          updatedAt: tsToIso(row.updatedAt),
        };
      });
      onUpdate(tasks);
    },
    (error) => {
      console.warn('Group tasks subscription warning:', error);
    }
  );
}

export async function createGroupFirestore(params: {
  group: GroupRecord;
  members: GroupMemberRecord[];
}): Promise<void> {
  const safeGroupId = sanitizeSafeId(params.group.id);
  const safeLeaderUid = sanitizeSafeId(params.group.leaderUid);
  const cleanMemberUids = Array.from(
    new Set(params.group.memberUids.map((u) => sanitizeSafeId(u)))
  ).slice(0, 50);
  if (!cleanMemberUids.includes(safeLeaderUid)) {
    cleanMemberUids.unshift(safeLeaderUid);
  }
  const safeCoModUid =
    params.group.coModUid &&
    params.group.coModUid !== safeLeaderUid &&
    cleanMemberUids.includes(sanitizeSafeId(params.group.coModUid))
      ? sanitizeSafeId(params.group.coModUid)
      : '';

  const groupPath = `groups/${safeGroupId}`;
  try {
    await setDoc(doc(db, 'groups', safeGroupId), {
      id: safeGroupId,
      name: params.group.name.trim().slice(0, 80),
      description: params.group.description.trim().slice(0, 300),
      category: params.group.category,
      leaderUid: safeLeaderUid,
      leaderName: params.group.leaderName.trim().slice(0, 100) || 'Leader',
      leaderUsername: sanitizeSafeUsername(params.group.leaderUsername),
      coModUid: safeCoModUid,
      memberUids: cleanMemberUids,
      treasuryBalance: GROUP_INITIAL_TREASURY,
      initialGrant: GROUP_INITIAL_TREASURY,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, groupPath);
  }

  for (const m of params.members) {
    const safeUid = sanitizeSafeId(m.uid);
    const memberPath = `groups/${safeGroupId}/members/${safeUid}`;
    try {
      await setDoc(doc(db, 'groups', safeGroupId, 'members', safeUid), {
        uid: safeUid,
        groupId: safeGroupId,
        name: m.name.trim().slice(0, 100) || 'Member',
        username: sanitizeSafeUsername(m.username),
        face: (m.face || '·‿·').slice(0, 16),
        role:
          safeUid === safeLeaderUid
            ? 'leader'
            : safeCoModUid && safeUid === safeCoModUid
            ? 'co_mod'
            : 'member',
        joinedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, memberPath);
    }
  }
}

export async function addGroupMemberFirestore(
  groupId: string,
  nextMemberUids: string[],
  memberDoc: GroupMemberRecord
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const safeUid = sanitizeSafeId(memberDoc.uid);
  const cleanUids = Array.from(
    new Set(nextMemberUids.map((u) => sanitizeSafeId(u)))
  ).slice(0, 50);

  const memberPath = `groups/${safeGroupId}/members/${safeUid}`;
  try {
    await setDoc(doc(db, 'groups', safeGroupId, 'members', safeUid), {
      uid: safeUid,
      groupId: safeGroupId,
      name: memberDoc.name.trim().slice(0, 100) || 'Member',
      username: sanitizeSafeUsername(memberDoc.username),
      face: (memberDoc.face || '·‿·').slice(0, 16),
      role: 'member',
      joinedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, memberPath);
  }

  const groupPath = `groups/${safeGroupId}`;
  try {
    await updateDoc(doc(db, 'groups', safeGroupId), {
      memberUids: cleanUids,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, groupPath);
  }
}

export async function removeGroupMemberFirestore(
  groupId: string,
  nextMemberUids: string[],
  targetUid: string,
  nextCoModUid?: string
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const safeTargetUid = sanitizeSafeId(targetUid);
  const memberPath = `groups/${safeGroupId}/members/${safeTargetUid}`;

  try {
    await deleteDoc(doc(db, 'groups', safeGroupId, 'members', safeTargetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, memberPath);
  }

  const groupPath = `groups/${safeGroupId}`;
  const patch: Record<string, unknown> = {
    memberUids: nextMemberUids.map((u) => sanitizeSafeId(u)).slice(0, 50),
    updatedAt: serverTimestamp(),
  };
  if (typeof nextCoModUid === 'string') {
    patch.coModUid = nextCoModUid ? sanitizeSafeId(nextCoModUid) : '';
  }

  try {
    await updateDoc(doc(db, 'groups', safeGroupId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, groupPath);
  }
}

export async function setGroupCoModFirestore(
  groupId: string,
  nextCoModUid: string,
  prevCoModUid: string
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const safeNext = nextCoModUid ? sanitizeSafeId(nextCoModUid) : '';
  const safePrev = prevCoModUid ? sanitizeSafeId(prevCoModUid) : '';

  const groupPath = `groups/${safeGroupId}`;
  try {
    await updateDoc(doc(db, 'groups', safeGroupId), {
      coModUid: safeNext,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, groupPath);
  }

  if (safePrev && safePrev !== safeNext) {
    const prevPath = `groups/${safeGroupId}/members/${safePrev}`;
    try {
      await updateDoc(doc(db, 'groups', safeGroupId, 'members', safePrev), {
        role: 'member',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, prevPath);
    }
  }

  if (safeNext) {
    const nextPath = `groups/${safeGroupId}/members/${safeNext}`;
    try {
      await updateDoc(doc(db, 'groups', safeGroupId, 'members', safeNext), {
        role: 'co_mod',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, nextPath);
    }
  }
}

export async function updateGroupInfoFirestore(
  groupId: string,
  patch: { name: string; description: string; category: GroupCategory }
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const groupPath = `groups/${safeGroupId}`;
  try {
    await updateDoc(doc(db, 'groups', safeGroupId), {
      name: patch.name.trim().slice(0, 80),
      description: patch.description.trim().slice(0, 300),
      category: patch.category,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, groupPath);
  }
}

export async function topUpGroupTreasuryFirestore(
  groupId: string,
  nextTreasuryBalance: number
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const groupPath = `groups/${safeGroupId}`;
  try {
    await updateDoc(doc(db, 'groups', safeGroupId), {
      treasuryBalance: Math.max(0, Math.min(10000000, roundU(nextTreasuryBalance))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, groupPath);
  }
}

export async function deleteGroupFirestore(
  groupId: string,
  memberUids: string[],
  taskIds: string[]
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  for (const tId of taskIds) {
    const safeTaskId = sanitizeSafeId(tId);
    await deleteDoc(doc(db, 'groups', safeGroupId, 'tasks', safeTaskId)).catch(
      console.error
    );
  }
  for (const mUid of memberUids) {
    const safeUid = sanitizeSafeId(mUid);
    if (safeUid === auth.currentUser?.uid) continue;
    await deleteDoc(doc(db, 'groups', safeGroupId, 'members', safeUid)).catch(
      console.error
    );
  }
  if (auth.currentUser?.uid) {
    await deleteDoc(
      doc(db, 'groups', safeGroupId, 'members', auth.currentUser.uid)
    ).catch(console.error);
  }
  const groupPath = `groups/${safeGroupId}`;
  try {
    await deleteDoc(doc(db, 'groups', safeGroupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, groupPath);
  }
}

export async function createGroupTaskFirestore(
  groupId: string,
  task: GroupTaskRecord
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const safeTaskId = sanitizeSafeId(task.id);
  const taskPath = `groups/${safeGroupId}/tasks/${safeTaskId}`;
  try {
    await setDoc(doc(db, 'groups', safeGroupId, 'tasks', safeTaskId), {
      id: safeTaskId,
      groupId: safeGroupId,
      createdByUid: sanitizeSafeId(task.createdByUid),
      createdByName: task.createdByName.trim().slice(0, 100) || 'Member',
      createdByUsername: sanitizeSafeUsername(task.createdByUsername),
      kind: task.kind === 'challenge' ? 'challenge' : 'task',
      title: task.title.trim().slice(0, 100),
      description: task.description.trim().slice(0, 300),
      reward: Math.max(0.01, Math.min(10000, roundU(task.reward))),
      active: true,
      completedByUids: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, taskPath);
  }
}

export async function toggleGroupTaskActiveFirestore(
  groupId: string,
  taskId: string,
  active: boolean
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const safeTaskId = sanitizeSafeId(taskId);
  const taskPath = `groups/${safeGroupId}/tasks/${safeTaskId}`;
  try {
    await updateDoc(doc(db, 'groups', safeGroupId, 'tasks', safeTaskId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function deleteGroupTaskFirestore(
  groupId: string,
  taskId: string
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const safeTaskId = sanitizeSafeId(taskId);
  const taskPath = `groups/${safeGroupId}/tasks/${safeTaskId}`;
  try {
    await deleteDoc(doc(db, 'groups', safeGroupId, 'tasks', safeTaskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, taskPath);
  }
}

export async function completeGroupTaskFirestore(
  groupId: string,
  taskId: string,
  nextCompletedByUids: string[],
  nextTreasuryBalance: number
): Promise<void> {
  const safeGroupId = sanitizeSafeId(groupId);
  const safeTaskId = sanitizeSafeId(taskId);
  const batch = writeBatch(db);
  batch.update(doc(db, 'groups', safeGroupId, 'tasks', safeTaskId), {
    completedByUids: nextCompletedByUids.map((u) => sanitizeSafeId(u)).slice(0, 50),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'groups', safeGroupId), {
    treasuryBalance: Math.max(0, Math.min(10000000, roundU(nextTreasuryBalance))),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `groups/${safeGroupId}/tasks/${safeTaskId}`);
  }
}

export function subscribeFeedbackNotesFirestore(
  uid: string,
  isSiteOwner: boolean,
  onUpdate: (notes: FeedbackNoteRecord[]) => void
): Unsubscribe {
  const safeUid = sanitizeSafeId(uid);
  const q = isSiteOwner
    ? query(collection(db, 'feedback_notes'), orderBy('createdAt', 'desc'), limit(50))
    : query(collection(db, 'feedback_notes'), where('ownerUid', '==', safeUid), limit(50));

  return onSnapshot(
    q,
    (snap) => {
      const notes: FeedbackNoteRecord[] = snap.docs.map((d) => {
        const row = d.data();
        const cat = String(row.category || 'general');
        const safeCategory: FeedbackCategory =
          cat === 'feature' || cat === 'bug' || cat === 'praise' ? cat : 'general';
        return {
          id: String(row.id || d.id),
          ownerUid: String(row.ownerUid || safeUid),
          authorName: String(row.authorName || 'Member'),
          authorUsername: String(row.authorUsername || 'member'),
          replyEmail: row.replyEmail ? String(row.replyEmail) : undefined,
          category: safeCategory,
          subject: String(row.subject || ''),
          message: String(row.message || ''),
          status: row.status === 'reviewed' ? 'reviewed' : 'new',
          source: 'google',
          createdAt: tsToIso(row.createdAt),
          updatedAt: tsToIso(row.updatedAt),
        };
      });
      notes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(notes);
    },
    (error) => {
      console.warn('Feedback notes subscription warning:', error);
    }
  );
}

export async function createFeedbackNoteFirestore(
  uid: string,
  note: FeedbackNoteRecord
): Promise<void> {
  const safeId = sanitizeSafeId(note.id);
  const safeUid = sanitizeSafeId(uid);
  const path = `feedback_notes/${safeId}`;
  const payload: Record<string, unknown> = {
    id: safeId,
    ownerUid: safeUid,
    authorName: note.authorName.trim().slice(0, 100) || 'Member',
    authorUsername: sanitizeSafeUsername(note.authorUsername),
    category: note.category,
    subject: note.subject.trim().slice(0, 120),
    message: note.message.trim().slice(0, 1000),
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (note.replyEmail && note.replyEmail.trim()) {
    payload.replyEmail = note.replyEmail.trim().slice(0, 160);
  }
  try {
    await setDoc(doc(db, 'feedback_notes', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markFeedbackNoteReviewedFirestore(noteId: string): Promise<void> {
  const safeId = sanitizeSafeId(noteId);
  const path = `feedback_notes/${safeId}`;
  try {
    await updateDoc(doc(db, 'feedback_notes', safeId), {
      status: 'reviewed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFeedbackNoteFirestore(noteId: string): Promise<void> {
  const safeId = sanitizeSafeId(noteId);
  const path = `feedback_notes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'feedback_notes', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapQuizDoc(id: string, row: Record<string, unknown>): QuizRecord {
  const rawQuestions = Array.isArray(row.questions) ? row.questions : [];
  const questions: QuizQuestion[] = rawQuestions
    .slice(0, 10)
    .map((q, idx): QuizQuestion | null => {
      const obj = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
      const rawType = String(obj.type || 'mcq');
      const qType: QuizQuestionType =
        rawType === 'essay' || rawType === 'fill_blank' ? rawType : 'mcq';
      const prompt = String(obj.prompt || '').trim().slice(0, 240);
      if (!prompt) return null;

      if (qType === 'mcq') {
        const rawOpts = Array.isArray(obj.options) ? obj.options : [];
        const options = rawOpts
          .map((opt) => String(opt ?? '').trim().slice(0, 140))
          .filter((opt) => opt.length > 0)
          .slice(0, 4);
        if (options.length < 2) return null;
        const safeCorrect =
          typeof obj.correctIndex === 'number' &&
          Number.isInteger(obj.correctIndex) &&
          obj.correctIndex >= 0 &&
          obj.correctIndex < options.length
            ? obj.correctIndex
            : 0;
        const allowMultiple = Boolean(obj.allowMultiple);
        const correctIndices = allowMultiple
          ? Array.from(
              new Set(
                (Array.isArray(obj.correctIndices) ? obj.correctIndices : [safeCorrect])
                  .filter(
                    (i): i is number =>
                      typeof i === 'number' &&
                      Number.isInteger(i) &&
                      i >= 0 &&
                      i < options.length
                  )
              )
            ).sort((a, b) => a - b)
          : undefined;
        return {
          id: String(obj.id || `q-${idx + 1}`).slice(0, 48),
          type: 'mcq',
          prompt,
          options,
          correctIndex:
            allowMultiple && correctIndices && correctIndices.length > 0
              ? correctIndices[0]
              : safeCorrect,
          ...(allowMultiple ? { allowMultiple: true, correctIndices } : {}),
        };
      }

      const expectedAnswer =
        typeof obj.expectedAnswer === 'string' && obj.expectedAnswer.trim()
          ? obj.expectedAnswer.trim().slice(0, 300)
          : undefined;
      const acceptedKeywords = Array.isArray(obj.acceptedKeywords)
        ? obj.acceptedKeywords
            .map((k) => String(k ?? '').trim().slice(0, 60))
            .filter(Boolean)
            .slice(0, 12)
        : undefined;

      return {
        id: String(obj.id || `q-${idx + 1}`).slice(0, 48),
        type: qType,
        prompt,
        options: [],
        correctIndex: 0,
        ...(expectedAnswer ? { expectedAnswer } : {}),
        ...(acceptedKeywords && acceptedKeywords.length > 0 ? { acceptedKeywords } : {}),
      };
    })
    .filter((q): q is QuizQuestion => Boolean(q));

  const completedByUids = Array.isArray(row.completedByUids)
    ? row.completedByUids.map((u) => String(u)).filter(Boolean)
    : [];
  const participantUids = Array.isArray(row.participantUids)
    ? row.participantUids.map((u) => String(u)).filter(Boolean)
    : [];

  return {
    id: String(row.id || id),
    fromUid: String(row.fromUid || ''),
    fromName: String(row.fromName || 'Member'),
    fromUsername: String(row.fromUsername || 'member'),
    isAdminQuiz: Boolean(row.isAdminQuiz),
    toUid: String(row.toUid || ''),
    toUsername: String(row.toUsername || 'member'),
    toName: String(row.toName || 'Member'),
    participantUids,
    title: String(row.title || ''),
    description: String(row.description || ''),
    questions,
    totalQuestions:
      typeof row.totalQuestions === 'number' ? row.totalQuestions : questions.length,
    reward: typeof row.reward === 'number' ? roundU(row.reward) : 0,
    status: row.status === 'completed' ? 'completed' : 'pending',
    completedByUids,
    score: typeof row.score === 'number' ? row.score : undefined,
    earnedPoints:
      typeof row.earnedPoints === 'number' ? roundU(row.earnedPoints) : undefined,
    shareEnabled:
      typeof row.shareEnabled === 'boolean'
        ? row.shareEnabled
        : String(row.toUid || '') === 'all',
    createdAt: tsToIso(row.createdAt),
    updatedAt: tsToIso(row.updatedAt),
  };
}

export function subscribeQuizzesForUser(
  uid: string,
  isSiteOwner: boolean,
  onUpdate: (quizzes: QuizRecord[]) => void
): Unsubscribe {
  const safeUid = sanitizeSafeId(uid);
  const bySource = new Map<string, Map<string, QuizRecord>>();

  const emitMerged = () => {
    const merged = new Map<string, QuizRecord>();
    for (const bucket of bySource.values()) {
      for (const [id, q] of bucket.entries()) {
        merged.set(id, q);
      }
    }
    const list = Array.from(merged.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    onUpdate(list);
  };

  if (isSiteOwner) {
    const q = query(collection(db, 'quizzes'), orderBy('createdAt', 'desc'), limit(60));
    return onSnapshot(
      q,
      (snap) => {
        const map = new Map<string, QuizRecord>();
        for (const d of snap.docs) {
          map.set(d.id, mapQuizDoc(d.id, d.data()));
        }
        bySource.set('all_admin', map);
        emitMerged();
      },
      (error) => {
        console.warn('Admin quizzes subscription warning:', error);
      }
    );
  }

  const qMine = query(
    collection(db, 'quizzes'),
    where('participantUids', 'array-contains', safeUid),
    limit(50)
  );
  const qBroadcast = query(
    collection(db, 'quizzes'),
    where('toUid', '==', 'all'),
    limit(30)
  );

  const unsubMine = onSnapshot(
    qMine,
    (snap) => {
      const map = new Map<string, QuizRecord>();
      for (const d of snap.docs) {
        map.set(d.id, mapQuizDoc(d.id, d.data()));
      }
      bySource.set('mine', map);
      emitMerged();
    },
    (error) => {
      console.warn('My quizzes subscription warning:', error);
    }
  );

  const unsubBroadcast = onSnapshot(
    qBroadcast,
    (snap) => {
      const map = new Map<string, QuizRecord>();
      for (const d of snap.docs) {
        map.set(d.id, mapQuizDoc(d.id, d.data()));
      }
      bySource.set('broadcast', map);
      emitMerged();
    },
    (error) => {
      console.warn('Broadcast quizzes subscription warning:', error);
    }
  );

  return () => {
    unsubMine();
    unsubBroadcast();
  };
}

export async function createQuizFirestore(quiz: QuizRecord): Promise<void> {
  const safeId = sanitizeSafeId(quiz.id);
  const safeFromUid = sanitizeSafeId(quiz.fromUid);
  const isBroadcast = quiz.toUid === 'all';
  const safeToUid = isBroadcast ? 'all' : sanitizeSafeId(quiz.toUid);
  const path = `quizzes/${safeId}`;

  const cleanQuestions = quiz.questions.slice(0, 10).map((q, idx) => {
    const qType: QuizQuestionType =
      q.type === 'essay' || q.type === 'fill_blank' ? q.type : 'mcq';
    if (qType === 'mcq') {
      const opts = q.options.slice(0, 4).map((opt) => opt.trim().slice(0, 140));
      const base: Record<string, unknown> = {
        id: sanitizeSafeId(q.id || `q-${idx + 1}`),
        type: 'mcq',
        prompt: q.prompt.trim().slice(0, 240),
        options: opts,
        correctIndex: q.correctIndex,
      };
      if (q.allowMultiple && Array.isArray(q.correctIndices) && q.correctIndices.length > 0) {
        base.allowMultiple = true;
        base.correctIndices = Array.from(
          new Set(q.correctIndices.filter((i) => i >= 0 && i < opts.length))
        ).sort((a, b) => a - b);
      }
      return base;
    }
    const base: Record<string, unknown> = {
      id: sanitizeSafeId(q.id || `q-${idx + 1}`),
      type: qType,
      prompt: q.prompt.trim().slice(0, 240),
      options: [],
      correctIndex: 0,
    };
    if (q.expectedAnswer && q.expectedAnswer.trim()) {
      base.expectedAnswer = q.expectedAnswer.trim().slice(0, 300);
    }
    if (Array.isArray(q.acceptedKeywords) && q.acceptedKeywords.length > 0) {
      base.acceptedKeywords = q.acceptedKeywords
        .map((k) => k.trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, 12);
    }
    return base;
  });

  const payload = {
    id: safeId,
    fromUid: safeFromUid,
    fromName: quiz.fromName.trim().slice(0, 100) || 'Member',
    fromUsername: sanitizeSafeUsername(quiz.fromUsername),
    isAdminQuiz: Boolean(quiz.isAdminQuiz),
    toUid: safeToUid,
    toUsername: isBroadcast ? 'all' : sanitizeSafeUsername(quiz.toUsername),
    toName: quiz.toName.trim().slice(0, 100) || (isBroadcast ? 'All Users' : 'Member'),
    participantUids: isBroadcast ? [safeFromUid] : [safeFromUid, safeToUid],
    title: quiz.title.trim().slice(0, 100),
    description: quiz.description.trim().slice(0, 300),
    questions: cleanQuestions,
    totalQuestions: cleanQuestions.length,
    reward: Math.max(0.01, Math.min(100000, roundU(quiz.reward))),
    status: 'pending',
    completedByUids: [],
    shareEnabled: Boolean(quiz.shareEnabled ?? isBroadcast),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'quizzes', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitTargetedQuizFirestore(
  quizId: string,
  uid: string,
  score: number,
  earnedPoints: number
): Promise<void> {
  const safeId = sanitizeSafeId(quizId);
  const safeUid = sanitizeSafeId(uid);
  const path = `quizzes/${safeId}`;
  try {
    await updateDoc(doc(db, 'quizzes', safeId), {
      status: 'completed',
      completedByUids: [safeUid],
      score: Math.max(0, Math.round(score)),
      earnedPoints: Math.max(0, roundU(earnedPoints)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function claimBroadcastQuizFirestore(
  quizId: string,
  existingCompletedByUids: string[],
  uid: string
): Promise<void> {
  const safeId = sanitizeSafeId(quizId);
  const safeUid = sanitizeSafeId(uid);
  if (existingCompletedByUids.includes(safeUid)) return;
  const path = `quizzes/${safeId}`;
  try {
    await updateDoc(doc(db, 'quizzes', safeId), {
      completedByUids: [...existingCompletedByUids, safeUid].slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuizFirestore(quizId: string): Promise<void> {
  const safeId = sanitizeSafeId(quizId);
  const path = `quizzes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'quizzes', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function setQuizShareEnabledFirestore(
  quizId: string,
  shareEnabled: boolean
): Promise<void> {
  const safeId = sanitizeSafeId(quizId);
  const path = `quizzes/${safeId}`;
  try {
    await updateDoc(doc(db, 'quizzes', safeId), {
      shareEnabled: Boolean(shareEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchQuizByIdFirestore(quizId: string): Promise<QuizRecord | null> {
  const safeId = sanitizeSafeId(quizId);
  try {
    const snap = await getDoc(doc(db, 'quizzes', safeId));
    if (!snap.exists()) return null;
    return mapQuizDoc(snap.id, snap.data());
  } catch (error) {
    console.warn('Fetch quiz by ID warning:', error);
    return null;
  }
}

const VALID_ARTICLE_CATEGORIES: ArticleCategory[] = [
  'science',
  'programming',
  'math',
  'physics',
  'history',
  'religion',
  'self_dev',
  'other',
];

const VALID_ARTICLE_TITLE_FONTS: ArticleTitleFont[] = [
  'default',
  'amiri',
  'kufi',
  'ruqaa',
  'changa',
  'tajawal',
  'pixel',
];

function isSafeArticleCoverUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 48000) return false;
  return (
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) ||
    /^https:\/\/.{1,492}$/.test(trimmed)
  );
}

function mapArticleDoc(id: string, row: Record<string, unknown>): ArticleRecord {
  const rawCat = String(row.category || 'other') as ArticleCategory;
  const safeCat: ArticleCategory = VALID_ARTICLE_CATEGORIES.includes(rawCat)
    ? rawCat
    : 'other';
  const rawFont = String(row.titleFont || 'default') as ArticleTitleFont;
  const safeFont: ArticleTitleFont = VALID_ARTICLE_TITLE_FONTS.includes(rawFont)
    ? rawFont
    : 'default';
  const safeByline =
    typeof row.byline === 'string' && row.byline.trim()
      ? row.byline.trim().slice(0, 80)
      : undefined;
  const safeCover = isSafeArticleCoverUrl(row.coverImage)
    ? row.coverImage.trim()
    : undefined;
  return {
    id: String(row.id || id),
    authorUid: String(row.authorUid || ''),
    authorName: String(row.authorName || 'Member'),
    authorUsername: String(row.authorUsername || 'member'),
    authorAvatar:
      typeof row.authorAvatar === 'string' && row.authorAvatar.trim()
        ? row.authorAvatar.trim()
        : undefined,
    byline: safeByline,
    coverImage: safeCover,
    titleFont: safeFont,
    title: String(row.title || ''),
    category: safeCat,
    content: String(row.content || ''),
    wordCount: typeof row.wordCount === 'number' ? Math.round(row.wordCount) : 0,
    reward: typeof row.reward === 'number' ? roundU(row.reward) : 0,
    visibility: row.visibility === 'private' ? 'private' : 'public',
    createdAt: tsToIso(row.createdAt),
    updatedAt: tsToIso(row.updatedAt),
  };
}

export function subscribeArticlesForUser(
  uid: string,
  isSiteOwner: boolean,
  onUpdate: (articles: ArticleRecord[]) => void
): Unsubscribe {
  const safeUid = sanitizeSafeId(uid);
  const bySource = new Map<string, Map<string, ArticleRecord>>();

  const emitMerged = () => {
    const merged = new Map<string, ArticleRecord>();
    for (const bucket of bySource.values()) {
      for (const [id, art] of bucket.entries()) {
        merged.set(id, art);
      }
    }
    const list = Array.from(merged.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    onUpdate(list);
  };

  if (isSiteOwner) {
    const qAll = query(collection(db, 'articles'), orderBy('createdAt', 'desc'), limit(60));
    return onSnapshot(
      qAll,
      (snap) => {
        const map = new Map<string, ArticleRecord>();
        for (const d of snap.docs) {
          map.set(d.id, mapArticleDoc(d.id, d.data()));
        }
        bySource.set('all_admin', map);
        emitMerged();
      },
      (error) => {
        console.warn('Admin articles subscription warning:', error);
      }
    );
  }

  const qPublic = query(
    collection(db, 'articles'),
    where('visibility', '==', 'public'),
    limit(50)
  );
  const qMine = query(
    collection(db, 'articles'),
    where('authorUid', '==', safeUid),
    limit(50)
  );

  const unsubPublic = onSnapshot(
    qPublic,
    (snap) => {
      const map = new Map<string, ArticleRecord>();
      for (const d of snap.docs) {
        map.set(d.id, mapArticleDoc(d.id, d.data()));
      }
      bySource.set('public', map);
      emitMerged();
    },
    (error) => {
      console.warn('Public articles subscription warning:', error);
    }
  );

  const unsubMine = onSnapshot(
    qMine,
    (snap) => {
      const map = new Map<string, ArticleRecord>();
      for (const d of snap.docs) {
        map.set(d.id, mapArticleDoc(d.id, d.data()));
      }
      bySource.set('mine', map);
      emitMerged();
    },
    (error) => {
      console.warn('My articles subscription warning:', error);
    }
  );

  return () => {
    unsubPublic();
    unsubMine();
  };
}

export async function createArticleFirestore(article: ArticleRecord): Promise<void> {
  const safeId = sanitizeSafeId(article.id);
  const safeAuthorUid = sanitizeSafeId(article.authorUid);
  const path = `articles/${safeId}`;
  const payload: Record<string, unknown> = {
    id: safeId,
    authorUid: safeAuthorUid,
    authorName: article.authorName.trim().slice(0, 100) || 'Member',
    authorUsername: sanitizeSafeUsername(article.authorUsername),
    title: article.title.trim().slice(0, 120),
    category: VALID_ARTICLE_CATEGORIES.includes(article.category)
      ? article.category
      : 'other',
    content: article.content.trim().slice(0, 20000),
    wordCount: Math.max(30, Math.min(5000, Math.round(article.wordCount))),
    reward: Math.max(15, Math.min(500, roundU(article.reward))),
    visibility: article.visibility === 'private' ? 'private' : 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (
    article.authorAvatar &&
    article.authorAvatar.trim() &&
    article.authorAvatar.length <= 32000
  ) {
    payload.authorAvatar = article.authorAvatar.trim();
  }
  if (article.byline && article.byline.trim()) {
    payload.byline = article.byline.trim().slice(0, 80);
  }
  if (isSafeArticleCoverUrl(article.coverImage)) {
    payload.coverImage = article.coverImage.trim();
  }
  if (article.titleFont && VALID_ARTICLE_TITLE_FONTS.includes(article.titleFont)) {
    payload.titleFont = article.titleFont;
  }
  try {
    await setDoc(doc(db, 'articles', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateArticleVisibilityFirestore(
  articleId: string,
  visibility: ArticleVisibility
): Promise<void> {
  const safeId = sanitizeSafeId(articleId);
  const path = `articles/${safeId}`;
  try {
    await updateDoc(doc(db, 'articles', safeId), {
      visibility: visibility === 'private' ? 'private' : 'public',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteArticleFirestore(articleId: string): Promise<void> {
  const safeId = sanitizeSafeId(articleId);
  const path = `articles/${safeId}`;
  try {
    await deleteDoc(doc(db, 'articles', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
