# Current state — worldwide implementation, 4 December 2026 IST

Latest authoritative checkpoint: [tasks/WORLDWIDE-CANDIDATE-CHECKPOINT.md](tasks/WORLDWIDE-CANDIDATE-CHECKPOINT.md). It supersedes historical pending source/CI/staging and clean dependency-audit statements below.

Latest checkpoint in60-HANDOFF supersedes below: backend0ba5CIpass,stage086withverified20columnmigration/globalflagON onlyforacceptance. Mobilefull1095tests103suites+1skip/lint/tscPASS BEFORE newest6langnudges/RTLfixes; sourcescurrentlydirty. Web0de335unit29browser/build/CI/VercelpreviewPASS,workernewlanguageeditsdirty. No worldwideAPK/publicrelease/productionmigrationyet. Exactpublic57source4b4ae8/runtime84cc,HTTPledgerlegacyretainedbutamount-onlygoalsneedsecureupgradebridge; prodschemaallprerequisitesmissing. OwnerOnePlusunlockquestionpending,neverautomateunlock. Agentownership+nextstepsat60top.

Owner explicitly chose WORLDWIDE WITH LOCAL CURRENCIES after senior audit found only4account countries. Newfeaturework across3repos is underway; frozen77deviceQA isbaseline, notworldwidereleaseacceptance. Currentownership: rootMOBILE; senior_launch_audit BACKEND+canonicalglobalregistry; senior_worker_qa WEB; senior_device_qa OnePlus ONLY. Do noteditanotheragent'sruntimefilesorusephoneconcurrently.

Frozen77all4CI47387096157PASS/882tests; backendbf30all5CI47387419432PASS/815tests/pinnedmobile77bridge; webd0b4allGitHub/Vercel47386548163PASS/169units15browser/build. Stage2846e3f5...SUCCESS/healthy39hostedconsentchecksPASS/2fixtureAdmin404/0rows46columns. Newglobaldirtysourceisnotvalidatedbythesechecks.

ProductionoldmonthlyworkerNOWPAUSED: MONTHLY_REVIEW_WORKER_ENABLED=false, cronremoved,restartNEVER, deploymentcb247294-1691-4f04-8b09-77fa167945de. Logmonthly_schedule_required beforeapp/DB/providerimports. Configpin711vsdeploymentmetadata0e2400d documented; exactworker/monthlyfilesidentical. APIstill833healthy. No customerbatch/newproductionAPI/native/OTApublication.

QAAPKbeb091cc FINISHED/source77, isolatedcom.pinegrass.ari.acceptance1.3.0(1), arm64/staging/OTAoff staticPASS; SHA25614a0b0d4e739756363d77384b9c1c8bc5688148c648348c73851a152bf54784a,61083264bytes. Deviceinstalled; GBsetupGBPHome+all4Backfixes/all7SettingslocalviewsphysicalPASS. FictionalCRUD/consent/isolationcontinues. PersonalPlay73preserved/restoredEnglish+privacyoff. Do notclaimall463control definitions/497bindings46surfacescompleted.

Canonicalregistryglobal_locale_data.json hash9d68f16901f62671ed97be218223adeeecfd4a1f658584ea1dd7de8cc9a3838d:257countries/territories/153currenttendercurrencies/0,2,3exponents, pinnedSIX2026-09-17+CLDR49.0.0provenance. Mobilecopy src/data/global_locale_data.json byteidentical. Headercurrency-v2/onboardingv2explicitcurrency+IANAzone, oldclientexpandedprofile426/export+deleteexceptions, serverrolloutdefaultoff. No silentUSD/FX/exponentrounding orlegacyvaluesrelabel. Rootnewmoneyhelpers20tests+registry3tests+existingformat/locale27focusedPASS; broadernewsourceunfinished. Fulltechnicalcontinuity/nextsteps inlatest60-HANDOFF.
# Frozen candidate checkpoint — 4 December 2026 IST (historical within this day)

Ari remains free. New accounts use Google/Apple; existing email login stays. No SMTP purchase. Git author/committer dev@pinegrass.in; CLI dev-pinegrass only. Dashboards use the in-app browser; connected OnePlus testing explicitly authorized. Primary local root D:/Codex; reuse managed checkouts.

## Senior acceptance in progress

Owner explicitly requested full connected-phone testing and independent launch readiness. Senior device QA owns the OnePlus; senior launch audit reviews source/operations; senior worker QA completed real PostgreSQL acceptance. Do not use the phone concurrently with its agent. New audit reports: docs/audits/2026-12-04/.

Device baseline Play1.3.0(73) is accepted3970b61, not current candidate. Baseline checks include report period selectors/back paths, privacy masking and language-switch smoke. It exposed Todo Notes editor ignoring Android Back. Fixed Modal.onRequestClose and accessible localized Close; regression passes. Full screen/control/state coverage remains IN PROGRESS, never claim all422 inventoried controls passed.

Separate release-acceptance-device profile: Android arm64 release APK, package com.pinegrass.ari.acceptance, scheme ari-acceptance, staging API/Auth only, OTA/Sentry off, no production Google services or verified link claims. Ten release-boundary tests and resolved EAS config pass. APK not yet built/installed at this checkpoint. Two nonce-owned disposable staging accounts privately prepared; no customer/review identity touched. Use separate app for fictional mutation/deletion/isolation; actual Play provider/signature acceptance remains separate.

## Current source and validation

