# Current release state — 8 December 2026 IST

**Android 1.3.0 (78) is PUBLIC in the approved worldwide scope. iOS 1.3.0 (11) remains UNSUBMITTED in the last verified Apple draft. Current native diagnostic V8 run 47986494274 is IN PROGRESS, with one physical job active. Complete native reports, positive AI and new core-image acceptance remain pending.**

## Current V8 diagnostic

Source ea449bf983194777bcb074db3964a0de09bfb785, push-only branch codex/ari-ios-free-diagnostic-v8, dev@pinegrass.in author/committer. 50 offline guards PASS. Harness changes wait for the keyboard, use a one-character prefix and fewer accessibility reads, with shared per-login email75s/password60s budgets; overall test600s unchanged. PROVIDER OFF/max Allow0. Prepare PASS; native harness step running as of04:31:38UTC. Terminal/native UI progress and image outcome pending. No app-code change, native rebuild, auth bypass or acceptance inferred.

## Prior results stay separate

- V7 source 4fb08db181afac5bddd3508244a627cfcf1ac94c/run 47984804410 TERMINAL FAIL. Prepare/parser PASS; build42.591s, test224.25s exit65. VALID initial_email_fields/email_value_mismatch: first prefix length3, actual email length1, password length0/password not started, retry false. testBodyEntered true/ownThrow true. Normal authentication never reached password or Sign In; provider Allows0, PNG 0, owned simulator deleted. This establishes a pre-password input failure, not an app-authentication bug.
- V6 source 3a8/run 47981495955 attempt2 TERMINAL FAIL after prepare/parser/build PASS; test288.593s exit65, diagnostic UNAVAILABLE_OR_REJECTED. Actual native/provider progress UNKNOWN_NO_PROOF; never substitute zero. PNG 0, only owned simulator deleted. Attempt1 remains separate30.033s simulator metadata timeout before install/UI/credential input.
- Earlier normal UI login/Home progress is partial evidence. Prior737 report marker failure cause UNKNOWN; owned API356 report HTTP200 proves server responses, not native report rendering or positive AI.

## Fixture and services

Owned fictional ios-free-gha-diagnostic-20261208-v5 remains ACTIVE, AU/AUD/UTC6 transactions/2budgets/2goals, ARI_IOS_DIAGNOSTIC_EMAIL/PASSWORD STAGED. Full-record baseline03:28UTC/API356. After-UI comparison/final account and secret cleanup pending. Old fixture/Acceptance secrets RETIRED/CLEAN/Admin404/all49zero/ABSENT; no reuse. Raw credentials and rows remain private.

Read-only backend health on8December: production AND staging healthy at356ef0ec51f3f4b0c3df46151f78c327e9ef150b, maintenancefalse. Observation precision is DATE ONLY, not a time-specific UI proof. Native app remains exact e48/da2/EAS5060/archive593b/runtime5797 staging/OTA OFF, all native/HBC/Info/Expo/fingerprint/CPU/platform7 gates retained. Web449 live/no sync widget/support@pinegrass.in. OutboxesOFF; FCM key/private upload pending, no delivery proof; noOTA/d16 preserved.

## Stores and control boundaries

Android78 rollout confirmed7December:176 named countries+Rest of world, mainlandChina excluded. Per-storefront propagation not independently verified everywhere; separate translation draft unsubmitted/asset-origin declaration pending.

IAB recheck04:25UTC: browsers[]. Queued open_in_codex ASC request proves neither browser open nor authentication; user selected Continue cloud tests for now: browser UI DEFERRED, no repeat reopen request now; no ASC operations since failure. Apple last verified only: TestFlight11 approved/owner hang gone; ASC ReadyForReview UNSUBMITTED, rightsYes,1 genuine intro1206x2622 accepted, Submit available UNCLICKED, privacy18 published/174free/China excluded/manualrelease. No current authenticated-session assertion.

Manual479000 stalled queued0jobs/unassigned, cancel409 unconfirmed; cause UNKNOWN_MANUAL_DISPATCH_CAUSE. Documented default-branch requirement+observed push jobs do not prove causation. No billing/approval hold/outage established; no main/master push.

Ari free; native EN/HI/ES/FR/PT-BR/AR, web EN/HI. New accounts Google/Apple; existing passwords retained/noSMTP change. Paid both STOPPED1075.281s/base US$1.792 estimate/invoice unverified, NO furtherpaid/cost changes. Phone ENDED/user STORE WORK ONLY. IAB only; root owns cloud/Git/store decisions, dev-pinegrass/dev@pinegrass.in author+committer, work D:/Codex.
