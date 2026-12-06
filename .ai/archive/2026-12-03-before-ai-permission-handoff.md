# Latest release checkpoint - 3 December 2026

Ari remains free. GitHub CLI actor dev-pinegrass; commit author AND committer must
be dev@pinegrass.in. Connector profile belongs to a different account: do not use
it for GitHub operations under this authorization. Owner requests in-app browser
for dashboards/account work; connected OnePlus testing explicitly authorized.

## Android acceptance COMPLETE for tested flows

Source3970b61b6b06ba269f6fe00195a2e20c0105ba8e (mobilePR16 merged), accepted
application58a2053. EASac78dff3-214c-45ef-b47d-ae85afedf5e5 Android1.3.0(73).
AAB SHA25677b8f1e94f6e6082cfcc9946e7b48659a7cd0c7e10a25be42bc1faad25a1536f,
runtimeb57bf2f555828903246a01d8177ab9bbe7476b30, OTA production. Published INTERNAL
release4; public production remains57. Selected Ari-only tester list now2 accounts,
both explicitly owner authorized. Personal emails stay outsideGit.

OnePlus CPH2467 Android15 originally had Play57. First tester opt-in succeeded but
Play explicitly associated existing Ari with another account. Owner approved that
installation-owner invitation; saved and tester access confirmed. Play upgraded57
to73 in place, package version/installercom.android.vending independently verified.
Explicit Sign Out, existing-account entry, Continue with Google reached Home with
same existing account/history. Weekly/current-month empty/prior-calendar-month
reports and bounded personalized habits passed. Back returns to Accountant or Home
according to entry point. Home amounts and transaction AX labels masked; weekly/
monthly amounts/entry counts masked, personal habits suppressed. Original privacy
preference restored. No uninstall/data clear/account deletion/financial mutation.
Controller ari-oneplus-release closed. Private receipt and redacting controller
helper: D:/Codex/Artifacts/Ari/2026-12-03. No personal finance data inGit.

Play SHA1 27:AC:20:7F:58:BC:45:EB:4B:76:C7:D7:2A:15:58:D8:6E:69:CD:E7; website
assetlinks matches SHA256. Actual Google login proves tested native client binding.
GCP public OAuth audience/consent publication remains unverified; dev lacks project
884760562268/ari-app-db12a access, admin private browser verification pending.

## iOS and App Store

Codemagic6b11003a05cdf6a951f7e925 uploaded source3970b61,1.3.0(7). Apple Approved
for Aritester INTERNAL3. UploadedIPA SHA256bbdc9f219d5f0916a9661f53cb869f8122b80cae36f273e1c5d804d7e6a01a45,
runtime6c334e7946ea720e8c97c752e0661aaea6f38ffa. Main/share signed entitlements
and profile CMS checked; full Apple trust/code-directory/device checks separate.
Owner confirms iPhone login works after server fix; exact successful provider not
specified. Apple secret saved BOTH Supabase projects,302/exact callbacks/native
client retained verified. Secret outsideGit expires2027-05-31T09:27:10Z.

App Store draft selects7, EnglishUK truthful free/six-language/four-market copy,
owner reviewer contact and privacyURL https://aritomo.in/privacy saved. Contact
values outsideGit. Apple age rating now saved/visibly18+: intended-content questionnaire calculated4+,
overridden to actual18+ Terms minimum, suitabilityURLaritomo.in/terms. Validation
still needs medium Dynamic Island screenshot, content rights, App Privacy practices
and private review password paste (username/notes saved). China mainland additionally needs security assessment/AIGC
filings. No public review submission or rollout. Other locale drafts/fluent review
pending. Google IAB tab5 is prepared at dev Verify that it is you (password required);
private verification required; a manual handoff is being prepared. Owner approved
the separate Apple review account. One persistent fixture exists with8 fictional
entries, budget and goal, normal-user login/US-USD setup pass, push disabled. No SMTP
or public signup change. Username/notes saved in Apple draft; password private at
D:/Codex/Secrets/Ari/app-review/password.txt, owner paste/Save pending. Temporary
copy helper stopped/port closed and browser clipboard cleared; no password printed.
Do not submit for review before backend and other gates pass. See docs/app-review-access-plan.md.

