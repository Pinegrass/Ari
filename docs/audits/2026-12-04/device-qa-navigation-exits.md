# Registered stack-route exit audit — 5 December 2026

The coordinator requested all remaining navigation blockers before final Android/iOS builds. This is a source and automated-navigation audit, not a claim that every route or state was exercised on a phone. The old installed Acceptance APK remains source7835; phone input is paused safely on its Sync Review screen.

`MainNavigator.tsx` declares 25 stack entries. Paywall is conditionally unmounted when paid plans are disabled, leaving 24 registrations in the current free build. All 24 were inspected, including legacy bank destinations and the hidden but registered tax route. The existing React Navigation library and UI Button are reused; no dependencies, feature flags, tier rules, bank requests or financial operations were changed.

| Registered route | Exit across route states after this change | Evidence boundary |
| --- | --- | --- |
| Tabs | Persistent Home/Accountant/Tomo/Settings tab navigation; hidden Transactions remains reachable with the tab bar | Existing source, prior attributed device checks |
| AddTransaction | Explicit Cancel before all form/error/saving content; category/note/date sheets retain their dismissal handlers | Existing source; prior exact7835 form checks |
| Accountant | Explicit Back when standalone; persistent tabs when embedded | Existing source |
| SmartLedger | Header Back before loading/error/empty/filtered content | Existing source; prior device navigation/filter checks |
| SyncReview | New fixed accessible 48px Back above scrolling review content | Earlier source fix; real stack/tab tests cover empty/loading/conflict/error |
| BudgetPlanner | Header Back before loading/error/empty/content; editor overlays and Android requestClose remain | Existing source; physical0f budget lifecycle |
| SavingsGoals | Header Back before loading/error/empty/content; editor/contribution overlays remain | Existing source; attributed phone CRUD |
| TaxEstimator | New accessible Back on the registered TaxUnavailable implementation | New source; real route returns to Accountant, no estimator enabled |
| PnlReport | Header Back exists in loading/error/empty/content branches | Existing source inspection and report regression suite |
| TodoNotes | Header Back; editor Close and requestClose | Existing source and exact7835 phone checks |
| Bills | Existing header Back now has explicit button role and expanded hit area; editor requestClose remains | Semantic fix; prior phone Back was a labeled group, not falsely relabeled as new-button acceptance |
| RecurringPayments | Header Back before all list states; action modal and stop-confirmation dismissal remain | Existing source; attributed phone lifecycle |
| DailyHeatmap | Header Back before loading/error/content | Existing source and attributed phone month checks |
| PeriodicReports | Header Back before all async/report states | Existing source and attributed phone reports |
| NudgeInbox | App Back precedes loading/error/empty/content | Existing source inspection |
| Planning | App Back before loading/privacy/form/request-error content | Existing source; attributed phone planning lifecycle |
| InviteFriends | Header Back precedes loading/error/content | Existing source inspection |
| Groups | Header Back precedes loading/error/empty/list and inline create/join forms | Existing source inspection |
| GroupDetail | New fallback Back for loading/error/currency rejection; loaded header Back now has role/label and 48px target | New real-route checks return to group list without settlement/currency writes |
| AddSharedExpense | New fallback Back for loading/error/unknown or unsupported currency; normal Cancel now has role/label and 48px target | New real-route checks return to group without saving the unsubmitted draft |
| ShareCapture | Existing always-visible Dismiss now has explicit button role/label | New real-route loading/error/parsed checks return without a ledger write |
| LinkBank | New Back in loading/error/disabled branches; existing Back in enabled content | Real route tests return to Settings without creating consent or importing |
| LinkBankConsent | New Back while awaiting approval; normal form already has Back | Real route test enters mocked waiting state, returns to LinkBank and confirms local polling cleanup; no real bank call |
| LinkBankConsentDetail | New Back in loading/error branches; existing Back in loaded content | Real route tests return to LinkBank without importing |
| Paywall (not registered in free build) | Excluded from this change because the parent gate is false | No billing/tier/feature change; no paid-flow acceptance claim |

## Regression evidence

`SyncReviewNavigation.test.tsx` uses the real NavigationContainer, StackRouter and TabRouter with Tabs(Accountant) -> SyncReview history. The old screen failed for a missing Back button; four states now return to the intended tab without resolving, recovering or flushing review entries. Existing five recovery tests still pass.

`FallbackNavigationExits.test.tsx` uses the same installed real navigation primitives, replacing only native chrome and external service/presentation dependencies. Its initial bank/tax baseline reproduced seven missing-Back failures while three existing-success paths passed. The expanded suite covers bank loading/error/disabled/enabled, consent form/waiting with polling cleanup, bank-detail loading/error/loaded, registered tax exit, group detail loading/error/rejected currency/loaded, shared-entry loading/error/unknown currency/unsupported currency/loaded draft cancellation, and capture loading/error/parsed dismissal. No real provider or bank request is made by these tests.

Final scoped run: **51 tests in 6 suites PASS**: FallbackNavigationExits, SyncReviewNavigation, SyncReviewRecovery, SecondaryFailureStates, GroupSettlementSafety and ShareCaptureScreen. TypeScript and scoped ESLint pass with no warnings. No financial handlers, request parameters, feature gates, entitlements, provider endpoints or country/currency contracts changed. The React checklist review found no new effects, subscriptions, asynchronous state, dependencies or shared mutable runtime state.

## Exact review scope and remaining physical work

This followup changes LinkBankScreen, LinkBankConsentScreen, LinkBankConsentDetailScreen, TaxUnavailableScreen, GroupDetailScreen, AddSharedExpenseScreen, ShareCaptureScreen and BillsScreen, plus the new FallbackNavigationExits test. The SyncReview fix was already committed separately by the coordinator. This agent made no Git commit, cloud build, deployment or publication.

A rebuilt APK still needs accessible Sync Review Back -> Accountant; shared-group Back/entry Cancel with retained balances; Bills Back button; and any safely reachable fallback/capture exit checks. Bank waiting is tested with mocks and remains unverified against Setu; Setu must stay disabled. Tax is hidden from the public launcher. Capture requires an explicitly Acceptance-targeted fictional share, never personal SMS or an ambiguous production scheme. The old7835 matrix stays attributed to its own artifact and is not copied as new-build acceptance. Phone input resumes only after coordinator clearance and verified artifact inspection.
