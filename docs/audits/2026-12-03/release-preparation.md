# Release preparation — 3 December 2026 IST

MobilePR16 was merged at2026-12-02T18:38:30Z as
3970b61b6b06ba269f6fe00195a2e20c0105ba8e into codex/ari-store-metadata.
Its tree exactly matches accepted d78bd08/application58a2053. Reused managed mobile
checkout on codex/ari-launch-dec03; no product source was changed. Existing native
and825-test evidence remains in the December2 account-isolation/widget audit.
The merge was the owner's GitHub action; new agent-authored commits continue to
use dev@pinegrass.in for author and committer/GitHubdev-pinegrass.

## Build candidates

Production Android1.3.0(73), EASac78dff3-214c-45ef-b47d-ae85afedf5e5, started
from merged3970b61 using the existing production profile. FINISHED and inspected:
88836621 bytes, SHA256
77b8f1e94f6e6082cfcc9946e7b48659a7cd0c7e10a25be42bc1faad25a1536f,
runtimeb57bf2f555828903246a01d8177ab9bbe7476b30. ZIP CRC, bundletool validation and
JAR signature pass; upload certificate matches historical72. Packagecom.pinegrass.ari,
minSDK24/targetSDK36, all4 ABIs (arm64-v8a/armeabi-v7a/x86/x86_64), no overlay/SMS.
Embedded Hermes uses production API/Supabase bindings and public production anon
key scope; no staging bindings or service-role JWT. OTA enabled/production channel.
Google public redirects302 toaccounts.google.com in both projects; the production
Google Web client ID matches the native bundle. This is configuration consistency,
not actual login or Play App Signing certificate acceptance. Store submission was
not performed. Private AAB and inspection receipts under Dec3 artifacts.

Codemagic build-only6b1067ad finished and was inspected. Publishing workflow
6b11003a05cdf6a951f7e925 pinned3970b61 produced iOS1.3.0(7), uploaded successfully,
and Apple processed/Approved it for Aritester INTERNAL group3 testers. Uploaded
IPA35188736bytes, SHA256bbdc9f219d5f0916a9661f53cb869f8122b80cae36f273e1c5d804d7e6a01a45,
runtime6c334e7946ea720e8c97c752e0661aaea6f38ffa. Main/share versions and exact
bundle IDs match, signed production entitlements/Apple Sign-In/app group match,
profile CMS signatures verified, expires2027-07-10. Full Apple trust/code-directory
and physical-device verification are separate. Production API/Supabase/anon scope
and OTA production binding inspected; no staging/service role in the JS bundle.
Apple upload warning90725 is the future April2027 iOS27SDK deadline, not a rejection.
TestFlight test instructions saved. App Store draft now selects build7 instead of5;
truthful EnglishUK description/promotional copy/free pricing statement/support and
marketing URLs saved. No public review submission or rollout.

Android73 was accepted and published to Play INTERNAL release4 at11:17 IST.
Obsolete57 draft attachment removed from this test release; production57 unchanged.
Warnings: no configured testers, increased size versus old internal5, missing R8
mapping. No lost supported devices. Track reports Available to internal testers,
but no tester accounts are assigned; owner has not supplied an Android Play email.
Play signing SHA1 is27:AC:20:7F:58:BC:45:EB:4B:76:C7:D7:2A:15:58:D8:6E:69:CD:E7;
SHA25696:25:D8:77:C7:A3:76:78:A1:28:9D:34:51:D3:7C:B9:6F:E8:E8:7E:AA:D7:AF:6E:01:A8:AA:8B:92:A4:B8:44.
Public assetlinks matches. Native google-services lists upload signer3eb52ae4...;
check the Play signer Android client server-side in GCP before claiming it works.
A different bundled client does not prove the Play client is absent in GCP.

## Staging backend accepted

Railway pinned only release API source.commitSha fromc7f778f to
7fd2f2bbddf13c296d87b1cdb12e0f9859692c61 in staging environment
491faae0-506a-45e1-bf29-84e3652c2634. No unrelated pending patch existed.
Deployment8ed3715d-7de2-45e4-a096-2d84ec19f7ee SUCCESS, one healthy replica;
/api/health200 reports the exact revision. Models/auth/migrations/entrypoint match
previous staging, and785 tests/all5CI46736885022 already passed.

All71 hosted auth/onboarding/ledger/goal/currency/deterministic-Tomo/quota/deletion
checks pass. A first November-dated current-month fixture expectation was corrected
to December; both discarded and passing identities independently have0 records
across45 owner columns. No email/provider AI/push sent. Private receipts are under
D:/Codex/Artifacts/Ari/2026-12-03. Backend docsccbc1ee record the rollout separately;
runtime remains pinned7fd2f2b. Production APIfdd03c4 and production schema/hook unchanged.

## Authentication repaired and accepted on iPhone

