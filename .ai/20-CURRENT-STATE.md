# Current state - 5 December 2026 IST

Ari remains free; the worldwide release is NOT public. New accounts use Google/Apple; existing email/password accounts remain supported. No SMTP/subscriptions. Six mobile languages: en/hi/es/fr/pt-BR/ar; canonical manual-tracking registry257 countries/153 currencies. AI eligibility is separate (231 regions). No global tax/banking promise. IAB dashboards only; new work/artifacts D:/Codex. GitHub CLI actor dev-pinegrass; Git author AND committer dev@pinegrass.in.

## Native source and dashboard follow-up

Update after the frozen audit: exact application commit012d5b passed all four CI checks47536744370. Continuity-only combined-head CI and new artifact receipts remain pending.

Latest mobile application source is committed012d5b30495b44882735a06c9f1c7ee0c77ae6d3 (dev author/committer). Its predecessor f79d96e1d2aa2152a127df7442177d8f409771be has all4 CI47535075374 PASS; exact final-docs-head CI remains pending. It includes accessible navigation fallback exits;51 new Back/navigation unit cases are not physical-device acceptance. Root committed the eight dashboard UI/i18n/test files in012d5b: permanent “Last synced total” footnote removed;48px monthly-label/info button opens a native Alert with localized, plain-language, amount-free cached-total explanation in all six languages. No DataContext/localStore/money-math changes.23 tests/2 suites, TypeScript and scoped ESLint0warnings PASS. These latest source changes have no final-head CI/build receipt yet; root will review/commit continuity docs before pushing the exact combined head.

Latest f79 EAS Acceptance upload FAILED ECONNRESET with NO buildID;054fac Acceptance CANCELED. No final production Android/iOS job has started. Old Android75/source038cc710 and signed iOS1.3.0(8)/source7835a28 static-inspection receipts remain historical, superseded and NOT uploaded; they do not contain later navigation/dashboard work. Public Android57/internal73/TestFlight7 remain unchanged. Never infer a build from an upload attempt or force runtime/channel compatibility.

## Verified staging and production boundary

Backend2a97fc68a006422afca931cc60bc264e758c15e3 has all5 CI47521057968 SUCCESS: budget metadata0f, old queued-edit preservation0c, Gemini3.5FlashLite2034 and account/country eligibility2a97. Stage deployment247516fe is exact2a97, healthy, worldwideON/maintenanceOFF. Final hosted acceptance50 cases +4 helper guards PASS: D:/Codex/Artifacts/Ari/2026-12-05/final-stage-2a97-acceptance/report.md. All five nonce test identities were removed (Admin404/ownershipzero).

A staging-only helper used readonly=True+autocommit=True and polluted a pooled session default (SQLSTATE25006). Helpers now use transaction-scoped readonly/autocommitFalse/rollback; one observed staging session received a bounded RESET only; three fresh probes reportedOFF. No production session/config mutation. Production probes used defaultFalse transaction-scoped readonly; no evidence of persistent production-state change, without certifying every pool backend.

Production remains8338784b2f44891ad9a442a0f299550e1fecbc6e, one replica/prior seven REMOVED. Sole key-only patch75af588e remains PENDING. Fresh DB preflight matches28 history entries,68-table/64-lockable scope, four explicit lock-only exceptions, vectors0/0 and baseline schema/grants. Backup NOT captured; nine migrations NOT applied. Monthly workerOFF/noCron/restartNEVER; preserve GitHub/API monthly-ownertrue suppression. Receipt cron is API-only. No v2 writes mixed with833 or direct legacy writers.

Reviewed adapter e6f16efa8af262bc8d9052abb40bc886b43d890fb054c7c1b04009813df381ff / supervisor d41b8b417e9479d8bb77aa93b6b430af3255464187c8cac8c06360d44572eb4e:41 guards and actual2a97 noncePG17 rehearsal PASS (nine wrappers/history oneCOMMIT;18 rollback faults;18 money columns;17 API checks). Supervisor process/hung-COMMIT/nonce cleanup separately tested. Full hosted Auth/storage restore remains an execution-time gate; synthetic restore is not actual recovery. Unknown COMMIT means maintenanceON/no retry/inspect; never reopen833 after v2 writes.

## Web, disclosure and physical evidence

Public privacy0d2fcca is onmaster and LIVE deploymentdpl_Go7FqLzNuAKmVXuPko7NrTTdjrcE; www verified. support@pinegrass.in contact, English/Hindi version-aware disclosure and removal of website sync widgets remain live. Full web candidate4dd4f75 is NOT production; do not promote its v2 contracts to old833.

PostHog Ari396793: IP discardOFF, GeoIP enabled, default84-month legacy retention; disclosed in webEN/HI and native notices. Sentry server-side scrubON/IP preventionOFF verified. Play voice recommendation is conservative: collected/optional/app-functionality/non-ephemeral/shared unless an applicable provider exception is evidenced. Provider metadata/legacy SDK collection are not universally disabled by newer optional first-party measurement or Private Mode. Store answers remain drafts; finish exact DataSafety/AppPrivacy/assets/territories/rights before submission. Existing Apple reviewer credentials/contact/build7 selection remain preserved.

Frozen physical audit:170PASS/14PARTIAL/1historical failure resolved/328NOT_EXERCISED, total513 bindings. senior_device_qa is sole phone owner; latest f79 navigation/dashboard work needs exact-artifact physical follow-up. Prior7835 stage/OTAOFF tests include Arabic search, country/currency draft persistence, budget lifecycle, precision/report/export/history checks. Do not claim every screen/button or Play-signed new-provider acceptance. Preserve persistent QA accounts/reviewer; no deletion except an explicitly owned disposable fixture.

Legacy57 bridge appc222/toolinga1a9: verified export47508346140/natural84cc/fixed bundled decoder; retained audit56 is NOT globally security green. No public OTA/channel/runtime override. Queued-edit428 guard preserves future-timestamp failed drafts; old concurrent409/logout limitations remain and optional OTA is not a substitute for new signed native acceptance. See tasks/WORLDWIDE-CANDIDATE-CHECKPOINT.md for receipts and gates.
