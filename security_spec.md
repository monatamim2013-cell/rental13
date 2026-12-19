# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. All private collections under `/workspaces/{workspaceId}` (`settings`, `private`, `vehicles`, `customers`, `contracts`, `bookings`, `insuranceRecords`, `fines`, `payments`, `expenses`, `employees`, `hrEntries`, `vouchers`, `auditLogs`, `media`) are strictly owner-only (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == workspaceId && data.ownerId == request.auth.uid`).
2. Public visitor showcase data is isolated in `/publicShowcases/{workspaceId}` and `/publicShowcases/{workspaceId}/publicMedia/{mediaId}` containing zero customer PII, zero contract details, and zero financial/PIN secrets. Unauthenticated reads are `allow get` only (no `list` scraping).
3. `ownerId` and `createdAt` are immutable once created, and server timestamps (`request.time`) are mandatory on creation and every update.
4. All path document IDs and referenced IDs (`vehicleId`, `contractId`, `employeeId`) match `^[a-zA-Z0-9_-]+$` and `size() <= 128`.
5. Terminal state locking: `cancelled` contracts and `converted`/`cancelled` bookings cannot be modified; `auditLogs` are append-only.
6. Every entity uses strict `hasAll` + `hasOnly` allowlists on create, strict `affectedKeys().hasOnly(...)` on update, and `.size()` caps on every string field.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. Anonymous request to list `/workspaces/u1/contracts` or `/publicShowcases` -> `PERMISSION_DENIED`.
2. Unverified email user creating `/workspaces/u1/fines/f1` -> `PERMISSION_DENIED`.
3. Cross-tenant user `u2` reading `/workspaces/u1/private/security` -> `PERMISSION_DENIED`.
4. Owner spoofing (`ownerId: "u1"`) under `/workspaces/u2` -> `PERMISSION_DENIED`.
5. Shadow field injection on create or update -> `PERMISSION_DENIED`.
6. Oversized ID or string (> limit) -> `PERMISSION_DENIED`.
7. Client-forged `createdAt` / `updatedAt` timestamps -> `PERMISSION_DENIED`.
8. Mutating immutable `ownerId`, `createdAt`, or `contractNo` -> `PERMISSION_DENIED`.
9. Updating a `cancelled` contract -> `PERMISSION_DENIED`.
10. Modifying or deleting an append-only `auditLogs` record -> `PERMISSION_DENIED`.
11. Unauthenticated write to `/publicShowcases/{id}` -> `PERMISSION_DENIED`.
12. Storing oversized or unauthorized `kind` inside `media` or `publicMedia` -> `PERMISSION_DENIED`.
