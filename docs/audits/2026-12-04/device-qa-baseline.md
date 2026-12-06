# Connected OnePlus QA — baseline and acceptance ledger

This document records the older Play73 baseline. Subsequent isolated candidate77 physical checks, successful navigation retests, backend-bound fixes and current remaining blockers are in [device-qa-candidate77.md](device-qa-candidate77.md). Pending language in this historical baseline is not the latest candidate status.


Date: 2026-12-04. Device: owner-authorized OnePlus CPH2467, Android 15.

## Artifact boundary

The independently inspected installed package is `com.pinegrass.ari`, version `1.3.0`, versionCode `73`, installed by `com.android.vending`. This is the existing internal Play artifact based on `3970b61`. It does **not** validate newer source, interactive AI permissions, scheduled AI consent, or the fixes below. Public Play rollout remains a separate release decision.

The active personal account was preserved. No financial record, group, goal, category, bill, note, provider identity or account was created, edited or deleted. No financial context was deliberately submitted to an AI provider. No sign-out, data clear, uninstall, store rating, feedback submission or sharing of an export occurred. Private Mode was enabled temporarily for navigation; language was returned to English after the six-language selector smoke check. At baseline closure, English was selected, Home was visible, the original Private Mode preference (off) was restored and the controller session was closed. Evidence: `172942505004`, `172951910635`, `172954950893`, `172958772832` private JSON captures.

Raw device evidence is private under `D:/Codex/Artifacts/Ari/2026-12-04/device-qa`. No personal record values, account email, credentials or personal screenshots are included here.

## Separately requested check: every-screen and every-control study

The companion `device-qa-routes.csv` lists 46 navigation, conditional, local-view and modal surfaces and their required actions. `device-qa-controls.csv` inventories 463 event-bearing JSX/native-dialog/action definitions and 497 event bindings across 70 source files frozen at candidate source `77f912c`. These are **source definitions**, not a claim of 463 distinct runtime buttons or completed tests. Shared controls, dynamic lists, conditional errors, native dialogs and feature gates require separate runtime scenarios. Known static mapped options are included in the control matrix; data-dependent rows need disposable fixture records.

The refreshed inventory matches frozen source `77f912c102e3dcfb2799c25b852377d297fb315f`. Subsequent app changes require a new source/artifact comparison before continuing acceptance.

Every exact-candidate device acceptance cell starts `NOT_EXERCISED`. This prevents successful traversal of an older installed build from silently becoming acceptance of unbuilt source. Legacy `BudgetScreen`, the dormant calculated tax screen, disabled paid plans and inaccessible bank linking are marked separately from active customer surfaces.

Observed on Play 73:

- Home opens with retained session. Hide amounts masks Home amounts and transaction accessibility values. Private preference remains active through tab navigation and language reloads.
- Accountant's 11 visible module cards open their expected screens after scrolling. Its Trends & Insights card opens the routable Transactions tab. Show trends reveals the chart area with supported amounts masked. Personal-row edit/delete and search/provider parsing were deliberately not exercised.
- Smart Ledger opens; Show filters expands; previous/next month work; Android Back returns to Accountant. Report entry produces a date-filtered Ledger and Back restores the report.
- Sync review renders its genuine empty state. Conflict resolution remains untested without a conflict fixture.
- Budget Planner, Bills and Savings Goals open their empty states and new-item editors. Their editors dismiss without creating records. Financial submission and later edit/delete remain untested.
- Reports switch between daily, weekly, monthly, quarterly and yearly periods. Previous period and Current period work. Private Mode displays masked summary amounts and suppresses personal analysis. Report → Review entries → Ledger → Back → Report → Back → Accountant preserves the return path.
- P&L opens with masked supported summary amounts. Daily Heatmap opens; previous/next month work with supported amounts masked. Chart correctness and populated row interactions await fictional acceptance fixtures.
- Shared Expenses opens; Create group and Join by code reveal the expected forms. No group was created or joined. Existing group detail, split and settlement actions remain untested.
- To-do Notes opens; All/Active/Done/Pinned filters can be pressed in the empty state. The new-note editor opens; native Back failure was reproduced below. No note was saved.
- More opens; language choices English, Hindi, Spanish, French, Brazilian Portuguese and Arabic can be selected. Arabic reload returns to Home with session and Private Mode retained; returning to English reloads successfully. This is a selector/reload smoke check, **not** translation or visual layout acceptance across every screen.
- Recurring Payments renders the empty state. Invite Friends and the UPI editor open. No referral sharing/application or UPI save was performed.
- Privacy Policy and Terms open; their Hindi/English legal language switches work and header Back returns to Settings.
- Help & Support opens; all seven FAQ questions expand, previously open answers collapse, and the first question's second press explicitly collapses its answer. Header Back returns to Settings. External email/website actions were not opened. About opens and reports the installed app up to date; no manual OTA installation was requested.

