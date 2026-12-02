# Ari release checklist — 3 December 2026 IST

Read [.ai/20-CURRENT-STATE.md](.ai/20-CURRENT-STATE.md) and the
[latest native audit](docs/audits/2026-12-02/account-isolation-and-widget.md).
Build and rollout evidence: [December3 preparation](docs/audits/2026-12-03/release-preparation.md).
The prior checklist is archived under .ai/archive/2026-12-02-before-two-account-canary.
Ari remains free. GitHub/Expo billing is resolved.

## Current evidence

- [x] Mobile58a2053:825 tests/84 suites plus1 existing skip; all4CI46876748853 checks pass.
- [x] Native AndroidUSD/GBP currency, exact cents, reports/habits, budget/back navigation.
- [x] Native cross-account/offline isolation, widget/private masking, password-confirmed deletion.
- [x] Both disposable accounts Admin404/45 scoped columns zero each; prior cloud session stopped.
- [x] Widget budget hydration and planner save/clear wiring fixed, regression tests pass.
- [x] Exact-source APK6b549a29: Home budget200/save300/clear, masked accessibility, report label and Monthly/back navigation pass. Final fixture Admin404/45 counts0; session stopped.
- [x] Backend7fd2f2b:785 tests/all5CI46736885022 pass; staging deployment8ed3715d SUCCESS/71 hosted checks/45-column fixture cleanup0. Production rollout separate.
- [x] Webb184c74:146 unit/7 Chromium/CI46501348307 pass; production acceptance separate.
- [x] Production logical backup/isolatedPG17 restore:60 table counts match; temporary resources removed.
- [ ] Running-application recovery, off-site/PITR and provider recovery evidence.

## Authentication and operations

- [x] Provider-first Google/Apple new accounts; existing email accounts retained.
- [x] Ari-only Apple key registered and private OAuth secret prepared outside Git.
- [ ] User privately pastes secret and saves BOTH Supabase Apple provider configurations.
- [ ] Actual native/browser fresh and returning Google/Apple authentication and provider deletion.
- [ ] Google project access and Play App Signing certificate verified.
- [ ] Existing-email password-reset delivery verified. No SMTP purchase is required for provider signup.
- [ ] Coordinate compatible clients/schema/backend rollout; production hook/migrations are unchanged.
- [x] Issue19 accepted from48 scheduled receipt completions.
- [x] Worker-onlyPR29:709 tests/audit0/all3CI pass; isolated synthetic live-provider proof passes.
- [ ] Issue16 source-pinned staging/production worker rollout and actual scheduled acceptance.
- [ ] Preserve daily/outbox disabled until separate acceptance; no customer batch diagnostic replay.

## Native, stores and countries

- [x] Production Android1.3.0(73), EASac78dff3 FINISHED; bundle validation/signature/upload certificate/four ABIs/production bindings/OTA runtime inspected. Not submitted.
- [ ] Final-source signed Android/iOS artifacts, provider callbacks and platform acceptance.
- [ ] Play-signed install OAuth; accepted iOS native/export/import/notification/privacy checks.
- [ ] Fluent review of EN/HI/ES/FR/PT-BR/AR app/coaching/store text and Arabic RTL.
- [ ] Financial country expansion/review: current setup supports IN/US/GB/AU.
- [ ] Accepted screenshots and current support/privacy/account-deletion URLs.
- [ ] Owner-verified privacy/Data Safety/financial features/ratings/business/reviewer details.
- [ ] Store processing/review, controlled rollout, healthy monitoring and elapsed consented pilot.

Public57 XML audit is now clean, but the resolved fingerprint differs from installed
public57. A new native build is required; do not override the runtime or publish an
incompatible OTA. Reports are embedded in the new native line and later compatible
JavaScript report changes can use matching OTA. No store/TestFlight/OTA or production
API/web/schema/worker publication has occurred.
