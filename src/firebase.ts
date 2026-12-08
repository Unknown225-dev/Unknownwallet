import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  createEmptyPrayers,
  DEFAULT_COSMETICS,
  DEFAULT_PREFERENCES,
  getTodayDateKey,
  makeTransaction,
  normalizeCosmetics,
  STARTING_BALANCE,
} from './storage';
import {
  CommunityPost,
  PollVoteRecord,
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

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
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
    const initialTasbih = existingLocal?.tasbihTotal ?? 0;
    const initialPrayers =
      existingLocal && existingLocal.lastPrayerDate === today
        ? existingLocal.prayers
        : createEmptyPrayers();
    const initialPrefs = { ...DEFAULT_PREFERENCES, ...existingLocal?.preferences };
    const initialCosmetics = normalizeCosmetics(existingLocal?.cosmetics);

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
        balance: initialBalance,
        tasbihTotal: initialTasbih,
        lastPrayerDate: today,
        prayers: initialPrayers,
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
      balance: initialBalance,
      tasbihTotal: initialTasbih,
      lastPrayerDate: today,
      prayers: initialPrayers,
      tasks: existingLocal?.tasks ?? [],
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
    balance: Number(data.balance ?? STARTING_BALANCE),
    tasbihTotal: Number(data.tasbihTotal ?? 0),
    lastPrayerDate: today,
    prayers,
    tasks: existingLocal?.tasks ?? [],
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
      balance: Math.max(0, Math.min(1000000000, Number(account.balance))),
      tasbihTotal: Math.max(0, Math.floor(Number(account.tasbihTotal))),
      lastPrayerDate: account.lastPrayerDate,
      prayers: account.prayers,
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
