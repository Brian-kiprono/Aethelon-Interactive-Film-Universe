# Security Specification: Interactive Film Universe Firestore Rules

## 1. Data Invariants

1. **Identity Integrity**: Every user-scoped document under `/users/{userId}` and its subcollections (`private`, `progress`, `settings`) MUST bind `uid` / `userId` strictly to `request.auth.uid` and verify `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. **PII Isolation**: Email addresses and account PII live exclusively in `/users/{userId}/private/{docId}` (`docId == 'info'`) and are never readable or listable by any user other than the verified owner (`userId`).
3. **Immutable Ownership & Timestamps**: `uid`, `userId`, `worldId`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Bounded Arrays & String Limits**:
   - `favoriteWorldIds` <= 10 entries
   - `discoveredIds` <= 25 entries
   - `activatedEventIds` <= 10 entries
   - `completedChapterIds` <= 10 entries
   - All path IDs match `^[a-zA-Z0-9_-]+$` and `<= 128` chars.
   - `worldId` is constrained to the five canonical world slugs.
5. **No Shadow Fields**: Both `create` (`hasAll` + `hasOnly`) and `update` (`affectedKeys().hasOnly(...)`) reject any unrecognized or privileged fields (`isAdmin`, `role`, `verified`, etc.).
6. **Master Gate Sync**: Subcollections (`private`, `progress`, `settings`) verify parent `/users/{userId}` exists via `exists()` or `existsAfter()` so orphaned sub-documents cannot be written without a valid profile root (or atomically in the same batch).

## 2. "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Unauthenticated Write**: Creating `/users/alice/progress/last-frontier` with `request.auth == null`.
2. **Unverified Email Write**: Creating `/users/alice` when `request.auth.token.email_verified == false`.
3. **Cross-User Profile Hijack**: Authenticated as `bob`, creating or updating `/users/alice`.
4. **UID Spoofing in Payload**: Authenticated as `bob`, creating `/users/bob` with `{ uid: "alice", ... }`.
5. **Shadow Privilege Escalation**: Authenticated as `bob`, creating `/users/bob` with `{ ..., role: "admin", isAdmin: true }`.
6. **Cross-User PII Read**: Authenticated as `bob`, reading `/users/alice/private/info`.
7. **Collection Scraping List**: Authenticated as `bob`, issuing a `list` query on `/users` or `/users/alice/progress`.
8. **ID Poisoning**: Creating `/users/bob/progress/../../../../etc/passwd` or a 1,500-character document ID.
9. **Array Exhaustion**: Updating `/users/bob/progress/last-frontier` with 500 entries in `discoveredIds`.
10. **Invalid World Slug**: Creating `/users/bob/progress/invalid-world` with `worldId: "invalid-world"`.
11. **Timestamp Forgery / Immortality Violation**: Updating `/users/bob/progress/last-frontier` while altering `createdAt` or supplying a past `updatedAt`.
12. **Type Poisoning on Update**: Updating `/users/bob/settings/preferences` with `masterVolume: 9999` or `quality: "ultra-hack"`.
