# Candidate 77f912c — isolated physical acceptance (in progress)

This is a separate staging-only Android acceptance run. It is not production or final worldwide acceptance. New worldwide currency work started after this APK was frozen; do not attribute its results to later source.

- Artifact: EAS `beb091cc-4ef5-4c01-8e36-18bfcd2cac19`, source `77f912c102e3dcfb2799c25b852377d297fb315f`.
- Package `com.pinegrass.ari.acceptance`, version 1.3.0(1), arm64. SHA256 `14a0b0d4e739756363d77384b9c1c8bc5688148c648348c73851a152bf54784a`.
- Independent static inspection passed signature, package isolation, arm64 ELF, staging API/Auth/public-anon bindings and OTA disabled before installation.
- Installed alongside personal Play Ari; personal package/account preserved. All records below are fictional disposable staging fixtures.
- Raw evidence: `D:/Codex/Artifacts/Ari/2026-12-04/device-qa`, private `*-private.json` files. Credentials are injected privately and withheld from reports.

## Separately requested check: on-device screens, controls and features

| Surface/action | Actual observation | Evidence basenames |
|---|---|---|
| Installation and first launch | Separate acceptance package installed and opened to first-run onboarding | 174906002858, 174934028422 |
| Onboarding | Next advances both intro pages; demo amount entry, seven-digit limit and Create account path exercised. Demo prefills subsequent first entry, without automatically creating a record. Possible large-amount keypad/footer overlap remains a hypothesis requiring reproduction; no pass claimed for every key. | 174957689510, 175005199526, 175016068686, 175029720063–175057532779, 175111821195, 180053757693 |
| Existing email login | Dedicated GB fixture signs in through Existing email account. Password remains masked. Provider sign-in is not tested on this acceptance package. | 175142598766, 175151729570, 175202868225, 175232757134, 175240042152 |
| Notification denial | Android requested notification permission before country setup. Denying Acceptance permission leaves setup usable. Personal package permission unchanged. This is an early-prompt UX finding, not a server-push consent assertion. GB/AU setup fixtures did not have pre-saved server notification preferences; US/IN did. | 175312159591, 175329528178 |
| GB country setup | Continue disabled before selection; country picker lists the four supported countries; native Back dismisses without selecting; reopen/select GB/Continue reaches Home with GBP | 175341554354, 175344540668, 175354649178, 175357473036, 175401586561 |
| Notes modal Back | New Note exposes accessible Close; Android Back dismisses editor, then subsequent Back returns Accountant | 175436099650, 175439120065, 175441850943 |
| Category modal Back | New Category exposes accessible Close; Android Back dismisses without creating; next Back returns Settings | 175830095008, 175833176396, 175836757091 |
| Seven Settings local views | UPI, Categories, Export, Privacy, Terms, Help and About open; Android Back returns Settings main. Batched cases also wait for visible Settings text. This verifies navigation only, not all internal actions. | 175536054279, 175539684358, 175637614531, 175721804759, 175736183150, 175836757091 |
| Notification preference save | GB push checkbox switched off; Save gives Saved. OS notifications remain denied. | 175903952119, 180004574617, 180006819820 |
| Scheduled AI permission | Default Off. Enable displays financial-context/provider notice. Cancel remains Off; Allow saves On; Turn off saves Off. Final state Off. No scheduled job/provider-call claim is made from device UI alone. | 180010848187, 180021926614, 180032535548, 180036026391, 180039626923, 180049375168 |
| Decimal manual entry | Cleared fictional onboarding prefill; keypad builds £12.34. Zero disables Save. | 180105521727–180142227450 |
| Per-request AI Cancel | Typed fictional description; Suggest with AI opens disclosure; Cancel preserves manual entry. No interactive Allow chosen. Provider network absence is not inferred solely from UI. | 180202885223, 180217408350, 180230039776 |
| Create transaction | Save returns to prior Settings state; Home then shows fictional description and £12.34 spending | 180233253606, 180236327830, 180309811927, 180319432894 |
| Edit transaction | Existing fictional row opens Edit entry; keypad changes £12.34 to £12.35; Update persists; Home reflects £12.35 | 180335365172, 180338313453, 180341320728, 180344222090, 180358987645, 180401814362 |
| Weekly report | Server-backed report shows one entry, £12.35 spending and −£12.35 net; suggestion correctly says no income was recorded | 180408685640 |
| All report periods | Daily/monthly/quarterly/yearly select expected date ranges; prior year switches to 0 entries and £0 totals with an honest empty-review suggestion; Current period restores the recorded £12.35/one entry | 180521791267, 180525796942, 180529407068, 180533831434, 180537402929, 180606697574 |
| Recurring income creation | Received keypad records £200.50, Salary, weekly repetition; recurring view shows next 11 December. Report counts it as income and shows £188.15 net, two entries | 180641622182, 180645409080, 180707769051, 180728292274, 180805153039, 181049029457 |
| Recurring pause/resume — FAIL | Pause and Resume persist state, but both clear the category. Edit then shows Uncategorized instead of Salary. Cancelled the editor without saving. Frozen source passes `patch.category ?? null` on a partial pause patch; coordinating agent has fixed source and added a meaningful regression, awaiting later artifact retest | 180821977641, 180834652320, 180858807697, 180924150194 |
| Stop series — history-loss finding | Cancel deletion preserves the repeating entry. Confirm Stop removes it. The previously counted £200.50 received entry disappears from the report (income £0, net −£12.35, one entry), despite the confirmation promising past entries stay. Sent to coordinator for correction; no pass claimed | 181157357202, 181211287279, 181221596806, 181231858650, 181249035498 |
| Goal form | Empty submission gives required-name validation; corrected inputs can be reached and submitted after scrolling. All eight icon radio options expose and update selected state. Fictional GBP goal target 1,000 creates successfully | 181343221808, 181400772662, 181407911358, 181446615299–181517297014, 181611697655, 181615728535 |
| Goal contribution | Adding fictional 25.75 saves as GBP, shows 25.75 / 1,000 GBP, 974.25 GBP remaining and rounded 3% progress. Overall budget spending excludes this goal adjustment; goal edit passed separately below. Goal delete and cross-account checks pending | 181625559754, 181639906492, 181648039283 |
| Goal edit | Target 1,000→1,200 and target date 2027-01-31 persist; saved 25.75 GBP and Emergency icon are preserved | 181942919463, 181946975381, 181954646999, 182020715693 |
| Overall budget | Set GBP100; recorded spending remains12.35 and remaining87.65. The25.75 goal adjustment does not inflate budget spending | 182202441841, 182222002239 |
| Category budget | All nine category radio choices update selected state. Food budget20 creates with spending12.35, remaining7.65 and62%; editing limit25.50 gives remaining13.15 and48% | 182309138095–182334486615, 182355811382, 182430483055 |
| Budget month isolation | Next January2027 is empty/unset; previous/current December restores its exact budget and overall amounts | 182440577962, 182444827787, 182448642118, 182452975408 |
| Budget delete — FAIL | Cancel preserves budget; Confirm shows Could not delete budget. No retry. After read-only pull refresh, Food limit25.50 still exists. Preserved fixture for server investigation | 182504112790, 182515260824, 182519069994, 182523065039, 182630008109, 182640960275 |

