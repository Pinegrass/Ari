# Keyboard-fix candidate 77056f7 — physical acceptance

Executed 5 December 2026 UTC on the authorized OnePlus CPH2467, Android 15. Only isolated Acceptance and disposable staging fixtures were used. Personal Play Ari and the persistent Apple review account remain untouched.

## Artifact boundary

- Source `77056f7`, EAS `e89f8992-c623-4a87-866d-772cbabd1f09`, isolated `com.pinegrass.ari.acceptance` 1.3.0(1), arm64, staging API/Auth, OTA disabled.
- APK `D:/Codex/Artifacts/Ari/2026-12-05/Ari-Acceptance-keyboard-77056f7-arm64.apk`; SHA256 `bff54a38db68ccfbde2544359fdaa16cf3b5a9fc4c79d0ad112077b6d43e4154` matched before install and independently against the actual installed base APK afterward.
- Staging API exact `a6952e698d6bf641a456c1c2b488789bbb09d23f`, maintenance OFF, worldwide enabled. Later month-snapshot note source 30b is intentionally absent from this APK.
- Evidence: `D:/Codex/Artifacts/Ari/2026-12-05/device-qa-77056f7`. New frozen inventory has 473 source control definitions, 512 event bindings, 71 files. Only actual current-artifact bindings are attributed in the adjacent CSV; earlier artifact passes were not copied.

## Separately requested check: on-device screens, controls and features

| Scenario | Actual result | Evidence / limits |
|---|---|---|
| Install and preservation | Actual installed bytes match the new artifact; prior fixture session retained after upgrade | installed-package-hash-pass.json, 071659507783, 071709346743 |
| English country search with IME | PASS. Searching BR keeps sheet/results visible above keyboard. Brazil selected on first tap without hiding keyboard | 071846103912, 071914260998; visually inspected country-ime-app-crop.png |
| English currency search with IME | PASS. Searching BRL keeps the radio visible/hittable above the keyboard; first tap selects BRL and closes picker/IME | 071939403349, 071948592370 |
| Country and currency Done | PASS. Done dismisses keyboard while retaining typed query/results | 072021144029, 072055891965; picker-english-ime-pass.json |
| Country and currency Close/Back | PASS. Explicit Close and Android Back sequence (first IME, then modal) allow clean reopen with empty search. Country/currency selection retained | Same batches; English only for full Close/Back sequence |
| Arabic ISO search/IME | PASS for function. Country ISO BR and currency ISO BRL expose results with IME open and select on first tap | 072256889863, 072319421210, 072357662293, 072408725956 |
| Arabic localized names | FAIL. Country query البرازيل and currency query ريال برازيلي return no results. ISO codes find English Brazil / Brazilian Real. Coordinator notified of native display-name fallback gap | 072219192475, 072348357068. No assumption that Node Intl tests prove Android Hermes locale availability |
| Setup language draft | Unsaved BR/BRL selection resets when changing English to Arabic, consistent with the RTL root rerender. Re-selecting works. No financial records existed at that point | 071948592370 before; 072131005249 / 072138107124 after. Reported as setup draft loss, not hidden |
| Arabic BR/BRL setup | PASS. Selected Brazil/BRL, retained device Asia/Kolkata time zone, Continue reached Home | 072538763571, 072559926435 |
| Portuguese BRL entry/report | PASS. Switching Portuguese after onboarding preserves BRL. Decimal-comma keypad entered fictional 12.34; fresh monthly report displays BRL12,34 spending and exactly one entry | 072654986903, 072722041039, 072731656769, 072820462409, 072848298906; br-pt-decimal-comma-report-pass.json |

## Install interruption provenance

Initial controller wrapper cancelled at 110 seconds. Documented local install timeout is 120 seconds; one supported retry with an install-only 150-second wrapper budget returned actual ADB timeout120000ms. Read-only ADB/controller queries remained responsive. No global ADB restart or security setting change occurred.

A privacy-safe app-only visual crop then identified the legitimate Google Play Protect prompt for Ari Acceptance: “Send app for a security check?” The coordinator authorized the one-time scan option, but a fresh snapshot showed the prompt had already disappeared before the agent acted. No stale coordinate/ref was tapped and no security choice was made by this agent. Package lastUpdateTime subsequently advanced to 07:13:35 UTC; independent installed-base SHA256 matched the exact new APK. Install success is established by those bytes, not by the timed-out command. Receipt: installed-package-hash-pass.json.

## Separately requested check: launch readiness

The keyboard obstruction is physically resolved on this artifact. Localized country/currency-name search remains a confirmed defect. Nine confirmed navigation mistranslations were corrected separately in source only: Arabic and Spanish Close, Close profile editor, Sign Out and Sign out; Portuguese Sign out. Catalog/critical-copy tests passed 19/19, scoped test ESLint passed, and JSON integrity proved exactly nine values changed across three locale files with keys/placeholders preserved. A subsequent Portuguese cold restart retained language and the owned BRL12.34 entry (073227275595; portuguese-cold-retention-pass.json). Those copy fixes are not present in the installed 77056 APK and require a later artifact.

The earlier e3 audit separately proves USD all-five reports, JPY0/KWD3 precision, recurring category/history, Arabic cold persistence, staging503 queued writes with independent exact-once server verification, US/GB account/group retention, and Android export save-location/cancel behavior. They remain earlier-artifact evidence. Exports have not been saved/parsed end-to-end. True physical network-offline behavior, production Google/Apple OAuth, iOS acceptance and untouched inventory bindings remain unverified here. No every-button or worldwide-production sign-off is claimed.
