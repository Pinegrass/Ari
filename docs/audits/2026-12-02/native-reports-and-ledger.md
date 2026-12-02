# Native reports, storage and OTA verification — 2 December 2026

The acceptance APK is a staging-only build with guarded Supabase/API bindings,
Sentry/OTA disabled and the free feature gate. No production user data was used.
Source061f3cc and APIc7f778f were exercised with one nonce-owned US/USD fixture.

## Report and navigation acceptance

Three server records:2000.25 income on November1,12.34 food expense November30,
7.66 transport expense November29. Weekly November26–December2 shows20.00 expense,
no recorded income, two entries/two days, and requests missing income without
calling the negative recorded net savings. December month-to-date is empty.
Previous full November shows2000.25 income,20.00 spending,1980.25 recorded net,
three entries/three days, food61.7% and an actionable budget suggestion. Returning
from the budget planner preserves November. Missing baseline months remain unknown.
Private mode masks totals and habit amounts; Arabic RTL layout, localized dates,
currency and translated habit text were observed and screenshotted. Some other
Arabic screens contained mixed English/entity artifacts; sourcec96b159 corrects
visible label defects, with fluent review still required.

P&L export produced Android's folder picker and confirmed the dated CSV was saved
in the emulator's Documents folder. Exported file contents were not independently
opened. Native password-confirmed deletion returned Account Deleted then signed-out
welcome; Supabase admin GET404 confirmed fixture absence. Private fixture credentials
were removed. Cloud session01a2352a-204b-765c-8609-42fd1e4805f0 STOPPED verified;
.env.eas-simulator reset. Actual provider login/deletion was not exercised.

## Ledger failure and fix

Server /transactions and /transactions/changes both returned200 with three records,
nextCursor3, hasMorefalse and valid owner records. Local Home/transaction export
remained empty after a cold relaunch. Installed expo-crypto Android AesCryptoModule
registers SealedData.fromCombined with ByteArray; expo-modules-core converter requires
UINT8_TYPED_ARRAY. The JavaScript public BinaryInput type also accepts a string,
which the wrapper passes unchanged. Ari supplied its stored Base64 string.

Source3c7c160 decodes Base64 to Uint8Array before the bridge. Storage format, key
names, AES-GCM owner AAD and authenticated precommit readback are unchanged. The
Node mock now rejects non-byte combined inputs and uses native IV/ciphertext/tag
ordering. Before the fix8/9 storage cases reproduced the bridge failure; afterwards
all777 unit tests/82 suites pass (one existing skip), types/lint,8 release checks
and all4 CI46821877875 jobs pass. Added non-ASCII snapshot regression. Fresh staging
EAS buildd1be9161-ab06-4f9d-b001-5a956feebb88 on3c7c160 awaits native sync/export
verification. Later copy/accessibility commitc96b159 is not in that artifact.

## Security and runtime gate

Public57 devDependency and override @xmldom/xmldom0.8.15 remove the eight high XML
findings. Sourceba19d21 has npm audit0,517 tests/41 suites, types/lint/dependency
checks, Android Hermes export and all4 CI46815257610 jobs passing. Fingerprint is
168bd2a4cbc86d7863dbd6be1554bc222e2d678d, versus installed public57
84cc28590bb0a1fffcf4a346d97bd40e18faac45. Changed XML config-plugin source and the
previous lint-script edit contribute to the new fingerprint. Do not force the old
runtime or publish this source to public57. Reports are already embedded in the
new native line; subsequent compatible JavaScript reports can use matching OTA.

Android72f700e05b (source061f3cc) validates with bundletool/jarsigner, correct
package/version/min24/target36, no overlay/SMS and matching Google upload binding.
AAB SHA256b57a91564d4aa218789b0cea8ff006deec603c4086a4b18edbeb98b94d194d2c,
runtime2a73d39ba4daf89c0644aea76a8a7f208b4b8d3a. Signed iOS7 artifact inspected
separately: runtime6450c23e5c42758e053e02ad198e2c0fabeaa324,
SHA2562a00bfa8d8469145a92ad08f9581ce5f682940659db83c55fa068f2f8a92302b.
These pre-fix artifacts are not final release candidates. No store/TestFlight/OTA
submission or production deployment was performed.

## Later canary and account-isolation audit

Fixed-ledger staging APKd1be9161/source3c7c160 FINISHED, SHA256
22e3d1329f1392e669d1596d294a0befad8ba2a659156373e286e2a4c2ace798, runtime509a1457.
Three entries appeared locally and survived a cold restart; transaction CSV and account
JSON native file saves completed. Sourcefd1373c corrects observed INR rows for aUSD
fixture, privacy/widget ownership and precision:797 tests/all4 CI46832406319 pass.
Sourcec50d03e isolates previously global offline API caches;7 focused tests pass.
Native verification of those later changes remains pending. Confirmed local account
deletion currently only cleans bills and is an open P0 for ledger/goal/cache erasure.
Cloud01a23573 STOPPED; Admin404/45 scoped DB columns count0; credentials removed.
Worker37a08b0/PR29 passes709 tests/audit0/all3 CI46826880555 on pinned711ed73 baseline;
no auth/model/migration/scheduler delta, deployment or customer batch replay.


## Confirmed deletion and session isolation source checkpoint

Deletion previously erased local bills only. The prepared fix erases captured-owner
ledger AES key, both manifests, orphan ciphertext, provably owned legacy rows, goal
contribution vault, derived API/streak/dismissal data and matching profile/widget.
Foreign/unresolved rows stay. Tombstone prevents delayed resurrection; ordinary
logout retains pending work. A partial local failure is distinct from confirmed
server success; no server DELETE retry. Profile restore requires SecureStore subject
match; late signout/startup and queued cross-owner writes are rejected. Token parsing
is local cache ownership only. New native acceptance is still required.
c50d03e all4CI46833617682 pass. Local full813 before final focused additions,
focused47+40, types/lint/config8 pass. No active cloud session or fixture.


## Latest candidate and manual checkpoint

Deletion/isolation source42c2871 all4 CI46846256821 pass:816 tests/84suites plus1
existing skip. Staging x86_64 APKd3ea5f79-f65d-40e6-a731-7e84cff2e687 FINISHED,
61571370 bytes, SHA256716846bfdfa2b56f05999ddc702d752283cbcf26afb57bb142863bda47a207be.
Cloud01a23609 started thenSTOPPED for Apple manual handoff before fixture/testing;
connection reset, no fixture created. Native currency/widget/isolation/deletion
acceptance remains pending. Subsequent sourcee25ebe9 verifies bill OS cancellation
and storage erasure, preserves foreign data and blocks deleted-owner rebindings;
49 focused bill/deletion/export tests/types/target lint pass, new exact-sourceCI
pending. This last JS fix is not embedded in the42c2871 APK. No final publication.

Fresh production logical60-table restore passed; seeproduction-logical-recovery.md.
Local worker synthetic proof using existing key privately passed (both cases valid
JSON/STOP; fixed363tokens), no DB/push configuration. Prior comparison also passed,
so December1 cause not proven. No worker deployment or customer batch replay.
Apple Register form prepared Ari-only; user must register/download private key,
then securely configure Supabase. No key created or secret printed.