## Reproduced navigation defects and fixes

| Defect | Exact reproduction on Play 73 | Candidate correction | Verification |
|---|---|---|---|
| Notes modal ignores Android Back | Accountant → To-do Notes → Add Note; first Back hides keyboard; subsequent Back leaves editor open | `TodoNotesScreen` adds `Modal.onRequestClose` and a localized accessible Close button | Focused native modal-event regression passes; physical candidate recheck pending |
| Country modal ignores Android Back | More → country selector → Android Back; selector remains open; Close works | `CountryPicker` routes `onRequestClose` to existing dismiss action | Both full and compact picker regressions pass without `onChange`; physical candidate recheck pending |
| Category modal ignores Android Back | More → Manage Categories → Add Custom Category → Android Back; editor remains open | `ManageCategoriesScreen` adds `onRequestClose` and localized accessible Close button | Focused create-form cancellation regression passes; physical candidate recheck pending |
| Settings local view Back navigates to Home and leaves stale local view | More → Set UPI VPA → Android Back → Home → More; UPI editor returns instead of Settings main | Reported to coordinating agent owning Settings; focused screen-aware Back handling required | Older-artifact defect reproduced; candidate check pending |

Private raw evidence basenames: Notes `171339908156`, `171349797479`, `171352734472`, `171403965436`; Country `171810300708`, `171818347553`, `171841003514`; Categories `172213461790`, `172221220059`, `172223680861`; Settings local view `172054443121`, `172104148452`, `172117250344`. Each is a `-private.json` file in the private evidence directory.

Source changes owned by the device QA agent: `src/screens/TodoNotesScreen.tsx`, `src/screens/ManageCategoriesScreen.tsx`, `src/components/CountryPicker.tsx`, and `src/screens/__tests__/SecondaryNotesCategories.test.tsx`. No commits were made by this agent. `npm test -- --runInBand src/screens/__tests__/SecondaryNotesCategories.test.tsx` passed 7/7 tests. ESLint passed on those four changed files. These are useful regression checks, not device acceptance.

## Separately requested check: launch readiness

This device baseline is **not sufficient for worldwide release**. A separate staging-only arm64 acceptance APK, separate package, disposable US/USD and IN/INR accounts and the matching candidate backend are being prepared by the coordinating agent. Acceptance must exercise the matrix with fictional data: creation/edit/deletion, offline synchronization, cross-account isolation, currency boundaries, recurring entries, group splits, goals/contributions, export, consent denial/revocation, bounded synthetic AI cases and account deletion cleanup. Native Google/Apple login on store-signed production artifacts and iOS device coverage remain separate gates.

Account-country support is also narrower than the worldwide request: `AccountSetupScreen` explicitly lists India, United States, United Kingdom and Australia; `SUPPORTED_COUNTRIES` contains only IN/US/GB/AU. The formatting fallback called Global is not selectable. Six language choices therefore do not establish support for each language's home-country currency. Worldwide store availability and this account-country limitation require an explicit release-scope decision; they must not be conflated with translation smoke coverage.

Do not mark any untested screen or control as passing merely because a source unit test, route registration, previous build or prior-session report passed. Store compliance, provider production audience/configuration, store metadata, privacy declarations, account deletion, signing, Android delivery and iOS review must be combined with the separate launch audit before release.

## Controller reliability

Initial agent-device open failed with startup-stalled/registration-busy. The newly spawned owned daemon was identified by PID/start time/command, stopped in isolation and retried successfully. ADB continued to report the device connected. No unrelated process or Windows UI was controlled. This is host automation reliability evidence, not an app defect.