Owner saved both Supabase Apple OAuth secrets and returned control. Both projects
now redirect302 to Apple with web Services ID and exact callbacks; native client
retained, enabled. Secret expires2027-05-31T09:27:10Z; never inGit. No takeover pending.

Owner installed iOS7 and reported both provider logins failing. New native requires
countrySetupRequired, absent from productionfdd03c4. Backend hotfix8338784/PR35
selects provider auth/onboarding/deletion onto the production baseline plus current
master dependency updates; transaction and goal routes remain unchanged.735tests,
CI47048703236/master47050285261 both2pass. Railway deploymentf47614ea SUCCESS,
health exact8338784. Two additive migrations preserve all92 existing profiles'
country/currency fingerprint. Provider-only Before User Created hook enabled through
the in-app browser; existing email auth/confirmation retained. Direct email signup
and metadata spoof403 without identity/mail; Google/Apple function checks allow both.
12 hosted contract/setup/legacy-read/deletion canary checks pass, Admin404/41 scoped
columns0. Two harness attempts used unsupported httpx.delete(json=...) and were
cleaned in finally; all canary prefixes independently absent. Owner explicitly
retried and confirmed login works. Successful retry's provider unspecified.
No new TestFlight download was needed for this server fix.

Google dev account lacks project access; admin browser reauthentication remains
pending. Owner now requires all dashboard/account work inside the in-app browser.

## Native iOS acceptance build

First EAS simulator build672259de failed CocoaPods static Swift modular headers.
QA-only sourcea89890d writes targeted extraPods via Podfile.properties for
GoogleUtilities, RecaptchaInterop andAppCheckCore, matching Codemagic. Introspection,
8 release-env tests and unchanged production config-value checks pass. Retry
c3d42b4a FINISHED, runtime94abffaf60094c485505cbcc8d681485770afda2. Same applicationJS
as3970b61; only the staging build configuration differs. The completed smoke check
and verified resource cleanup are recorded below.

Support/privacy/account-deletion links all200 via directcurl. InitialPython/web
network timeouts were not confirmed hosting failure; Vercel domain verified and
no DNS changes performed. Website assetlinks matches Play signing SHA256.

## Remaining public launch gates

Independent both-provider/linking/deletion and Play-signed flows, full iOS acceptance, compatible web
deployment, coordinated schema/API/client rollout, legacy recovery-email delivery,
financial market expansion/review, fluent/legal/store review and elapsed pilot
evidence are not complete. Four financial countries remainIN/US/GB/AU; six UI
languages do not make country coverage worldwide. Legacy goal contributions need
new identified-operation clients before strict backend rollout. Public57 fingerprint
mismatch still requires new native; never override runtime. WorkerPR29 is separate
and must never run as API. MobilePR16 is merged; backend issue16 is a different,
still-open item. Production provider API/schema/hook and internal store/TestFlight publications are
recorded above. No public store rollout or worker/OTA publication.


## Completed iOS smoke check and cleanup

Simulator buildc3d42b4a/sourcea89890d (same applicationJS as3970b61) passed existing
email login, explicit US/USD first-run selection, Home refresh with one recorded
$12.34 expense, Monthly shortcut selection, weekly period switch, previous weekly
period empty state and Back to Home. Report spending/net/one-entry/one-active-day
labels match the owned records. Home Private Mode masks amounts in the visible
and accessibility tree, including transaction labels. Monthly native screenshot
1206x2622 is privately recorded under December3 artifacts and visually checked.
The report screenshot was captured from the acceptance build, not the production
IPA. This does not prove iOS offline/two-account storage, export, provider deletion,
all translated layouts or every device size. Those remain distinct checks.

The bounded session endpoint became unavailable near its duration limit after the
Home masking check. No repeated reconnect loop or second session was started.
Session01a23a8e-7a0c-7929-8b9b-ecda0bac5018 explicitly STOPPED verified; dotenv reset.
Owned staging identity deleted, Admin404 verified and45 scoped owner-column counts
zero. Private credential file removed; only password-free scope/evidence remains.
No active QA account or simulator remains from this checkpoint.

Owner-provided Apple reviewer contact saved and persisted in the in-app browser;
contact values stay out ofGit. Ari-only release-acceptance tester list created with
one explicitly authorized account, selected for the Android internal track, saved
and checked after reload. Other apps' tester lists were left unselected. Tester
opt-in URL: https://play.google.com/apps/internaltest/4701618176600354245.
Actual Play-signed installation/Google login is requested and pending. App Store
review credentials remain unconfigured; no public App Review submission performed.

## Physical OnePlus acceptance and store validation

