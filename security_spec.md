# Firestore Security Specification — Starlit Confession

## 1. Data Invariants

1. **Creator Profile Ownership (`users/{userId}`)**:
   - A `UserProfile` document can only be read (`get`), created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
   - Blanket listing (`list`) of `users` is strictly forbidden to prevent PII (email) enumeration.
   - `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must match `request.time`.

2. **Proposal Ownership & Access (`proposals/{proposalId}`)**:
   - Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
   - Listing (`list`) proposals is strictly scoped to `resource.data.ownerId == request.auth.uid` so no user can query or enumerate another creator's proposals.
   - Single-document `get` is permitted only when `resource.data.status == 'published'` (contains zero PII—only public romantic display copy) OR when `request.auth.uid == resource.data.ownerId`.
   - Creating or modifying a proposal requires an authenticated, email-verified user (`request.auth.token.email_verified == true`), strict field key allowlisting (`hasAll` + `hasOnly`), exact string length limits synchronized with `firebase-blueprint.json`, immutable `ownerId` and `createdAt`, and server-enforced `request.time` timestamps.
   - Once a proposal enters the terminal `'archived'` status, no further client updates are permitted.

3. **Write-Once Lantern Click Events (`lanternClicks/{clickId}`)**:
   - Visitors opening a shared or default confession experience can record an immutable click event when pressing `"Release Sky Lanterns"`.
   - Every created document must contain exact keys `['proposalId', 'proposalOwnerId', 'message', 'clickedAtLocal', 'clickedAtIso', 'createdAt']`, `message == 'clicked!'`, bounded timestamp strings, and `createdAt == request.time`.
   - If `proposalId != 'default'`, the referenced proposal must exist, have `status == 'published'`, and match `proposalOwnerId`.
   - Updates and deletes are unconditionally denied (`false`), and reads (`get`/`list`) are restricted exclusively to verified creators matching `proposalOwnerId` (or the verified creator email for `'default'`).

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Proposal Write**: Unauthenticated client calls `setDoc(doc(db, 'proposals', 'p_attack1'), ...)` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Signed-in user with `email_verified: false` attempts to create a `Proposal` or `UserProfile` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: Authenticated user (`uid: 'attacker'`) creates a proposal with `ownerId: 'victim_uid'` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Creator sends all valid fields plus `{ isAdmin: true }` or `{ role: 'superuser' }` -> `PERMISSION_DENIED` (`keys().hasOnly(...)` blocks unknown fields).
5. **ID Poisoning Attack**: Attacker creates `/proposals/bad$id..with..chars` or a 500-char ID -> `PERMISSION_DENIED` (`isValidId()` rejects).
6. **Denial-of-Wallet String Overflow**: Creator sends a 50,000-character `letterBody` (exceeding 8,000 maxLength) -> `PERMISSION_DENIED`.
7. **Owner Immutability Bypass**: Owner updates a proposal and attempts to reassign `ownerId` to another UID -> `PERMISSION_DENIED`.
8. **Client-Spoofed Timestamp**: Creator submits a backdated `createdAt` or `updatedAt` != `request.time` -> `PERMISSION_DENIED`.
9. **Terminal State Bypass**: Owner attempts to edit `letterBody` after `status` is `'archived'` -> `PERMISSION_DENIED`.
10. **Blanket List Scraping**: Unauthenticated visitor or non-owner calls `getDocs(collection(db, 'proposals'))` -> `PERMISSION_DENIED`.
11. **PII Cross-User Read**: Authenticated user A calls `getDoc(doc(db, 'users', 'user_B'))` -> `PERMISSION_DENIED`.
12. **Draft Proposal Peeking**: Unauthenticated visitor calls `getDoc(doc(db, 'proposals', 'draft_proposal_id'))` while `status == 'draft'` -> `PERMISSION_DENIED`.
