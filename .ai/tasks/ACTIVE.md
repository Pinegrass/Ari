# Active release task — 30 November 2026

Ari stays free; mobile EN/HI/ES/FR/PT-BR/AR. Git author/committer dev@pinegrass.in;
gh actor dev-pinegrass. Canonical dirty repositories remain preserved. No public
OTA, TestFlight upload, store submission or production DDL/deployment this phase.

Codemagic dev-pinegrass access and strict signing are fixed. Signed iOS1.3.0(7)
build6b0d9d6eae3def2365e72861 SUCCESS on c61d12b, completion check141990178108.
IPA SHA256006688c5a1f3e2722186e1cb3162e4d8fc5f588323eb9ad98c53f874e086c048.
Main app/ShareExtension identifiers, App Group, associated domain and production
push entitlements inspected; resolved iOS OTA runtime08fc4be8f77eddc0d66a07dba27981ba926d94a5.
This predates goal-client changes. Android68/c332d84 predates ledger and goals.
Neither artifact establishes native acceptance of latest source.

Goal candidates: mobile a9612b0 PR13 (757tests/79suites; CI46461935915 all4 pass),
backend ea085cd PR26 (743tests; CI46456365002 all5 pass), web6657140 PR7
(143tests/7Chromium checks; CI46461922598 all checks pass).
Secure owner-bound retries, explicit immutable recovery IDs and historical currency
confirmation cover both clients. No different currencies are converted or summed.

Staging deployment c0993a5c-d530-42f7-9f3f-9f248ab5c6a0 pins backend ea085cd.
Seven ledger/goal migrations applied only to staging;54 hosted checks pass, with
zero owned auth/profile/financial/receipt fixtures after cleanup. Production still
fdd03c4. Native/browser provider integration and legacy-client rollout remain gates.

Both Supabase projects still lack all six SMTP settings; confirmation stays on.
Owner needs SMTP setup; no new mail attempted. OTA5865742/PR11 retains exact public57
runtime84cc2859 and XML-advisory/native-canary blocker. Monthly scheduled acceptance
December1 at09IST is future. Daily/outbox sends stay off. Financial countries remain
IN/US/GB/AU; six UI languages do not certify every market. Evidence: release-checkpoint.md.

Issue19 is now CLOSED:48 actual scheduled receipt completions, max gap34.4min;
read-only readiness46462735202 passes all4 checks. Issue16 remains OPEN for the
December1 09IST scheduled monthly-review acceptance; no send job was replayed.
