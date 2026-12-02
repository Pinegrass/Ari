# Release checkpoint — 30 November 2026

Ari remains free. New Git authors/committers dev@pinegrass.in; gh dev-pinegrass.
No production DDL/deployment, public OTA, TestFlight upload or store submission.
Previous ledger chronology is archived in .ai/archive/2026-11-30-before-ios-goals-checkpoint.md.

## Signed iOS artifact

Codemagic build6b0d7f81ae3def2365e718e9 on67ec2ca failed profile assignment because
its default recursive glob included node_modules/@react-native-community/datetimepicker/
ios/RNDateTimePicker.xcodeproj. c61d12b632db038f9f1a15241a5fb5fe48def787 scopes
xcode-project use-profiles to ios/*.xcodeproj, with strict app/extension signing.
The existing distribution certificate and credentials were retained.

Retry6b0d9d6eae3def2365e72861 SUCCESS; completed GitHub check141990178108 at
2026-11-30T16:12:10Z. Source c61d12b; workflow ari-ios-build-only deliberately
exports artifacts without TestFlight/App Store upload. IPA35165570bytes, SHA256
006688c5a1f3e2722186e1cb3162e4d8fc5f588323eb9ad98c53f874e086c048.
Artifact: C:/Users/Augustus Rex/Downloads/Ari (1).ipa; safe inspection evidence
D:/Codex/Artifacts/Ari/2026-11-30/ios-build7-inspection.json.

Both com.pinegrass.ari and com.pinegrass.ari.share-extension are1.3.0(7), minimum
iOS16.4, get-task-allow false, group.com.pinegrass.ari. Main app has production
push, Apple sign-in and applinks:aritomo.in. Actual embedded profiles are PineAriv2
and AriShareExtV2, expiration July10,2027. Windows inspection parses metadata and
embedded signed entitlements; it does not replace macOS codesign/install acceptance.

Expo.plist file:fingerprint is Expo's supported sentinel. Installed UpdatesConfig.swift
resolves EXUpdates.bundle/fingerprint, present in this IPA with runtime
08fc4be8f77eddc0d66a07dba27981ba926d94a5; production channel, updates enabled.
Do not confuse this with Android runtime or public57 compatibility.

## Coordinated goal/ledger candidates

Mobile application a9612b0c45598a69e84a528c17a59d877954cc3e, PR13 on ledgerPR12.
CI46461935915 all4 jobs pass;757tests/79suites, one existing skipped test/suite.
Seven release-config checks are separate. Backend application
ea085cd2a0ad234076e087ab190e1d733135e976, PR26 on ledgerPR25,743tests and all5
CI46456365002 jobs pass. Actual PostgreSQL goal increments/retries/deletion proof
uses real UUID ORM mappings, labelled owned containers, and unchanged raw SQL
without psycopg2 bind interpolation. Backend documentation head d2a3ac73298bd27d93c9f90a7f8d051c526675a1.
Web application66571405bed72e4c95848e577cde715421c196f0 PR7 on authPR6;
143unit tests/7actual Chromium checks, types/lint/build/audit0 pass in
CI46461922598.

Both clients verify authenticated goal-contribution-v1 before any contribution.
Encrypted pending requests persist before dispatch; unknown/unreadable vault data
fails closed. Explicit recovery carries the original operation even when another
tab/action already acknowledged and cleared the journal. Mobile uses SecureStore;
web uses non-extractable AES-GCM keys/ciphertext in IndexedDB and exclusive Web Locks.
This does not protect against same-origin malicious JS/full profile compromise.
Account/session changes preserve the original owner's work and reject stale UI.
Successful replay reloads latest balances; historical currency requires explicit
confirmation, never silent relabelling/conversion. Mobile copy covers six languages;
web EN/HI. Fluent and Safari compatibility review remain open.

## Isolated hosted staging

Supabase fzrlbodokgisxcyblmhm; Railway staging environment491faae0-506a-45e1-bf29-84e3652c2634.
Deploymentc0993a5c-d530-42f7-9f3f-9f248ab5c6a0 SUCCESS pins ea085cd.
Two goal migrations applied only here after the prior five ledger migrations:
- 20261002063600_goal_contribution_receipts.sql SHA2560bf3b89411c835dd6baaf10a35bcb6013064de2325f85fccb733ba6c3105ccae
- 20261130155209_protect_goal_mutation_receipts.sql SHA2562f4f33e96cbcb1e2a227c7b1229591853589ba471db24604e69645b4c27cdedd

Combined54hosted checks pass using real provider confirmation without mail and owned
synthetic records. Includes auth/profile guards, all prior ledger replay/change-feed
checks, simultaneous goal increments/duplicate retries, immutable old receipts,
deleted-goal non-resurrection, denied direct mutation, explicit historical currency
confirmation and different-currency rejection. Final aggregate cleanup: zero auth
users/profiles/expenses/goals/goal receipts/transaction receipts/changes/identities.
Safe manifest hosted-goals-acceptance.json and private verification script are under
D:/Codex/Artifacts/Ari/2026-11-30; credentials pass only through stdin/memory.

Initial legacy-fixture reset via service-role REST correctly failed403/42501 because
that role has no goal UPDATE grant. The fixture now modifies only its nonce-verified
owned goal through the exact branch DB connection. No privileges were expanded.
Earlier fixture attempts cleaned their records. Advisories:16 INFO server-only
RLS/no-client-policy tables and existing WARN is_group_member SECURITY DEFINER;
never expose receipts simply to remove INFO. Initial branch replay MIGRATIONS_FAILED
remains documented; forward repair does not prove clean migration replay.

## Public release gates

Both Supabase projects still fail all six custom SMTP configuration fields while
confirmation/email provider/callback allowlist pass. Owner requested guidance:
verify auth.pinegrass.in with Resend; sender no-reply@auth.pinegrass.in, name Ari,
host smtp.resend.com:465, user resend, sending key entered only in Supabase dashboard.
Preserve Google Workspace root MX. Recheck configuration, then one authorized real
dev@pinegrass.in signup/delivery/confirmation. No new mail attempted in this phase.

Android1.3.0(68) EASab3b6f9f-b9fd-41b4-8c8d-75be6c781e75 sourcec332d84,
runtime361b0b2c231df2a48cb3a2be83a989ecd333e553 predates ledger and goals.
Signed iOS7 sourcec61d12b predates goals. Neither is latest-source native acceptance.
Complete auth/encrypted-storage/reports/Arabic RTL tests on exact final artifacts,
then coordinate backend/client legacy rollout and stores. Old unversioned goal
contributions receive428; do not deploy strict server ahead of compatible consumers.

Public Play remains57/internal-release/runtime84cc28590bb0a1fffcf4a346d97bd40e18faac45.
Reports/auth OTA58657425b14a2201f623e413cfc1bf6d94129ecc PR11 remains unpublished,
517tests/exact public fingerprint, retained XML advisory and native-canary blocker.
Never force a runtime or claim old67 demo flows accept latest auth/ledger/goals.
Backend production stillfdd03c4db0871521335c04a24d2c65e76f50f97b; remote master
security-dependency commit e714f2b is not live. No checkout/entitlement expansion;
paid mode remains off. UI languages do not expand financial countries IN/US/GB/AU.
Translation/store/privacy/market review and December1 09IST scheduled acceptance
remain. Daily/outbox sending stays off. Physical personal-phone tests stay paused.

Storage was freed externally (last C:38GB/D:71GB); no cleanup or deletion here.


## Receipt readiness issue19 accepted

Read-only readiness46462735202 passes all four checks on approved livefdd03c4;
receipt age10.0minutes, maintenance253.6minutes, thresholds unchanged. Railway
receipt servicea75057af on711ed73 has48 HTTP200 scheduled completions over nearly
24hours (November29 16:49 UTC through November30 16:21 UTC), max gap34.417minutes.
Issue19 was closed on this actual evidence. Empty batches prove scheduling and
completion, not device receipt delivery. Issue16 remains open for December1 at
09IST monthly cron acceptance. No all-user send/review was replayed. Full evidence:
backend docs/receipt-readiness-2026-11-30.md and private safe observation JSON.


## Latest SMTP/coaching/native checkpoint

Mobile31f98f9 PR14 passes769tests/80suites and all4 CI46469743902 jobs. Backend6bbf6df
PR27 passes760tests and all5 CI46467692502 jobs; docs5e13172. Staging deployment
53f51e8a-5f27-429f-8c35-e5e27fd7c686 pins6bbf6df;60 hosted checks pass without email
or AI calls; owned fixtures all zero. Fixed chat/voice language forwarding and
historical-goal denomination in AI context; quotas/cost guards stay intact.

Android69 build6533fa3a FINISHED and iOS7 build6b0da88fae3def2365e72de5 SUCCESS,
both on a4269a1 (ledger/goals, before chat/voice JS). Android runtime361b0b2c231df2a48cb3a2be83a989ecd333e553,
AAB88815766bytes SHA256b30ee221b686189220a62500d611139789a9a6fb547a8a564b7fe11ed231a64d.
Google bundletool1.18.3 (release SHA verified) validate exits0; JAR signature verifies,
with self-signed/manifest-order warnings. Upload certificateSHA256BB96A3A1AB99AE9857BE3EE087D234C19A470652D426DE4B94FAC95A86D927F0.
Manifest packagecom.pinegrass.ari/version1.3.0(69), minSDK24/target36. Review unnecessary
release permissions (SYSTEM_ALERT_WINDOW/external-storage), then Play acceptance.

iOS IPA35169518bytes SHA256e1a1956fc82ede07110483b8b52ff7b61929aa74f4b0ca9dd4d7e9a9fe2d7448;
both app/extension1.3.0(7), minimum16.4, production channel, runtime08fc4be8f77eddc0d66a07dba27981ba926d94a5.
Local artifacts and metadata under D:/Codex/Artifacts/Ari/2026-11-30; IPA Downloads/Ari (2).ipa.
No exact-source native install acceptance, TestFlight upload, store submission or public OTA.

Resend logindev@ via existing Google session succeeds, but existing team domain limit
requires displayed20USD/month Pro forauth.pinegrass.in. Owner asked why SMTP; no
subscription approval. Check existing services before new spend. Owner supplied the
Hostinger DNS-owner identity in chat; correct login page is prepared and awaits
password/2FA entered directly by owner. No credentials copied to Git, SMTP changed,
keys created or DNS records altered. Signup confirmation and reset email delivery
remain required; do not disable confirmation to bypass this blocker.

Store draft PR15 replaces stale India-only, on-device-only speech and blanket legal/
privacy claims with six-language bounded copy and current review notes. All text
lengths validated; fluent/market/privacy/contact/actual-screenshot acceptance remains.
Financial profiles stayIN/US/GB/AU. Issue19 closed; issue16 scheduled monthly proof
pending. Earlier native/staging entries above are history, not the latest candidates.


## December1 Hostinger check and recovery choice

Hostinger owner login completed. Read-only UI confirms pinegrass.in Active;
Emails lists one plan for another domain and no pinegrass.in email plan. No purchase,
free-plan enrollment, DNS, credential or SMTP mutation. Resend Pro20USD/month remains
unapproved. Owner requested simpler recovery/removing SMTP; product choice is pending:
keep email signup/reset with an existing/no-new-subscription sender, or Google/Apple
for new accounts with safe existing-account access/recovery. Do not disable email
confirmation or remove legacy accounts. Provider-only changes require explicit
country onboarding and provider reauthentication for account deletion; current
social defaults/deletion are not accepted release behavior. Credentials stay out of Git.

Monthly cron is Ready with no new execution proof as of tool time November30
19:05UTC / December1 00:35IST, before scheduled09IST. Issue16 remains open.
Six existing web deployments require approval; none accepted. No public release.
