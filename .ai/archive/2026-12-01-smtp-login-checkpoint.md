# Latest checkpoint — SMTP owner login and worldwide candidates

Read current state and docs/audits/2026-11-30/release-checkpoint.md. Preserve the
canonical dirty repositories; all commits/gh operations use dev@pinegrass.in.

1. Browser: Hostinger owner login prepared in IAB tab4, email filled from owner's
   latest chat reply; needs password and any2FA directly in browser. Owner account
   was supplied explicitly; do not guess accounts or use non-dev GitHub identity.
   Resend tab3 remains dev@ team with domain limit. No Pro purchase, key creation,
   domain/DNS/SMTP mutation. Owner asked why SMTP rather than authorizing20USD/mo.
   Explain confirmation/password-reset delivery, then inspect existing services.
2. Mobile code31f98f9 PR14 passes769tests/all4 CI46469743902 jobs. Chat tags and
   speech recognition honor all six languages; English retains country locale.
   Backend6bbf6df PR27 passes760tests/all5 CI46467692502; docs head5e13172.
   Web6657140 PR7 remains accepted in CI. Drafts remain unmerged.
3. Staging53f51e8a pins6bbf6df and passes60 hosted auth/ledger/goal/language/quota
   checks. Credentials only stdin/memory; scripts verify_hosted_tomo.py and result
   JSON under D:/Codex/Artifacts/Ari/2026-11-30. Zero aggregate auth/profile/financial/
   receipts/changes after cleanup. No additional migration or provider AI/mail call.
4. Android69 FINISHED6533fa3a and iOS7 SUCCESS6b0da88fae3def2365e72de5, both on
   a4269a1 before chat/voice JS. Android AAB metadata/signature and bundletool validate
   pass; JDK verifier emits self-signed/manifest-order warnings, Play acceptance not
   established. Inspect permission rationale (includes SYSTEM_ALERT_WINDOW and old
   external-storage declarations) before final native promotion. No SMS permission.
5. iOS latest IPA is Downloads/Ari (2).ipa; SHAe1a1956fc82ede07110483b8b52ff7b61929aa74f4b0ca9dd4d7e9a9fe2d7448.
   Android AABSHA b30ee221b686189220a62500d611139789a9a6fb547a8a564b7fe11ed231a64d.
   Exact native auth/storage/reports/RTL/export/deletion acceptance remains; physical
   personal-phone tests stay paused. No TestFlight upload or store submission.
6. Store metadata PR15 has six locale drafts, bounded country/finance claims and
   fresh privacy review notes; old copy archived. Do not auto-submit privacy/age/
   reviewer attestations or claim fluent review. Current managed mobile checkout
   is codex/ari-store-metadata, based on coaching branch31f98f9.
7. After SMTP setup, run config gate before one authorized dev@ delivery test;
   confirmation stays on. Never auto-confirm public users, force an OTA runtime,
   expose server receipts to clear RLS INFO notices or replay all-user send jobs.
   Issue19 closed; issue16 monthly scheduled acceptance pending evidence.
