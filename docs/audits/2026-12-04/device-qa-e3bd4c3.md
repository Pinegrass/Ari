# Report-fixed candidate e3bd4c3 — physical acceptance in progress

Executed on5December2026UTC on the authorized OnePlusCPH2467, Android15. Only disposable staging fixtures were edited. Personal Play Ari and the persistent Apple review fixture were untouched. Older77/5486 findings remain separate historical evidence.

## Artifact boundary

- Source `e3bd4c3b1e6d4577ef122e9023057f09b04fc6a6`, EAS `bb92a7a3-4e16-4e64-8af8-98c45a65c0db`.
- APK `D:/Codex/Artifacts/Ari/2026-12-05/Ari-Acceptance-report-fixed-e3bd4c3-arm64.apk`; independently matched SHA256 `729f60fcd0f7960bdeea7feb965875f5079097db60ca0f29be270383f1e1c209`.
- Isolated `com.pinegrass.ari.acceptance`, version1.3.0(1), arm64, staging API/Auth, OTA disabled. Independent static signature/CRC/Hermes inspection cleared before upgrade. Installed while preserving fixture data.
- Backend `a6952e698d6bf641a456c1c2b488789bbb09d23f`, frozen staging deployment initially `9b5423a1-8403-4da5-a63a-4e47de535864`. Worldwide rollout enabled. Coordinator later switched only staging maintenance ON for the explicitly identified503 scenario.
- Private evidence `D:/Codex/Artifacts/Ari/2026-12-05/device-qa-e3bd4c3`; credentials remain in the private fixture vault. Native UI output uses strict redaction. App-only diagnostic crops exclude status/notification regions.
- Fresh inventory:473 source control definitions,510 event bindings,71files. `device-qa-e3bd4c3-controls.csv` attributes only actual exact-artifact actions; prior artifact passes were not cloned. Counts do not imply473distinct buttons or exhaustive execution.

## Separately requested check: on-device screens, controls and features

| Scenario | Actual observation | Evidence basenames/receipts |
|---|---|---|
| Upgrade/cold launch | Only Acceptance upgraded; JP session/onboarded state retained. US/JP/KW fixture switches exercised subsequently | 060220392732,060306167377 |
| USD report regression | Monthly report loads after the trailing-zero read-validator correction. All5period selectors load correct USD200.50income,0spending,1entry. Daily5Dec; weekly29Nov–5Dec; monthly1–5Dec; quarterly1Oct–5Dec; yearly1Jan–5Dec | 060606276358,060654467663; all-five-US-reports-pass.json |
| Recurring category | Pause→Resume→Edit retains Salary and numeric200.50; editor cancelled without mutation | 060840983673,060909257081,060917049740; recurring-category-pause-resume-pass.json |
| Stop recurring history | Cancel preserves active series. Confirm stops future repetition while original Salary remains on Home; monthly income200.50and exactly1entry remain | 061024689473,061048972585,061055495104; recurring-stop-preserves-history-pass.json |
| JPY0 transaction | Decimal key absent. Fictional1234saves, reopens/edits to1235; Home and monthly report retain1235spending,0income,1entry. No US record appears | 061335151880,061412577037,061505296004,061527246651; jpy-create-pass.json,jpy-edit-report-pass.json |
| JPY bill precision | Typing19.99keeps the invalid text and disables Save; no silent1999conversion. Correcting to20allows an owned JPY20bill to save | 061606716102,061657186288; jpy-fraction-rejected-pass.json |
| KW setup | Country search selects Kuwait/KWD; account currency explicitly selected; device Asia/Kolkata retained; Continue reaches Home. Search keyboard obstruction required the workaround below | 062130154033,062134798929,062236002213,062241188431 |
| KWD3 transaction | Keypad accepts1.234and prevents a fourth digit. Save→reopen/edit1.235persists; monthly report shows1.235spending,0income,1entry. No JP/US record appears | 062316108919,062321749987,062356518772,062500061579,062506841957; kwd-keypad-precision-pass.json,kwd-edit-report-pass.json |
| KWD bill precision | Text1.2345remains invalid with Save disabled; correcting to1.234allows an owned bill to save | 062547149108,062808168984; kwd-bill-precision-rejection-pass.json |
| Arabic layout/language | Full monthly label fits, coherent لاحظ تومو badge stays on one line, nudge body is localized and KWD1.235renders with Arabic numerals. Force-close/reopen preserves Arabic/RTL and data. English restored | 062901414678,062937366263,062949788616,063213315758; arabic-cold-persistence-pass.json; private ar-kw-home-app-crop.png |
| Picker keyboard — FAIL | Country search sheet disappears behind Android IME when typing Japan/Kuwait. App-only visual crop confirms dimmed setup underlay plus keyboard, without visible search/results. Currency search typing KWD reproduces the same inaccessible-app-window symptom. Hiding keyboard restores results. Coordinator assigned both sheet fixes; new artifact retest required | 061859477750,061926810851,062156523635; private kw-search-keyboard-app-crop.png |

