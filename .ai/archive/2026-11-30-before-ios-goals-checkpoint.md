# Release checkpoint — 30 November 2026

Ari remains free. All new Git authors/committers use dev@pinegrass.in and gh actor
dev-pinegrass. Canonical mobile/backend/web dirty checkouts were inspected and
preserved. This checkpoint does not claim a public release.

## Android and iOS

Android1.3.0(68), EAS ab3b6f9f-b9fd-41b4-8c8d-75be6c781e75, FINISHED on
c332d840eadd71742d300ca83c053fb6bd2fd922. Runtime361b0b2c231df2a48cb3a2be83a989ecd333e553.
This candidate predates the ledger client and has no new native acceptance.
Production EAS paywall flag is false; code also defaults off and skips RevenueCat
initialization in free mode. Six iOS native localizations are configured.

User resumed iOS preparation and requested Codemagic browser use. Workflow
b1420badd93fba4b26a2105129eb3fd1b794e2d1 reuses Pinegrasscm/Pinecert with app
AriAppleLinks20260911 and extension AriShareExtV2; existing assets expire July2027.
The ari_ios group contains API URL, Google web client, Sentry, Supabase URL/anon
and an unused free-mode RevenueCat public key. No secrets were copied or changed.
Codemagic app6a508855952b7fd937e1b647 cannot load repository branches/workflows.
Team connection still displays ejjy; no account switch, permission expansion or
build was performed. Owner must repair access consistent with dev@pinegrass.in.
Existing TestFlight1.3.0(6) is valid beta history, not new source acceptance.
EAS credential validation failed before an iOS job; remote counter advanced to7.

## Ledger client and backend

Mobile source07ea6da1358e27ade90b26067ca3108ac39d71ee, PR12 based on worldwide
PR10. Encrypted account-owned storage, durable immutable operations, server
revisions, bounded change pulls, logout retention, six-language conflict/recovery
review, privacy masking, stale-account read guards and private verified recovery
export. CI passes748 mobile tests plus seven release-configuration checks. CI46399581027 passes all four jobs including audit. No new dependencies.

Backend application8595ec120140d1bcdf4f1188c690dccf84b66bf4, review/schema head
e293074b05c7d9d44bec7e66deed3de9e6929c5e, PR25 based on authPR24.
739tests pass. Immutable receipts, tombstones, custom-category archive and owner
change feed prevent lost corrections and resurrection. Four migrations applied
only to schema-only staging fzrlbodokgisxcyblmhm; no production rows were copied.
Staging sourcef63ca7c deployment69fc5f03-5456-4625-8005-8dc57a12191c succeeded,
but hosted acceptance found a500: native PostgreSQL UUIDs reached JSON receipts.
8595ec1 maps ORM UUIDs to strings; the test type override that hid the mismatch
was removed. A local candidate HTTP server against the exact hosted staging DB
passes31 checks with real provider auth and owned-fixture cleanup, without email.
CI46399600408 adds a two-mobile-store HTTP/PostgreSQL bridge pinned to07ea6da.
All five jobs pass. Corrected hosted deploymenta488e7eb-b64e-489b-9ca2-1d7e5ac3ae06
passes30 checks on8595ec1. Final schema CI46400652642 also passes all five jobs.

Five migrations applied only to staging (run once in this order):
- 20261002053827_transaction_sync_v2.sql:1c9006989b13801b71af8cbc8f68174c2003924e742be5a09962b616e9a7eeb0
- 20261002055338_archive_user_categories.sql:23d65e3ba4bc5552bb48df7cb8a5faa551a42cf22137d3e950113f75910bb16e
- 20261002123000_transaction_change_feed.sql:63a1f859ee2d9d660ab4b32725907ee29aa986b65665372ca8473d4f2b2d33ed
- 20261130095722_server_owned_ledger_writes.sql:4561509c080ab2f6301bf1688b47fd47544c3e2a31851c14bb835728bf440460

