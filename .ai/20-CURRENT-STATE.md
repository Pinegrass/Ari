# Current release state — 3 December 2026 IST

Ari remains free. New accounts use Google/Apple; existing email accounts remain supported.
Use dev@pinegrass.in for Git author and committer, and dev-pinegrass for GitHub.
D:/Codex is the primary local root. Reuse these existing managed worktrees.

## Mobile and native evidence

Application baseline: 58a2053d4203aad1319b8567bfceda3e6e27161d. MobilePR16 MERGED
as3970b61b6b06ba269f6fe00195a2e20c0105ba8e into codex/ari-store-metadata; tree matches
accepted d78bd08 exactly. Current mobile managed checkout branchcodex/ari-launch-dec03.
All four CI46876748853 jobs pass: 825 tests/84 suites plus one existing skip,
types, lint, dependency audit and release configuration checks. Eleven focused
DataContext tests pass locally. Prior source8cd2992 passed823 tests/all4CI46870814643.

Android canary01a23663-0e48-79bb-86ea-8c4896e2bfaa is STOPPED, verified.
Both nonce-owned staging accounts were deleted through the app with password
confirmation, then independently Admin404/zero rows across45 owner columns EACH.
Private fixture files, including the duplicate A credential file, were removed.
Connection dotenv reset. No test account or emulator session remains active.

Sourcefa0622d APK238bd34f-7903-4584-af13-cc4c7c2d3a11 exercised:
USD cents/four local rows, weekly/monthly habits and period/back navigation;
overall budget200, owned goal300, widget/privacy masking and signout;
switch to GBP9.87 account without A data; offline cold restart with only B data;
offline budget/goal errors without A data; B deletion and return to A retaining its
USD transactions/overall budget. Source8cd2992 APK65878a53-fa1b-4280-85c2-88aabc9b42e0
installed as update, then A deletion and masked widget accessibility text verified.
This proves user-visible behavior and server erasure, not forensic local-file inspection.

Canary found missing widget budget because Home never hydrated context budgets;
planner overall edits bypassed context. Source58a2053 fixes both. It also includes
earlier current-owner/current-month overall budget selection, no category double
count, accessible masked widget text, strict widget/bill erasure failures and
six-language neutral report entry/day labels. Exact-source staging APK
6b549a29-5eef-4b10-ae09-efbe19959964 FINISHED and native budget/count acceptance PASSED.
Home login populated widget21.45/200 without entering Budget Planner. Changing
overall limit to300 immediately changed launcher accessibility to21.45/300;
clearing removed the denominator and progress fill. Weekly label reads
Entries:1 · Days with activity:1. Home Monthly shortcut selects the correct month;
back returns Home. Private mode masks report/widget accessibility amounts.
Final password-confirmed deletion returned signed-out welcome; Admin404 and45
scoped counts zero. Session01a236a7-f77b-7108-8469-74f8da7e6793 STOPPED verified,
credential file removed and connection reset. No canary account/session remains.
APK61570430 bytes, SHA25647864b5dd7847eac42a1d3bce23438551bbc9ec0638a3149c4c9909822e60e06,
runtimec78b062edb09ed750adb42851ac3e5690e8ba2f5. Manifest version1.3.0(72), OTA off,
no overlay permission; ZIP integrity and x86_64-only native libraries verified.
Staging acceptance profile uses x86_64 only, guarded staging bindings, OTA/Sentry off.
Do not submit acceptance APKs or historical pre-fix Android72/iOS7 archives.

## Other prepared sources

**December3 production builds:** Android1.3.0(73), EASac78dff3-214c-45ef-b47d-ae85afedf5e5,
FINISHED from merged3970b61 with production configuration and inspected. AAB88836621bytes,
SHA25677b8f1e94f6e6082cfcc9946e7b48659a7cd0c7e10a25be42bc1faad25a1536f,
runtimeb57bf2f555828903246a01d8177ab9bbe7476b30. bundletool/JAR signature pass,
upload certificate matches72; fourABIs, min24/target36, no overlay/SMS. Production
API/Supabase/anon-scope verified, staging/service-role absent; OTA production enabled.
Google Web client matches public production OAuth redirect. Actual provider/Play
signing acceptance and store submission remain open. Codemagic signed
build-only6b1067ad7db6af2a2766c32c started from codex/ari-store-metadata using
ari-ios-build-only/macOSM2, SSH/priority overrides off. No upload requested.
Latest iOS artifact/hash/signature/native/provider acceptance still pending.
Detailed record: docs/audits/2026-12-03/release-preparation.md.

