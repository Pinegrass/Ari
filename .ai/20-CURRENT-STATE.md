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

Backend candidate80777620ca4a5a7b6b6e4629961a0499b9869790 adds a December monthly
provider fix: disable Gemini2.5Flash thinking for bounded structured JSON, reject
incomplete finish reasons, sanitize provider exceptions.773 full tests pass against
an isolated current-requirements environment, plus3 later smoke-guard tests; latest
CI46576946219 all5 pass. docs/monthly-provider-failure-2026-12-01.md records scope.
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
URLs. Save attempted, persistence UNVERIFIED: Apple session expired and reload now
requires sign-in. Approval remains valid for that exact scope; do not ask again.
No Ari Sign-in private key created; browser secrets absent in Supabase. Google
console also needs dev@pinegrass.in password reverification. Request documented
manual browser takeover before asking for credential entry. No takeover pending yet.
Real native/browser Google/Apple acceptance still pending. Legacy email reset
DELIVERY remains UNVERIFIED; do not remove email accounts or auto-confirm public users.

Reports/chat/voice support EN/HI/ES/FR/PT-BR/AR; financial countries remain IN/US/GB/AU.
Fluent/privacy/contact/store/market acceptance and private backup plus isolated
recovery remain gates. Legacy weekly/monthly AI context still truncates cents with
int(), omits goal denominations and calls recorded net a savings rate: fix/verify
before presenting those generated reports as production-ready. Deterministic recorded
report engine has separate regression evidence. Cloud native report/RTL/export/
deletion and actual provider flows remain acceptance work.

Public57 OTA application58657425b14a2201f623e413cfc1bf6d94129ecc retains runtime
84cc28590bb0a1fffcf4a346d97bd40e18faac45/channelinternal-release. XML audit advisories
and installed-public-native canary gate remain; no runtime override/public OTA.
Issue19 remainsclosed from48 receipt completions/readiness46462735202. Daily/outbox
sending disabled; six pre-existing production web approval deployments untouched.
No public API/DDL/web/store/OTA promotion in this checkpoint.

Evidence: docs/audits/2026-12-01/provider-native-checkpoint.md, provider-signup doc,
independent PRs16/28/8 and private D:/Codex/Artifacts/Ari/2026-12-01.

## Final build-tool security checkpoint

Latest build-tool candidate d6d5f9029f70c4d0a9932252f5a240c26e07291e pins cross-spawn 7.1.0 and glob 14.0.6.
Zero npm vulnerabilities; all four CI46582098888 jobs pass, including 776 tests.
Lint uses the same Expo config/existing src scope directly to avoid nested Windows npx launch failure.
OTA ac29c45a28b76610ccce6bd7de3ceac5d1b12ff4 passes 517 tests/types/lint and has zero critical findings; existing XML findings remain.
Package graphs changed AFTER the recorded native artifacts: fresh final build/fingerprint verification is REQUIRED before publication.
Never force runtime.
Backend docs head4badc84 extends tested8077762; web b184c74 unchanged.
