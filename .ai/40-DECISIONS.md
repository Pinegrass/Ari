# Durable Decisions

## 1 December 2026 — Provider signup with legacy access preserved

Owner explicitly selected Google/Apple for new accounts and preservation of existing
email/password accounts. No new SMTP subscription or disabled email confirmation.
Provider-only users must explicitly choose their financial country before money
screens; provider proof for account deletion must belong to the same account and
reflect a recent OAuth authentication. Existing currency/data are never relabelled.
Six display languages do not imply financial support beyond the four supported
countries. Stage additive policy/schema and clients before coordinated production;
account configuration and exact native/provider acceptance are independent gates.
Browser access changes retain action-time approval and private credential takeover.
## DEC-001 — Independent mobile, web and backend repositories
Status: ACCEPTED
Date: unknown

Decision: Mobile, web and backend retain independent Git histories and deployments.

Reason: Current workspace/remotes implement this split.

Consequences: Cross-surface releases require three checkpoints and contract verification.

Do not revisit unless: migration preserves deployability and history.

## DEC-002 — Razorpay is the web payment rail
Status: ACCEPTED
Date: 2026-09-02

Decision: Web subscriptions use Razorpay; entitlement reconciliation remains server-controlled.

Reason: Current web/backend code and handoff commits.

Consequences: Never trust client-only payment success.

Do not revisit unless: billing migration includes webhook and entitlement transitions.


## 22 November — public version-57 OTA boundary

Prepare report/navigation JavaScript from the actual public source and original
native dependencies. Reproduced fingerprints, rather than forced runtime strings,
establish compatibility. Keep original eas.json: even adding a QA build profile
changes its fingerprint. Preserve the public internal-release channel mapping.
The old XML config-plugin advisory is retained and documented; its audit gate is
not waived. Native worldwide builds carry the fully patched toolchain.


## 28 November - Git identity and verified registration

New Git author/committer email is dev@pinegrass.in, active gh actor dev-pinegrass.
User confirms GitHub billing resolved; actual backend CI now passes. Keep Ari free.
Email verification requires a client-first contract rollout; pending registration
never grants a session. Separate schema-only staging is required before production.
Preserve existing profiles, financial currencies and backend entitlement truth.
Never hide a failed migration replay by overriding its branch status.


## 30 November — free native release and staged ledger reliability

Owner resumed iOS preparation and selected Codemagic browser use. Preserve the
existing signing assets; no EAS Apple-password workaround. New Git operations
remain dev@pinegrass.in. Free mode defaults off for paid plans and RevenueCat;
production build configuration pins the flag false. Six UI languages do not
expand the financial country/currency contract automatically.

Encrypted account ledgers retain pending work across logout and use immutable
operation receipts, revisions and a deletion-aware owner change feed. Backend
v2 and staged database migration acceptance precede the matching client rollout.
Test fixtures must exercise actual ORM types, not replace them: hosted UUID
receipt serialization failed despite a green type-substituted PostgreSQL proof.
Never force a runtime or treat local/cloud build success as native acceptance.


## 30 November — signed artifacts and immutable goal recovery

Codemagic build-only signing/export is separate from TestFlight submission. Profile
assignment searches generated ios/*.xcodeproj only, preserving strict failures.
Record source/artifact hash and resolved fingerprint; a signed build is not native
acceptance or a store release. Keep platform-specific OTA runtimes distinct.

Goal receipts commit atomically with balances under account/goal locks. Confirm
historical denomination explicitly; never infer it from current profile currency.
Clients verify the capability before mutations, persist encrypted owner-bound
operations and carry the original ID through explicit recovery even after another
action clears storage. Web Locks protect cross-tab journals; same-origin malicious
JavaScript remains outside this storage guarantee. Coordinate legacy clients before
strict server rollout. Server-only RLS receipt tables intentionally have no client
policy; test setup must not expand service/client privileges to create fixtures.


## December 2 — recorded-money coaching boundaries

Aggregate currency values before JSON conversion, preserving minor units. Compare
budgets over their actual calendar period. Recorded income minus expenses is a
recorded net, with unknown actual savings, balance and coverage. Rates without
positive recorded income remain null. Unknown/different goal currencies supply
names only, not inferred or converted comparable amounts. These rules apply to
legacy AI context as well as the deterministic report engine.

## December 2 — native storage and secure OTA compatibility

Pass decoded Uint8Array to the Android AES combined-data bridge; retain existing
Base64 storage and AES-GCM owner binding. Mocks must enforce the native bridge
contract so Node-only API permissiveness cannot hide failed native writes.
Native acceptance can invalidate previously built artifacts. Rebuild the final
source after fixes. Security patching config-plugin code can change fingerprints;
never force public57 runtime to distribute an otherwise incompatible OTA.


## December 2 — Confirmed owner erasure and offline identity

Only server-confirmed account deletion sets the durable minimal local owner fence.
Erase that captured owner's ledger key/payloads/orphans, proven legacy rows and local
financial caches/vault; preserve foreign/unresolved rows. Logout keeps pending work.
Report incomplete local cleanup separately and never retry a confirmed server DELETE.
Account/session changes fence queued mutations and late responses. Cached profiles
must match the SecureStore token subject; this local check never authorizes API use.
