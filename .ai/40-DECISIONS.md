# Durable Decisions

## 10 December 2026 - Permanent policy administrator for the existing admin account

Owner explicitly superseded the temporary expiry/removal plan and approved a permanent Organisation Policy Administrator role for admin@pinegrass.in at pinegrass.in organisation164876028730. Root saved and verified the grant while retaining the existing Organisation Administrator role. Keep this permanent role after Android push setup. The separately approved key-creation exception applies only to Ari project ari-app-db12a and is temporary: restore its inherited enforced block after private key setup. This decision does not authorize unrelated policy changes, new credentials or role grants; private credential entry remains a user step.

## 3 December 2026 — Explicit interactive AI sharing

Typing/transcription must not silently contact a provider. Optional provider parsing
uses a distinct action and explicit disclosure/permission for each request, as do
Tomo/shared-text parsing. Six-language prompts name Google Gemini/DeepSeek and the
data. Decline preserves manual entry/reports. Approval is bound to account/session
and current input; not stored, not inferred from measurement, not a background grant.
Backend validates the versioned interactive header before quota/context/provider;
this is a first-party permission protocol, not authentication. Coordinate updated
clients before enforcement. Separate durable scheduled-AI consent remains a gate.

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

## 21 November 2026 — Free personal report reviews

Ari remains free for this release. Weekly and monthly reviews use recorded
ledger activity to offer a small number of actionable habits. Display
language and ledger currency are independent. New report UI can use OTA
after compatibility with the installed native runtime is verified. Native
localization and Arabic configuration need a Play build.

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

## DEC-003 — Isolated internal release verification
Status: ACCEPTED
Date: 2026-09-11

Decision: Android verification uses internal-release channel and Play internal track. iOS uses the existing Codemagic signing integration and TestFlight-only publication. Candidate source comes from exact commits or isolated worktrees when shared repositories contain concurrent work.

Reason: An old production OTA can obscure candidate evidence; shared product edits and stale Git-triggered deployment source must not enter a verified release accidentally.

Consequences: Record Android and iOS source commits separately, preserve all signing private keys, and require device retest before internal rollout. No public review or OTA publication in this task.

## DEC-004 — Evidence-bounded reviews and programme commercial boundary
Status: IMPLEMENTED LOCALLY / COMMERCIAL PROPOSALS PENDING OWNER REVIEW
Date: 2026-09-11

Decision: Reuse one five-period recorded-ledger report engine across clients. Unknown balances, actual savings, obligations and affordability remain null; language does not change currency. Server nudges use a shared privacy/frequency/preference policy with durable reservation. No new price, trial, entitlement restriction, payment migration or major positioning is approved by this code work.

Evidence: docs/product-programme-2026-09/README.md and validation.md. Hindi is partial; full translation/native QA, staging rollout and a durable delivery lifecycle remain. These dirty working trees must not enter the separate release candidate.

## DEC-005 — Receipt evidence and token rotation
Status: IMPLEMENTED LOCALLY, LIVE DELIVERY UNVERIFIED
Date: 2026-09-11

Receipt polling may retry reads but must never resend an ambiguous notification. Provider-delivered means provider handoff, not a device display/read. Receipt errors can clear only the token actually used for that send; newly registered tokens survive late failures. Clear terminal receipt metadata while retaining deduplication identity. Quiet-hour suppression is not deferred delivery; an outbox is still needed. Evidence: docs/product-programme-2026-09/phase-2.md.

## DEC-006 — Defer only fresh-enough, known-unsent notifications
Status: IMPLEMENTED LOCALLY / STAGING UNVERIFIED
Date: 2026-09-11

Quiet-hour review and recurring-charge events may queue for up to 24 hours, with current preferences, token, quota and source-dismissal checks before reservation. Time-sensitive budget alerts and reactivation stages require additional freshness rules and remain suppressed. A reserved/unknown send is never returned to the queue. Queue routing/source metadata is cleared on completion; deduplication tombstones remain. Attempt time drives delivery quota and receipt age. PostgreSQL overlapping-worker test confirms one send and the per-user limit in the synthetic scenario. Evidence: docs/product-programme-2026-09/phase-3.md.


## DEC-007 — Approved commercial offer and Android priority
Status: APPROVED / BACKEND LIVE / ANDROID VERIFIED / PLAY UPLOAD BLOCKED
Date:2026-09-11

Owner approved ₹149/month, ₹1,499/year and14-day no-card trial after experiencing value; eligibility is the first recorded entry, one trial per account, no automatic charge. This supersedes DEC-004 commercial hold. Owner authorised phone use, then explicitly deferred iPhone testing to Codemagic/later and prioritised Android. BillDesk remains incomplete. Android verification uses the final product candidate on internal-release; v58-v60 are superseded after physical QA defects. New automatic outbox sends stay behind NUDGE_OUTBOX_ENABLED until real delivery verification.


## 2026-09-12 — INR minor units and draft preservation

The approved device pain-point fixes supersede the earlier whole-rupee entry restriction: INR accepts and displays up to two decimals across mobile/server/web. Deploy backend acceptance before releasing the keypad change. Draft edits survive load/save failures; operation retries must not replace a draft with saved inputs. Report drilldowns carry inclusive dates. Native date selection reuses the installed datetimepicker dependency to preserve the current native runtime.

## 13 September 2026 — signed ledger display

Smart Ledger net uses the existing sign-aware currency formatter with account locale; magnitude formatting elsewhere is unchanged. Private Mode masks the net and uses neutral coloring. Audits distinguish source, publication and physical acceptance; historical full-suite results are not presented as freshly rerun checks.

## 13 September 2026 — daily Home hierarchy

Owner approved calm daily Home rather than making unconfirmed affordability its headline. Use a single daily-spending hero with monthly context, compact planning access, one existing nudge, recent entries and a reports link. Keep bottom + primary and first-entry CTA for empty history. Hide routine habit/chart/coaching stacks from Home. Do not label recorded net as actual savings. Implementation approval does not alone trigger another publication.

## 13 September 2026 — three daily nudge opportunities

Owner requested3daily nudges. Use9AM/2PM/7PM notification-timezone windows, eligible actions only, no missed-slot catch-up. Cap all server push attempts at3perlocalday and default21perrollingweek; retain saved lower caps and opt-outs. Slot/candidate dedupe and acknowledged24-hour dismissals apply. Local device reminders retain separate controls. No live activation inferred from implementation request; verify real delivery and concurrency before enabling new gates.

