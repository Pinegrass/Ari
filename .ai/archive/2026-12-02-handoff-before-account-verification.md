# Latest checkpoint — Native candidates built; provider account actions needed

Latest build-tool candidate d6d5f9029f70c4d0a9932252f5a240c26e07291e pins cross-spawn 7.1.0 and glob 14.0.6.
Zero npm vulnerabilities; all four CI46582098888 jobs pass, including 776 tests.
Lint uses the same Expo config/existing src scope directly to avoid nested Windows npx launch failure.
OTA ac29c45a28b76610ccce6bd7de3ceac5d1b12ff4 passes 517 tests/types/lint and has zero critical findings; existing XML findings remain.
Package graphs changed AFTER the recorded native artifacts: fresh final build/fingerprint verification is REQUIRED before publication.
Never force runtime.
Backend docs head4badc84 extends tested8077762; web b184c74 unchanged.

Owner selected provider-first signup with legacy email preserved and APPROVED the
exact Apple web-auth domains/callbacks. Do not reconfirm that same scope. Save was
attempted but session expired before persistence verification. Apple tab6 now needs
sign-in; Google tab5 needs dev@pinegrass.in password reverification. No Ari Sign-in
private key created. Request manual takeover before asking for credential entry.

Production Android70 EAS960ab54b and signed iOS7 Codemagic6b0dd651 both succeed on
da6d5b5. Hashes, runtimes, manifest/signature and signed app/share entitlements are
recorded in20-CURRENT-STATE and the dated checkpoint. Staging APK4a03fcce on88c648b
exercised new entry/six languages, legacy login, explicit US/USD setup, Home/Settings.
Session01a22fbe STOPPED; credential dotenv reset; owned fixture and financial data/
receipts/coaching allzero. Reports/RTL/export/deletion/provider-native acceptance
remain. No physical phone use, store/TestFlight upload or public OTA.

Backend provider appc7f778f remains on staging7f240c6b:71 hosted checks pass. New
candidate8077762 adds monthly structured-provider fix,773 full tests +3 guard cases,
all5 CI46576946219 pass. Today's real monthly job FAILED provider JSON generation;
issue16 is stillopen. Never replay the customer batch merely to obtain evidence.
Synthetic no-DB/no-push smoke service4cb1b51a in staging exits with
provider_key_unavailable_in_smoke_environment; its reference supplied no key. Its
source is pinned8077762 and restartNEVER, no schedule/domain. Needs a usable existing
Gemini key entered privately for the synthetic provider comparison. Do not read
redacted variables as absent or replace production credentials.

Production worker711ed73 uses old SDK1.2.0. After staging provider acceptance,
prepare a separate compatible hotfix including the required SDK pin; do not deploy
the whole country/auth schema branch to that worker. Weekly/monthly AI contexts still
have cent truncation/goal currency/misnamed savings-rate gaps to resolve. Main
production API fdd03c4 and schemas/hooks unchanged. PRs16/28/8; web b184c74 passes
146unit+7browser checks. Public57 XML/canary gates retained. Financial countries4,
languages6; backup/recovery/fluent/privacy/store/market/native acceptance still open.

Use dev@pinegrass.in for author+committer and actor dev-pinegrass for GitHub.
Preserve canonical dirty work. No browser takeover pending at this written checkpoint.
