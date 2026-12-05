# Worldwide candidate 5486dbb — physical acceptance in progress

Executed on 5 December 2026 UTC on the authorized OnePlus CPH2467, Android15. Results apply only to this APK and the backend boundary below. They do not certify public production OAuth, iOS, every control or a later corrected APK.

## Artifact and backend boundary

- Source: `5486dbb4606b5cc575c84f034eeee7e14b92ec6d`; EAS build `2fd9ef05-e6b9-4d9a-8447-7cbcf8d2b3a9`.
- APK: `D:/Codex/Artifacts/Ari/2026-12-05/Ari-Acceptance-worldwide-5486dbb-arm64.apk`, 61,184,116 bytes.
- Independently matched SHA256: `0bddcba576727ea0d93b926dc2c3af7fdd16b874c9b6a3d2c16e6af7a5751cff`.
- Separate package `com.pinegrass.ari.acceptance`, version1.3.0(1), OTA disabled, staging API/Auth bindings; signature/CRC/arm64/Hermes inspection cleared by the independent static checker before upgrade.
- Staging API: `4a96a723e4ac4aab050d018b968ee619c5d29dbc`, successful deployment `57daf9de-9401-48c7-a4d6-14cc8e615140`. Coordinator confirmed worldwide rollout enabled and hosted catalog checks passed. This is separate from the phone observations below.
- Private raw device evidence: `D:/Codex/Artifacts/Ari/2026-12-05/device-qa-5486dbb`. Credentials and group invitation code remain in the private fixture vault, never in this report.
- Fresh source inventory: 473 distinct control definitions, 510 event rows, 71 files. Previous candidate77 passes were not copied. See `device-qa-worldwide5486-controls.csv` for exact per-binding evidence and unverified rows.

## Separately requested check: on-device screens, controls and features

| Action | Actual result | Private evidence basenames |
|---|---|---|
| Upgrade and cold launch | Installed only Acceptance, preserving its data. Cold open retained the US staging session and empty USD ledger. Personal Play package/account untouched | 045753986468, 045828782028 |
| US local calendar | Before05:00Z Home shows Friday4December; after05:00Z Home shows Saturday5December. Coordinator/API investigation confirms America/New_York profile zone. These dates are consistent with that zone | 045828782028, 050405171207 |
| Bill decimal regression | Fictional bill amount19.99 stays19.99 in the editor. Save creates USD19.99 due20December monthly; reopening Edit retains19.99 and day20. Hardware Back dismisses the editor without changing the bill | 045951396234, 050034072934, 050105620312, 050111169503 |
| Recurring entry creation | Received/Salary, keypad200.50, Weekly repetition and fictional description save. Home shows exactly one Salary income USD200.50; recurring list shows it active and next12December. Pause/resume/Stop not yet exercised on this APK | 050149609596, 050216943270, 050224166486, 050245710921, 050343931761, 050405171207, 050552409735 |
| Monthly report — FAIL | Home→Monthly shows Report unavailable. One visible Try again leaves the same state. No repeated blind retries. Separate API triage found HTTP200 with correct USD totals but provenance amount200.5000 rejected by the native read validator. Source correction and rebuilt artifact required; no device pass yet | 050432176708, 050446143164 |
| Acceptance auth switch | US signs out, returns to Splash, then dedicated setup-pending JP email fixture signs in to account setup. US transaction left unchanged for report investigation | 050719259485, 050724500916, 050833613401, 050842548821 |
| Worldwide country search | Country field initially unselected and currency disabled. Full list opens; searching Japan produces Japan/JPY. A transient system-notification/keyboard capture interference interrupted one command's post-capture; after keyboard dismissal the Japan result was confirmed. No Back correctness claim is made from that interrupted frame | 050842548821, 050855037198, 050926204821, 051218175206 |
| Japan currency choice | Selecting Japan enables currency choice. Currency modal exposes selected JPY—Japanese Yen; choosing it returns to setup. Currency precision display and other currency rows remain individual pending checks | 051234841489, 051254142477, 051326923718, 051355725894 |
| Report timezone | Setup displays Asia/Kolkata and explains that report dates follow this zone, not the selected country. No global phone timezone changed. Use device zone/Use UTC buttons were not pressed | 051239077458, 051355725894 |
| JP setup complete | Continue succeeds and reaches empty Home. Private structured assertion confirms JPY0 and absence of US Salary/GB ledger descriptions. This proves setup and account isolation, not JPY amount entry | 051359365112, 051409256079, 051413012975 |

## Separately requested check: launch readiness

**Not ready for a device-acceptance sign-off.** Monthly report validation failed on this artifact. The source fix requires a rebuilt APK and physical retest, followed by the remaining monetary and navigation checks. Source/unit-test fixes cannot be relabelled as physical passes.

Current pending priorities:

1. JPY zero-decimal transaction/bill/budget/goal/group input and saved values; invalid fractional input must not silently multiply or round.
2. KW/KWD setup and three-decimal create/edit/totals; BR/BRL setup and localized two-decimal input. Fixtures exist but remain unconfigured until their actual UI paths run.
3. Pause→Resume must retain Salary; Stop must preserve original booked income/entry count while stopping future repetition. Current US Salary remains active and untouched for triage.
4. Successful reports across currencies/periods and correct provenance after the validator fix; exact GBP12.35 old-fixture migration; settled USD group retention; local bills/account isolation after switches.
5. Arabic/Portuguese corrections and RTL wrapping on this exact APK, remaining native Back/Close cases, profile/feedback/delete Cancel/busy paths, owned note/budget regressions.
6. Acceptance-scoped offline/relaunch/reconnect, synthetic share capture/voice denial, populated inbox/conflict actions and export handoff/content checks. No global network/security changes or personal data mutation.

Local controller help confirms network log/dump only, with no app-scoped offline toggle. True NetInfo/network-disconnection acceptance remains blocked. A separately planned coordinator-controlled staging503 maintenance window can verify local queue/retry/exactly-once sync without changing the production network; it is not yet executed and must not be described as physical offline proof.

## Phone availability and privacy boundary

After JP setup, the foreground changed to a personal messaging app before the next Add entry action. The selector failed with `dispatched=no`; no foreign application click or text was sent. Device actions stopped immediately. Root is coordinating exclusive availability with the owner; do not reopen Acceptance until root forwards Ready.

Native notifications can arrive between snapshots. The wrapper now applies strict static-label redaction to every native UI result and withholds dynamic content. Controlled fictional numeric assertions are evaluated privately against specific expected values. Raw evidence is private and is not copied into the repository.

## Local controller recovery

Pinned agent-device0.21.46 used a hardcoded2-second Windows process-identity timeout. Actual built-in lookup timed out at2079ms; the same supported identity API with a10-second budget succeeded at3071ms. The daemon consequently registered without creation-time metadata and local discovery stalled. With coordinator authorization, backed up/hashed the local tool module and changed only its Windows CIM budget to10seconds, retaining all identity checks. Guarded retirement touched only the conclusively owned daemon. A new daemon published process creation time and Acceptance reopened successfully. This changed no Ari source, driver, device security or app settings. Private patch/rollback receipt: `D:/Codex/Artifacts/Ari/2026-12-04/device-qa/controller-timeout-patch.json`.
