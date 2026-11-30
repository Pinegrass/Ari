# Active task — free worldwide release and compatible reports OTA

Ari is free; EN/HI/ES/FR/PT-BR/AR. New Git commits and operations use dev@pinegrass.in
with gh dev-pinegrass. No public OTA, store submission or production DDL this run.
Android68 finished (c332d84); Codemagic iOS preparation resumed but repository
branches do not load and shared integration shows ejjy. Existing signing assets
and ari_ios variables are present. Owner connection repair and SMTP setup pending.

Mobile ledger07ea6da PR12 / backend8595ec1 PR25 are separate coordinated candidates.
Mobile CI46399581027 passes748 tests and all four jobs. Backend739 tests and all
five jobs pass in46399600408 and46400652642, including the pinned mobile HTTP/PG
bridge. Corrected hosted8595ec1 passes30 checks; fifth grant-hardening migration
applied only to staging. Backend review/schema heade293074. Production unchanged.

OTA report/auth5865742 stays compatible with public57 runtime84cc2859 and blocked
by retained XML audit/native canary. Web5611f64 PR6 is unchanged. Backend production
fdd03c4 unchanged; latest actual readiness46377689066 passes. Monthly acceptance
December1 at09IST remains future. Confirmation stays enabled; no SMTP configured.
Full evidence and migration hashes: docs/audits/2026-11-30/release-checkpoint.md.
