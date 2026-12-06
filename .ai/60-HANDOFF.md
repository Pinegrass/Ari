# Latest handoff - 6 December 2026

Ari stays free. Public worldwide store release is incomplete. Use GitHub actor dev-pinegrass and dev@pinegrass.in for every author and committer. New accounts use Google/Apple; existing password login remains available. No SMTP. Use only the in-app browser for browser UI. New work and artifacts belong under D:/Codex; never use the retired ChatGPT workspace.

**Android 77 passed bounded phone acceptance; public worldwide mobile release still has iOS/store gates.**

Mobile HEAD 8d1b7c7 contains acceptance harness changes only above f4ef3f9. Runtime code remains 3f322e4; native iOS source remains 66d32b0. Actual Play-installed 77 matched the signer and JS, opened Home and weekly/monthly reports, kept optional reports off and retained its owner after cold restart. No error or permanent Last synced total note was observed. Internal release 6 is available; production remains 57. Fresh OAuth, production logout, six-language and push acceptance were not exercised in this phase.

Weekly lock fix d70d229 passed all five CI jobs in 47668246295, including real PostgreSQL isolation from monthly lock 1 and receipt lock 2. Staging API is healthy at d70 (93f3a73c-184b-4251-8ccc-2d3b0ec52ea1). Only production weekly was repinned to d70 (48262ddb-38ae-4a3b-8870-f33accf0e180, Ready). Production API and monthly remain healthy/Ready at bc36967; expected monitor bc is correct. The earlier zero-recipient weekly run used bc. No post-fix manual all-user run or flag change occurred. Outbox remains off. Receipt cron had three HTTP 200 completions with zero checked; readiness 47665089645 passed. Issue 16 remains open and October's exception remains unknown.

Public web 449 remains live and passed actual Google/report/reload/logout read-only acceptance. Worldwide currency catalog remains enabled: 257 countries/territories for v2, four for legacy clients. No new DDL.

Actual iOS 10 IPA/source 66 passed independent static checks and matches build 9's runtime. TestFlight availability is unverified. Apple authentication takeover is pending; no CUA until control returns. Apple privacy is published, 174 territories are free and mainland China is excluded; selected build 7, notes 8 and zero required screenshots are stale.

macOS job 47668152129 proved exact-66 archive provenance but timed out before any flow or screenshot. Its simulator, owned fixture and two temporary secrets were cleaned up; 6/2/2 record hashes were unchanged and deletion returned Admin 404/49 zero checks. Both hosted EAS simulator sessions stopped and their old fixture was deleted. New instrumented job 47669605012 at exact 8d1b7c7 on codex/ari-ios-worldwide-ui has a new temporary fixture and two owned secrets. Prepare passed; capture was in progress at the latest observation. Root must verify hashes and remove those secrets/fixture after the job becomes terminal. No new normal iOS flow pass is claimed.

OTA compatibility is resolved without overrides: unset EXPO_UPDATES_CHANNEL for Android cd61, set production for iOS a2da, with production environment and separate platform commands. No publish until source 66 normal iOS flow passes. Preserve the old working iOS recovery. Separate Acceptance09 lacks native Firebase identity; the frozen dedicated QA/native-build plan is required before physical push. Do not use the production token.

Read 20-CURRENT-STATE.md and the checkpoint for exact sources and receipts. Original paid-96 failure/calls and old frozen evidence are immutable. Cache cleanup was blocked by policy; no equivalent retry. Root owns browser, cloud and Git; only the assigned phone agent controls the device. Never store credentials, private phone details or fixture emails in Git.
