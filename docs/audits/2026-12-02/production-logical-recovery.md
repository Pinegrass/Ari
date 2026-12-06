# Production logical recovery acceptance — 2 December 2026

A fresh, consistent, read-only snapshot of production Supabase
`cazigdaoqeoqnqwajibf` was captured before release promotion. `REPEATABLE READ
READ ONLY` plus an exported snapshot kept pg_dump and the private count manifest
consistent. Production application/auth schema and data were not mutated.

Private artifact: `D:/Codex/Artifacts/Ari/restore-2026-12-02/public-auth-migrations.dump`.
Size505,645 bytes; SHA256
`fc40c89f432e18e01bb4232ad2232d200f9cdb444ac905169cc1d1a3a5a93c5e`.
The directory ACL is limited to the current Windows user, SYSTEM and Administrators.
Credentials and customer rows were neither printed nor committed.

PostgreSQL17 restored the archive with `--exit-on-error --no-owner --no-privileges`
into a dedicated container with network `none`, no published ports, two CPUs and
512MB memory. All60 table counts matched:32 public,27 auth,1 migration-history
 table. The restored public schema has0 invalid indexes and0 unvalidated foreign-key
or check constraints. Restore and count/integrity verification took23.88seconds;
this is not a measured application recovery-time SLA. The exact created container
and anonymous volume were removed, and subsequent inspection confirmed absence.
Private manifest/results/cleanup evidence are beside the archive.

A separate read-only production query found0 objects in `storage.objects`; no
Storage object payload existed to copy at that checkpoint. This is a point-in-time
observation and must be reconsidered if object storage begins to be used.

This proves logical application/auth/migration data recovery with count and public
constraint/index checks. It does not prove a byte-for-byte row comparison, full
role/ACL/password restoration, managed PITR, Vault/root-key recovery, auth login
against a restored running service, external provider recovery, off-site redundancy,
or a production restore. Those limitations remain explicit. No provider calls,
notifications or deployment were involved.

Reference: [Supabase database backups](https://supabase.com/docs/guides/platform/backups).
