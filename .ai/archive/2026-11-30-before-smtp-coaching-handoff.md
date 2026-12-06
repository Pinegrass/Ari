# Latest checkpoint — 30 November 2026

Read docs/audits/2026-11-30/release-checkpoint.md. New commits/operations use
dev@pinegrass.in and gh dev-pinegrass. Preserve canonical dirty checkouts.

1. Codemagic iOS signing failure was recursive discovery of a node_modules Xcode
   project. c61d12b scopes use-profiles to ios/*.xcodeproj, strict errors retained.
   Build6b0d9d6eae3def2365e72861 SUCCESS; iOS1.3.0(7), IPA and archive exported.
   Completed GitHub check141990178108 supersedes stale start check141981590658.
   Artifact metadata/embedded entitlements inspected on Windows, not codesign
   validation or an install smoke test. No upload workflow was run.
2. Latest mobile goal source a9612b0 passes757tests and all4 CI46461935915 jobs.
   Backend ea085cd passes743tests/all5 CI46456365002 jobs, plus actual concurrent PG.
   Web6657140 passes143tests/7browser checks/types/lint/build/audit0 in
   CI46461922598. Draft PR13/26/7 are coordinated and unmerged.
3. Isolated staging now pins backend ea085cd deploymentc0993a5c-d530-42f7-9f3f-9f248ab5c6a0.
   Both goal migrations applied after five ledger migrations.54 hosted checks pass;
   zero auth users/profiles/expenses/goals/goal receipts/transaction receipts/changes/
   identities. Fixture script verify_hosted_goals.py and safe evidence live under
   D:/Codex/Artifacts/Ari/2026-11-30. Never replay change-feed backfill on live history.
4. Explicit retry must carry its operation ID even after another tab/action clears
   shared storage. Web Locks + encrypted IndexedDB; mobile platform SecureStore.
   UI refresh uses latest goals, not an older receipt. Historical currency is
   explicit, never inferred. Clients verify contribution-contract before mutation.
5. Owner configures verified sending-domain SMTP in both Supabase dashboards.
   Recheck config gate first, then one authorized dev@ delivery/confirmation test.
   No secrets in chat, no automatic public-user confirmation, preserve root MX.
6. Current iOS7/Android68 are not latest-goal native acceptance. Continue exact-source
   auth/storage/reports/Arabic RTL checks, compatible backend/client rollout and
   store/translation/market review. Keep physical personal-phone tests paused.
   Do not publish old XML-blocked OTA or force runtime; no public release claimed.
7. Monthly scheduled acceptance remains December1 at09IST. Daily/outbox OFF.

Disk space was freed externally; last observed C:38GB/D:71GB available. No cleanup
or deletion performed here. Codemagic build page is retained for the owner.

Issue19 is now CLOSED:48 actual scheduled receipt completions, max gap34.4min;
read-only readiness46462735202 passes all4 checks. Issue16 remains OPEN for the
December1 09IST scheduled monthly-review acceptance; no send job was replayed.