Mobile C:/Users/Augustus Rex/.codex/worktrees/ari-global-android/Ari branch codex/ari-launch-dec03 (PR17); backend D:/Codex/Worktrees/ari-backend-p0-review branch codex/ari-native-release-contracts (PR36); web D:/Codex/Worktrees/ari-web-auth-review (PR8). Separate repositories.

Candidate already removes automatic AI parsing after typing; per-request six-language explicit permission names Google Gemini/DeepSeek and data, supports Cancel and stale account/input guards. Approved calls send X-Ari-AI-Permission:interactive-v1; backend428 before context/quota/provider otherwise. Manual tracking and deterministic daily/weekly/monthly/quarterly/yearly reports do not require AI permission.

NEW candidate scheduled reports have separate durable scheduled-reports-v1 account permission, default off. Owner-derived GET/PUT /api/auth/ai-report-consent, exact boolean/version, server acknowledgement, export/cascade and client retry/account isolation. Weekly/monthly jobs check before context and provider. Withdrawal stops future requests, cannot recall in-flight requests, existing reports remain. Notification/interactive/measurement choices never imply this consent.

Staging consent migration applied as MCP20261203173203; local CLI-generated20261203172843_ai_report_consents.sql. Match name/content, not timestamps. Zero consent rows, RLS enabled, anon/authenticated privileges revoked; server-only no-policy INFO expected. Production table/code unchanged.

Current local checks: mobile866pass/88suites plus1existing skipped test/suite; release-boundary10pass; backend815pass/4legacy warnings using pinned D:/Codex/Environments/ari-release-dec03 (globalSDK differs). Web169unit pass, typecheck/lint pass before latest free-copy edit; 15fullChromium tests and optimized production build pass; web committed d0b4f58, CI47386548163 underway. Mobile full lint/typecheck pass; later navigation/legal delta23focusedtests and typecheck pass. Previous committed mobile3a30/backend3d7 CIs passed, but final dirty candidate requires new exact CI.

Worker actual PostgreSQL acceptance passed125synthetic accounts, paging100/25/0, lock across246probes/commits, overlapping OSprocess suppressed,35sprovider delay survived, rollback/continuation/restart and missing-consent skip, zero external providers. Test now wired into candidate CI. Report D:/Codex/Worktrees/ari-backend-p0-review/docs/monthly-worker-release-acceptance-2026-12-04.md. Postcommit push failure is not retried; local directPG does not prove live cron/PgBouncer.

Web free mode now mounts no trial/purchase effects unless exact NEXT_PUBLIC_PAYWALL_ENABLED=true; billing8units/1Chromium pass with zero billing/Razorpay requests. Tomo per-request permission/header/PII filtering, scheduled consent Settings and truthful free Terms/privacy added locally. Web languages remain EN/HI, native six languages EN/HI/ES/FR/PT-BR/AR.

Tax: actual navigator already pauses estimates for ALL regions; Accountant hides tax, dormant web estimator has no route. Audit found stale unverified US/AU/GB math but did not observe reachable wrong estimates. Central adapter/direct-screen guards preserve all-region pause; six-language notice, saved inputs/export/manual reports preserved. No tax engine certified or re-enabled.

## Live and store boundaries

Public Android57; internal73 EASac78dff3-214c-45ef-b47d-ae85afedf5e5, source3970b61, runtimeb57bf2f555828903246a01d8177ab9bbe7476b30. OnePlus actual Play57→73/native Google/Home/history/report/back/privacy passed. New candidate permission/consent not installed yet.

iOS1.3.0(7) Codemagic6b11003a05cdf6a951f7e925/source3970b61 accepted internal Aritester3; runtime6c334e7946ea720e8c97c752e0661aaea6f38ffa. Owner confirms iPhone login works, provider unspecified. Apple review username/notes/password NOW SAVED and Save disabled: do not ask to paste/reset again. Persistent fictional review identity must not be reseeded/deleted. Final artifact screenshot, AppPrivacy, ContentRights, exact new native/compatibleOTA acceptance still pending.

Production API8338784b2f44891ad9a442a0f299550e1fecbc6e provider-onboarding hotfix (PR35) SUCCESS; broader ledger/goal/changefeed/AI header candidate unpromoted. Stage2846b6e3e56c361b3b9610ab3c59af5e7284a587 deployment e3f5fab9-2a2a-4787-976b-ac3b3620326e SUCCESS/healthy, all5CI47386006276PASS; fresh hosted consent acceptance underway. Prior71hosted checks on7fd2f2b remain historical. Production monthly worker711ed73 remains old cron30 3 1 * *, restartNEVER; disable or upgrade with production consent schema before launch, never run customer batch as diagnostic. Daily/outbox sending disabled.

Both Google dev/admin accounts verified but IAM-denied for ari-app-db12a/884760562268. Do not repeat verification loops. Operational owner/provider billing/retention unverified. Basic identity-only external Testing is not itself a blocker; real Play73 login passed.

Remaining gates: exact final CI, staging API and isolated native acceptance; compatible production schema/API/client/web/worker cutover; actual store-signed final phone check; Apple metadata/privacy/rights/screenshots/review; truthful eligible territories (China filings unresolved), fluent six-language/RTL review and operational monitoring/recovery/provider-retention ownership. Six UI languages, four account countries IN/US/GB/AU; no claim of worldwide local tax/banking support. No public promotion/new production deployment from this checkpoint. Old pack archived .ai/archive/2026-12-04-before-senior-audit/.