## 2026-09-13 — coordinated rollout
Owner request to complete next item authorizes the previously proposed coordinated release. Backend and web production plus Android internal OTA published; automatic daily delivery remains disabled until real delivery/receipts and daily PostgreSQL concurrency acceptance.

## 2026-09-14 — sprint orchestration and device hold
Owner authorized agent orchestration across all sprints. Root remains accountable, with bounded agents and a four-hour task heartbeat. Implemented/released/verified/accepted states remain separate. Owner explicitly left device testing pending; future runs must not use devices until resumed. External billing/Play gates do not block independent engineering.

## 2026-09-14 — operational acceptance evidence
A successful scheduled workflow is insufficient: verify actual job step and HTTP outcome. Zero-count maintenance/receipt runs prove connectivity only. Local check-ins/bills are outside the server nudge cap; document this before activation and preserve user-created reminders.

## 2026-09-14 — scheduler failures and measurement versioning
HTTP200 does not establish per-user batch success. Runner logs must avoid raw identifiers/provider errors; policy skips are not failures and uncertain work is not retried. Legacy UTC measurement counts must not be relabeled as local-day cohorts; versioned ingestion/consent design precedes reporting.

## 2026-09-15 — reference before ingestion
Validate S6 local-day/maturity/exclusion calculations independently before additive schema work. Treat already consent-scoped current episode snapshots as a strict reference input; do not adapt legacy UTC counts or claim epoch/transport acceptance from pure fixtures.

## 2026-09-15 — retention boundary and auth error privacy
Legacy date-only counts expire conservatively including UTCtoday−90 at maintenance execution; do not claim exact continuous enforcement. Auth UI renders allowlisted localized messages, never arbitrary provider/API/URL descriptions. Password recovery guidance must not assume one provider minimum policy.

## 15 September — shared legacy expiry
Maintenance and ingestion use one conservative UTC90-day boundary; this does not guarantee continuous physical purge. S6 review records that deleted UUID receipts cannot support indefinite retry recognition. No new longer-lived identifier retention policy or production v2 schema was introduced.

## 19 September — measured population
Reference active counts describe recent activation cohorts only. Preserve explicit scope and mark product-wide WAU/MAU unavailable until separately implemented; no inference from recent-cohort counts.

## 19 September — integrated measurement and intelligence

V2 collection requires explicit consent and a memory-only epoch on both clients. Legacy consent is not promoted. Receipt UUID dedupe is bounded to90days; no durable analytics retry queue. Exact event/activation timestamps expire, while minimal current-consent epoch/timezone/activation-expired state prevents stale requests and false reactivation until withdrawal. Account exclusion purges analytics and removal does not opt in. Reports separately label recent activation cohorts and current-consented product-wide activity; notification attribution and paid outcomes remain unavailable.

Historical comparisons use recorded data only, preserve missing months as unknown and expose source groups/correction routes. Recurring/payday predictions require explicit confirmation and do not become confirmed balances or planning inputs automatically. Tomo context provenance is not verification of generated claims. No per-entry currency or FX conversion is invented.

Database helper hardening preserves authenticated group RLS and trigger behavior while constraining caller identity/search paths and direct function execution. New server-only measurement tables intentionally have no client policies. Apply additive measurement schema before backend code; source tests do not authorize or certify live migrations. Read-only monitoring needs an exact deployed SHA and actual job-step timestamps, not workflow-green status alone.

## 19 September — planning retry and account boundaries

Planning confirmation/deletion use business operation UUIDs and expected snapshot revisions independently of analytics consent. An unchanged retry cannot refresh a plan against newer ledger data; an old request cannot overwrite a newer confirmation. Deletion removes financial inputs/fingerprint/ledger data, retaining only a random revision/deleted marker to reject resurrection; export hides deleted plans and account deletion cascades the marker. Legacy request compatibility remains, without the new-client retry guarantee. Cross-account API retries must fail closed rather than acquire the next user's token.

## 19 September — bounded v2 cleanup transactions

Measurement expiry selects100 accounts per keyset page and commits between internal HTTP pages. Preserve the shared user-lock order; tolerate accounts deleted after selection and advance using selected IDs. Do not skip locked accounts silently. Scheduler summaries contain counts, not cursors, and ambiguous requests are not retried. New runner must precede/accompany backend rollout because old runners stop at one page. This bounds account locks only; global legacy/delivery cleanup and report scale remain open.


## 20 September — coding closure, provenance and release boundaries

Verified billing state is maintained separately for each provider; unknown historical provenance preserves existing valid paid access until real reconciliation establishes ownership. Billing issues do not create a guessed grace period. Current-consent lifecycle observations use opaque epoch-scoped subscription references and expire within 90 days; annual baselines may disappear. Missing webhooks are unknown, cancellation is not refund/churn, and observed-window fractions are not subscriber census or causal lift.

Three daily opportunities remain the server generic channel policy when deliberately enabled. Updated clients query authenticated ownership before scheduling local generic check-ins; bill reminders remain separate. Legacy/offline clients and real OS/provider behavior require acceptance. All automatic sending gates remain off.

Local bills require verified account binding and account-specific storage. Historical unowned data is preserved separately; do not guess its owner. Financial screen state resets across accounts. Confirmed account deletion may clean the captured deleted account's local bills even after session transition, but must not expose its response or log out a new account. Ambiguous deletion is not automatically replayed.

Groups use an immutable recorded currency. Historical NULL needs explicit creator confirmation without converting amounts. Group writes require captured currency, so older clients receive a conflict until upgraded. New expense UUID retry safety requires backend-first release. UPI launch is not payment evidence; settlement records only explicitly confirmed exact splits.

Structured/parser and recorded-data calculations have synthetic regression evidence; freeform AI prose remains labelled interpretation with unverified claims. Do not turn manual net cash flow into actual savings/bank balance. Legal/data-handling copy changes are unpublished factual drafts, not legal compliance certification. Device hold, no new release authority and independent repository records persist.

## 20 September — owner-authorized release continuation

