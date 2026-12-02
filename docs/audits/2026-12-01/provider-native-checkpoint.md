# Provider signup and native release checkpoint — 1 December 2026

Latest build-tool candidate d6d5f9029f70c4d0a9932252f5a240c26e07291e pins cross-spawn 7.1.0 and glob 14.0.6.
Zero npm vulnerabilities; all four CI46582098888 jobs pass, including 776 tests.
Lint uses the same Expo config/existing src scope directly to avoid nested Windows npx launch failure.
OTA ac29c45a28b76610ccce6bd7de3ceac5d1b12ff4 passes 517 tests/types/lint and has zero critical findings; existing XML findings remain.
Package graphs changed AFTER the recorded native artifacts: fresh final build/fingerprint verification is REQUIRED before publication.
Never force runtime.
Backend docs head4badc84 extends tested8077762; web b184c74 unchanged.

Provider-first signup and existing email login are implemented in coordinated review
PRs [mobile16](https://github.com/Pinegrass/Ari/pull/16),
[backend28](https://github.com/Pinegrass/ari-backend/pull/28), and
[web8](https://github.com/Pinegrass/aritomo-web/pull/8). No public promotion here.

Application source for signed native artifacts: da6d5b591123fa352add3c87a836484ac65f1b75.
Android1.3.0(70), EAS960ab54b-c0d8-41b7-86ff-5bf1b64c9866 FINISHED;
runtimeb51ca30769bd4406f5350701414f3c48d6a11275;
SHA256c769d7c8da348cb7f9d3a32b69ebea251e53d18fa1e56b64923657e34ec2beea.
Bundletool/signature pass; overlay/SMS absent; storage maxSDK32; min24/target36.
iOS1.3.0(7), Codemagic6b0dd651ae3def2365e74326 archive/export succeeded;
runtime72a6087ea4e47d5e5f5954fa9b6e6c9f283d6e6d;
SHA256a2ffca82eaf1a35d79d8c38f4fa2d77c5f92c793c562eaf60b20e8a33288c79a.
Signed app and share extension have expected identifiers/App Group; app has Apple
sign-in/production push/associated domain and six native languages. Neither target
allows development debugging. Profiles expire2027-07-10. No TestFlight/store upload.

Separate staging APK4a03fcce-99ab-400b-ba4b-668cb9c18920 source88c648b/runtime
99128df428eaacef1be09b5e269982e4100f684d. Cloud Android session01a22fbe exercised
provider entry, six language choices, legacy email login, explicit US/USD setup,
Home and Settings navigation. It reached its35minute maximum before report-screen/
RTL/export/deletion checks. STOPPED verified; session credentials reset; owned auth,
financial data, receipts and coaching cleaned tozero. No personal phone interaction.

Backend staging remainsc7f778f on deployment7f240c6b;71 hosted checks pass. Two new
auth migrations and signup hook are staging-only. Backend candidate8077762 includes
structured report-provider repair;773 full tests plus3 guard cases and latest all5
CI46576946219 pass. Actual December monthly schedule failed provider JSON generation.
Synthetic provider service has no DB/push/domain/schedule and restartNEVER; deployment
e0e4005e exits because its source-service reference supplied no Gemini key. A usable
key must be configured privately before provider acceptance. Production worker711ed73
needs a separate compatible SDK/hotfix; do not import the new auth schema accidentally.
Issue16 remainsopen; no customer batch replay. Issue19 remainsclosed.

Owner approved exact Apple ServiceIDcom.pinegrass.ari.web association/domains/callbacks.
Save attempted, persistence unverified after session expiration. Approval retained;
Apple and Google developer account reverification/manual key entry remain. Existing
email login preserved; legacy reset delivery unverified. No SMTP purchase.

Further gates: precise/denominated legacy AI report context, actual provider/native
report/RTL/export/deletion acceptance, backup/recovery, fluent/privacy/store review,
and financial-market coverage (stillIN/US/GB/AU). Public57 OTA XML/canary gate remains.
Detailed state is in the continuity pack; private artifacts under
D:/Codex/Artifacts/Ari/2026-12-01 contain exact JSON, manifest, signatures and inspections.