- 20261130102952_restrict_client_ledger_schema_privileges.sql:99e2c36fece3d48957cbdc95c44cc21dd6b5718773b96a4d5702c4cfd3aa534f

The fifth forward migration removes inherited TRUNCATE/REFERENCES/TRIGGER and
explicit column REFERENCES grants. Actual anon/authenticated mutation and column
privilege checks are false; server-role privileges were not changed. Existing
SELECT grants are preserved, not newly granted.

Staging advisors:15 INFO server-only RLS tables without client policies, existing
WARN is_group_member SECURITY DEFINER. Do not grant clients access to ledger
receipts/feed internals to remove INFO notices. Initial branch replay remains
MIGRATIONS_FAILED; forward repairs do not prove a clean replay. Never override it.

## Email, reports and production

Both production and staging Auth configs have no custom SMTP; email confirmation
is still enabled, exact website and ari callback allowlist preserved. A read-only
SMTP configuration gate now fails closed. One authorized Nov29 dev@ mail attempt
returned provider email_address_invalid and left no account; cause not established.
User requested setup guidance: verified auth.pinegrass.in via Resend, sender
no-reply@auth.pinegrass.in, smtp.resend.com465, username resend, secret sending
key entered only in Supabase. Preserve Google Workspace root MX. Actual delivery
and confirmation acceptance remain blocked until owner configures SMTP.

OTA report/auth source58657425b14a2201f623e413cfc1bf6d94129ecc remains unchanged:
517tests, exact public runtime84cc28590bb0a1fffcf4a346d97bd40e18faac45 and retained
XML audit blocker. No runtime override or public OTA. Global native build68 uses
a different runtime. Public Play remains57/internal-release.
Web candidate5611f643bc57ca739720b66f4a0a0c94f393b4a8 PR6 passes137tests and4browser
checks; preview ready, new hosted interactions not accepted. Backend live remains
fdd03c4db0871521335c04a24d2c65e76f50f97b; remote mastere714f2b is not live source.
Readiness46377689066 passes actual health/revision/receipt/maintenance checks.
Monthly scheduled acceptance is December1 at09IST. Daily/outbox sending stays off.

## Remaining release gates

SMTP inbox/confirmation; production ledger rollout after accepted client plan;
new native auth/storage/report/RTL acceptance; Codemagic GitHub access and iOS
build; fluent translation/store/legal review; supported financial countries remain
IN/US/GB/AU, so six UI languages do not certify every market. Clients must support
pending email verification before backend rejects old registration contracts.
Ledger v2 backend must be available before the new client consumes its endpoint.
Storage pressure/device recovery and actual public-compatible canary remain open.
Local disks are critically full. Owner chose cloud checks. Automatic approval
review rejected removal of a reproducible dependency backup as blocked by policy;
no cleanup retry or user data deletion followed.


Final post-hardening hosted run on8595ec1 passes30 checks. Aggregate cleanup
confirms zero auth users, profiles, expenses, custom categories, receipts, change
rows and identities in this isolated branch. No mail or AI request was sent.
Schema CI46400652642 on e293074 passes all five jobs; application source unchanged.

Backend documentation head0bbe1c399328172680f6daaa67a97359a8b9415a records these results.


## Codemagic account reconnection

After the owner explicitly authorized autopilot reconnection, the Pinegrass team
integration was disconnected from ejjy and connected through the existing signed-in
dev-pinegrass session. Codemagic confirms GitHub App account(dev-pinegrass).
Pinegrass/Ari appears in the accessible repository list, and codemagic.yaml from
codex/ari-ledger-client loads successfully. The repository remained unchanged.
The Loading branches-labelled icon is refresh; the adjacent branch-name dropdown
lists the release branches. That control had been misidentified as a stuck selector.
No new password/key was created or copied, no signing assets changed, and no iOS
build or TestFlight submission started. The connection blocker is resolved; SMTP,
native acceptance and coordinated backend/client rollout remain required.
