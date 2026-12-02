# Current release state — 2 December 2026

Ari is free. New accounts use Google/Apple; existing email/password accounts stay.
No SMTP purchase or email-confirmation weakening. Git author/committer must be
`dev@pinegrass.in`; authenticated GitHub actor is `dev-pinegrass`.

## Source and verification

- Mobile worldwide: `42c28717170c33859fbb047d79fddccb0bec4a64`, PR16 (base
  `codex/ari-store-metadata`). Provider-first signup, explicit country setup,
  same-owner recent provider proof for deletion, six locales and no Android overlay.
  Ledger fix `3c7c16018c739fafaf982df7459de616e23e8a74`:777 tests/82 suites pass
  plus one existing skip, types/lint and8 release-config checks pass; all4 CI
  `46821877875` jobs pass. Later translation/legal accessibility changes:15 focused
  tests, types and targeted lint pass; all4 CI `46823130432` jobs pass.
- Backend candidate `7fd2f2bbddf13c296d87b1cdb12e0f9859692c61`, PR28 (base
  `codex/ari-coaching-languages`):785 tests/all5 CI `46736885022` pass (one Docker
  startup retry). Structured Gemini completion guard, sanitized failures and
  precise, denominated recorded-money context are not deployed.
- Web `b184c74140e35aa30500d089162089ab29900b71`, PR8 (base `codex/ari-goal-client`):
  146 unit/7 Chromium tests and CI `46501348307` pass; production flow UNVERIFIED.
- Public57 OTA source `ba19d212fb2ec311ddfb1cd3a99aa28a1b1db729`, draft PR11.
  XML parser0.8.15 removes the remaining advisories: npm audit0, dependency graph,
  types/lint,517 tests/41 suites, Android Hermes export and CI `46815257610` all4 pass.
  Resolved fingerprint `168bd2a4cbc86d7863dbd6be1554bc222e2d678d` differs from installed
  public57 `84cc28590bb0a1fffcf4a346d97bd40e18faac45`/channel `internal-release`.
  No forced runtime or OTA publish. New native builds already embed the reports.

## Native artifacts and exercised behavior

Source `061f3cc3b7064ecf08bdbe9068e1c7475754695d` produced Android1.3.0(72), EAS
`f700e05b-fc3b-4946-b15c-5f956c94f057`, runtime `2a73d39ba4daf89c0644aea76a8a7f208b4b8d3a`,
SHA256 `b57a91564d4aa218789b0cea8ff006deec603c4086a4b18edbeb98b94d194d2c`.
Bundletool and JAR signature validate; min24/target36, no overlay/SMS, legacy storage
max32; Google Android client SHA1 matches upload certificate. Signed iOS1.3.0(7),
Codemagic `6b0f30297db6af2a27664044`, same source, runtime
`6450c23e5c42758e053e02ad198e2c0fabeaa324`, SHA256
`2a00bfa8d8469145a92ad08f9581ce5f682940659db83c55fa068f2f8a92302b`.
Use Downloads/Ari (4).ipa only as historical verified artifact; profiles, app/share
versions, actual signed entitlements and six locales inspected. Neither artifact
contains the later ledger/copy fixes; do not submit them as the final source.

Staging APK `7319a8c5-4376-4df2-b330-09d3e17119fc` (source061, runtime
`509a1457bd81d8efef0f18a328a347d53985c664`) exercised on cloud Android:
legacy login; Home/Settings/Accountant navigation; weekly/monthly totals and habits;
previous full-month selection; budget action/back preserving period; private-mode
masking; Arabic report RTL, localized dates/currency; P&L CSV saved through the
native file picker; legacy-password deletion and signed-out return. Admin confirmed
fixture404 and removed private credentials. Session `01a2352a-204b-765c-8609-42fd1e4805f0`
is STOPPED and local connection reset. Personal phones were not touched.