## Coordinated staging503 acceptance — recovery passed

This tests a server outage, not NetInfo/network disconnection or airplane mode. No phone network settings changed. Root confirmed staging health revisiona695with maintenance=true and `/auth/me`503 before writes. Production network was unaffected.

Baseline KW:one ordinary expense1.235and an owned local bill1.234. Created unique fictional `QA_KW_OUTAGE_20261205_0633` amount2.345once; edited existing expense1.235→1.236once. Home Today updates to3.581. Both rows and edits persist through force-close/reopen while503remains active, with not-synced row markers. No repeated Save was used.

- Evidence:063452887039,063823929861,063916743969,064117885578,064140548025.
- Private receipt:503-cold-queue-preserved-pass.json.
- Root restored maintenance OFF and confirmed health200/maintenance=false on the exact backend. Sync Review showed no entries requiring review. Fresh Home monthly spending and Monthly report both show KWD3.581 with exactly2entries (064503749457,064603390494,064615615611). A further force-close/reopen shows both owned rows once with no not-synced flags, and reopening the report still gives3.581/2entries (065207047517,065219420667). Automatic resume may have synced before manual refresh; no causal manual-retry claim.
- Root independently read staging server rows: exactly2expenses; unique outage description once at2.345, original meal once at1.236; Decimal sum3.581. No financial mutation by that read. Root receipt:2026-12-05/phone-outage-independent-server-verification.json. Device receipt:503-cold-repeat-exact-once-pass.json.

Freshness finding:Home's Today3.581updates locally while Spent this month remains prior server1.235. The monthly card has no cache/stale label; unsynced markers appear on rows. This is a visible consistency/freshness issue, not evidence of server data loss. Private visual evidence:503-totals-app-crop.png, raw064050788319.

## Current-artifact export delivery

All three export controls open Android DocumentsUI save-location chooser and hardware Back cancels back to Export. No folder permission was granted and no external recipient selected. Evidence:070035581832,070056763931,070121819743,070132948897,070213959230,070319573944. This proves chooser/cancel behavior, not file contents or completed file persistence. Earlier generic share-sheet wording was imprecise for this Android save-first path.

## Current-artifact account isolation and retained history

- US after KW: own USD200.50income/1entry, no KW records; local USD19.99bill retained after upgrade/account switch. Existing shared USD10.01expense still present with settled balance. Evidence:065354316966,065409441488,065513721461,065644167703; us-isolation-retention-pass.json.
- GB after US: own GBP12.35spending/1entry, no KW records. The same USD10.01shared expense remains formatted in USD in the GBP profile, and settled balance remains. Evidence:065808367771,065819447426,065907266545; gb-cross-currency-group-retention-pass.json.
- These are read-only retention checks on this APK; original group creation/split/settlement actions remain baseline77 evidence.

## Separately requested check: launch readiness

Device sign-off remains incomplete. Required next:corrected country/currency keyboard behavior on its new verified APK; appropriate cached-summary freshness handling/retest; exports, remaining Back/Close/owned CRUD regressions and critical non-Arabic language paths. True physical network-disconnection testing remains unavailable under the no-global-network-change constraint.

Public production Google/Apple OAuth and iOS acceptance are not proven by this staging email-auth APK. Untouched inventory rows remain unverified. No full every-button or worldwide-production pass is claimed.
