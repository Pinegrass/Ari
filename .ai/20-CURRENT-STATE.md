# Current release state

Ari stays free. Owner chose Google/Apple for new accounts while preserving existing
email/password access. No SMTP purchase, DNS or email-confirmation weakening.
Git author/committer dev@pinegrass.in and GitHub actor dev-pinegrass only.

Mobile provider application da6d5b591123fa352add3c87a836484ac65f1b75 (PR16, base
codex/ari-store-metadata): provider-first signup, explicit country setup before money
screens, same-owner provider reauthentication for deletion, native S256 PKCE and
Apple nonce, six-language copy, Android overlay permission removal. 775 tests/82suites
(one existing skip); original CI46500493843 all4 pass. Acceptance configuration on
88c648bf05e657835da9c2bc8e28133fb5e56ae6 adds staging-only APK/simulator artifacts,
OTA and Sentry disabled, guarded public anon scope,8 release-config checks. Its
CI46515578653 all4 pass (776 mobile unit tests). Latest local test cleanup changes
only the Sentry test import; targeted tests/types/lint pass without new warnings.

Backend provider application c7f778f7245bfddde39f8d462a22e26fbde9d22c (PR28, base
codex/ari-coaching-languages): signup hook, country-confirmed contract,428 gate,
explicit setup, recent verified OAuth proof for deletion, neutral demographics;
existing password login/deletion preserved. Stage deployment7f240c6b pinsc7f778f.
Two auth migrations/hook remain STAGING ONLY.71 hosted checks pass; aggregate cleanup
is zero including the later cloud fixture/transactions/coaching/operation receipts.
Production API remainsfdd03c4; production hook/schema unchanged.

Backend candidate7fd2f2bbddf13c296d87b1cdb12e0f9859692c61 includes the structured
Gemini fix and precise/denominated coaching context. All785 backend tests and all5
CI46736885022 jobs pass; the ledger job needed one retry after Docker startup timed
out before assertions. Weekly/monthly/anomaly amounts preserve cents, monthly budget
windows align, goals need an explicit matching currency and recorded net is not
called savings. docs/coaching-money-context-2026-12-02.md records backend scope.
The actual scheduled worker completed December1 03:34:30UTC with ok=false/provider
JSON failures. Original HTTP timeout is avoided; content generation is not accepted.
Issue16 stays OPEN. No customer-wide diagnostic replay or new sending gate.

Isolated Railway service ari-report-provider-smoke (4cb1b51a-a27f-41b6-b403-e9855781d276)
in staging has no DB credentials, domain, schedule or restart. It compares synthetic
requests only. Latest deploymente0e4005e-9d3e-4030-b933-f2fecde8c76d exits closed with
provider_key_unavailable_in_smoke_environment: the source-service reference supplied
no key. Configure its existing Gemini key privately before live provider acceptance.
Do not replace production keys or infer missing credentials merely from redaction.
Production monthly worker remains711ed73/5dfde2d3 and google-genai1.2.0. Prepare a
separate compatible worker hotfix with the SDK pin; do not deploy this entire auth/
schema branch to it. Keep calendar/lock/cache uniqueness/restartNEVER/no-replay rules.

Web b184c74140e35aa30500d089162089ab29900b71 (PR8, basecodex/ari-goal-client):
provider entry, PKCE callback, explicit country setup and isolated reauthentication.
146 tests/16files,7 Chromium browser checks, types/lint/build and CI46501348307 pass.

Both production-environment native candidates FINISHED on provider applicationda6d5b5:
Android1.3.0(70) EAS960ab54b-c0d8-41b7-86ff-5bf1b64c9866, runtime
b51ca30769bd4406f5350701414f3c48d6a11275, SHA256
c769d7c8da348cb7f9d3a32b69ebea251e53d18fa1e56b64923657e34ec2beea.
Bundletool/JAR signature pass; upload certificate unchanged; overlay/SMS permissions
absent; storage maxSDK32; target36/min24. iOS1.3.0(7) Codemagic6b0dd651ae3def2365e74326,
runtime72a6087ea4e47d5e5f5954fa9b6e6c9f283d6e6d, SHA256
a2ffca82eaf1a35d79d8c38f4fa2d77c5f92c793c562eaf60b20e8a33288c79a.
Archive/export and signed app/share entitlements inspected; Apple sign-in, App Group,
production push, associated domain present; get-task-allowfalse. No store/TestFlight upload.

Staging APK4a03fcce-99ab-400b-ba4b-668cb9c18920 FINISHED on88c648b,
runtime99128df428eaacef1be09b5e269982e4100f684d. Production-env attempt02967e77
failed closed at the staging endpoint guard; preview-env bindings passed. Remote
Android session01a22fbe-7d1f-7b79-aaa2-81f3a3ca081f exercised six language choices,
provider entry, existing email login, explicit US/USD setup before Main, Home and
Settings navigation.35minute session ended04:32:33UTC before report-screen/RTL/export/
deletion checks. STOPPED verified, local connection credentials reset, owned fixture
and three synthetic transactions removed; aggregate cleanupzero. Initial CLI23 session
also stopped after boot/idle mismatch; CLI27.11 succeeded. Personal phones untouched.

Owner APPROVED Apple ServicesIDcom.pinegrass.ari.web linked to Ari appcom.pinegrass.ari,
with aritomo.in/www.aritomo.in/prod+stage Supabase domains and two exact /auth/v1/callback
URLs. December2 Save succeeded; reopening confirmed enabled and Ari primary app.
No Ari private Sign-in key exists; browser secret configuration remains pending.
Google dev@pinegrass.in is verified in tab8 but lacks access to project884760562268;
owner-account clarification pending. Railway smoke deployment is unchanged, no staged key patch.
Manual takeover is required for private key creation/entry; never expose secrets.
Real native/browser Google/Apple acceptance still pending. Legacy email reset
DELIVERY remains UNVERIFIED; do not remove email accounts or auto-confirm public users.

