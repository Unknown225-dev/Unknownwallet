# Firestore Security Specification (`unknown ·‿·`)

## 1. Data Invariants
- Every `wallets/{userId}` document belongs exclusively to the verified Firebase Google user whose `request.auth.uid == userId`.
- Wallet documents contain PII (`email`), so reads and writes are strictly restricted to `isOwner(userId)` (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`).
- Subcollection `wallets/{userId}/transactions/{txId}` requires the parent wallet document to exist (`Master Gate`), restricts reads/writes to `isOwner(userId)`, and requires `ownerUid == request.auth.uid`.
- Public community collections (`community_posts`, `poll_votes`, `drop_claims`) NEVER store PII (`email`, `balance`, etc.), require `isVerifiedUser()` + `isPublic == true` on `get`/`list`, enforce ownership on write (`ownerUid == request.auth.uid`), and bind `poll_votes`/`drop_claims` IDs deterministically (`pollId + '_' + uid` and `dropId + '_' + uid`).
- Public member directory cards (`member_profiles`) NEVER store PII (`email`, `balance`, etc.), allow `get`/`list` when `isPublic == true` so all session types see a unified member directory, and enforce strict verified ownership (`isOwner(userId)` + `uid == request.auth.uid`) on `create`, `update`, and `delete`.
- `friendships/{friendshipId}` documents are strictly private to the two `participantUids`, require the target `recipientUid` to have a registered `/member_profiles/{recipientUid}` doc on `create`, and lock terminal states so only `pending` friendships can transition to `accepted` or `declined`.
- `friendships/{friendshipId}/messages/{messageId}` enforces a parent `Master Gate`: `/friendships/{friendshipId}` must exist with `status == 'accepted'` and `request.auth.uid in participantUids`, and messages are immutable once sent.
- `friend_challenges/{challengeId}` enforces an accepted-friendship `Master Gate` on `create`, locks immutable challenge terms (`reward`, `title`, `description`, `fromUid`, `toUid`, `kind`), and strictly separates recipient transitions (`pending_accept -> active/declined`, `active -> completed`) from sender refund/cancellation transitions (`pending_accept -> cancelled` with `senderRefunded = true`, or claiming refund on `declined`).
- `groups/{groupId}` enforces scoped Group Leader permissions (`leaderUid == request.auth.uid` on `create`), caps `initialGrant == 1000` and `treasuryBalance == 1000` on `create`, bounds `memberUids` to `<= 50`, allows an optional `coModUid` (either `""` or a member UID != `leaderUid`), partitions updates by role tier (Leader: info, co-mod assignment, member add/kick, top-up; Co-Mod: regular member add/kick; Member: self-leave or active task payout decrement only), and restricts group deletion strictly to `leaderUid`.
- `groups/{groupId}/members/{memberUid}` and `groups/{groupId}/tasks/{taskId}` enforce the parent `Master Gate` (`request.auth.uid in get(/databases/$(database)/documents/groups/$(groupId)).data.memberUids`), ensuring kicked/removed members immediately lose read and write access to all group subcollections.
- Every string field enforces `.size()` bounds (including optional `avatar` bounded to `<= 32000` characters on `wallets` and `member_profiles`), every array is bounded, and every document ID enforces `isValidId()`.

## 2. Adversarial Payloads Blocked (`PERMISSION_DENIED`)
1. Unauthenticated read of `/wallets/user123` or `/community_posts/p1` -> Blocked (`isOwner` / `isVerifiedUser` fails).
2. Unverified email read/write -> Blocked (`email_verified == true` fails).
3. Cross-user read/write of `/wallets/otherUser` or `/member_profiles/otherUser` -> Blocked (`request.auth.uid == userId` fails).
4. Shadow field injection (`isAdmin: true`, `vip: true`, `email` in `member_profiles`) -> Blocked (`hasOnly` rejects).
5. Negative balance or negative/zero friend challenge reward -> Blocked (`balance >= 0` and `reward > 0` enforce bounds).
6. Oversized `body` (> 300/400 chars), `title` (> 100 chars), or `id` (> 128 chars) -> Blocked (`.size()` fails).
7. Client-spoofed `createdAt` or `updatedAt` timestamp -> Blocked (`== request.time` fails).
8. Mutating immutable `uid`, `fromUid`, `toUid`, `reward`, or `createdAt` during update -> Blocked (`incoming() == existing()` checks fail).
9. Blanket `list` query on `/wallets`, `/friendships`, `/friend_challenges`, or `/groups` without participant/member scoping -> Blocked (membership required on every returned doc).
10. Duplicate poll vote with arbitrary ID or weight `99` -> Blocked (`voteId == pollId + '_' + uid` and `weight in [1, 2]`).
11. Unbounded array injection in `authorBadges`, `badges`, `participantUids`, `memberUids`, or `completedByUids` -> Blocked (`.size()` bounds enforced).
12. Sending a direct message or friend challenge before `friendship.status == 'accepted'` -> Blocked (`Master Gate` rejects).
13. Requester self-accepting their own friend request or completing a friend challenge they sent -> Blocked (`request.auth.uid == existing().recipientUid` / `toUid` enforced).
14. Deleting `friend_challenges` or mutating `reward` after challenge creation -> Blocked (`allow delete: if false` and `reward == existing().reward`).
15. Creating a group with `treasuryBalance: 999999` or non-member attempting to kick `leaderUid` or appoint themselves `coModUid` -> Blocked (`treasuryBalance == 1000` on create, `leaderUid` immutable, and tiered update gates reject non-leader privilege escalation).
16. Removed/kicked group member attempting to read `/groups/{groupId}/tasks` or mark task completion -> Blocked (Master Gate `memberUids` check rejects immediately).
17. Non-owner user attempting to read, list, or mark `reviewed` on another user's `/feedback_notes/{noteId}` (or spoofing site owner email with `email_verified: false`) -> Blocked (`isSiteOwner()` requires `email_verified == true && email == 'ahmedsigma778@gmail.com'`, and standard users are strictly restricted to `ownerUid == request.auth.uid`).