After the remaining-work report, owner said “Go ahead, do the pending works.” Proceed with reviewed schema, backend/runner, compatible internal Android and web release/operational verification. This does not resume physical Android/iPhone testing, broad notifications, store spending or outreach. Existing price/trial approval persists.

Private consistent public/auth backup restored successfully before production migrations; preserve the protected dump outside Git. Seven migrations applied with explicit local-to-remote version mapping in release-continuation-2026-09-20.md. Do not replay timestamp-different migration files.

Release smoke identified two production-only account deletion gaps: consumed invite recipient FK needed SET NULL while retaining used_at, and provider string identity needed normalization against PostgreSQL UUID. Both fixes have regression/live evidence. Do not infer live correctness solely from SQLite tests.

Restore drifted native dependencies from verified lockfile artifacts and recompute fingerprint; never override runtime compatibility. Root master pushes automatically request paid native preview builds, so this OTA continuation does not push root master merely to archive source. Backend runner/code pushes and per-deployment Railway approvals are authorized; no permission expansion was made.

Web public-domain promotion awaits missing registered business address/contact confirmation. Supabase leaked-password protection awaits dashboard sign-in; database connector access alone does not supply auth-setting capability. Questions are already pending; do not repeatedly ask. No direct external alert/outreach message is authorized. The hourly readiness workflow is active, while actual alert receipt/recovery remains a separate gate.

## 20 September — supplied legal details and Supabase access

Owner supplied Pinegrass Technologies, Al Haj Jalal Manzil, Hatta Mana Ingkhol, Imphal, Manipur, 795001 and +91 7629001131. Publish these exact address/contact facts on bilingual legal/support pages; retain existing legal entity and email contacts. Publication does not certify legal/linguistic review.

Existing GitHub sign-in successfully opened Supabase; enable only the pending leaked-password protection setting, then verify persisted state and advisor. No account upgrade or new provider permissions needed.

Live browser acceptance outranks local tests: decimal HTML constraints, PostgreSQL UUID report provenance, Hindi settings/payment copy and repeated Supabase client construction were discovered during actual signed-in journeys. Fix and retest before acceptance. Default-off server outbox guard now complements scheduler gating; direct worker calls and other jobs are not covered. Both server gates remain false.

Weekly brief run35526286124 had one unclassified failure. Malformed provider responses were observed concurrently but do not prove its cause. Future logs use fixed job name and allowlisted exception class only; do not rerun sending/content jobs merely to reproduce or log account data.


24 September acceptance: fresh sign-in and full Hindi/English cold reloads passed on live web d39ad2c; empty-account Hindi fallback passed on backend1673c14. Disposable fixture cleanup verified. Local web candidate a060351 corrects mixed Inbox cards being labelled as transaction entries; scoped ESLint and diff check pass, not deployed. Receipt freshness failed again on35914460602 (135.4min); observed receipt gaps257.15/215.25min precede execution. Threshold unchanged; no jobs or releases triggered. See docs/product-programme-2026-09/browser-scheduler-acceptance-2026-09-24.md.


24 September engineering continuation: local backend c2b09ec replaces text month filters with indexed date ranges in P&L/category-trends/heatmap; 650 tests pass including eight new boundary/isolation/SQL-predicate cases. No measured production speedup claimed; no deployment. Backend live remains1673c14, web live d39ad2c/local a060351, Android source9ed8a704 unchanged. Readiness35934437044 failed receipt freshness122.9min while health/revision/maintenance passed. Recovery plan prepared, no infrastructure activated. See docs/product-programme-2026-09/report-query-candidate-2026-09-24.md and docs/product-programme-2026-09/receipt-scheduler-recovery-plan-2026-09-24.md.


24 September local verification: backend57ff836 contains receipt-only authentication671dc8d (no configured credential or release) and isolated PostgreSQL report predicate proof. Full668tests passed, then20focused auth tests passed including two test-only additions. All36synthetic old/new SQL comparisons passed; large-fixture new plans use owner/date index bounds; exact temporary database removed. No production performance/ORM memory/concurrency claim. Livebackend1673c14, livewebd39ad2c/localweba060351 and Androidsource9ed8a704 unchanged. See docs/product-programme-2026-09/local-verification-2026-09-24.md.

## 26 September — receipt caller credential boundary

A dedicated `--job push-receipts` invocation must fail closed without `RECEIPT_SCHEDULER_TOKEN`; it never falls back to the general scheduler credential. Scheduled/manual receipt-only workflow steps receive only the scoped secret. Explicit operator `all` remains a broad action and prefers the scoped receipt credential when available. Source completion does not authorize configuring secrets, deploying, changing scheduler ownership or triggering reconciliation. Those require a reviewed cutover plus independent execution evidence and cadence acceptance.


## 22 November — navigation, billing and compatible report OTA

Owner confirms Expo upgraded and GitHub billing pending. Native testing resumes
using cloud/emulator artifacts; physical-device pause remains. Ari remains free.
Ordinary npm peer resolution must agree between CI and EAS. Reuse verified native
artifacts for test-only changes and avoid automatic builds for draft PRs.

Public version57 uses internal-release and runtime84cc2859. Compatible report
source is isolated from the new six-language/native branch and has a reproduced
fingerprint, not an override. QA group2633d53d is unreferenced by the public channel.
The retained XML config-plugin advisory is documented and its audit not waived.
Worldwide native dependencies are fully patched. Do not claim QA/staged artifacts
as public, waive installed-v57 acceptance, or mark future scheduled runs accepted.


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


## December 3 - provider contract rollout and browser preference

Provider-first native clients require the explicit country-setup profile contract.
Ship that compatible API before making such clients testable. A successful provider
exchange or store build does not prove profile adoption. The live iPhone failure
was repaired by a focused provider hotfix; keep strict ledger/goal rollouts separate
until compatible clients are available. Record the exact production revision and
an actual device retry. Owner requests the in-app browser for dashboard/account
work; do not fall back to Windows UI control.

## December 3 - physical OnePlus acceptance

Owner explicitly requested the connected OnePlus for Android acceptance. Preserve
its existing Ari data and update through Google Play; no uninstall or data clear.
A selected tester account does not establish delivery when Google Play associates
the existing installation with another account. Record the association blocker and
obtain approval before adding another personal email to the tester list. Keep
private account identifiers and physical-device screenshots outsideGit.

