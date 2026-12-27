import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Coins,
  Inbox,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Swords,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { formatTimestampLocalized, getTitleTextLocalized } from '../i18n';
import { buildCanonicalFriendshipId, formatU } from '../storage';
import { getStoreItemById } from '../storeCatalog';
import {
  AppLanguage,
  FriendChallengeKind,
  FriendChallengeRecord,
  FriendMessageRecord,
  FriendshipRecord,
  MemberProfile,
} from '../types';
import { ProfileBadgeList } from './ProfileBadges';
import { UserAvatar } from './UserAvatar';

interface FriendsHubProps {
  currentMemberUid: string;
  currentUsername: string;
  currentBalance: number;
  isAdmin: boolean;
  members: MemberProfile[];
  friendships: FriendshipRecord[];
  friendChallenges: FriendChallengeRecord[];
  activeMessages: FriendMessageRecord[];
  selectedMemberUid: string | null;
  lang: AppLanguage;
  onRefreshMembers: () => Promise<void> | void;
  onSelectMember: (uid: string | null) => void;
  onSendFriendRequest: (member: MemberProfile) => Promise<string | null> | string | null;
  onRespondFriendRequest: (
    friendshipId: string,
    accept: boolean
  ) => Promise<string | null> | string | null;
  onRemoveFriendship: (friendshipId: string) => Promise<string | null> | string | null;
  onSendFriendMessage: (
    friendship: FriendshipRecord,
    body: string
  ) => Promise<string | null> | string | null;
  onCreateFriendChallenge: (input: {
    friendship: FriendshipRecord;
    recipient: MemberProfile;
    kind: FriendChallengeKind;
    title: string;
    description: string;
    reward: number;
  }) => Promise<string | null> | string | null;
  onRespondFriendChallenge: (
    challengeId: string,
    accept: boolean
  ) => Promise<string | null> | string | null;
  onCancelFriendChallenge: (challengeId: string) => Promise<string | null> | string | null;
  onRequestCompleteFriendChallenge: (challenge: FriendChallengeRecord) => void;
}

type ChallengeFilterTab = 'incoming' | 'outgoing' | 'history';