**Native ledger fix accepted:** APKd1be9161-ab06-4f9d-b001-5a956feebb88 on3c7c160
FINISHED, SHA25622e3d1329f1392e669d1596d294a0befad8ba2a659156373e286e2a4c2ace798,
runtime509a1457. Cloud01a23573-8ded-7918-a15e-b41a6d8e79ba exercised3 local rows,
cold-restart persistence, transaction CSV and account JSON native file saves. File
contents were not independently opened. Admin cleanup confirmed404; read-only DB
checks found0 owned rows across45 owner columns. Session STOPPED; connection reset.
No cloud session or fixture is active. Artifacts remain private under D:/Codex.

Native rows revealed INR formatting for a US/USD account. Sourcefd1373ce2ec1aa9f3d8e19c4d2f929f28aa49a2a
fixes shared currency formatting, remounts financial context by owner and binds widgets
to current owner/session/profile/private mode/language with precise minor units. It
masks unhydrated/expired/stale/unknown snapshots, fences delayed writes, and clears
widgets on logout. All797 tests/83 suites plus1 skip and all4 CI46832406319 jobs pass;
types/lint/config8 pass. Emulator staging profile now compiles onlyx86_64; production
architecture settings unchanged. These changes still need native acceptance.

**Account isolation/deletion source completed, native acceptance pending:** c50d03e
scopes offline API snapshots by owner/session; all4 CI46833617682 jobs pass.
Confirmed deletion now erases captured-owner ledger AES key, manifests/orphan
ciphertexts and provably owned legacy rows, bill data, contribution vault, scoped
API cache, streak/dismissal metadata, matching profile/widget. Foreign and unresolved
legacy rows stay. Durable minimal deleted-owner marker prevents delayed writes from
resurrecting data; ordinary logout retains pending work. Partial cleanup is reported
separately from authoritative server success and does not replay DELETE. Profile
cache matches the SecureStore local token subject; signout/stale startup/background
responses and queued local mutations are fenced. Local token parsing is NOT server
JWT verification. Privacy notice documents the minimal local deletion fence.
Exact-source all4CI46846256821 pass:816 tests/84 suites plus1 existing skip,
75.02% statements/71.73% branches/78.46% lines; types/lint/config8 pass. New x86_64
staging APKd3ea5f79-f65d-40e6-a731-7e84cff2e687 FINISHED from42c2871,
61571370 bytes/SHA256716846bfdfa2b56f05999ddc702d752283cbcf26afb57bb142863bda47a207be.
Onlyx86_64 native libraries confirmed. Started cloud01a23609 then STOPPED for Apple
manual handoff before fixture/testing; connection reset. No fixture created.
Native currency/widget/isolation/deletion acceptance pending. Do not publish yet.

An isolated worker candidate37a08b04540589452bd794f9f3679f2109fea73c is prepared in
C:/Users/Augustus Rex/.codex/worktrees/ari-monthly-worker-fix/ari-backend-p0-review,
branchcodex/ari-monthly-worker-compatible-fix, draftPR29 against pinned
codex/ari-monthly-worker-baseline (711ed73). Structured-output/privacy fix plus monthly
cents/recorded-net/names-only legacy goal safeguards; models/auth/migrations/worker
entrypoint/scheduler match deployed711ed73 exactly. google-genai2.19 requires
supabase2.31 for compatiblehttpx; fresh D:/Codex/Environments/ari-monthly-worker
passes709 tests, pip check,64-dependency audit0. All3 CI46826880555 jobs pass, including
protected-baseline contract. No deployment or batch replay; live provider proof
passed isolated local synthetic provider proof on15412d1 using the existing worker
key privately in memory, no DB/push configuration. Both old/new cases valid JSON/STOP;
fixed363tokens. Prior case also passed: December1 failure not reproduced or causally
proven. No key copied to staging/persisted/printed. Worker docs HEAD3e102a6; runtime
code unchanged. This branch must only run the worker command.

## Live services and remaining gates

Production API `fdd03c4db0871521335c04a24d2c65e76f50f97b`; staging API
`c7f778f7245bfddde39f8d462a22e26fbde9d22c`, deployment `7f240c6b-07a9-4b80-9bbd-18d084f50859`.
Auth migrations/signup hook remain staging-only on Supabase `fzrlbodokgisxcyblmhm`.
Production hook/schema unchanged.71 earlier hosted checks pass. Latest disposable
native identity deleted; no customer replay or notification gate activation.