Owner approved the installation-owner invitation. Verify installed version and Play
installer before acceptance. Fresh Google button-to-Home on Play73 proves the tested
native path, not global OAuth audience/consent publication or independent iOS Apple
sign-in. Restore temporary privacy preference changes after device acceptance.
## December 4 — Scheduled AI and isolated device acceptance

Scheduled provider reports need a separate, versioned, server-owned account grant,
with existing accounts off. Interactive sharing, notifications and measurement do
not imply this choice. Withdraw stops future work; in-flight requests and existing
reports have explicit limits. Manual recorded-activity reports remain available.

Use the separate staging-only arm64 Android acceptance package for destructive
fictional feature tests. Preserve installed Play data; provider/signature/update
acceptance must also run on the actual store artifact. Never claim source-inventoried
controls are all device-tested. Tax estimates stay paused in every region until
reviewed year/region correctness is established; saved inputs/export remain intact.


## 7 December 2026 — public Android; conditional iOS/free native verification

Android1.3.0(78) publication is confirmed at full 176+Rest-of-world scope with mainland China excluded. This does not imply iOS submission or universal storefront propagation. App Store build 11 remains Ready for Review/unsubmitted; TF approval, one authentic intro image and saved rights are distinct from signed-in/report/positive-AI acceptance. Preserve174 free territories, China exclusion and manual release.

Both paid EAS sessions are stopped; no further paid session is authorized. Combined 1075.281 s is under 1,200s and estimated base US$1.792 under US$3, but the invoice is not independently verified. Use the reviewed standardPUBLIC GitHub macos-26-intel route with the unchanged exact e48/EAS 5060 artifact. Actual positive AI after 356 and authentic guarded core evidence remain necessary; control/startup/API success or graceful AI failure is insufficient. Root decides conditional App Store submission from actual results.

Keep the one active free-route fictional staging fixture and temporary CI-secret lifecycle explicit; previous completed fixture cleanup must not be confused with active-fixture cleanup. No credentials in docs/Git. The owner ended phone work: STORE WORK ONLY, no phone calls/readiness waiting. Dedicated ari-expo-push account/single FCM API admin role is approved and created; key/private upload remains pending, outboxes OFF and no delivery proof. No new OTA; d16 preserved.


## 8 December 2026 IST — free ARM parser lane; terminal outcome still pending

This supersedes the 7 December Intel route selection, not the immutable app artifact or prior evidence. Tooling c0779ec81000ab20ca2c019114b7335cdb5f7d3b on codex/ari-ios-free-gha-arm-native-final uses standard PUBLIC macos-26/arm64, Xcode 26.6/iOS 26.5. The bounded pure-Python installed Mach-O parser replaces only external lipo/vtool startup; every actual native/HBC/config/runtime hash, CPU and simulator platform 7 check stays. Thirty-three offline guards passed. No Ari rebuild: exact EAS 5060/e48/da2 remains.

Current 47894309727 has preparation/parser PASS and ARM harness build PASS 69.185 s, with the 600 s UI test in progress. Neither that progress nor inventory/control/startup proves login/reports/AI or permits claiming new accepted images. Root must review the terminal result and actual positive AI after 356 before conditional Apple submission. The active 6/2/2 fixture and two STAGED temporary CI secrets require explicit after-run hash/cleanup proof. Last financial hashes matched at 18:23 UTC after metadata-only failures; that is not current after-UI acceptance.

Preserve prior Intel failure/deletion-unverified evidence and prior ARM metadata failure/verified owned deletion separately. No further paid EAS session, phone work or OTA is authorized; paid cap and d16 preservation remain. Android 78 stays public in approved worldwide scope; Apple build 11 is still an unsubmitted Ready for Review draft with persisted rights and one intro image. FCM private upload/outboxes remain pending/OFF.


## 8 December 2026 IST — medium route checkpoint after c077 report-entry failure

c077 run 47894309727 terminated FAIL at reports_weekly/expected_action_not_hittable after prior normal initial credential/Home guarded capture in the linear scenario. No report/AI completion or public core PNG was accepted; Allow actions 0, atomic export withheld images, owned simulator only was deleted. Do not relabel partial progress as final acceptance or current fixture cleanup.

Source-grounded medium harness 7370fe887b5cd69f937d16b3d7f6c790fcf3dc46 is published on codex/ari-ios-free-gha-arm-medium-final; current free 47897605219 started prepare 19:02 UTC. Accountant -> Daily to yearly reviews / Go back -> Home uses bounded known-context unique vertical fallback; login gates remain. Thirty-six offline guards passed. Required native medium is 1206x2622/iPhone 17 Pro; Max 1320 is optional. Exact e48/EAS 5060 app remains unchanged.

Apply the honest current five-file checkpoint while the job runs, then update pending outcomes after observation. Fixture/CI secrets remain ACTIVE/STAGED and final after-UI hashes/cleanup/positive AI/PNG/Apple submit are pending. Apple remains authenticated Ready for Review build 11, rights Yes, one medium intro accepted, Submit unclicked. No extra paid session, phone work or OTA is authorized.


## 8 December 2026 IST — terminal medium failure; no active native job

737/run 47897605219 is terminal FAIL: build 57.479 s PASS, test 220.606 s/exit 65, valid reports_weekly/expected_screen_missing after partial normal initial login/Home guards. Accountant/Daily tool tap returned but Money reports marker was absent; no actual failure pixels or cause established, no public core PNG/AI Allow/final acceptance. Only owned simulator deletion was verified.

Owned staging report API responses for weekly/current-month/previous-November passed HTTP200/AUD2/arrays/finite totals with Dec1–7/Nov1–30 dates, no financial writes/providers. Do not substitute that server proof for native rendering. No cloud job is active; next privacy-guarded failure-pixel diagnostic remains under construction, unpublished/unrun. Keep fixture ACTIVE/secrets STAGED and final after-UI/hash/cleanup/positive-AI/images/Apple results pending. Apply this current checkpoint now without inventing success or a new paid/phone authorization.


## 8 December 2026 IST — guarded native diagnostic workflow

