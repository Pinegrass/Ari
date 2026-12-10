# Current release state - 10 December 2026

Android 1.3.0 (78) is public except mainland China. Android push configuration, receipt, notification display and tapping to open PASS. GCP service-account key creation is restored to inherited Enforced; permanent policy admin retained. Customer jobs/outboxes stay off. Generic test had no route, so current-screen behavior is expected.

iOS build 11 remains rejected under 5.1.1(v). Public tools product source 37b963a adds signed-out budget, savings and bill-split tools in six languages/153 currencies, local in-memory inputs cleared on leaving or currency change, with personal-account guards retained. No dependencies added.

All six native guest cases PASS in run 48550564376 using the exact hash-pinned staging simulator app and current harness b355f25. Currency reset, optional login return and cold launch clear data correctly. Identity/platform/product-input checks and twelve safety tests PASS; owned simulator deleted. No account created, records saved, OTA or paid simulator. Exact signed production archive and fresh OAuth remain outside this guest test's coverage.

App validation: 1369 unit tests PASS, one conditional disposable-Postgres integration skip, typecheck/lint PASS, ten release environment checks PASS; audit zero high/critical and 28 moderate. Draft PR 18 stays draft pending final release checks. Product source unchanged since 37b963a; later changes only harness/CI/docs.

Codemagic 6b1a895dce9cbda866938be4 succeeded. EAS read-only status verifies actual iOS build 12 is Apple VALID, internal IN_BETA_TESTING and external BETA_APPROVED. Exact IPA/tester assignment unverified. User build 12 Home/reports/AI check pending. Candidate workflow manual-only/max 30 minutes/TestFlight only. No duplicate paid build or App Store resubmission.

iPhone APNs remains missing: Ari-only Production/topic-specific key drafted but not registered; empty Expo push container contains no signing material. User must privately create/upload key after form preparation. Root helper failed kernel-asset OS3 even after restart/reset. Verified idle browser-only helper was stopped; Codex did not reconnect, so CUA now reports Transport closed. Fresh-release-chat request is pending explicit user answer; no new chat created. Browser recovery, exact archive inspection, APNs and final store submission remain. No private takeover pending. Four accepted screenshots/privacy 18/174 free Apple territories/manual release retained, China excluded.

Ari remains free. Native EN/HI/ES/FR/PT-BR/AR, web EN/HI; Google/Apple new accounts, existing-password access, no SMTP. Public contact support@pinegrass.in. Git dev-pinegrass/dev@pinegrass.in. Artifacts in D:/Codex; backend 356ef0e unchanged. Test identities redacted from current public candidate branch; cached old views may remain. Original sensitive source mapping stays local.
