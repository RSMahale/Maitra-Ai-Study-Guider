# MAITRA Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner Isolation**: Every user profile (`/users/{userId}`) and every subcollection document (`/users/{userId}/solvedQuestions/{questionId}`, `quizAttempts`, `studyPaths`, `chatMessages`) is strictly owned by `userId == request.auth.uid` and requires a verified email (`request.auth.token.email_verified == true`).
2. **PII Protection**: User profile records containing `email` are never readable via `list` queries and are strictly gated on `get` by `isOwner(userId)`.
3. **Immutable Ownership & Timestamps**: `uid` / `ownerId` and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Bounded Payloads**: All strings, IDs, and arrays (`stepTitles`, `milestones`, `completedMilestoneIds`) have strict `.size()` upper bounds to prevent resource exhaustion.
5. **Strict Key Allowlists**: Every document creation enforces `keys().hasAll(...) && keys().hasOnly(...)`, and every update enforces `affectedKeys().hasOnly(...)` inside an Action-Based update block wrapped by `isValid[Entity](incoming())`.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B attempts `get /users/userA`.
2. **User Directory Scraping**: Signed-in user attempts `list /users`.
3. **Shadow Ghost Field on Profile Create**: User A creates `/users/userA` with extra field `isAdmin: true`.
4. **Identity Spoofing on Subcollection Create**: User A creates `/users/userA/solvedQuestions/q1` with `ownerId: "userB"`.
5. **Unverified Email Write**: User with `email_verified: false` attempts to write `/users/userA`.
6. **Client-Forged Timestamp**: User A creates `/users/userA/quizAttempts/a1` with `createdAt: "2026-01-01T00:00:00Z"` instead of `request.time`.
7. **Immutable `createdAt` Tampering**: User A updates `/users/userA` changing `createdAt`.
8. **Immutable `ownerId` Tampering**: User A updates `/users/userA/studyPaths/p1` changing `ownerId`.
9. **Oversized String Poisoning**: User A creates `/users/userA/solvedQuestions/q1` with a 5KB `title` (> 200 chars).
10. **ID Poisoning**: User A attempts `create /users/userA/solvedQuestions/invalid$id` or 200-char ID.
11. **Unbounded Array Bomb**: User A creates `/users/userA/studyPaths/p1` with 25 milestones (> 12 limit).
12. **Type Poisoning on Update**: User A updates `/users/userA` setting `xp: "999999"` (string instead of int).
