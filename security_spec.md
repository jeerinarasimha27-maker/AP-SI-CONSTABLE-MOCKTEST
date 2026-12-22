# Security Specification — ExamBench Firestore Rules

## Phase 1: Collections & Data Invariants
1. **`/users/{userId}`** (`UserProfile`) — Contains private PII (`email`).
   - Only the owning authenticated user (`request.auth.uid == userId`) can `get`, `create`, or `update` their own profile.
   - `list` is forbidden to prevent user enumeration.
   - `email` and `uid` and `createdAt` are immutable after creation.
   - `email_verified == true` is required for writes.
2. **`/users/{userId}/sessions/{paperId}`** (`ActiveSessionDoc`) — Cross-device in-progress exam state.
   - Strictly owner-only (`isOwner(userId)`).
   - `responses` is a compact native map capped at `<= 250` keys.
   - No client timestamps for `updatedAt`; must equal `request.time`.
3. **`/users/{userId}/attempts/{attemptId}`** (`UserAttempt`) — Personal completed attempt history.
   - Strictly owner-only (`isOwner(userId)`).
   - Immutable once created (no `update`); owner may `delete` their own attempt.
   - `submittedAt == request.time`, bounded score/time/count ranges, `responses.size() <= 250`, `sectionScores.size() <= 16`.
4. **`/leaderboard/{entryId}`** (`LeaderboardEntry`) — Public non-PII mock test ranks & subject scorecards.
   - Strictly NO PII (`email`, `phone`, `address` forbidden by `hasOnly`).
   - Signed-in users can `get` and `list` only when `resource.data.paperId is string`.
   - `create` requires `isSignedIn()`, `isVerifiedEmail()`, valid schema, `userId == request.auth.uid`, `submittedAt == request.time`, AND atomic pairing with `/users/{uid}/attempts/{entryId}` via `existsAfter(...)`.
   - Immutable after creation (no `update`). Owner may `delete` their own rank entry.

## Phase 0: The "Dirty Dozen" Attack Payloads (all MUST be denied)
1. **Unauthenticated read of `/users/u1`** -> DENIED (no auth).
2. **Cross-user PII read** (`u2` reads `/users/u1`) -> DENIED (not owner).
3. **User profile enumeration** (`u1` runs `list` on `/users`) -> DENIED (`allow list: if false`).
4. **Shadow field on registration** (`/users/u1` includes `isAdmin: true` or `role: "admin"`) -> DENIED (`keys().hasOnly(...)`).
5. **Unverified email write** (`u1` with `email_verified: false` writes `/users/u1`) -> DENIED (`isVerifiedEmail()`).
6. **Spoofed owner UID** (`u1` creates `/leaderboard/e1` with `userId: "u2"`) -> DENIED (`userId == request.auth.uid`).
7. **Orphaned leaderboard score** (`u1` creates `/leaderboard/e1` without paired `/users/u1/attempts/e1`) -> DENIED (`existsAfter(...)`).
8. **Score inflation beyond max** (`netScore: 999, maxScore: 200`) -> DENIED (range guard `netScore <= maxScore`).
9. **Client timestamp forgery** (`submittedAt: "2020-01-01T00:00:00Z"`) -> DENIED (`submittedAt == request.time`).
10. **ID poisoning** (creating `/leaderboard/a..2000chars` or `/users/bad$id!`) -> DENIED (`isValidId()`).
11. **Tampering existing rank** (`u1` or `u2` updates `/leaderboard/e1` to change `netScore`) -> DENIED (`allow update: if false`).
12. **PII injection into leaderboard** (`u1` creates `/leaderboard/e1` with `email: "leak@example.com"`) -> DENIED (`keys().hasOnly(...)`).
