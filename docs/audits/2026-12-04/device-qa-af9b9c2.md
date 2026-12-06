# Physical Android follow-up — af9b9c2

## Artifact and environment

Tested only the separate `com.pinegrass.ari.acceptance` staging app on the connected OnePlus CPH2467, Android 15. Source `af9b9c2a4c69ec1c4ef4b808aee7324df2a98345`; EAS `b4985311-f4bb-4f13-94ac-80e7e47d653c`; APK SHA256 `ba57a55d791bc5065b7e3c594c0d0bd8ee6c4e30b583f822a86ba0630a46c2a3`; version 1.3.0(1). The update preserved existing Acceptance data. Read-only SHA256 of the installed base.apk independently matched the inspected artifact. OTA is off. Coordinator cleared staging revision `ace494a`, deployment `402a40b5`, maintenance off.

Physical checks ran on 2026-12-05 from the successful 16:13Z install through the 16:35Z interruption. Private evidence: `D:/Codex/Artifacts/Ari/2026-12-05/device-qa-af9b9c2`. No personal account content, credentials, device serial or foreign URL is included here. Read-only package metadata confirms the separate personal Play app remained1.3.0(73); it was not opened or updated.

## Dashboard result

All 12 focused cases passed: English, Hindi, Spanish, French, Brazilian Portuguese and Arabic, each with Private Mode off and on. The old permanent sync note is absent from each actual default dashboard. The information button opens the exact localized title and generic explanation, contains no amount or identifier, and native OK dismisses it back to Home. OK is the device-locale native label; six separately localized dismissal labels are not claimed.

All six information targets measured at least 48 logical units high (physical pixel bounds divided by 480 dpi / 160). This is an accessibility-tree/bounds check, not a claim about every screen or every display/font setting. Private Mode snapshots contain masking glyphs and none of the known AU amount strings. Planning remains separately accessible. Arabic caused the actual RTL reload; English/LTR and Private Mode off were subsequently restored.

Aggregate receipt: `dashboard-twelve-cases-pass.json`, with individual `dashboard-dialog-<language>.json` and raw private captures.

## Navigation and retained data

The new app Back button on empty SyncReview returned to the selected Accountant tab without hardware Back. Planning returned to Home; Bills, BudgetPlanner, SavingsGoals and Notes opened and returned through their app Back buttons. These are the observed reachable states, not injected loading/error/conflict states.

The AU Monthly MoneyReport loaded after selecting Monthly and retained the fictional AUD income 50.25, spending 12.34, net 37.91 and 2 entries. Budget remained unset; Goals/Bills empty. No financial, group, consent or profile write occurred in this follow-up. Only local language/Private Mode settings changed and were restored.

See [case matrix](device-qa-af9b9c2-cases.csv) for individual artifacts and explicit pending/unit-only rows. Bank/tax fallbacks remain source-regression evidence only because they are not publicly reachable for these free fixtures; no tier/feature flag or guessed deep link was used. Earlier source-bound currency/offline/export/delete/full CRUD passes remain in their original audits and are not silently assigned to af9.

## Interruption and limits

After the successful More-tab action at 16:35:17Z, the next Settings swipe was refused by the foreground guard because Chrome was foreground. No swipe was dispatched and no Chrome content was read or operated. Targeted attribution records a Chrome IntentDispatcher START 16:35:24.286Z from UID 2000 (`com.android.shell`), followed by Chrome's own activity. This identifies the caller package, not a human or a specific automation. No own-app crash/death/start event was observed in the bounded log window; absence is not proof of no crash. The root coordinator instructed holding all further phone input.

Consequently the final cold launch and existing-group Detail Back / AddSharedExpense Cancel follow-ups remain NOT_EXERCISED on af9. No final phone state is claimed after the external launch. Persistent fixtures, QA exports and production personal data were preserved.

This focused acceptance does not establish all 513 earlier inventory bindings, real network-offline behavior, production OAuth/Play signing, iOS behavior, publication or public rollout.