One free diagnostic workflow is active: 47900040873 at b0725fda679956fbbd3777be4b62d8a3fee7880e (manual workflow_dispatch, queued); native result remains pending. The same e48/5060 app and report route are unchanged. The failure-only image exporter passed 41 offline guards and labels partial images PARTIAL_NOT_RELEASE_ACCEPTED. Login/privacy/native-code checks remain; raw credentials, xcresult and logs are not uploaded. No Apple submission or positive native AI is claimed; the same owned fixture and two temporary CI secrets remain active pending terminal checks and cleanup.


## 2026-12-08 — Manual dispatch causation unknown; IAB unavailable; attempt 2 still preparing

Correction superseding earlier current summaries: stalled manual run47900040873 has UNKNOWN_MANUAL_DISPATCH_CAUSE. GitHub documents a default-branch workflow_dispatch requirement, and dedicated push dispatch was observed to start jobs; neither proves this manual stall's cause. No billing hold, approval hold or outage is established. Observed facts remain queued0jobs/zero compute, standard and force-cancel409/not queued, cancellation unconfirmed; no main/master push. Old account is retired/deleted and old Acceptance secrets absent.

V6 same source3a8a9f47f015fa4a38178a4f0ddf60d3aa612dba/run47981495955 attempt2 ACTIVE, still PREPARE at03:58UTC8Dec after one accepted rerun--failed. Attempt1 remains separate terminal native_simulator_device_types_timeout30.033s/03:47:42UTC before native install/UI/credential input,0artifacts/provider actions/owned cleanup stepSUCCESS. Current attempt2 terminal/UI/AI/PNG/cleanup unknown, one physical native test active. No app/auth failure or acceptance inferred.

Current root IAB inventory browsers[]; createBrowserTab('iab') failed. User reopen-panel request PENDING. Root has performed no ASC operations since failure. Last verified Apple state only: build11 ReadyForReview UNSUBMITTED, rightsYes persisted,1 genuine intro1206x2622, Submit available UNCLICKED; privacy18 published/174free/China excluded/manualrelease. Current Apple authentication/state has not been freshly reverified. Keep IAB-only boundary; no browser/native fallback implied.

Fixture ios-free-gha-diagnostic-20261208-v5 ACTIVE AU/AUD/UTC6/2/2 with DIAGNOSTIC2secrets STAGED; original03:28UTC baseline/API356, no after-UI/final cleanup. Old fixture RETIRED/CLEAN/Admin404/all49zero/old Acceptance secretsABSENT. Native e48/da2/EAS5060/archive593b/runtime5797 stageOTAoff unchanged; prior report causeUNKNOWN/serverAPI200 separate/no positiveAI/corePNG. Android78 PUBLIC approved worldwide scope except China. Paid bothSTOP1075.281s/baseUS$1.792 estimate/invoice unverified/NO morepaid; phone ENDED/store only. API356 bothhealthy/web449 live/no syncwidget/support@/outboxesOFF/FCMkey-uploadpending/noOTA/d16preserved. Root owns actual retry result, IAB reopening/reverification, retained fixture and evidence-based Apple decision. Apply current checkpoint now without success claim.


## 2026-12-08 — Current V7 provider-OFF diagnostic active; V6 attempts terminal; applied-V8 hash basis

Root applied V8 exact five files with before-hash/prefix guards; current docs are DIRTY APPLIED V8 over HEAD18bea. Original18bea document hashes are obsolete. This checkpoint archives current before bytes/hashes and appends only this decision to applied V8 history; checkout untouched by artifact task.

CURRENT V7 source4fb08db181afac5bddd3508244a627cfcf1ac94c PUBLISHED/VERIFIED, dev@pinegrass.in author/committer, new push-only codex/ari-ios-free-diagnostic-v7, actual run47984804410 IN PROGRESS.49 offline guards PASS; fixed persistent-stage, numeric-credential and private-log classification enums; PROVIDER OFF/max Allow0, no app-code change. One physical native job active. Current phase/terminal/native/PNG outcome pending; no acceptance or positive-AI proof inferred.

V6 source3a8/run47981495955 attempt2 TERMINAL FAIL: prepare/codeparser PASS, boot167.713s/install27.627s/build87.382s PASS; test288.593s exit65/private log1618B. Safe diagnostic UNAVAILABLE_OR_REJECTED, credential progress unavailable, actual native/provider progress UNKNOWN_NO_PROOF (not AI0). Public PNG0. Only this job's simulator deletion verified; no app/auth bug or account cleanup inferred. Attempt1 separate timeout30.033s/03:47:42UTC/preinstall/preUI/0artifacts. Exact native e48/da2/EAS5060/archive593b/runtime5797 stagingOTAoff unchanged, no app rebuild/auth bypass/newpaid.

Owned fictional ios-free-gha-diagnostic-20261208-v5 ACTIVE AU/AUD/UTC6/2/2, DIAGNOSTIC2secrets STAGED, baseline03:28UTC/API356; after-UI full-record comparison/final cleanup/removal pending. Old fixture/Acceptance secrets RETIRED/CLEAN/Admin404/all49zero/ABSENT. Manual479000 queued0jobs/unassigned/cancel409 unconfirmed; cause UNKNOWN_MANUAL_DISPATCH_CAUSE. Documented default-branch requirement + observed push jobs do not prove causation; no billing/approval hold/outage established.

Last IAB observation browsers[]/create failed; user reopen pending. Root documented open_in_codex ASC request returned QUEUED only, not proof of browser open/authentication. No CUA activity opened after failed calls closed, no ASC operations since. Apple last-verified only11 ReadyReview UNSUBMITTED/rightsYes/1intro1206x2622/SubmitUNCLICKED/privacy18/174free/manualrelease/China excluded. Native complete reports/positiveAI/newcorePNG pending; prior report causeUNKNOWN/serverAPI200 separate. Android78 PUBLIC worldwide approved scope exceptChina. Paid bothSTOP1075.281s/baseUS$1.792 estimate/invoice unverified/NO morepaid or cost changes. Phone ENDED/store only/API356 bothhealthy/web449 live/support@/no syncwidget/outboxesOFF/FCMkey-uploadpending/noOTA/d16 preserved. Root owns current V7 evidence, retained fixture/secrets, IAB reverify and Apple decision. Apply current checkpoint now without success claim.


## 2026-12-08 — Current V8 diagnostic active; V7 pre-password failure confirmed; health refreshed

