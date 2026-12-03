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

**December3 store candidates:** Android73/source3970b61 inspected (AAB88836621bytes,
SHA25677b8f1e94f6e6082cfcc9946e7b48659a7cd0c7e10a25be42bc1faad25a1536f,
runtimeb57bf2f555828903246a01d8177ab9bbe7476b30) and published to Play INTERNAL
release4 at11:17 IST. One authorized tester is now configured; production remains57. Google Play
signer SHA1 is27:AC:20:7F:58:BC:45:EB:4B:76:C7:D7:2A:15:58:D8:6E:69:CD:E7;
website assetlinks matches Play SHA256. GCP Play-client binding remains unverified.
Codemagic publishing6b11003a05cdf6a951f7e925 uploaded iOS1.3.0(7)/source3970b61.
Apple processed and Approved it for existing Aritester internal group3. Uploaded
IPA35188736bytes, SHA256bbdc9f219d5f0916a9661f53cb869f8122b80cae36f273e1c5d804d7e6a01a45,
runtime6c334e7946ea720e8c97c752e0661aaea6f38ffa. Main/share CMS and signed
entitlements inspected, production bindings/OTA valid. Full macOS/device validation
separate. App Store draft selects7; truthful EnglishUK copy/links and TestFlight
instructions saved. No public review submission. Native iOS QA ongoing in isolated
staging buildc3d42b4a/sourcea89890d (same applicationJS); that source adds only
acceptance-profile targeted modular pods.8release-env checks/introspection pass.
Details: docs/audits/2026-12-03/release-preparation.md.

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
  That staging promotion had no schema/auth/entrypoint delta from prior stagingc7f778f;
  the later production provider-only hotfix is recorded below.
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

Apple keyR49NMQ85NA Ari-only scope verified; browser secret outsideGit expires
2027-05-31T09:27:10Z. Owner saved BOTH Supabase forms; public authorize302 toApple,
clientcom.pinegrass.ari.web and exact callbacks, nativecom.pinegrass.ari retained.
No private browser takeover pending. Owner requires in-app browser for dashboard
and account work; do not use Windows UI fallback.

Owner installed iOS7 and reported both provider logins failing. Productionfdd03c4
lacked countrySetupRequired required by the new native client. Focused hotfix
8338784b2f44891ad9a442a0f299550e1fecbc6e/mergedPR35 fixes provider profile/onboarding,
neutral defaults/deletion while preserving production transaction/goal routes.
735tests; CI47048703236 and master47050285261 both2pass. Railway production
f47614ea-8fb3-42cb-a5ad-028a85d51ad8 SUCCESS/health exactSHA. Two additive migrations
preserved all92 existing country/currency values and confirmed existing profiles;
new profiles default unconfirmed and client roles cannot update the flag.
Provider-only Before User Created hook enabled through in-app browser. Hosted
email signup/spoof403; Google/Apple checks allowed. Existing email auth/confirmation
remain enabled.12hosted auth/onboarding/read/deletion checks pass; disposable
canary Admin404/41 owner counts0, all production fixture prefixes absent. Owner
retried and confirmed login works; exact successful provider unspecified.
Backend current checkout branchcodex/ari-native-release-contracts, candidate839d4be/PR36.
Production remains8338784; original hotfix docs0e2400d retained in the merge.
Broader7fd2f2b remains staging; strict goal/ledger release is separate.

Google dev account verified but lacks project884760562268/ari-app-db12a access.
Existing admin@pinegrass.in account reached Verify that it's you; user verification
is pending. No IAM grant, access-request message or password entry by agent.
Owner access and Play App Signing certificate binding still need verification.
Both-provider fresh/returning/linking and provider deletion, legacy password-reset
delivery, remaining iOS native acceptance,
fluent/legal/store/market review and elapsed pilot remain open.
UI languagesEN/HI/ES/FR/PT-BR/AR; financial countriesIN/US/GB/AU.
Report API currently acceptsEN/HI; other UI locales map toEN API and localize UI
client-side. Six-language fluent backend prose is not proven.