Reports/chat/voice support EN/HI/ES/FR/PT-BR/AR; financial countries remain IN/US/GB/AU.
Fluent/privacy/contact/store/market acceptance and private backup plus isolated
recovery remain gates. Legacy weekly/monthly/anomaly context money gaps are fixed
and verified in backend7fd2f2b, not yet deployed. Deterministic recorded report
engine retains separate regression evidence. Cloud native report/RTL/export/
deletion and actual provider flows remain acceptance work.

Public57 OTA application58657425b14a2201f623e413cfc1bf6d94129ecc retains runtime
84cc28590bb0a1fffcf4a346d97bd40e18faac45/channelinternal-release. XML audit advisories
and installed-public-native canary gate remain; no runtime override/public OTA.
Issue19 remainsclosed from48 receipt completions/readiness46462735202. Daily/outbox
sending disabled; six pre-existing production web approval deployments untouched.
No public API/DDL/web/store/OTA promotion in this checkpoint.

Evidence: docs/audits/2026-12-01/provider-native-checkpoint.md, provider-signup doc,
independent PRs16/28/8 and private D:/Codex/Artifacts/Ari/2026-12-01.

## December 2 dependency and build checkpoint

Main security source139f58d2b57c5c86d99d627d7af685ee7631a1d0 additionally patches
minimatch11.0.8, node-forge1.4.4 and terser5.51.3 after newly updated advisories.
Current npm audit is zero. Types/lint and8 release-config tests pass. The full
local suite passed775 tests with1 existing skip and1 UI timeout under parallel
load; the four-test affected file then passed in isolation without code changes.
CI46739193369 all four jobs pass against this patch, including the full unit suite.

OTA security source9c1b5058170fb199b570d3aefe69432078c05780 applies those patches
plus scoped ws8.23.0; all517 post-ws tests pass. Existing XML audit
findings and public-native canary/runtime gates remain. Never force a runtime.

iOS Codemagic6b0f2c967db6af2a27663e95 fetcheda3817b4 and failed its npm audit before
prebuild/signing. Android71 EAS673978a1 and staging APKa9fa2430 were canceled as
superseded candidates. Fresh builds on the new patched graph must be recorded;
old71 runtime2a73d39 is not final acceptance. No uploads/publication.

Backend7fd2f2b all785 tests/all5 CI46736885022 pass; web b184c74 unchanged.
Latest evidence: docs/audits/2026-12-02/release-checkpoint.md.

Latest native builds use source061f3cc3b7064ecf08bdbe9068e1c7475754695d (docs after
code139f58d). Both source heads passed all four mobile CI jobs,776 tests/config8.
Android1.3.0(72) EASf700e05b-fc3b-4946-b15c-5f956c94f057 is IN_PROGRESS, runtime
2a73d39ba4daf89c0644aea76a8a7f208b4b8d3a. Staging APK7319a8c5-4376-4df2-b330-09d3e17119fc
started, runtime509a1457bd81d8efef0f18a328a347d53985c664. Signed build-only iOS
Codemagic6b0f30297db6af2a27664044 fetched061f3cc (log verified), passed source/audit,
prebuild/profile assignment and is archiving. Final artifact inspection pending.

Google dev@pinegrass.in password verification is NOW COMPLETE. Direct access to
Ari project884760562268 is denied (clientauthconfig clients/get/list, project/get,
verification/get and quota/get missing). My First Project flash-park-509913-p1 is
accessible but is not the configured client project. Asked owner which account
owns884760562268. Do not repeat the password request, create replacement clients,
request broad Firebase Admin or expand IAM without explicit scoped authorization.
Apple key draft is now at Register with only Sign in with Apple enabled and primary
Ari47WKL6Q47D.com.pinegrass.ari selected. User must register/download this new private
credential. No key created by agent. Railway private existing key entry also pending.

OTA final lock source9c1b5058170fb199b570d3aefe69432078c05780 removes stale nested
minimatch10 and ws8.21 entries left by npm incremental reification. npm install and
npm ls validate the resolved graph; native pins unchanged. Final types/lint/all517
unit tests pass after resolution. Audit retains only XML and cascading dependents
(latest1high/51moderate; counts vary with npm metadata). CI46741021989: unit/types/lint PASS, audit FAIL from the retained eight high XML
advisories. Security gate remains open, never waived. No public OTA or forced runtime.

Patched iOS Codemagic6b0f30297db6af2a27664044 FINISHED. Downloaded
C:/Users/Augustus Rex/Downloads/Ari (4).ipa, version1.3.0(7), SHA256
2a00bfa8d8469145a92ad08f9581ce5f682940659db83c55fa068f2f8a92302b,
runtime6450c23e5c42758e053e02ad198e2c0fabeaa324. Both app/share versions, six app
languages, embedded profiles/team/expiry and Mach-O signed entitlements inspected:
Apple Sign-inDefault, group.com.pinegrass.ari, production push, applinks:aritomo.in,
get-task-allowfalse. Source061f3cc verified in fetch log. This supersedes the earlier
unsubmitted iOS7 candidate despite the same build number. No TestFlight/store upload
or native provider/report acceptance. Evidence: private2026-12-02/ios-patched-build-inspection.json.
Android72f700e05b remained IN_PROGRESS at the last check; staging APK7319a8c5 started.
