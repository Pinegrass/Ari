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
Exact-source APK6b549a29-5eef-4b10-ae09-efbe19959964 FINISHED. Final native budget/count
verification passed; see the exact-source follow-up below.

## Cleanup and scope

Session01a23663-0e48-79bb-86ea-8c4896e2bfaa STOPPED verified; connection dotenv reset.
Both A and B independently Admin404 and0 rows across45 scoped ownership columns each.
Both fixture credential files and duplicate A file removed. Metadata-only receipts
and redacted native event log remain privately under D:/Codex/Artifacts/Ari/2026-12-02.

Six-language signup chooser visible; report API language compatibility uses the
mobile mapping (Hindiâ†’hi, othersâ†’en). Sixteen API owner/currency/period checks pass.
This does not certify fluent translations or provider login. Google/Apple flows,
latest iOS native and Play-signed OAuth remain unverified. No publication performed.

## Exact-source follow-up accepted

APK6b549a29 on58a2053:61570430 bytes, SHA256
47864b5dd7847eac42a1d3bce23438551bbc9ec0638a3149c4c9909822e60e06,
runtimec78b062edb09ed750adb42851ac3e5690e8ba2f5. ZIP integrity andx86_64-only
libraries verified. Decoded manifest confirms packagecom.pinegrass.ari,
version1.3.0(72), OTA disabled and no overlay permission. apkanalyzer prints an
unescaped JSON metadata attribute, so literal metadata checks were used rather
than treating its output as well-formed XML.

Fresh owned US/USD identity had one21.45 expense onDecember2, overall budget200,
suppressed alerts. Home login hydrated the budget without opening Budget Planner.
Launcher screenshot and accessibility tree show21.45/200; progress matches the ratio.
Planner edit300 immediately updates launcher to21.45/300. Clear removes denominator
and progress fill. Neutral weekly label reads Entries:1 · Days with activity:1.
Home Monthly shortcut selectsDecember1–2 and back returnsHome. Private mode masks
report and launcher amounts including accessibility text.

Password-confirmed native deletion returned Account Deleted then signed-out welcome.
Independent Admin404/45 scoped owner columns all0. Credential file removed.
Session01a236a7-f77b-7108-8469-74f8da7e6793 STOPPED verified, connection reset.
No canary fixture/session remains. Private widget-native-events.jsonl, screenshots,
APK/manifest/hash/cleanup receipts retained outsideGit. Actual provider and latest
iOS checks remain separate gates; this acceptance APK is not a store artifact.