Production API8338784b2f44891ad9a442a0f299550e1fecbc6e and staging
7fd2f2bbddf13c296d87b1cdb12e0f9859692c61. Provider-profile migrations/hook are now
production; broader ledger/goal migrations and candidate remain staging-only.
iOS QA session01a23a8e STOPPED; fixture Admin404/45 owner columns0, private credentials
removed and dotenv reset. Native email/US-USD setup/report navigation/cents/Home
masking smoke check passed; other iOS provider/offline/export/layout checks remain.
Apple review contact and two owner-authorized Android internal testers saved in-app.
Physical OnePlus Play73 upgrade/Google sign-in passed; private review credentials
remain unconfigured.
Daily/outbox sending remains disabled. Production provider API/schema/hook and
internal Android/TestFlight publications are recorded above. No public store
rollout, web/worker or OTA publication. Expo/GitHub billing resolved; CI exercised.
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

Owner explicitly authorized testing the connected OnePlus CPH2467 Android15.
Installed Ari is Play-installed1.3.0(57); no uninstall/data clear/account deletion
or financial mutation. Authorized tester joined successfully on the phone after
switching Chrome to the correct account. Play then explicitly reports the installed
app belongs to a different Google account and asks that account be invited. The
additional invitation was explicitly approved and saved; selected list now2 users.
Tester access confirmed; Play upgraded57 to73 in place. Explicit Sign Out, existing-
account entry and Continue with Google reached Home with the same account/history.
Weekly/current-month/prior-calendar-month reports and bounded habits passed. Back
returns to Accountant or Home according to entry point. Home and weekly/monthly
report privacy/accessibility masking passed; original privacy preference restored.
Controller closed. No personal financial values/emails/screenshots inGit; public57.
App Store privacy URL https://aritomo.in/privacy saved and verified in-app.
Apple validation also requires age ratings, content rights, App Privacy practices,
medium Dynamic Island screenshot and private review username/password. No public
review submission; China mainland security/AIGC requirements remain unresolved.

App Review account exception explicitly authorized after explanation. One isolated
normal-user review identity created, login/US-USD setup/8 fictional transactions/
budget/goal read-back pass. Push preference disabled, no SMTP/email or public signup
change. Username and notes saved to App Store draft; generated password remains
private at D:/Codex/Secrets/Ari/app-review/password.txt for owner paste/Save. Temporary
copy helper stopped, port closed, browser clipboard cleared. No secret inGit/chat.

Review fixture GET contribution-contract and transaction changes both405 on8338784,
new goal lacks currency. Integrated staged7fd2f2b with master as839d4be/PR36 draft;
runtime/requirements match7fd2f2b, production auth files unchanged. Exact store3970b61
PG bridge pinned. Initial CI caught duplicate test-fixture flag from automatic merge;
removed,22 merged Python files compile,785tests and all5CI47141395493 PASS. No production
schema/API/worker change. Coordinate public73 availability before strict goal writes.
Google IAB tab5 requires admin private verification; Apple tab3 needs private review
password paste/Save only. Public review submission remains blocked on other gates.

Latest owner Check: Google admin verification succeeded, but Cloud diagnostic
explicitly identifies admin@pinegrass.in with missing project permissions. Owner
requested switch to dev@pinegrass.in; selected from existing Google account chooser,
now at private Verify that it is you. No Request Access message or IAM change.
Apple reviewer password still blank; username/notes saved. Completed age questionnaire
from intended features, all absent mature/gambling/social/medical descriptors;
calculated4+, overridden18+ to match actual Terms eligibility. Saved and visibly
verified18+, suitabilityURLhttps://aritomo.in/terms. Other submission gates remain.

Live production Google authorize302 requests only email/profile; Android SDK requests
no additional scopes and offlineAccessfalse. Google official guidance exempts basic
identity-only Sign in with Google from External Testing allowlist/seven-day limits.
Testing status alone must not be presented as a basic-sign-in blocker. Project
user type/branding and credential governance remain unverified; actual Play73
Google login already passes. No OAuth/IAM settings changed.
