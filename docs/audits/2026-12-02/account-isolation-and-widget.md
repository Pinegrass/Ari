# Android account isolation and widget acceptance â€” 2 December 2026

This audit supersedes pending native statements in the earlier native-reports-and-ledger.md.
Only nonce-owned staging identities and synthetic transactions were used. Production
services and customer data were not modified.

## Exercised source and behavior

Sourcefa0622d, APK238bd34f-7903-4584-af13-cc4c7c2d3a11, runtime
c78b062edb09ed750adb42851ac3e5690e8ba2f5, SHA256
6673a701d06a1190083dc0ae6428443db8b9fdbfddaaadd3eaacd453e06ad8ba.
Android1.3.0(72), staging bindings, x86_64 only, OTA/Sentry disabled.

Account AUS/USD had income2000.25 onNovember1, expenses12.34/7.66 inNovember,
and21.45 onDecember2. Home and local rows retained exact cents and correct currency.
December overall budget200 showed21.45 spent/178.55 left. Owned goal300 rendered.
WeeklyNovember26â€“December2 showed41.45 spend,0 recorded income,3 entries/3 days.
December month-to-date showed21.45 spend/1 entry/1 day. FullNovember showed
income2000.25/spend20/recorded net1980.25. Budget CTA/back preserved selected month.
Missing income prompted recording income instead of asserting actual savings.

Launcher widget showedUSD21.45, masked on private mode and logout.
Account BGB/GBP displayed only its9.87 expense. Widget usedGBP with no A values.
Airplane mode plus Wi-Fi off and cold restart preserved only B's own ledger.
Offline Budget Planner and Savings Goals showed safe error/retry states, not A's
budget or goal. After networking restored, password-confirmed B deletion returned
Account Deleted and signed-out welcome. Re-login A retainedUSD rows and budget200.

Updated APK65878a53-fa1b-4280-85c2-88aabc9b42e0 from8cd2992 was installed over the
existing app. Launcher accessibility tree then exposed recordedUSD amounts. Native
A password-confirmed deletion succeeded and returned signed-out welcome; widget
accessibility text masked both amounts. This is user-visible native evidence,
unit-tested local-erasure behavior and independent server absence, not forensic
inspection of the emulator filesystem.

## Findings fixed in source

The first canary exposed missing overall-budget denominator and missing widget
accessibility text, plus ungrammatical singular report counts. Source8cd2992 adds
owner/month-filtered overall limits without category double-counting, actual rendered
amount accessibility labels with privacy masking, no fabricated minimum progress,
strict widget erasure failure propagation and neutral count labels across six locales.

The updated native canary exposed incomplete wiring: Home did not call context
fetchBudgets, and Budget Planner overall saves used API directly. Source58a2053
adds budgets to Home load/pull refresh and routes overall saves/clears through
context. Two regressions cover initial load/refresh and saved/cleared widget state.
All4CI46876748853 pass:825 tests/84 suites plus1 skip, types/lint/audit/config checks.
Eleven focused DataContext cases/types/targeted lint pass locally.
Exact-source APK6b549a29-5eef-4b10-ae09-efbe19959964 building; final native budget/count
verification remains pending.

## Cleanup and scope

Session01a23663-0e48-79bb-86ea-8c4896e2bfaa STOPPED verified; connection dotenv reset.
Both A and B independently Admin404 and0 rows across45 scoped ownership columns each.
Both fixture credential files and duplicate A file removed. Metadata-only receipts
and redacted native event log remain privately under D:/Codex/Artifacts/Ari/2026-12-02.

Six-language signup chooser visible; report API language compatibility uses the
mobile mapping (Hindiâ†’hi, othersâ†’en). Sixteen API owner/currency/period checks pass.
This does not certify fluent translations or provider login. Google/Apple flows,
latest iOS native and Play-signed OAuth remain unverified. No publication performed.
