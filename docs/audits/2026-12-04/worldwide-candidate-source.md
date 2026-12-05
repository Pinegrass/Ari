# Worldwide candidate source acceptance

Ari remains free. New accounts use Google/Apple; existing password sign-in is preserved. Public release and native acceptance are still pending.

The candidate adds 257 countries/territories and 153 current tender currencies from the pinned CLDR/SIX registry. Its canonical SHA-256 is `9d68f16901f62671ed97be218223adeeecfd4a1f658584ea1dd7de8cc9a3838d`, identical across mobile, backend and web. Multiple/no-local-tender territories require explicit currency selection. Setup confirms a visible IANA report timezone; existing financial records are never converted or relabelled.

Zero-, two- and three-decimal inputs, group splits, reports, goals, bills, widgets and exports use the recorded denomination. Unsupported profiles stop financial reads/sync while recovery remains reachable. Expanded offline profiles use a separate cache that old clients cannot misinterpret. Unknown legacy bill units remain explicit and cannot prefill an expense. Account switching, deletion, private mode and file/share dialogs retain ownership fences.

The phone audit's recurring-category loss, deletion of booked recurring history and bill `19.99` becoming `1999` are fixed in source. Legitimate note/category/budget ownership failures are fixed and physically retested against the staged API. The onboarding example is scrollable, fits seven digits, and no longer becomes an expense in an unconfirmed currency.

Deterministic report evidence, nudges and insights now honor all six supported languages. Language-specific caches and request guards prevent stale-language results. Critical Arabic, Spanish, French and Brazilian Portuguese copy was reviewed within a bounded set; this is not a full native-speaker certification. English/Hindi legal fallback remains explicit. Tax estimates remain unavailable.

Local mobile validation: **1,122 tests in 105 suites passed**, one pre-existing skipped test; TypeScript, lint and ten release/environment boundaries passed. After that aggregate, the datepicker's maximum was aligned to the same account-calendar day as its default, with focused entry/date checks. Expo compatibility and Doctor 21/21 passed, dependency audit found zero vulnerabilities. Six SDK57 patches are included without changing React/RN or introducing a major SDK upgrade.

Backend local validation: 928 tests plus real PostgreSQL migration, receipt, ownership and worker verifiers. Web: 343 tests, 29 isolated browser cases, TypeScript, lint and production build. See exact source/CI/deployment checkpoints in `.ai/60-HANDOFF.md`; local validation does not substitute for a particular remote head's checks.

Next gates: exact commits/CI; isolated staging API acceptance with disposable zero-/two-/three-decimal accounts; a newly built, statically inspected Android acceptance artifact and physical feature/RTL/offline checks; production-signed Android/iOS acceptance; ordered production schema/backup/cutover and store review metadata. The frozen77 phone matrix does not establish acceptance of this new artifact. Current SDK changes require new native builds; do not force an old runtime fingerprint for OTA.
