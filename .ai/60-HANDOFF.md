# Latest checkpoint — 30 November 2026

Read current state and docs/audits/2026-11-30/release-checkpoint.md. Continue cloud
checks; do not retry rejected disk cleanup or download large native artifacts.

1. Backend application8595ec1 and schema/reviewe293074 pass all five CI jobs
   (46399600408/46400652642), including real mobile-store HTTP/PostgreSQL proof.
2. Corrected staging deploymenta488e7eb-b64e-489b-9ca2-1d7e5ac3ae06 passes30 hosted
   checks. Five ledger migrations applied only to staging; final post-hardening
   acceptance again passes30 checks; zero owned fixtures verified. Never deploy f63.
3. Codemagic app6a508855952b7fd937e1b647 now uses dev-pinegrass. User explicitly
   authorized replacing ejjy. Verified Pinegrass/Ari in the repository selector,
   selected codex/ari-ledger-client and loaded its existing codemagic.yaml.
   The misleading Loading branches button is refresh; click the adjacent branch
   name for the actual dropdown. No repository URL, signing secret or native
   build changed. iOS build/acceptance remains; SMTP and coordinated rollout
   requirements still apply. Browser app settings is retained as a deliverable.
4. SMTP owner needs Resend subdomain verification and production Supabase SMTP;
   mirror approved settings securely to staging, configuration-gate first, then
   one controlled authorized dev@ delivery/confirmation. Never auto-confirm.
5. New mobile PR12 CI passes; complete native auth/encrypted-storage/report/RTL
   acceptance and coordinated backend/client rollout. Build68 predates ledger.
6. Reports OTA remains unpublished and XML-advisory-blocked. Never force runtime.
   December1 monthly scheduled acceptance cannot be claimed early.

User chose Codemagic for iOS; physical personal phone stays paused. New commits
must use dev@pinegrass.in. Preserve canonical dirty repositories. No production
release can be claimed from staging, local fixtures or old TestFlight builds.