Apple browser Services ID `com.pinegrass.ari.web` saved/enabled/Ari-primary verified
for the approved domains and two Supabase callbacks. Ari-only private key creation
and secret configuration require manual browser work. Current Apple form is at
Register for Ari Sign in with Apple, only47WKL6Q47D.com.pinegrass.ari scoped. User
returned browser control; prepare manual Register/Download handoff. No key created.
After requestUserTakeover, noCUA until user explicitly returns control. Google dev account is verified but lacks access to
project884760562268 (`ari-app-db12a`); owner access is pending. Actual native/browser
Google+Apple flows are UNVERIFIED. Legacy password-reset delivery is UNVERIFIED.

Monthly scheduled worker completed2026-12-01 03:34:30UTC with provider JSON failure.
Issue16 OPEN; issue19 CLOSED (48 scheduled receipt completions). Worker source711ed73
still uses google-genai1.2.0. Prepare a schema-compatible hotfix only after synthetic
provider proof; do not deploy the entire country/auth branch to that worker. Isolated
staging smoke service `4cb1b51a-a27f-41b6-b403-e9855781d276` (deploymente0e4005e)
exits closed because its original source-service key reference supplied no usable
Gemini key. This unused service remains unchanged; local isolated proof used the
existing production worker key and passed. No DB, push, domain,
schedule or automatic restart on smoke. Daily/outbox sending stays disabled.

UI languages EN/HI/ES/FR/PT-BR/AR; financial countries IN/US/GB/AU. Corrected visible
Spanish/Arabic HTML entities and entry labels; privacy deletion copy now matches
password/provider reauthentication. Legal fallback English has English speech tags.
Full fluent/legal review and global legal notices are still gates. iOS native,
provider, application recovery, accessibility, store/market and pilot evidence
remain open. No store, TestFlight, production schema/API/web or OTA publication.

Evidence: `docs/audits/2026-12-02/native-reports-and-ledger.md`. Private binaries,
screenshots and simulator/fixture credentials stay outside Git under D:/Codex/Artifacts.


## Fresh production logical recovery

December2 read-only consistent public/auth/supabase_migrations backup505645 bytes,
SHA256fc40c89f432e18e01bb4232ad2232d200f9cdb444ac905169cc1d1a3a5a93c5e.
Isolated PostgreSQL17 networknone restore:all60 table counts match (32public/27auth/
1migration), public invalid indexes0/unvalidated FK+check0, verification23.88seconds.
Exact temporary container/volume removed/absence verified. Private ACL-restricted
archive/results under D:/Codex/Artifacts/Ari/restore-2026-12-02. ProductionStorage
objects0 by read-only query. Logical data recovery gate exercised; no running-app
auth/PITR/role-ACL/provider/off-site recovery claim. Report:docs/audits/2026-12-02/
production-logical-recovery.md. No production mutations/deployment.

Additional bill-erasure verification fix: strict cancellation/readback failures now
produce partial-cleanup status while still erasing owner bill rows. Late binding
cannot restore a deleted owner.49 focused bill/deletion/export tests, types/target
lint pass. Sourcee25ebe9 all4 CI46849834907 pass:819 tests/84suites plus1skip,
types/lint/audit/config8 pass. This JS-only change postdates the42c2871 staging APK; final candidate
must include it and pass exact-source CI/native acceptance.


## Apple key checkpoint — December2

Owner registered/downloadedR49NMQ85NA; Apple detail verifies only Ari primary
47WKL6Q47D.com.pinegrass.ari. Source file supplied privately by owner, not copied,
uploaded, printed or committed. Locally generated/verifiable ES256 OAuth secret
forcom.pinegrass.ari.web expiresMay31,2027 at09:27:10UTC. Kept outsideGit with restricted
ACL underD:/Codex/Secrets/Ari/apple-oauth. Production/staging Supabase Apple dialogs
prepared with webServicesIDfirst andnativeAppIDsecond. User must paste SecretKeyand
Save both under browser credential-entry rules; settings are NOT saved yet. Marked
handofftabs10/11. Actual provider login remains unverified; keycreation alone is
not completion. Rotation before expiry is an operational requirement.
