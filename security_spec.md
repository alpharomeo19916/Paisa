# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership**: Every document at `/users/{userId}` and every subcollection document under `/users/{userId}/(accounts|categories|transactions|budgets|recurringRules)/{docId}` belongs strictly to `userId`. Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may read, list, create, update, or delete.
2. **Master Gate**: No subcollection document may be created or updated unless the parent `/users/{userId}` profile document exists (`exists(/databases/$(database)/documents/users/$(userId))`).
3. **Immutable Identity & Timestamps**: `uid` and `id` cannot be altered after creation; `createdAt` on `UserProfile` is immutable and equals `request.time` on creation; `updatedAt` / `serverUpdatedAt` must equal `request.time` on writes.
4. **Strict Keys & Types**: Every entity enforces `hasAll` + `hasOnly` on `create` and `affectedKeys().hasOnly(...)` on `update` to block shadow fields and value poisoning.
5. **Financial Integrity**: Transaction `amount` and Budget `limit` must be positive integers (`> 0`). String fields enforce explicit `.size()` bounds and regex patterns (`YYYY-MM-DD`, `YYYY-MM`, `#RRGGBB`, `^[a-zA-Z0-9_\-]+$`).

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/u1` (`request.auth == null`).
2. **Unverified email write** (`request.auth.token.email_verified == false`) on `/users/u1/transactions/tx1`.
3. **Cross-user PII read** (`auth.uid == 'u2'` reading `/users/u1`).
4. **UID spoofing on create** (`/users/u1/accounts/a1` with `uid: 'u2'` while `auth.uid == 'u1'`).
5. **Shadow field injection** on `UserProfile` create (`{ ..., isAdmin: true }`).
6. **ID poisoning** with 300-character document ID or invalid characters (`tx/bad$id`) on `/users/u1/transactions/{id}`.
7. **Orphaned subcollection write** creating `/users/u1/transactions/tx1` before `/users/u1` exists.
8. **Negative transaction amount** (`amount: -500`) on `/users/u1/transactions/tx1`.
9. **Client timestamp forgery** (`createdAt` not matching `request.time`) on `/users/u1`.
10. **Immutable field mutation** changing `uid` or `createdAt` during `update` on `/users/u1`.
11. **Value poisoning** updating `UserProfile.monthStartDay` to `99` or `"five"` (`type`/`range` violation).
12. **Oversized string DoS** (`note` length > 120 chars) on `/users/u1/transactions/tx1`.
