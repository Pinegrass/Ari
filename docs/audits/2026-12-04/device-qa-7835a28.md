# Localized candidate 7835a28 — partial physical acceptance, paused

Observed 5 December 2026 UTC on the authorized OnePlus CPH2467, Android 15. Only the isolated Acceptance package was upgraded. Personal Play Ari and the persistent App Review account were untouched.

## Artifact and API boundary

- Source `7835a28a372cd27475de2937fa23ee2f82ac96ec`; EAS `94fc70fd-faf1-4e59-9823-4a9480d28b71`, finished 08:18:50 UTC. Exact-source CI passed all four checks, as verified by the release coordinator.
- APK `D:/Codex/Artifacts/Ari/2026-12-05/Ari-Acceptance-localized-7835a28-arm64.apk`, 61,248,468 bytes; SHA256 `67b456718c3e0b2035c8f79ed0a05c256114620858ef15397876ef8147c1fa28`.
- Independent static inspection passes ZIP CRC, modern APK signature with the prior QA signing certificate, actual package/version `com.pinegrass.ari.acceptance` 1.3.0(1), exclusively arm64 ELF libraries, staging API/Auth executable Hermes bindings, anon-only staging role-bearing JWTs, no embedded service-role JWT/private-key patterns, OTA disabled, and no production invite links. New localized-name/navigation, setup-draft, sync-note and support-contact markers are present. Receipt: `D:/Codex/Artifacts/Ari/2026-12-05/apk-inspection-localized/qa-apk-static-result.json`. Static presence does not establish their UI behavior.
- Staging API `a73c9133740b9e09b7951144b1958ccafc15406f`, maintenance OFF, worldwide ON, per coordinator health/contract verification. A staging-only CORS deployment `2a88e66d-8c7d-4cf1-97e9-dbaa720bb42e` preserved that source and money/schema/flag state; fixture writes were held until explicit coordinator clearance.
- Fresh inventory: 474 source control definitions, 513 event bindings, 71 files. The adjacent CSV leaves event bindings unverified; earlier APK passes are not copied.

## Separately requested check: actual on-device observations

- Acceptance-only install returned success (082156515447). Independent read-only SHA256 of the actual installed base APK matches the inspected file (`installed-package-hash-pass.json`). No install/security prompt was selected by this agent.
- The existing disposable BR fixture remained logged in. Its profile email was privately matched to the fixture vault; no email/password is included in this report. The fictional BRL12.34 entry remained visible after upgrade. Evidence: 082314566998, 082502872834; `initial-fixture-retention-pass.json`.
- The new Portuguese note is visible on Home: “Último total sincronizado. Pode não incluir alterações pendentes.” This is literal notice visibility, not a new outage/queue-recovery test.

Private evidence lives under `D:/Codex/Artifacts/Ari/2026-12-05/device-qa-7835a28`. Native UI output is strictly redacted; no private screenshots or credentials are committed.

## Pause and pending acceptance

Before the next planned language change, a scroll-to-top command reported zero passes and the English selector refused. A fresh snapshot identified foreground `com.pinegrass.gani`, a different app (082557651121). No calculator button was tapped and no unrelated text was entered. All phone input/relaunch stopped; the coordinator requested fresh owner availability. No remaining test is marked passed.

Pending on this exact artifact: Arabic localized country/currency name search; AU/AUD plus explicit UTC pending setup through real Arabic RTL reload and cold restart; corrected Arabic/Spanish/Portuguese navigation labels; new support/privacy contact UI; additional current-artifact currency/account retention followups. The earlier e3 and 77056 reports retain their own historical results and failures.

## Separately requested check: launch readiness

Physical acceptance is incomplete until the phone is returned and the pending followups are actually executed. This staging email-auth APK does not prove production OAuth, Google Play/App Store publication, iOS behavior or every screen/button/feature. No worldwide production sign-off is claimed.