export function FriendsHub({
  currentMemberUid,
  currentBalance,
  isAdmin,
  members,
  friendships,
  friendChallenges,
  activeMessages,
  selectedMemberUid,
  lang,
  onRefreshMembers,
  onSelectMember,
  onSendFriendRequest,
  onRespondFriendRequest,
  onRemoveFriendship,
  onSendFriendMessage,
  onCreateFriendChallenge,
  onRespondFriendChallenge,
  onCancelFriendChallenge,
  onRequestCompleteFriendChallenge,
}: FriendsHubProps) {
  const isEn = lang === 'en';
  const [searchQuery, setSearchQuery] = useState('');
  const [challengeTab, setChallengeTab] = useState<ChallengeFilterTab>('incoming');
  const [profileActionTab, setProfileActionTab] = useState<'chat' | 'challenge'>('chat');

  const [messageBody, setMessageBody] = useState('');
  const [challengeKind, setChallengeKind] = useState<FriendChallengeKind>('challenge');
  const [challengeTitle, setChallengeTitle] = useState('');
  const [challengeDesc, setChallengeDesc] = useState('');
  const [challengeReward, setChallengeReward] = useState('25');
  const [formError, setFormError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [refreshingMembers, setRefreshingMembers] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const memberMap = useMemo(() => {
    const map = new Map<string, MemberProfile>();
    members.forEach((m) => map.set(m.uid, m));
    return map;
  }, [members]);

  const incomingFriendRequests = useMemo(
    () =>
      friendships.filter(
        (f) => f.status === 'pending' && f.recipientUid === currentMemberUid
      ),
    [friendships, currentMemberUid]
  );

  const acceptedFriendships = useMemo(
    () => friendships.filter((f) => f.status === 'accepted'),
    [friendships]
  );

  const friendshipByOtherUid = useMemo(() => {
    const map = new Map<string, FriendshipRecord>();
    for (const f of friendships) {
      const otherUid =
        f.requesterUid === currentMemberUid ? f.recipientUid : f.requesterUid;
      map.set(otherUid, f);
    }
    return map;
  }, [friendships, currentMemberUid]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@/, '');
    const list = members.filter((m) => m.uid !== currentMemberUid);
    const matching = q
      ? list.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.username.toLowerCase().includes(q)
        )
      : list;

    return [...matching].sort((a, b) => {
      const fa = friendshipByOtherUid.get(a.uid)?.status;
      const fb = friendshipByOtherUid.get(b.uid)?.status;
      const rank = (s?: string) => (s === 'pending' ? 0 : s === 'accepted' ? 1 : 2);
      return rank(fa) - rank(fb);
    });
  }, [members, currentMemberUid, searchQuery, friendshipByOtherUid]);

  const selectedMember = selectedMemberUid
    ? memberMap.get(selectedMemberUid) ?? null
    : null;

  const selectedFriendship = selectedMember
    ? friendshipByOtherUid.get(selectedMember.uid) ??
      friendships.find(
        (f) =>
          f.id === buildCanonicalFriendshipId(currentMemberUid, selectedMember.uid)
      ) ??
      null
    : null;

  const isSelectedAcceptedFriend = selectedFriendship?.status === 'accepted';

  const selectedMemberChallenges = useMemo(() => {
    if (!selectedMember) return [];
    return friendChallenges.filter(
      (c) =>
        (c.fromUid === currentMemberUid && c.toUid === selectedMember.uid) ||
        (c.toUid === currentMemberUid && c.fromUid === selectedMember.uid)
    );
  }, [friendChallenges, selectedMember, currentMemberUid]);

  const incomingChallenges = useMemo(
    () =>
      friendChallenges.filter(
        (c) =>
          c.toUid === currentMemberUid &&
          (c.status === 'pending_accept' || c.status === 'active')
      ),
    [friendChallenges, currentMemberUid]
  );

  const outgoingChallenges = useMemo(
    () =>
      friendChallenges.filter(
        (c) =>
          c.fromUid === currentMemberUid &&
          (c.status === 'pending_accept' || c.status === 'active')
      ),
    [friendChallenges, currentMemberUid]
  );

  const historyChallenges = useMemo(
    () =>
      friendChallenges.filter(
        (c) =>
          c.status === 'completed' ||
          c.status === 'declined' ||
          c.status === 'cancelled'
      ),
    [friendChallenges]
  );

  useEffect(() => {
    setFormError(null);
  }, [selectedMemberUid, profileActionTab]);

  useEffect(() => {
    if (profileActionTab === 'chat' && activeMessages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeMessages.length, profileActionTab]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFriendship || selectedFriendship.status !== 'accepted') return;
    if (!messageBody.trim()) return;
    setFormError(null);
    setBusyAction(true);
    const err = await onSendFriendMessage(selectedFriendship, messageBody.trim());
    setBusyAction(false);
    if (err) {
      setFormError(err);
      return;
    }
    setMessageBody('');
  };

  const handleSubmitChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFriendship || !selectedMember) return;
    const rewardNum = Number(challengeReward);
    if (!challengeTitle.trim() || !challengeDesc.trim()) {
      setFormError(
        isEn
          ? 'Please enter both a title and details.'
          : 'يرجى إدخال عنوان وتفاصيل الطلب أو التحدي.'
      );
      return;
    }
    if (!Number.isFinite(rewardNum) || rewardNum <= 0) {
      setFormError(
        isEn
          ? 'Reward must be greater than 0 U.'
          : 'يجب أن يكون المقابل أكبر من 0 U.'
      );
      return;
    }
    setFormError(null);
    setBusyAction(true);
    const err = await onCreateFriendChallenge({
      friendship: selectedFriendship,
      recipient: selectedMember,
      kind: challengeKind,
      title: challengeTitle.trim(),
      description: challengeDesc.trim(),
      reward: rewardNum,
    });
    setBusyAction(false);
    if (err) {
      setFormError(err);
      return;
    }
    setChallengeTitle('');
    setChallengeDesc('');
    setChallengeReward('25');
  };

  const renderChallengeStatusChip = (status: FriendChallengeRecord['status']) => {
    const map: Record<
      FriendChallengeRecord['status'],
      { ar: string; en: string; cls: string }
    > = {
      pending_accept: {
        ar: 'بانتظار الموافقة',
        en: 'Pending',
        cls: 'bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-[#1a1a1a] dark:text-zinc-200 dark:border-[#363636]',
      },
      active: {
        ar: 'قيد التنفيذ',
        en: 'Active',
        cls: 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white',
      },
      completed: {
        ar: 'مكتمل ✓',
        en: 'Completed ✓',
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700/60',
      },
      declined: {
        ar: 'مرفوض',
        en: 'Declined',
        cls: 'bg-red-50 text-red-700 border-red-300 dark:bg-red-950/40 dark:text-red-300 dark:border-red-700/60',
      },
      cancelled: {
        ar: 'ملغي',
        en: 'Cancelled',
        cls: 'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-[#141414] dark:text-zinc-500 dark:border-[#2a2a2a]',
      },
    };
    const item = map[status];
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${item.cls}`}
      >
        {isEn ? item.en : item.ar}
      </span>
    );
  };

  const renderMemberCardStyle = (member: MemberProfile) => {
    const isCrimson = member.accent === 'crimson';
    const isDashed = member.frame === 'dashed_white';
    if (isDashed && isCrimson) {
      return 'border-2 border-dashed border-red-500 dark:border-red-400/80 bg-red-50/50 dark:bg-[#110809]';
    }
    if (isDashed) {
      return 'border-2 border-dashed border-zinc-950 dark:border-white/80 bg-zinc-50 dark:bg-[#0d0d0d]';
    }
    if (isCrimson) {
      return 'border border-red-300 dark:border-red-800/70 bg-red-50/40 dark:bg-[#110809]';
    }
    return 'border border-zinc-200 dark:border-[#262626] bg-zinc-50 dark:bg-[#0d0d0d]';
  };

  const renderChallengeCard = (c: FriendChallengeRecord) => {
    const isRecipient = c.toUid === currentMemberUid;
    const counterpartyUsername = isRecipient ? c.fromUsername : c.toUsername;
    const counterpartyName = isRecipient ? c.fromName : c.toName;

    return (
      <div
        key={c.id}
        className="rounded-xl border border-zinc-200 dark:border-[#272727] bg-white dark:bg-[#121212] p-4 space-y-3"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-zinc-300 dark:border-[#343434] text-[10px] font-bold text-zinc-700 dark:text-zinc-300">
                {c.kind === 'challenge' ? (
                  <>
                    <Swords className="w-3 h-3" />
                    <span>{isEn ? 'Challenge' : 'تحدي'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3" />
                    <span>{isEn ? 'Request' : 'طلب'}</span>
                  </>
                )}
              </span>
              {renderChallengeStatusChip(c.status)}
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {isRecipient
                  ? isEn
                    ? `From ${counterpartyName}`
                    : `من ${counterpartyName}`
                  : isEn
                  ? `To ${counterpartyName}`
                  : `إلى ${counterpartyName}`}{' '}
                <span dir="ltr" className="font-mono-num">
                  @{counterpartyUsername}
                </span>
              </span>
            </div>
            <h4 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
              {c.title}
            </h4>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
              {c.description}
            </p>
          </div>

          <div className="text-end shrink-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-mono-num text-xs font-bold">
              <Coins className="w-3.5 h-3.5" />
              <span>{formatU(c.reward)} U</span>
            </div>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">
              {formatTimestampLocalized(c.createdAt, lang)}
            </p>
          </div>
        </div>

        {/* Actions */}
        {isRecipient && c.status === 'pending_accept' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={busyAction}
              onClick={async () => {
                setBusyAction(true);
                await onRespondFriendChallenge(c.id, true);
                setBusyAction(false);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isEn ? 'Accept' : 'قبول'}</span>
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={async () => {
                setBusyAction(true);
                await onRespondFriendChallenge(c.id, false);
                setBusyAction(false);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#171717] border border-zinc-300 dark:border-[#333333] text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isEn ? 'Decline' : 'رفض'}</span>
            </button>
          </div>
        )}

        {isRecipient && c.status === 'active' && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onRequestCompleteFriendChallenge(c)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>
                {isEn
                  ? `Complete & Claim +${formatU(c.reward)} U`
                  : `أتممت التنفيذ واستلم +${formatU(c.reward)} U`}
              </span>
            </button>
          </div>
        )}

        {!isRecipient && c.status === 'pending_accept' && (
          <div className="pt-1">
            <button
              type="button"
              disabled={busyAction}
              onClick={async () => {
                setBusyAction(true);
                await onCancelFriendChallenge(c.id);
                setBusyAction(false);
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-zinc-300 dark:border-[#333333] text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-zinc-950 dark:hover:border-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>
                {isEn ? 'Cancel & Refund U' : 'إلغاء واسترداد العملة'}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  };

  const displayedChallenges =
    challengeTab === 'incoming'
      ? incomingChallenges
      : challengeTab === 'outgoing'
      ? outgoingChallenges
      : historyChallenges;

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <section className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-zinc-50 dark:bg-[#0b0b0b] bg-dotted-grid p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-zinc-500 dark:text-zinc-400">
              <Users className="w-4 h-4" />
              <span>{isEn ? 'Members & Friends' : 'الأعضاء والأصدقاء'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-white">
              {isEn
                ? 'Connect, Add Friends & Trade Challenges'
                : 'تواصل مع الأعضاء وتحدّوا بعضكم بالعملة'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              {isEn
                ? 'Open any member profile to send a friend request. Once accepted, chat directly and send U-backed requests or challenges.'
                : 'ادخل على حساب أي عضو لإرسال طلب صداقة. عند الموافقة يُفتح بينكم التواصل المباشر والطلبات والتحديات بمقابل عملة U.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#121212] text-center">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Friends' : 'الأصدقاء'}
              </p>
              <p className="font-mono-num text-base font-bold text-zinc-950 dark:text-white">
                {acceptedFriendships.length}
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#121212] text-center">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Friend Requests' : 'طلبات الصداقة'}
              </p>
              <p className="font-mono-num text-base font-bold text-zinc-950 dark:text-white">
                {incomingFriendRequests.length}
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-white dark:bg-[#121212] text-center">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEn ? 'Open Challenges' : 'تحديات واردة'}
              </p>
              <p className="font-mono-num text-base font-bold text-zinc-950 dark:text-white">
                {incomingChallenges.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Incoming Friend Requests Inbox (Visible whenever someone wants to be your friend) */}
      {incomingFriendRequests.length > 0 && (
        <section className="rounded-2xl border-2 border-zinc-950 dark:border-white/75 bg-white dark:bg-[#0d0d0d] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-zinc-950 dark:text-white" />
              <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                {isEn
                  ? `Incoming Friend Requests (${incomingFriendRequests.length})`
                  : `طلبات صداقة واردة إليك (${incomingFriendRequests.length})`}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {incomingFriendRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#141414] p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectMember(req.requesterUid)}
                  className="flex items-center gap-3 text-start cursor-pointer min-w-0"
                >
                  <div className="w-11 h-11 rounded-xl border border-zinc-300 dark:border-[#333333] bg-white dark:bg-[#0b0b0b] flex items-center justify-center font-mono-num text-sm font-bold shrink-0">
                    {req.requesterFace || '·‿·'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">
                      {req.requesterName}
                    </p>
                    <p dir="ltr" className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
                      @{req.requesterUsername}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={async () => {
                      setBusyAction(true);
                      await onRespondFriendRequest(req.id, true);
                      setBusyAction(false);
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Accept' : 'موافقة'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={async () => {
                      setBusyAction(true);
                      await onRespondFriendRequest(req.id, false);
                      setBusyAction(false);
                    }}
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-zinc-300 dark:border-[#343434] bg-white dark:bg-[#171717] text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Decline' : 'رفض'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Workspace Split: Member Directory + Selected Member Profile / Chat / Challenges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Start Column: Members Directory */}
        <section className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-[#242424] bg-white dark:bg-[#0c0c0c] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              {isEn ? 'Members Directory' : 'دليل الأعضاء'}
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
                {filteredMembers.length}
              </span>
              <button
                type="button"
                disabled={refreshingMembers}
                onClick={async () => {
                  if (refreshingMembers) return;
                  setRefreshingMembers(true);
                  try {
                    await onRefreshMembers();
                  } finally {
                    setRefreshingMembers(false);
                  }
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#141414] hover:border-zinc-950 dark:hover:border-white/60 text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                title={isEn ? 'Refresh members list' : 'تحديث قائمة الأعضاء'}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingMembers ? 'animate-spin' : ''}`} />
                <span>{isEn ? 'Refresh' : 'تحديث'}</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn ? 'Search by name or @username...' : 'ابحث بالاسم أو @username...'
              }
              className="w-full min-h-[42px] ps-10 pe-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-[#141414] border border-zinc-200 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
            />
          </div>

          {filteredMembers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 dark:border-[#2d2d2d] p-6 text-center space-y-1.5">
              <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'No other members found yet' : 'لا يوجد أعضاء آخرون بعد'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEn
                  ? 'Registered members appear here automatically.'
                  : 'يظهر هنا جميع الأعضاء المسجلين تلقائياً.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pe-1">
              {filteredMembers.map((member) => {
                const rel = friendshipByOtherUid.get(member.uid);
                const isSelected = selectedMember?.uid === member.uid;
                const titleItem = member.titleId
                  ? getStoreItemById(member.titleId)
                  : undefined;
                const titleText = getTitleTextLocalized(titleItem, lang);

                return (
                  <button
                    key={member.uid}
                    type="button"
                    onClick={() => onSelectMember(member.uid)}
                    className={`w-full text-start rounded-xl p-3.5 border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-zinc-950 bg-zinc-100 dark:border-white dark:bg-[#181818]'
                        : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-400 dark:border-[#262626] dark:bg-[#111111] dark:hover:border-[#444444]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        avatar={member.avatar}
                        face={member.face}
                        name={member.name}
                        size="md"
                        isAdmin={member.isAdmin}
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-sm font-bold text-zinc-950 dark:text-white truncate ${
                              member.pixelNameEnabled ? 'font-pixel' : ''
                            }`}
                          >
                            {member.name}
                          </span>
                          {member.badges.length > 0 && (
                            <ProfileBadgeList
                              badgeIds={member.badges}
                              accent={member.accent}
                              compact
                              lang={lang}
                            />
                          )}
                        </div>
                        <p
                          dir="ltr"
                          className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400 truncate"
                        >
                          @{member.username}
                        </p>
                        {titleText && (
                          <p
                            className={`text-[11px] truncate ${
                              member.titleId === 'title_elgamed'
                                ? 'font-extrabold text-amber-600 dark:text-amber-400 tracking-wide'
                                : 'font-semibold text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            {titleText}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5">
                      {rel?.status === 'accepted' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-[11px] font-bold">
                          <UserCheck className="w-3 h-3" />
                          <span>{isEn ? 'Friend' : 'صديق'}</span>
                        </span>
                      )}
                      {rel?.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-zinc-300 dark:border-[#3a3a3a] text-[11px] font-bold text-zinc-700 dark:text-zinc-200">
                          {rel.recipientUid === currentMemberUid
                            ? isEn
                              ? 'Respond'
                              : 'طلب وارد'
                            : isEn
                            ? 'Sent'
                            : 'مُرسل'}
                        </span>
                      )}
                      {(!rel || rel.status === 'declined') && (
                        <span className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                          {isEn ? (
                            <ArrowRight className="w-4 h-4" />
                          ) : (
                            <ArrowLeft className="w-4 h-4" />
                          )}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right/End Column: Selected Member Profile + Friend Communication + P2P Challenges */}
        <section className="lg:col-span-7 space-y-6">
          {!selectedMember ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-[#2a2a2a] bg-zinc-50/70 dark:bg-[#0b0b0b] p-8 text-center space-y-2">
              <Users className="w-8 h-8 mx-auto text-zinc-400 dark:text-zinc-500" />
              <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Select a Member Profile' : 'اختر حساب عضو لعرض ملفه'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                {isEn
                  ? 'Tap any member on the list to inspect their profile, send a friend request, chat, or issue a coin challenge.'
                  : 'اضغط على أي عضو في القائمة لعرض حسابه وإرسال طلب صداقة، أو فتح المحادثة وتحديات العملة.'}
              </p>
            </div>
          ) : (
            <div
              className={`rounded-2xl p-5 sm:p-6 bg-dotted-grid space-y-5 ${renderMemberCardStyle(
                selectedMember
              )}`}
            >
              {/* Member Profile Header */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <UserAvatar
                    avatar={selectedMember.avatar}
                    face={selectedMember.face}
                    name={selectedMember.name}
                    size="lg"
                    isAdmin={selectedMember.isAdmin}
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-lg font-bold text-zinc-950 dark:text-white ${
                          selectedMember.pixelNameEnabled
                            ? 'font-pixel tracking-wider'
                            : ''
                        }`}
                      >
                        {selectedMember.name}
                      </h3>
                      <ProfileBadgeList
                        badgeIds={selectedMember.badges}
                        accent={selectedMember.accent}
                        lang={lang}
                      />
                    </div>
                    <p
                      dir="ltr"
                      className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400"
                    >
                      @{selectedMember.username}
                    </p>
                    {selectedMember.titleId && (
                      <p
                        className={`text-xs ${
                          selectedMember.titleId === 'title_elgamed'
                            ? 'font-extrabold text-amber-600 dark:text-amber-400 tracking-wide'
                            : 'font-bold text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {getTitleTextLocalized(
                          getStoreItemById(selectedMember.titleId),
                          lang
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {/* Friend Request / Status Controls inside Profile */}
                <div className="flex flex-wrap items-center gap-2">
                  {(!selectedFriendship || selectedFriendship.status === 'declined') && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={async () => {
                        setBusyAction(true);
                        const err = await onSendFriendRequest(selectedMember);
                        setBusyAction(false);
                        if (err) setFormError(err);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{isEn ? 'Add Friend' : 'إضافة صديق'}</span>
                    </button>
                  )}

                  {selectedFriendship?.status === 'pending' &&
                    selectedFriendship.requesterUid === currentMemberUid && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={async () => {
                          setBusyAction(true);
                          await onRemoveFriendship(selectedFriendship.id);
                          setBusyAction(false);
                        }}
                        className="min-h-[42px] px-4 py-2 rounded-xl border border-zinc-300 dark:border-[#383838] bg-white dark:bg-[#161616] text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors inline-flex items-center gap-2 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>
                          {isEn ? 'Request Sent · Cancel' : 'تم إرسال الطلب · إلغاء'}
                        </span>
                      </button>
                    )}

                  {selectedFriendship?.status === 'pending' &&
                    selectedFriendship.recipientUid === currentMemberUid && (
                      <>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={async () => {
                            setBusyAction(true);
                            await onRespondFriendRequest(selectedFriendship.id, true);
                            setBusyAction(false);
                          }}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>{isEn ? 'Accept Friend' : 'قبول الصداقة'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={async () => {
                            setBusyAction(true);
                            await onRespondFriendRequest(selectedFriendship.id, false);
                            setBusyAction(false);
                          }}
                          className="min-h-[42px] px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-[#383838] bg-white dark:bg-[#161616] text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:border-red-500 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                          <span>{isEn ? 'Decline' : 'رفض'}</span>
                        </button>
                      </>
                    )}

                  {isSelectedAcceptedFriend && selectedFriendship && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-700/60 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4" />
                        <span>{isEn ? 'Friends' : 'أصدقاء'}</span>
                      </span>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={async () => {
                          setBusyAction(true);
                          await onRemoveFriendship(selectedFriendship.id);
                          setBusyAction(false);
                        }}
                        className="min-h-[40px] px-3 py-2 rounded-xl border border-zinc-300 dark:border-[#343434] bg-white dark:bg-[#161616] text-xs font-semibold text-zinc-500 hover:text-red-600 hover:border-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        title={isEn ? 'Remove friend' : 'إزالة الصداقة'}
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Unfriend' : 'إلغاء الصداقة'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs font-bold text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              {!isSelectedAcceptedFriend ? (
                <div className="rounded-xl border border-dashed border-zinc-300 dark:border-[#2e2e2e] bg-white/80 dark:bg-[#121212]/80 p-5 text-center space-y-1.5">
                  <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                    {isEn
                      ? 'Become friends first to unlock Direct Chat and U Challenges'
                      : 'أصبحوا أصدقاء أولاً لفتح التواصل المباشر والطلبات والتحديات بالعملة'}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? `Once @${selectedMember.username} accepts your friend request, you can chat and challenge each other for U coins.`
                      : `بمجرد موافقة @${selectedMember.username} على طلب الصداقة يمكنك مراسلته وإرسال طلبات أو تحديات بمقابل U.`}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Profile Inner Mode Switch: Direct Chat vs Request/Challenge */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setProfileActionTab('chat')}
                      className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                        profileActionTab === 'chat'
                          ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                          : 'bg-white dark:bg-[#151515] border-zinc-300 dark:border-[#2f2f2f] text-zinc-700 dark:text-zinc-300 hover:border-zinc-950 dark:hover:border-white'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>{isEn ? 'Direct Chat' : 'التواصل المباشر'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileActionTab('challenge')}
                      className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                        profileActionTab === 'challenge'
                          ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                          : 'bg-white dark:bg-[#151515] border-zinc-300 dark:border-[#2f2f2f] text-zinc-700 dark:text-zinc-300 hover:border-zinc-950 dark:hover:border-white'
                      }`}
                    >
                      <Swords className="w-4 h-4" />
                      <span>
                        {isEn
                          ? 'Send Request / Challenge (U)'
                          : 'إرسال طلب أو تحدي (U)'}
                      </span>
                    </button>
                  </div>

                  {profileActionTab === 'chat' ? (
                    <div className="rounded-xl border border-zinc-200 dark:border-[#282828] bg-white dark:bg-[#111111] p-4 space-y-3">
                      <div className="h-64 overflow-y-auto space-y-2.5 pe-1">
                        {activeMessages.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center gap-1.5 text-zinc-400 dark:text-zinc-500">
                            <MessageSquare className="w-6 h-6" />
                            <p className="text-xs">
                              {isEn
                                ? `Start chatting with @${selectedMember.username}`
                                : `ابدأ المحادثة مع @${selectedMember.username}`}
                            </p>
                          </div>
                        ) : (
                          activeMessages.map((msg) => {
                            const isMine = msg.senderUid === currentMemberUid;
                            return (
                              <div
                                key={msg.id}
                                className={`flex flex-col ${
                                  isMine ? 'items-end' : 'items-start'
                                }`}
                              >
                                <div
                                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm ${
                                    isMine
                                      ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                                      : 'bg-zinc-100 text-zinc-900 dark:bg-[#1c1c1c] dark:text-zinc-100 border border-zinc-200 dark:border-[#2c2c2c]'
                                  }`}
                                >
                                  <p className="whitespace-pre-wrap break-words">
                                    {msg.body}
                                  </p>
                                </div>
                                <span className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1 px-1">
                                  {formatTimestampLocalized(msg.createdAt, lang)}
                                </span>
                              </div>
                            );
                          })
                        )}
                        <div ref={chatEndRef} />
                      </div>

                      <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2 border-t border-zinc-200 dark:border-[#242424]">
                        <input
                          type="text"
                          value={messageBody}
                          onChange={(e) => setMessageBody(e.target.value)}
                          maxLength={300}
                          placeholder={
                            isEn ? 'Write a message to your friend...' : 'اكتب رسالة لصديقك...'
                          }
                          className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-[#171717] border border-zinc-200 dark:border-[#2f2f2f] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                        />
                        <button
                          type="submit"
                          disabled={busyAction || !messageBody.trim()}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 disabled:opacity-40 transition-opacity inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Send' : 'إرسال'}</span>
                        </button>
                      </form>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubmitChallenge}
                      className="rounded-xl border border-zinc-200 dark:border-[#282828] bg-white dark:bg-[#111111] p-4 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setChallengeKind('challenge')}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                              challengeKind === 'challenge'
                                ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                                : 'border-zinc-300 dark:border-[#333333] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            <Swords className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Challenge' : 'تحدي بمقابل U'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setChallengeKind('request')}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                              challengeKind === 'request'
                                ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                                : 'border-zinc-300 dark:border-[#333333] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Friend Request' : 'طلب من صديق'}</span>
                          </button>
                        </div>

                        <span className="text-xs font-mono-num text-zinc-500 dark:text-zinc-400">
                          {isEn ? 'Available:' : 'المتاح:'}{' '}
                          {isAdmin ? '∞ U' : `${formatU(currentBalance)} U`}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                            {challengeKind === 'challenge'
                              ? isEn
                                ? 'Challenge Title'
                                : 'عنوان التحدي'
                              : isEn
                              ? 'Request Title'
                              : 'عنوان الطلب'}
                          </label>
                          <input
                            type="text"
                            value={challengeTitle}
                            onChange={(e) => setChallengeTitle(e.target.value)}
                            maxLength={100}
                            placeholder={
                              challengeKind === 'challenge'
                                ? isEn
                                  ? 'e.g., Pray all 5 prayers today'
                                  : 'مثال: صلي الـ 5 صلوات النهاردة'
                                : isEn
                                ? 'e.g., Review my new idea'
                                : 'مثال: ساعدني في مراجعة الفكرة'
                            }
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-[#171717] border border-zinc-200 dark:border-[#2f2f2f] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                            {isEn ? 'Reward (U)' : 'المقابل (U)'}
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            value={challengeReward}
                            onChange={(e) => setChallengeReward(e.target.value)}
                            dir="ltr"
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-[#171717] border border-zinc-200 dark:border-[#2f2f2f] font-mono-num text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          {isEn ? 'Details / Rules' : 'التفاصيل والشروط'}
                        </label>
                        <textarea
                          rows={2}
                          value={challengeDesc}
                          onChange={(e) => setChallengeDesc(e.target.value)}
                          maxLength={300}
                          placeholder={
                            isEn
                              ? 'Describe what your friend needs to complete to earn the U reward...'
                              : 'اكتب تفاصيل الطلب أو التحدي الذي سيحصل صديقك على المكافأة بعد إتمامه...'
                          }
                          className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-[#171717] border border-zinc-200 dark:border-[#2f2f2f] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-white resize-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {isEn
                            ? 'Coins are held safely until accepted & completed, and refunded if declined or cancelled.'
                            : 'يتم حجز العملات بأمان وتصل لصديقك عند الإتمام، وتُسترد لك تلقائياً عند الرفض أو الإلغاء.'}
                        </p>
                        <button
                          type="submit"
                          disabled={busyAction}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold hover:opacity-90 disabled:opacity-40 transition-opacity inline-flex items-center gap-2 cursor-pointer shrink-0"
                        >
                          <Coins className="w-4 h-4" />
                          <span>
                            {challengeKind === 'challenge'
                              ? isEn
                                ? 'Send Challenge'
                                : 'إرسال التحدي'
                              : isEn
                              ? 'Send Request'
                              : 'إرسال الطلب'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Active/Recent Challenges between you and this selected friend */}
                  {selectedMemberChallenges.length > 0 && (
                    <div className="space-y-2.5 pt-1">
                      <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                        {isEn
                          ? `Requests & Challenges with @${selectedMember.username}`
                          : `الطلبات والتحديات مع @${selectedMember.username}`}
                      </p>
                      <div className="space-y-2.5">
                        {selectedMemberChallenges.slice(0, 4).map(renderChallengeCard)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Global Friend Requests & Coin Challenges Inbox */}
          <section className="rounded-2xl border border-zinc-200 dark:border-[#242424] bg-zinc-50 dark:bg-[#0b0b0b] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Inbox className="w-4 h-4 text-zinc-950 dark:text-white" />
                <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                  {isEn
                    ? 'Friend Requests & Coin Challenges'
                    : 'صندوق الطلبات والتحديات مع الأصدقاء'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      id: 'incoming',
                      label: isEn
                        ? `Incoming (${incomingChallenges.length})`
                        : `الواردة (${incomingChallenges.length})`,
                    },
                    {
                      id: 'outgoing',
                      label: isEn
                        ? `Sent (${outgoingChallenges.length})`
                        : `المرسلة (${outgoingChallenges.length})`,
                    },
                    {
                      id: 'history',
                      label: isEn
                        ? `History (${historyChallenges.length})`
                        : `السجل (${historyChallenges.length})`,
                    },
                  ] as { id: ChallengeFilterTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChallengeTab(tab.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      challengeTab === tab.id
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black dark:border-white'
                        : 'bg-white dark:bg-[#141414] border-zinc-200 dark:border-[#2c2c2c] text-zinc-600 dark:text-zinc-300 hover:border-zinc-950 dark:hover:border-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {displayedChallenges.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 dark:border-[#2a2a2a] p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                {challengeTab === 'incoming'
                  ? isEn
                    ? 'No incoming friend requests or challenges right now.'
                    : 'لا توجد طلبات أو تحديات واردة من الأصدقاء حالياً.'
                  : challengeTab === 'outgoing'
                  ? isEn
                    ? 'You have no open outgoing requests or challenges.'
                    : 'لم ترسل أي طلبات أو تحديات مفتوحة بعد.'
                  : isEn
                  ? 'Completed and past challenges will appear here.'
                  : 'ستظهر هنا التحديات والطلبات المكتملة والسابقة.'}
              </div>
            ) : (
              <div className="space-y-3">
                {displayedChallenges.map(renderChallengeCard)}
              </div>
            )}
          </section>
        </section>
      </div>
    </div>
  );
}
