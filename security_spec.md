# Security Specification & Payload-First Verification

## Data Invariants
1. **Default Deny**: Unmatched Firestore paths deny all reads and writes.
2. **Creator-Only Broadcasts**: Only the verified creator (`nrrangavikash2008@gmail.com` with `email_verified == true`) or a document in `/admins/{uid}` may write `/settings/broadcast` or create/update/delete `/updates/{updateId}`.
3. **Strict PII Isolation**: Email addresses live exclusively inside `/users/{userId}/private/info` and are readable only by `owner` or `admin`. Listing `/users/{userId}/private` is forbidden.
4. **No Self-Promoted Roles**: `/admins/{userId}` is never writable from client SDKs. Non-admin users can only create `/memberProfiles/{uid}` with `roleLabel == 'member'` and cannot alter `roleLabel`.
5. **Owner-Scoped Notes**: `/users/{userId}/notes/{noteId}` enforces `ownerId == request.auth.uid` on both writes and list queries.
6. **Temporal Integrity & Field Allowlists**: Every `create` checks exact required and allowed keys plus `createdAt == request.time`. Every `update` wraps `isValid[Entity](incoming())`, uses `affectedKeys().hasOnly(...)`, preserves immutable fields, and enforces `updatedAt == request.time`.

## Adversarial Payloads ("Dirty Dozen")
1. **Shadow Field Injection on Broadcast**: Creator writes `/settings/broadcast` with extra field `forceAdmin: true` -> DENIED (`hasOnly`).
2. **Non-Creator Broadcast Hijack**: Standard user attempts to update `/settings/broadcast` -> DENIED (`isAdmin()`).
3. **Unverified Admin Spoof**: Token has `email: "nrrangavikash2008@gmail.com"` with `email_verified: false` -> DENIED (`isVerifiedUser()`).
4. **Self-Assigned Admin Role**: User writes `/admins/{uid}` -> DENIED (`allow write: if false`).
5. **Role Escalation in Directory**: Member creates `/memberProfiles/{uid}` with `roleLabel: "creator"` -> DENIED.
6. **Cross-User PII Read**: User A reads `/users/{userB}/private/info` -> DENIED.
7. **PII Directory Scrape**: User A lists `/users/{userB}/private` -> DENIED (`allow list: if false`).
8. **Cross-User Note Spoof**: User A creates `/users/{userA}/notes/n1` with `ownerId: userB` -> DENIED.
9. **Note List Without Owner Scope**: User A runs unbounded query on `/users/{userB}/notes` -> DENIED.
10. **Forged Timestamp**: Client writes `createdAt` in the past instead of `serverTimestamp()` -> DENIED (`== request.time`).
11. **Oversized ID Poisoning**: Document ID > 128 chars or containing invalid characters -> DENIED (`isValidId()`).
12. **Oversized Body Poisoning**: `CreatorUpdate.body` > 2000 chars or invalid category enum -> DENIED (`isValidCreatorUpdate()`).