| Surface/action | Actual observation | Evidence basenames |
|---|---|---|
| Note create and filters | Fictional note saves title/body, High priority, pinned state, due date 2027-01-01 and time 09:30. All/Active/Pinned show it; Done hides it. Color alternatives and delete remain untested | 183050289500, 183407982683–183419357755 |
| Note update — FAIL | Unpin and Done each show Could not update note. Your change was not saved. Dismissal restores the original pinned, active note. No repeated writes after coordinating the server-side UUID-owner fix | 183120384822, 183300497924, 183404644145 |
| Bill fractional input — FAIL | Typing 19.99 silently becomes 1999. The wrong draft was cancelled without saving. Frozen source strips non-digits and parses integers; fractional money needs correction before worldwide release | 183736041231, 183848023020 |
| Bill integer CRUD | Fictional bill creates at GBP20, due day15, monthly; edit saves GBP25, due day20, one-time. Delete Cancel preserves; Confirm returns to empty state | 183932980252, 184106033114, 184130629712, 184137781654 |
| Tomo disclosure Cancel | Cancel preserves the typed fictional draft without sending it through the chat UI | 184336992779 |
| Tomo deterministic response | Explicit Allow on a fictional spending question returns recorded GBP12.35 spending and missing-entry disclosure. Source uses a deterministic response for this question; it is not evidence of a provider response | 184428112565 |
| Tomo provider path — BLOCKED | Explicit Allow on one generic fictional money-habit question gives a connection error. Coordinator confirmed staging lacks a provider key; configuration and new deployment are pending. No more provider queries until coordinator clears them | 184652881156 |
| Local midnight | Home changes to Saturday 5 December, Today spending zero, month spending GBP12.35 and fictional row Yesterday; these are mutually consistent | 184937174390 |
| Planning | Fictional cash1000.25, protected reserve100.10, obligation250.15 due20December and payday31December save after completion acknowledgement. Preview shows GBP650 remaining and GBP24.07/day. Delete planning inputs clears the form and estimate | 185238941500, 185423604782 |
| Updates inbox | Opens to genuine empty state. Read/dismiss/filter/link actions need a populated disposable fixture | 185454758913 |