Current source ea449bf983194777bcb074db3964a0de09bfb785, push-only codex/ari-ios-free-diagnostic-v8, actual run 47986494274 IN PROGRESS, dev@pinegrass.in author/committer. 50 offline guards PASS; keyboard wait/one-character prefix/fewer accessibility reads, shared per-login email75s/password60s budgets, unchanged overall600s. PROVIDER OFF/max Allow0, no app-code change/native rebuild. One physical job active; actual terminal/native/PNG outcome pending, no positive-AI or acceptance claim.

V7 source 4fb/run 47984804410 TERMINAL FAIL: prepare/parser PASS, build42.591s/test224.25s exit65; VALID initial_email_fields/email_value_mismatch, first prefix3expected/email 1 actual, password 0/not started/retry false, testBodyEntered true/ownThrow true. Normal auth not reached before password/Sign In; provider Allows 0, PNG 0, owned simulator deleted. V6 source 3a8/run 47981495955 attempt2 remains separate terminal with UNKNOWN native/provider progress after unavailable diagnostic (not zero); attempt1 separate preinstall metadata timeout. No app-auth bug established. Historical document baseDocCommit18bea is historical evidence only, not an assertion of current repository HEAD; prior current project instruction/provenance prose is superseded by concise release state.

Read-only backend receipt8December: production and staging healthy356ef0ec51f3f4b0c3df46151f78c327e9ef150b/maintenancefalse, DATE_ONLY observation precision, not native UI acceptance. Native e48/da2/EAS5060/archive593b/runtime5797 stagingOTAoff unchanged. Current fixture ios-free-gha-diagnostic-20261208-v5 ACTIVE AU/AUD/UTC6/2/2, DIAGNOSTIC2secrets STAGED,03:28UTC baseline; no after-UI comparison/final cleanup/removal. Old fixture/Acceptance secrets RETIRED/CLEAN/Admin404/all49zero/ABSENT. Prior native report causeUNKNOWN/serverAPI200 separate.

IAB04:25UTC inventory browsers[]; queued open request proves no browser/auth, browser UI subsequently DEFERRED by user for continued cloud tests/no repeat reopen request/no ASC operations since. Apple last-verified only11 ReadyReview UNSUBMITTED/rightsYes/1intro1206x2622/SubmitUNCLICKED/privacy18/174free/manualrelease/China excluded. Complete native reports/positiveAI/newcorePNG pending. Android78 PUBLIC approved worldwide scope exceptChina. Manual479000 unassigned/cancel409 unconfirmed/cause UNKNOWN_MANUAL_DISPATCH_CAUSE; documented requirement+observed push not causation proof/no hold or outage established. Paid both STOPPED1075.281s/base US$1.792 estimate/invoice unverified/NO morepaid. Phone ENDED/store only; web449 live/support@/no syncwidget/outboxesOFF/FCMkey-uploadpending/noOTA/d16 preserved. Root owns V8 outcome, fixture evidence/cleanup, IAB reverify and later Apple decision.

User subsequently chose Continue cloud tests for now. Browser UI is DEFERRED by user; do not repeat the reopen request now. V8 prepare PASS and native harness step running as of04:31:38UTC; terminal/UI/PNG outcome remains pending. Cloud tests continue, no ASC control or new browser/auth proof.


## 2026-12-08 — V8 normal login, partial native Home and Money reports header proven; period failure remains

V8 source ea449bf983194777bcb074db3964a0de09bfb785/run47986494274 attempt1 TERMINAL FAIL: prepare/parser PASS, build75.98s/test594.187s exit65, VALID reports_weekly/report_period_not_settled. Normal UI login all5 credential checks PASS, email56/password38/retryfalse. Genuine Home PNG exported1206x2622/233012B/SHA15ede07037142bd31619638bdd5b7ae8049ad6c512a30414402771025de025f0; root viewed/SHA+CRC+full-decode PASS. Proof is PARTIAL_NOT_RELEASE_ACCEPTED, not full acceptance/store upload. Actual Money reports header REACHED; weekly/monthly acceptance NOT PROVEN. ProviderAllows0/providerOFF beforeAI, failurePNG not exported reasonUNKNOWN, only ownedSimdeleted. No app bug, cleanup or accepted full report/AI flow inferred. V7 known pre-password0 and V6attempt2 UNKNOWN native/provider progress remain distinct historical evidence.

Current V9 source9e95ce634afb88534e562f76da79266d883c2fa4 PUBLISHED/VERIFIED dev@ both/new push-only codex/ari-ios-free-diagnostic-v9, actualrun47989402314 IN PROGRESS/53guards/providerOFFmax0/one physical job. Private AX snapshot memory-only/no rawexport; fixed15report bool/captureguard enums and same-or-stricter privacy, same app/typing/settle/date/overall600s. Current phase/terminal/native/PNG pending, no app fix/rebuild. Exact e48/da2/EAS5060/archive593b/runtime5797 stageOTAoff unchanged. Current fictional fixture ACTIVE AU/AUD/UTC6/2/2/DIAGNOSTIC2secrets STAGED,03:28UTC baseline/API356; final after-UI preservation/account+secret cleanup pending. Old fixture/Acceptance secrets RETIRED/CLEAN/Admin404/all49zero/ABSENT.

User browser UI deferred/continue cloud tests/no repeat reopen request. IAB04:25[]/queued open notauthproof/no ASC operations since. Last Apple11 ReadyReview UNSUBMITTED/rightsYes/1intro1206x2622/privacy18/174free/China excluded/manualrelease/SubmitUNCLICKED. Android78 PUBLIC worldwide approved scope exceptChina. Read-only Dec8 health both356/maintenancefalse DATE_ONLY; web449/no sync widget/support@/outboxesOFF/FCMkey-uploadpending/noOTA/d16 preserved. Manual479000 unassigned/cancel409 unconfirmed/cause UNKNOWN_MANUAL_DISPATCH_CAUSE. Paid bothSTOP1075.281s/US$1.792 base estimate/invoice unverified/NO morepaid; phone ENDED/store only. Document checkpoint9472153 is historical source provenance, not a future HEAD assertion. Root owns offline diagnostic review/possible next publication, evidence/cleanup and later Apple decision.

