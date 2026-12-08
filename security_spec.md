# Firestore Security Specification (`unknown ·‿·`)

## 1. Data Invariants
- Every `wallets/{userId}` document belongs exclusively to the verified Firebase Google user whose `request.auth.uid == userId`.
- Wallet documents contain PII (`email`), so reads and writes are strictly restricted to `isOwner(userId)` (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`).
- Subcollection `wallets/{userId}/transactions/{txId}` requires the parent wallet document to exist (`Master Gate`), restricts reads/writes to `isOwner(userId)`, and requires `ownerUid == request.auth.uid`.
- Public community collections (`community_posts`, `poll_votes`, `drop_claims`) NEVER store PII (`email`, etc.), require `isPublic == true` on `get`/`list`, enforce `ownerUid == request.auth.uid` on `create`, and bind `poll_votes`/`drop_claims` IDs deterministically (`pollId + '_' + uid` and `dropId + '_' + uid`) to prevent duplicate voting or claiming.
- Every string field enforces `.size()` bounds and every document ID enforces `isValidId()`.

## 2. Adversarial Payloads Blocked (`PERMISSION_DENIED`)
1. Unauthenticated read of `/wallets/user123` or `/community_posts/p1` -> Blocked (`isVerifiedUser` fails).
2. Unverified email read/write -> Blocked (`email_verified == true` fails).
3. Cross-user read/write of `/wallets/otherUser` -> Blocked (`request.auth.uid == userId` fails).
4. Shadow field injection (`isAdmin: true`, `vip: true`) -> Blocked (`hasOnly` rejects).
5. Negative balance write (`balance: -500`) -> Blocked (`balance >= 0` fails).
6. Oversized `body` (> 400 chars) or `id` (> 128 chars) -> Blocked (`.size()` fails).
7. Client-spoofed `createdAt` or `updatedAt` timestamp -> Blocked (`== request.time` fails).
8. Mutating immutable `uid` or `createdAt` during update -> Blocked (`incoming().uid == existing().uid` fails).
9. Blanket `list` query on `/wallets` -> Blocked (no collection-level `list` on `/wallets`).
10. Duplicate poll vote with arbitrary ID or weight `99` -> Blocked (`voteId == pollId + '_' + uid` and `weight in [1, 2]`).
11. Unbounded array injection in `authorBadges` -> Blocked (`authorBadges.size() <= 6`).
12. Deleting another user's `community_posts` document -> Blocked (`existing().ownerUid == request.auth.uid`).