## Frozen-source inventory and coverage limits

The control CSV comes from `git show 77f912c`, rather than the changing worldwide working tree. It inventories 463 distinct source control definitions, 497 event bindings and 70 files. Each definition has a unique file:line:column `control_id`; multiple event rows may belong to one control. Mapped controls can represent several runtime buttons, and lifecycle events are also recorded. These counts are not a claim that 497 buttons were tested.

`candidate77_result` and `candidate77_evidence` record only explicitly attributed actions. `NOT_EXERCISED` includes actions not yet individually attributed, even where a route-level observation exists. Results for personal Play73 in the baseline document are separate. A new worldwide APK needs its own control IDs and evidence; this frozen matrix must not be relabelled as its acceptance.

## Staging migration hold

At the coordinator's request, stopped fixture writes and force-stopped only `com.pinegrass.ari.acceptance`. Its authenticated session and fictional fixtures remain preserved for pre/post migration comparison. No logout, fixture deletion or personal Play operation occurred. Closure evidence: `185758077663-private.json`. The coordinator subsequently cleared both migration/deployment and the one bounded provider retest; results follow below.

## Follow-up: same APK against staging API 086a3f5

After the coordinator confirmed additive monetary migration and exact-source deployment, resumed the same GB session. Client source remains 77f912c; these results do not validate the later worldwide client. Historical failures above remain recorded at their original backend boundary.

| Retest | Actual result | Evidence basenames |
|---|---|---|
| Preserved data after upgrade | Relaunch preserves fictional GBP ledger amount12.35, overall budget100, Food budget25.50 and the original pinned/active note before mutation | 190704612713, 190722333525, 190814208185 |
| Budget delete | Confirm deletes category budget; pull refresh retains empty December category budgets and preserves overall budget100 | 190737565992, 190749287995 |
| Note Unpin/Done | Both updates succeed; refresh preserves unpinned and completed states | 190824487387, 190827833574, 190832555336 |
| Note edit/delete | Rename and High→Low priority persist while completed state/body/date/time survive. Delete Cancel preserves. Confirm removes note; refresh remains empty | 190919088128, 190942057733, 190948974324, 190953713516 |
| Custom expense category | Create fictional expense category with pizza icon; edit name and coffee icon persist. Delete Cancel preserves, Confirm removes. Other emoji/color/income variants remain pending | 191112954472, 191121064043, 191212540603, 191248657264, 191255778731 |
| General coach response | One fictional weekly-journal prompt was explicitly Allowed. A concrete five-minute Sunday suggestion returns, refers to recorded GBP12.35 and asks for missing income. Coordinator must correlate telemetry before calling this a provider pass | 191329415883, 191339353325, 191351124130 |

No additional AI request was made after this bounded retest. Budget/note ownership fixes pass on this device. Recurring category/history and fractional bill input remain client-side retests for the next APK.

