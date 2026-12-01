# December 2 release checkpoint

Backend candidate 7fd2f2bbddf13c296d87b1cdb12e0f9859692c61 preserves cents in weekly,
monthly and anomaly contexts; monthly budget status uses month-to-date expenses.
Recorded net is explicitly distinguished from actual savings; missing recorded
income gives a null rate. Goal amounts require an explicit matching currency.
37 focused tests and all 785 backend tests pass. CI46736885022 all five jobs pass;
the ledger job needed one retry after Docker startup exceeded its 45-second limit
before assertions. PR28 description records that retry. No customer replay or
backend deployment. Staging API remains c7f778f / 7f240c6b, production fdd03c4.
Web b184c74140e35aa30500d089162089ab29900b71 is unchanged.

Apple Services ID com.pinegrass.ari.web was saved successfully for primary Ari
47WKL6Q47D.com.pinegrass.ari and the four approved domains/two Supabase callbacks.
Reopening the identifier confirmed Sign In with Apple enabled and Ari selected.
No Ari private sign-in key exists; the new-key page is prepared for manual setup.
Google Cloud dev@pinegrass.in still requests password verification; the other
console tab is admin@pinegrass.in and lacks project access. Do not request broad
IAM access or use unrelated app keys. User's Done restored Apple login only as
far as verified. Browser takeover is required for new credential creation/entry.

Railway smoke service 4cb1b51a-a27f-41b6-b403-e9855781d276 still has deployment
e0e4005e-9d3e-4030-b933-f2fecde8c76d CRASHED, with no staged changes. The variable
editor held the original ari-release-api reference; no usable key was submitted.
Existing key entry is needed privately on that isolated staging service. It has
no database/push path, domain or schedule and restartNEVER. Do not rerun customer
monthly jobs. Issue16 stays open. Production worker711ed73 requires a separate
schema-compatible provider/SDK hotfix after real synthetic provider acceptance.

The first refreshed native attempt fetched mobilea3817b4. Codemagic6b0f2c967db6af2a27663e95
failed npm audit before prebuild/signing after advisory updates flagged minimatch,
forge and terser. Android71 EAS673978a1 and staging APKa9fa2430 were canceled as
superseded. Their graph/runtime must not be used as final release evidence.

Main source139f58d2b57c5c86d99d627d7af685ee7631a1d0 patches minimatch11.0.8,
node-forge1.4.4 and terser5.51.3; npm audit0, types/lint/config8 pass. Full local
suite had775 passes/1skip/1timing failure under concurrent load; affected4 tests
passed alone unchanged. CI46739193369 all four jobs pass. OTA8890d496 patches those plus
scoped ws8.23.0, preserving native dependency pins and the XML/runtime/canary gate.
All517 post-ws tests pass; audit findings remain confined to XML and its dependents. New native builds must record final source
and artifact hash/runtime/entitlements. Old Android70/iOS7 remain historical proof.

Primary advisory references: [minimatch](https://github.com/advisories/GHSA-c859-jr93-m5j4),
[forge](https://github.com/advisories/GHSA-w73w-hhm4-q25p),
[terser](https://github.com/advisories/GHSA-6jpm-p5cq-9q44),
[ws](https://github.com/advisories/GHSA-37g9-w4hg-h9qr).

No public OTA, API/schema/hook/web or store promotion. Cloud reports/RTL/export/
deletion and actual provider acceptance, backup/recovery, fluent/privacy/store/
market gates remain. Four financial countries, six mobile languages. Existing
email login remains; password-reset delivery is unverified. No SMTP purchase.
All Git author/committer emails dev@pinegrass.in; GitHub actor dev-pinegrass.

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