Owner explicitly requested the connected OnePlus. Authorized CPH2467 Android15 has
Play-installed Ari1.3.0(57). The authorized tester joined the internal test on the
phone after correcting Chrome's active account. Play Console confirms73 available
to internal testers on19,704 devices. Native Play explicitly explains that the
installed Ari belongs to a different Google account and asks that account be
invited. Approval to add that additional account is pending. This is an observed
account-association blocker, not evidence of a failed app binary or login. No73
installation or Google login pass is claimed. No Ari data clear, uninstall,
account deletion, account removal or financial-record mutation was performed.
Personal account identifiers/screenshots stay in private artifacts outsideGit.

App Store draft validation identified missing age ratings, medium Dynamic Island
screenshot, privacy URL, content rights, privacy practices and reviewer credentials.
The privacy URL https://aritomo.in/privacy was saved and visibly verified; the
remaining items are not complete. Questionnaires were inspected without saving
unsupported declarations. The app continues to require sign-in; review username
and password remain blank. No public App Review submission was made. China
mainland additionally requires security-assessment/AIGC information shown by Apple.
The1206x2622 monthly screenshot is acceptance-build evidence and is not silently
represented as a capture from the production IPA.

## Physical Play73 acceptance passed

Owner explicitly approved the installation-owner invitation. Selected Ari-only
list now2 authorized testers; other app lists remain unselected. Tester access
confirmed on phone. Play upgraded57 to73 in place; package metadata independently
reports1.3.0/versionCode73 and installercom.android.vending. Explicit Sign Out,
existing-account entry and Continue with Google reached Home with the same existing
account and history. No new identity or financial records were created.

Weekly/current-month empty state/prior-calendar-month reports and bounded personal
habit suggestions loaded. Report Back returned to Accountant when entered there
and to Home when entered from Home. Private Mode masked Home amounts/transaction
accessibility labels; weekly/monthly report amounts/entry counts masked, personal
habits suppressed. Original privacy preference restored. No uninstall/data clear/
account deletion/financial mutation. Controller closed. Private outcome receipt
oneplus-release-acceptance-result.json excludes personal financial values. Public57.

This proves the tested Play-native Google path, not GCP public OAuth audience/consent
publication, independent iOS Apple login or every native scenario. Previous mobile
docs CI47056423774 completed all checks successfully.

Worker read-only December3 check: issue16 OPEN; draftPR29 all3CI46849646487 pass.
Production remains pinned711ed73, cron30 3 1 * *, restartNEVER, no staged changes.
No deployment/manual replay. Staging Postgres/slow-provider/scheduled acceptance
gates still apply. GitHub connector is a different account; GitHub operations use
verified dev-pinegrass CLI and commit author/committer dev@pinegrass.in.

## Review account and native API integration

Owner approved the separately explained review-only email/password account with
fictional records. One normal-user identity, password login, confirmed US-USD
profile,8 sample entries, one budget and one goal verified. Push disabled. No
SMTP, outbound email or public signup change. Credentials remain in protected
D:/Codex/Secrets/Ari/app-review; username/review notes saved in Apple draft, password
private paste/Save pending. A temporary loopback copy helper could not bridge the
browser's virtual clipboard; stopped/port closed and browser clipboard cleared.
No password printed or committed. The account is not yet fully accepted for review.

The fixture exposed missing production contribution/change-feed GET contracts
(405) and absent goal currency. Integrated the staged candidate with current master
as backend839d4be/PR36, preserving production auth. Runtime/requirements match
staged7fd2f2b. CI now pins actual store3970b61 for the PG mobile bridge. Initial merge
duplicated a test fixture keyword; fixed,22 merged Python files compile.785tests
and all5CI47141395493 passed. Production remains8338784; no DDL/API/worker cutover.
Coordinate strict goal enforcement with public availability of73, then retest the
isolated review fixture before submission. Google admin verification is still
needed to inspect public OAuth audience/consent. No public release claimed.

## Store age rating and Google account check

Google admin verification completed. Cloud's diagnostic explicitly identifies
admin@pinegrass.in as lacking project permissions, not an unfinished password step.
Owner requested dev@pinegrass.in; selected the existing account, now at private
reverification. No Request Access message, IAM grant or OAuth setting change.

Apple review username/notes saved; password still blank. Age questionnaire completed
from intended app features: no parental/age-assurance controls, unrestricted browser,
broad UGC/social/user chat/location/advertising; no intended mature/medical/sexual/
violent/gambling/contest content. Calculated4+, overridden18+ to match Ari Terms;
suitabilityURLhttps://aritomo.in/terms. Saved and visibly verified18+. This does not
complete App Privacy/content-rights/required screenshot/native API acceptance.

Production Google authorize response302 requests only email/profile; Android uses
identity SDK without extra scopes or offline access. Google's current official
[Audience guidance](https://support.google.com/cloud/answer/15549945?hl=en) and
[OAuth app-state overview](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview)
exempt basic identity-only Sign in with Google requests from External Testing
allowlist and seven-day authorization rules. Testing status alone is therefore not
a demonstrated sign-in blocker here. User type/branding and operational project
ownership remain unverified; actual Play73 Google login passes.