## Additional physical coverage and current handoff

| Check | Actual result | Evidence basenames |
|---|---|---|
| Goal deletion | Cancel preserves exact GBP25.75/1200 goal; Confirm removes; refresh stays empty | 191513538921, 191520306176, 191524951912 |
| Clear overall budget | Clear removes GBP100 overall budget; refresh stays unset | 191554453986, 191558819567 |
| Export actions | Transaction CSV, 12-month profit/loss CSV and account/local-bills JSON each open Android native share chooser. Back cancels and returns to Export. No recipient, save target or external application was selected. File contents were not independently parsed, so this verifies generation/share-sheet handoff and cancellation only. Native recipient labels were redacted from tool output | 191652464166, 191707711246, 191712255395, 191715854434, 191734083807, 191737757794 |
| Language switch smoke | English/Hindi/Spanish/French/pt-BR/Arabic switches update Home/Settings labels and preserve GBP12.35. Arabic triggers direction reload, mirrored layout/tab order works. English restored afterward. This is not full native-speaker review of all copy | 191751028835–191949793576 |
| Observed language defects | Server nudge body stays English in all five non-English languages. pt-BR has literal mistranslations in privacy, notification and spending labels. Arabic joined Latin/Arabic eyebrow wraps mid-word and monthly label appears clipped | 191803915752, 191814823955, 191833235119, 191836632026, 191904516888; private candidate77-arabic-home.png |
| Appearance | Light and System select correctly; original System restored. Dark is explicitly disabled and labelled coming soon | 191957652227, 192010544216, 192013971598 |
| Private Mode | Home amounts and accessible numeric labels mask; nudge is hidden. Weekly report masks figures and explanations with Amounts hidden in Private Mode. Show amounts restores original Off state | 192017321264, 192020314573, 192029904920, 192041573842 |
| Acceptance sign-out/account isolation | Sign Out Cancel preserves GB; Confirm returns to Splash. Dedicated US email fixture signs in and shows empty USD0 Home with no GB record. Only Acceptance identity changed; personal Play untouched | 192109064640, 192116583714, 192237839723, 192247387481 |

The acceptance US session was closed while implementing source fixes (`192308388602`). Reopen later encountered native System UI/keyguard (`213243866440`); read-only window-policy metadata confirms keyguard showing=true, occluded=false. No notification dismissal, unlock attempt or security interaction occurred. Further phone work is blocked until its owner unlocks the connected device.

## Source corrections awaiting the next APK

- NudgeCard: Arabic badge uses coherent translated words, RTL text direction and no Latin uppercase/letter spacing; flexible text width replaces a competing spacer.
- BalanceCard: monthly label can shrink/wrap beside the recorded amount rather than clipping.
- Four directly observed pt-BR labels corrected; single observed Arabic Tomo noticed key corrected to لاحظ تومو.
- New DashboardLocalization tests: 3/3 pass. Changed TSX lint passes. Actions, private amount masking and accessibility font scaling remain covered.
- These source changes do not alter frozen77 results and are not yet physically verified. The coordinator owns server nudge localization and upcoming worldwide client changes.

Still required on an unlocked phone: group create/join/shared expense/settlement bookkeeping with disposable identities; IN/AU setup/account-isolation; transaction deletion/offline queue/reconnect; populated inbox/sync conflict actions; remaining feedback/profile/delete dialogs; synthetic share-capture/voice-denial; final exact-worldwide APK country/currency/minor-unit/RTL regressions. Provider-native production-signed login remains separate from acceptance email auth.

## Separately requested check: launch readiness

Acceptance remains incomplete. Pending: remaining individual controls, ledger deletion/offline and account isolation, recurring history/category regression on a corrected artifact, budget deletion/clear/rollover, goal deletion, note updates/deletion, remaining bill options and corrected fractional input, group/shared-expense flows, export sharing cancellation, additional countries, account deletion/cleanup, layout/RTL critical paths, successful synthetic provider response and final production-signed provider checks. All untouched control-matrix rows remain unverified. The later worldwide candidate requires new artifact-bound acceptance.

No production release decision follows from this in-progress report.