Native Home store asset locally prepared as02-ari-home-iphone-1206x2622.png with identical SHA15ede07037142bd31619638bdd5b7ae8049ad6c512a30414402771025de025f0/233012B/1206x2622; provenance local only, NOT UPLOADED. Partial proof remains PARTIAL_NOT_RELEASE_ACCEPTED. Root monitors current V9 and reconciles later terminal evidence without another snapshot now.


## 2026-12-08 — FULL V11 active; V10 system Save Password overlay confirmed; prior unknowns preserved

Current FULL harness V11 source47371afa1bee6ea1ef01c74f1d039031c0a01016, new push-only codex/ari-ios-free-native-full-v11, actualrun47994639774 IN PROGRESS/dev@both/64guards/one physical job. Exact SavePassword signature→ONLYNotNow max1/login,max2total, unknown prompt/failed absence guardSTOP, noSave/credential/AutoFillsetting changes. Same native app/fields75+60/reportsettle35. Derived full test1200s/UI30min/job45min STANDARD PUBLIC FREE, no new paid EAS/cap changes. Existing authorized fixed Coffee4.25 AI Allowmax1/per-character30s/noSave; after3validcorePNGs require aiSuggestionPassedTRUE elsefail. Current outcomes/images/AI/cleanup pending.

V10 source8341/run47991435892 terminalFAIL: prepare/parser PASS/build97.632/test422.934exit65, VALID reports_weekly/actionnotHittable, normalLogin/HomePASS. ROOT+SENIOR viewed failurePNG28afd651f899b19bb82c2057d9518961e255e077e1b4ea14acb4613fa1ec109d: iOS SavePassword? overlay Accountant/NotNow+Save/no email-password shown. dailyExistsTRUE/hittableFALSE; THIS attempt's system prompt blocker confirmed, no app-nav defect.2partialPNGs/provider0/onlySimdeleted. V9 terminal build113.85/test266.393exit65/actionnotHittable before reportheader;15predicates allfalse exceptRangeKnown/failurePNG withheld HEADER_MISSING, no app/error/loading cause established. Do not retroactively assign V10 cause to V9 or V8. V8 actual header/Home partial proof and UNKNOWN periodsettle cause preserved; V6unknown native/providerprogress remains unknown.

Same fictional fixture ACTIVE AU/AUD/UTC6/2/2/DIAGNOSTIC2secrets STAGED/endpreservation+cleanup pending; old fixture/Acceptance secrets clean/40449zero/ABSENT. Fresh samefixtureAPIprobe weeklyDec2–8/monthDec1–8/previousNov1–30 all200/AUD2/requiredarrays/finite, nofinance/providercalls/authbypass; not UI proof. Native e48/da2/EAS5060/archive593b/runtime5797 stageOTAoff unchanged. Local V8Home asset NOTUPLOADED/partial. Usercloudonly/browserdeferred/noask; IAB04:25[]/queuedopen notauthproof/no ASC since. Apple last11 ReadyReview UNSUBMITTED/rightsYes/1intro/privacy18/174free/China excluded/manualrelease/SubmitUNCLICKED; Android78 PUBLIC approved worldwide scope exceptChina. APIs356healthy/maintfalse DATE_ONLY/web449/no syncwidget/support@/outboxesOFF/FCMkey-uploadpending/noOTA/d16 preserved. Paid EAS bothSTOP1075.281s/baseUS$1.792 estimate/invoiceunverified/no new paid; phone ENDED/storeonly. Document534checkpoint historical source only; root reconciles full-run evidence, fixture cleanup and later Apple decision.


## 2026-12-08 — FULL V12 active; full V11 linear report progress with no independent exported proof

Current source0f13a0b78bdc91bf5090e1fbdedd29aa6748d142/codex/ari-ios-free-native-full-v12/run47997436364 IN PROGRESS/dev@both/69guards/one physical job. Entry-screen mount wait/allowlisted-role keypad+note/unique owned full-viewport scroll max6 directional swipes/fixed AI steps8bools. Persist report cases/ranges; strict partial3-PNG export requires UTC proof/initial5/exactsource/CRC/native validation. Invalid failure image isolated, validated earlier assets preserved, partial releaseAcceptedfalse/full safe_export byte-unchanged. Same OSNotNowmax2/unknownPromptSTOP/oneexistingCoffee4.25AImax1/noSave/positiveAIgate/fields75+60/reportsettle35/1200s/UI30min/job45min PUBLIC FREE. Current outcomes/images/AI/finalcleanup PENDING, no appcode/OTA/paid/phone change.

Full V11 source47371/run47994639774 terminalFAIL: build86.008PASS/test340.353exit65/VALIDai_editor/actionnotHittable/all5authPASS. Linear native weekly/currentmonthly/previousNov/currentroundtrip/Home-return completed BEFORE AI editor. No independent public report proof/images exported; not full acceptance. AI permission not reached/Allow0/only ownedSimdeleted. QA source confirms failure-image rejection propagation can suppress earlier guarded Home. Actual private capture directcause not read, exact AI action unknown; do not make a source-based export diagnosis into an observed private-capture cause. Current V12 addresses QA export isolation and bounded control targeting, not app/report-date changes.

Preserve V10 confirmed OS SavePassword blocker scoped to that attempt, V8 actual header/Home proof plus UNKNOWN periodsettle cause, V6 UNKNOWN native/provider progress. Current fictional AU/AUD/UTC6/2/2 fixture ACTIVE/DIAGNOSTIC2secrets STAGED/end full-record preservation+cleanup pending; old account/secrets clean/40449zero/ABSENT. APIprobe200/AUD2/finite Dec2–8/Dec1–8/Nov1–30 is server-only proof. Native e48/da2/EAS5060/archive593b/runtime5797 stagingOTAoff unchanged. Usercloudonly/IABdeferred/noask, last Apple11 ReadyReview UNSUBMITTED/rightsYes/1intro/privacy18/174free/China excluded/manualrelease/SubmitUNCLICKED, localHomeNOTUPLOADED; Android78 PUBLIC exceptChina. APIs356healthy/maintfalse DATE_ONLY/web449/no syncwidget/support@/outboxesOFF/FCMkey-uploadpending/noOTA/d16 preserved. Paid EAS bothSTOP1075.281s/US$1.792 estimate/invoiceunverified/no newpaid; phone ENDED/storeonly. Historical documentba963 checkpoint only; root reconciles fullV12 evidence, preservation/cleanup and later Apple decision.