QA-only mobilea89890d targets acceptance CocoaPods modular headers; production
config values unchanged. Simbuildc3d42b4a/sourcea89890d same applicationJS as3970b61
passed email/US-USD setup/cents/monthly-shortcut/weekly-empty/Back/Home privacy.
Session01a23a8e STOPPED; fixture Admin404/45owner counts0, credentials removed,
dotenv reset. Screenshot1206x2622 is acceptance-build evidence, not productionIPA.
iOS offline/two-account/export/provider-deletion/all-layout acceptance separate.
MobilePR17 draft includes QA configuration/docs; CI47138808009 all4 checks pass.

## Backend, web and worker boundaries

Production API pinned8338784b2f44891ad9a442a0f299550e1fecbc6e, mergedPR35.
Railwayf47614ea SUCCESS.735tests and bothCI47048703236/47050285261 pass. Fixed
missing countrySetupRequired; two additive profile migrations preserved all92
country/currency values. Provider-only Before User Created hook live; legacy email
auth/confirmation retained. Email signup/spoof403;12hosted auth/setup/read/deletion
checks pass, canaryAdmin404/41owner counts0, all canary prefixes absent. No SMTP.
BackendD:/Codex/Worktrees/ari-backend-p0-review now branchcodex/ari-native-release-contracts,
HEAD839d4be/PR36 draft. Production still8338784. Runtime/requirements match staged
7fd2f2b; production auth files unchanged, master merged. All5CI47141395493 PASS,
785tests, PostgreSQL signup/ledger/goals and exact store3970b61 mobile bridge. An
automatic merge duplicated a fixture flag; initial CI failed, removed and22Python
files compile.71hosted checks remain prior staging evidence, not a new production
acceptance. Review fixture proved production contribution-contract/change feed405
and missing goal currency. See backend docs/native-release-contract-cutover-2026-12-03.md.
Strict ledger/
goal APIs require compatible clients; do not promote over public57 blindly.
Webb184c741/PR8 unpromoted,146unit/7browser/CIpass. Public support/privacy/deletion
links200; Vercel website/domain verified. No DNS change.

WorkerPR29 only: source37a08b0,709tests/audit0; latestdocs3e102a6 all3CI46849646487
PASS. Synthetic configured-provider JSON/STOP passed, old comparison also passed:
Dec1 truncation cause unproven. Production worker still711ed73, cron30 3 1 * *,
restartNEVER, no staged changes/deployment/manual batch replay. Staging Postgres/
slow-provider/scheduled acceptance still required. NEVER deploy worker baseline as
HTTP API. Backendissue16 OPEN;19 CLOSED48receipt completions. MobilePR16 merged.
Daily/outbox sending disabled.

Public57 runtime84cc285... differs from prepared OTA168bd2...: no forced OTA.
New native embeds reports; later OTA must match each native runtime/channel.
Financial countries IN/US/GB/AU, UI languages EN/HI/ES/FR/PT-BR/AR. Report API EN/HI;
other UI locales localize client-side with EN API. Worldwide market/fluent/legal/
store/pilot and legacy recovery-email delivery remain unverified. Logical60-table
production recovery passed; app/PITR/ACL/offsite/provider recovery not proven.
Expo/GitHub billing resolved. Detailed evidence docs/audits/2026-12-03/release-preparation.md.

Latest Check continuation: owner explicitly asked Google Cloud to use dev account.
Selected existing dev account through AccountChooser; Google requires private
verification again. Admin was verified but explicitly lacks project IAM. No IAM
request/grant made. Apple tab3 returned to version draft for private review-password
paste/Save; still blank at check. Manual handoff is the next step. No production
API/schema/store/worker/OTA rollout. Mobile52c3a62 CI47143391896 all4 PASS.
