# Security Specification

## 1. Data Invariants
- A simulation must belong to the authenticated user who created it (`userId == request.auth.uid`).
- A user profile must only be manageable by its matching owner (`userId == request.auth.uid`).
- Non-owners cannot read or write private user data or simulations.

## 2. The "Dirty Dozen" Payloads (Adversarial Scenarios)
1. Creating a simulation for another user.
2. Updating another user's simulation.
3. Accessing simulations without authenticating (anonymous).
4. Deleting another user's simulation.
5. Spoofing user profile email.
6. Injecting long malicious strings as simulation IDs.
7. Reading all users' simulations in bulk.
8. Bypassing size limits on text parameters in simulations.
9. Modifying the `createdAt` immutable field after simulation creation.
10. Attempting to bypass verification checkpoints with `email_verified == false` (if required).
11. Sending shadow fields outside the schema representation.
12. Modifying `userId` of a simulation to link to a different owner.

## 3. Test Scenarios
All verification rules have been built into `firestore.rules` where standard permissions strictly enforce:
- `allow read, write: if false;` catch-all global barrier.
- Owners can read/write their matching profile and simulations.
- Validated structures block schema anomalies.