## 2026-12-08 — FINAL_CURRENT_SNAPSHOT_NOT_RELEASE_ACCEPTANCE; V16 active, V15 both attempts terminal

Current FULL V16 sourced4012ca87500ac7a954f0db787a8a3f8b0f95737/codex/ari-ios-free-native-full-v16/run48012011456/job147291947203 IN PROGRESS prepare/dev@both/85offlineguards independently rootPASS/one STANDARD PUBLIC macos26FREE job. Native COMPILE/features PENDING. launchReturned false+persist immediately before unchanged3launches/true+persist immediately after return/noUIbetween/no retry. Nonisolated record(issue) ALWAYSsuper/lockprotectedSendable firstfailure/fixedtype-domain enums+POSIX0..255only/owned2048B. No UI/rawdescription/userInfo/attachments/crash parsing. OfficialXCTestexpectation domain is not launcher-cause proof; other private domainsOTHER/no cause claim. All app/pin/privacy/AI/signedout/full9positive/budget gates unchanged, no newpaidEAS/OTA/phone/master/AppStoresubmit. This is a final CURRENT ACTIVE SNAPSHOT, not task/release acceptance/cleanup; root reconciles later actual terminal.

V15 same6f9source/run48007505215 BOTHterminal: attempt1build44.571/test199.521exit65, attempt2build40.172/test191.385exit65. Durablelaunch/bodytrue/ownThrowfalse/all failure-credential-prompt-signedout filesmissing/no matched evidence/no recorded features. Launch WINDOW includes ari.launch AND immediate !existsMore query beforeinitial_login; exact operation/causeUNKNOWN, provider observedUNKNOWN/no appcrash or infra claim. OnlyownedSimdeleted. One acceptedfailedretry/no thirdsamecode; originalartifact16144463229 vsselected16144679601created07:20:22/cutoff07:13:13/excludedold preserved.

V14 immutableAIclarification stillcontrols: observednativeAllowUNKNOWN/sourceinference1 only, suggestionUNKNOWN/HTTPuninstrumented/no positiveAI, actualpostlogoutrootUNOBSERVED/sourceexpectation mismatch/no appbug. V12/V14 actualreportcases/3nativePNGs preserved; fourstoreassetslocal: introLASTVERIFIED accepted/Home-weekly-monthly NOTUPLOADED/no fullproduction11 acceptance. V13UNKNOWNcapturecause/entrydismissalalreadyexisted/V10OSconfirmed/V8UNKNOWNsettle/V6UNKNOWN retained. Fixture ACTIVE AU/AUD/UTC6/2/2/DIAGNOSTICstaged/endfinancialpreservation+cleanup PENDING, oldfixture/secrets clean. INDEX current20/60/ACTIVE/STATE, Dec6historicalcheckpoint untouched/non-authoritative. Usercloudonly/IABdeferred/noask/phoneENDED; Android78 PUBLICapprovedscope exceptChina/iOS11lastUNSUBMITTED/rightsYes/1intro/privacy18/174free/manualrelease. Native e48/da2/EAS5060/archive593b/runtime5797 stageOTAoff/APIs356healthy_DATEONLY/web449/support@/outboxesOFF/FCMpending/noOTA/d16 unchanged. Paid EAS bothSTOP1075.281s/US$1.792 estimate/invoiceunverified/no newpaid. Root owns actual results/cleanup/Apple.


## 2026-12-08 - bounded native cloud acceptance and cleanup
V17 run48040291467/sourcea6d6caadeb7deaa6d872bdc1cc193c5ab5208473 passed89offline guards and10 native cases, including actual high-confidence category/type, one native Allow, report periods, cold retention and logout/relogin. Root verified and viewed original PNGs; exact production11 binary and fresh provider OAuth remain outside this scenario. Bounded capture recovery never accepts a rejected image: discard before exact known NotNow action and rerun both privacy guards, max2 captures/image, no second NotNow per login, no unknown prompt action. Success does not prove recovery itself was exercised or explain earlier unknown failures. Full-record6/2/2 preservation and staging account/secret/vault cleanup verified. Four original store assets are ready, iOS remains unsubmitted under user-deferred IAB work; no paid session/app rebuild/OTA/master push. See V17/cloud-native-closeout.json for authoritative completed cleanup; earlier PENDING receipts are preserved history.


## 10 December 2026 - browser release work resumed

User explicitly requested screenshot upload, App Store build11 submission and Android push setup on autopilot. Prior cloud-only/browser-deferred instruction is superseded. IAB browser2 connected; root created Apple tab1, Expo tab2 and Google tab3. Apple session expired and is at dev@pinegrass.in password sign-in; Google requires password verification for dev@pinegrass.in before the Ari-only service-account keys page. No password or key was read. Expo is authenticated; com.pinegrass.ari FCM V1 association is STILL MISSING, only unrelated saved keys exist and were not used. Upload-new-key dialog prepared. No key created/uploaded, screenshot uploaded or store submission made this turn.

All four final native screenshot hashes reverified; production/staging health healthy356/maintenancefalse. Current receipt D:/Codex/Artifacts/Ari/2026-12-10/store-and-push-preflight.json. Next: user completes Apple sign-in and Google verification in prepared IAB tabs and returns control. Then finish screenshots/submission using preserved review credentials and only Ari-scoped FCM key. New private credential creation/upload must be completed by the user at the prepared step. Keep keys/passwords/codes out of chat. No phone controls, paid session, OTA, new role grant or master push. Existing free worldwide scope exceptChina and dev@ Git identity retained.

## 10 December 2026 - push protection restored and real public access
User chose permanent admin@ Org Policy Administrator and approved Ari-only temporary key creation. Exact Ari FCM metadata verified after correcting Submit-only upload; inherited key-creation block restored Enforced. Permanent role remains, outboxesOFF, no customer broadcast. Apple rejected build11 under5.1.1(v); offer useful account-free calculators to everyone in all six languages and153 currency units, with local transient inputs. Keep ledger/sync/groups/reports authenticated. New source must pass native guest checks and be embedded in the next signed candidate before resubmission; no reliance on review-only behavior or an OTA to correct the submitted binary. No new paid simulator.
