# Live login fixed; complete worldwide release acceptance

Owner preference: use the in-app browser for dashboard/account work. No Windows
UI fallback. Git author/committer dev@pinegrass.in; GitHub dev-pinegrass.

MobilePR16 merged3970b61, accepted application58a2053. Android73 inspected and
published INTERNAL (release4) on December3 at11:17 IST. Production remains57.
Internal track now selects one explicitly owner-authorized Android tester; actual
Play installation/Google sign-in result is pending. Play signer SHA1 is
27:AC:20:7F:58:BC:45:EB:4B:76:C7:D7:2A:15:58:D8:6E:69:CD:E7.
Website assetlinks matches Play SHA256. GCP Play-client binding still unverified;
dev lacks project access, admin browser verification is pending.

Codemagic publishing6b11003a05cdf6a951f7e925 uploaded source3970b61 iOS1.3.0(7).
Apple shows Approved, Aritester INTERNAL group3 testers,90 days. Test notes saved.
Uploaded IPA35188736bytes, SHA256
bbdc9f219d5f0916a9661f53cb869f8122b80cae36f273e1c5d804d7e6a01a45,
runtime6c334e7946ea720e8c97c752e0661aaea6f38ffa. Main/share profiles and signed
entitlements inspected; full macOS codesign/device validation is separate.
App Store draft selects7 instead of5; truthful EnglishUK free/six-language/four-
market copy and aritomo.in links saved. No public review submission. Remaining
locale drafts, current screenshots, private review access,
privacy/availability/legal/pilot gates still need completion.

Apple secret user-saved in BOTH Supabase projects, verified302 to Apple with
web client and exact callbacks; native client retained. Secret outsideGit expires
2027-05-31T09:27:10Z. No private browser takeover pending.

Owner reported BOTH provider logins failing in iOS7. Native getProviderProfile
requires countrySetupRequired, absent from productionfdd03c4. Focused backend
hotfix8338784b2f44891ad9a442a0f299550e1fecbc6e deployed SUCCESS, Railway
f47614ea-8fb3-42cb-a5ad-028a85d51ad8.735tests, PR35 merged by fast-forward;
CI47048703236 and master47050285261 both2pass. Transaction/goal routes unchanged.
Two additive migrations preserve92 profiles' exact country/currency fingerprint.
New provider-only hook enabled in-app; email auth/confirmation retained. Direct
email signup/spoof403, Google/Apple function checks allowed.12 hosted checks pass;
canary Admin404/41 owner columns0, all production canary prefixes absent. Owner
retried and confirmed "Login works now"; exact successful provider unspecified.
Backend checkout D:/Codex/Worktrees/ari-backend-p0-review now branch
codex/ari-production-provider-login, docs0e2400d, production pinned8338784.
Broader7fd2f2b/PR28 remains staging with71hosted checks. Do not promote strict
ledger/goal APIs over public57 without compatible-client coordination. WorkerPR29
is a worker-only baseline, NEVER API. Backend issue16 OPEN;19 CLOSED.

QA-only mobilea89890d adds targeted modular pods in the acceptance profile;
introspection/8release-env checks pass and production config values preserved.
EAS iOS simulator buildc3d42b4a-069c-41ab-99e9-6da26a695f86 FINISHED, same
applicationJS as3970b61. Runtime94abffaf60094c485505cbcc8d681485770afda2.
Session01a23a8e STOPPED verified, dotenv reset. ONE owned staging fixture deleted,
Admin404 and45 owner-column counts0, credential file removed. No active QA resource.
Passed iOS email login/explicit US-USD setup, Home12.34cents refresh, Monthly
shortcut, weekly/previous-period empty state, BackHome and Home privacy/accessibility
masking. Monthly native screenshot visually checked in private Dec3 artifacts.
Endpoint unavailable near duration limit after Home masking; no reconnect loop.
iOS offline/two-account/export/provider-deletion/translated layouts remain unverified.
Apple owner-provided reviewer contact saved; keep contact values outsideGit. Ari-only
release-acceptance list with one owner-authorized Android tester saved/selected and
verified after reload. Owner asked to install73 and test Google via
https://play.google.com/apps/internaltest/4701618176600354245. Actual device result
pending. App Store demo credentials still blank; no public review submission.

Public support/privacy/deletion links all200; initial network timeouts were not
a confirmed outage. No DNS change. Four financial countries/six UI languages;
worldwide/fluent/legal/store/pilot gates remain. No public store or forced57OTA.
New native contains reports; later OTA requires its matching runtime/channel.

Latest physical-device checkpoint: owner said use connected OnePlus. CPH2467 Android15
authorized; Play installer, Ari1.3.0(57). Authorized tester successfully joined the
internal test in phone Chrome after correcting the browser account. Console still
confirms73 available on19,704 devices. Phone Play explicitly says this installation
belongs to another account and that account must be invited. Approval question is
pending to add the installation-owner account to Ari's selected tester list and
join on the phone; exact personal address only in private artifact/chat. Do not
uninstall, clear Ari data, remove phone accounts, or sideload around this proof.
Private result: D:/Codex/Artifacts/Ari/2026-12-03/oneplus-release-acceptance-result.json.
The agent-device session ari-oneplus-release may be resumed; cached CLI/private
serial-redacting helper oneplus_controller.py is in the same artifact directory.
Actual73 update/Google sign-in NOT yet verified. No owner financial data changed.

App Store privacy-policy URL saved and visibly verified. Validation gates now:
age questionnaire, medium Dynamic Island screenshot, content rights, App Privacy
practices and private review username/password. No public submission. Questionnaire
definitions inspected, no unsupported declarations saved. China mainland adds
security assessment/AIGC filings. Use IAB tab12 App Information and17 internal
release detail; no manual browser takeover pending. Independent preparation remains
possible while waiting for the installation-owner tester approval.