Mobile checkout: C:/Users/Augustus Rex/.codex/worktrees/ari-global-android/Ari.
Backend checkout: D:/Codex/Worktrees/ari-backend-p0-review; web checkout:
D:/Codex/Worktrees/ari-web-auth-review. Public57 checkout:
C:/Users/Augustus Rex/.codex/worktrees/ari-reports-ota-v57/Ari. Isolated worker:
C:/Users/Augustus Rex/.codex/worktrees/ari-monthly-worker-fix/ari-backend-p0-review.
These repositories have independent Git histories; preserve unrelated canonical work.

- Backend7fd2f2bbddf13c296d87b1cdb12e0f9859692c61 / PR28:
  785 tests/all5CI46736885022 pass. Staging-only source-pin deployment
  8ed3715d-7de2-45e4-a096-2d84ec19f7ee SUCCESS; health200 exactSHA,71 hosted checks
  pass, both fixture identities0 rows/45 owner columns each. Backend docsccbc1ee;
  production unchanged. No schema/auth/entrypoint delta from prior stagingc7f778f.
- Webb184c74140e35aa30500d089162089ab29900b71 / PR8:
  146 unit/7 Chromium/CI46501348307 pass, production flow unverified.
- Isolated worker runtime37a08b04540589452bd794f9f3679f2109fea73c / draftPR29,
  docs3e102a6, pinned production711ed73 baseline.709 tests/pip check/audit0/
  all3CI46826880555 pass. Synthetic live Gemini proof passed using existing key
  privately in memory, no DB/push. Both comparison cases passed; December1 cause
  not proven. No deployment or customer replay. NEVER deploy this baseline as API.
  Issue16 OPEN pending real scheduled acceptance; issue19 CLOSED48 receipt completions.
- Public57 OTA codeba19d212fb2ec311ddfb1cd3a99aa28a1b1db729 / draftPR11:
  517 tests/audit0/types/lint/Hermes export/all4CI46815257610 pass.
  Fingerprint168bd2a4cbc86d7863dbd6be1554bc222e2d678d differs from installed
  84cc28590bb0a1fffcf4a346d97bd40e18faac45/internal-release.
  New native required; never force old runtime. Reports are embedded in new native;
  later JavaScript report updates require the exact matching runtime/channel.

## Account access and release gates

Apple keyR49NMQ85NA is registered/downloaded; Ari-only primary scope verified.
ES256 browser secret is privately stored outsideGit at
D:/Codex/Secrets/Ari/apple-oauth/apple-client-secret.txt, expires2027-05-31T09:27:10Z.
Rotate before expiry. Supabase prod/stage forms prepared with
com.pinegrass.ari.web first, com.pinegrass.ari second. Secret paste/Save by user
is STILL PENDING. Public authorize checks for BOTH projects return400:
Unsupported provider: missing OAuth secret. No credential content printed.
User returned control onDecember3; both forms reopened and Client IDs prepared
again, no Save by agent. A new credential takeover is pending: NO CUA calls until
user explicitly returns. User needs help with the private step; supplied local
secret-file Ctrl+A/Ctrl+C guidance, then paste/Save both. Async clarification pending.

Google dev account verified but lacks project884760562268/ari-app-db12a access.
Existing admin@pinegrass.in account reached Verify that it's you; user verification
is pending. No IAM grant, access-request message or password entry by agent.
Owner access and Play App Signing certificate binding still need verification.
Actual fresh/returning native/browser Google and Apple flows, provider deletion,
legacy password-reset delivery, final iOS source/signing/native acceptance,
fluent/legal/store/market review and elapsed pilot remain open.
UI languagesEN/HI/ES/FR/PT-BR/AR; financial countriesIN/US/GB/AU.
Report API currently acceptsEN/HI; other UI locales map toEN API and localize UI
client-side. Six-language fluent backend prose is not proven.

Production APIfdd03c4db0871521335c04a24d2c65e76f50f97b and staging
7fd2f2bbddf13c296d87b1cdb12e0f9859692c61. Signup hook/migrations remain
staging-only onfzrlbodokgisxcyblmhm; production schema/hook unchanged.
Daily/outbox sending remains disabled. No production API/web/worker/schema,
store/TestFlight or OTA publication. Expo/GitHub billing resolved; CI exercised.
Keep strict goal/ledger rollout coordinated with available compatible clients:
legacy unversioned goal contributions receive428. MobilePR16 merged; backend issue16
is a separate still-open item, not evidence against the mobile merge.

Fresh read-only logical production recovery:60 scoped table counts match on
isolatedPG17, public invalid indexes/unvalidated constraints0,23.88seconds.
Temporary container/volume removed. Storage objects0. This is not running-app
auth/PITR/role-ACL/off-site/provider recovery proof.
See docs/audits/2026-12-02/production-logical-recovery.md.

Native evidence: docs/audits/2026-12-02/account-isolation-and-widget.md.
Current builds/rollout: docs/audits/2026-12-03/release-preparation.md.
Private artifacts remain outsideGit under D:/Codex/Artifacts/Ari/2026-12-02.
