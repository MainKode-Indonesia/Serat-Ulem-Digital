# Security Specification & Payload TDD

## 1. Data Invariants
1. **Identity Integrity**: Every document in `rsvps/{rsvpId}` and `guestbook/{wishId}` must bind `authorUid == request.auth.uid`, and for `rsvps/{rsvpId}`, `rsvpId == request.auth.uid` on guest writes.
2. **Verified Users Only**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Zero PII**: Neither `rsvps` nor `guestbook` stores email addresses, phone numbers, or street addresses.
4. **Immutable Ownership & Timestamps**: `authorUid` and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Strict Schema & Bounds**: Unknown shadow fields are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update; all strings and integers have explicit length/range checks.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated `create` on `/rsvps/uid1`
2. Unverified email (`email_verified: false`) `create` on `/guestbook/wish1`
3. Identity spoofing: `authorUid: "other_uid"` on `/rsvps/attacker_uid`
4. Path mismatch: authenticated `uid1` creating `/rsvps/uid2`
5. Shadow field injection: adding `isVerified: true` or `isAdmin: true` to `/guestbook/wish1`
6. Oversized string DoS: `message` with 1,500 characters in `/guestbook/wish1`
7. Invalid enum value: `attendanceStatus: "vip"` in `/rsvps/uid1`
8. Out-of-bounds integer: `guestCount: 99` or `-1` in `/rsvps/uid1`
9. Client-spoofed timestamp: `createdAt` set to past date instead of `request.time`
10. Immutable field mutation: changing `authorUid` or `createdAt` during `rsvps` update
11. Unauthorized delete: `uid1` attempting to delete `/guestbook/wish_by_uid2`
12. Invalid path ID poisoning: 200-char or special-char document ID on `/guestbook/{wishId}`
