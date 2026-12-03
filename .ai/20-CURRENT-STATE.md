# Current release state — 3 December 2026 IST

Ari remains free. New accounts Google/Apple; existing email preserved, no SMTP.
Git author AND committer dev@pinegrass.in; CLI dev-pinegrass. GitHub connector is
a different identity: do not use it. Dashboards only in-app browser; physical
OnePlus testing explicitly authorized. Primary root D:/Codex; reuse managed repos.

## Current preparation

Mobile managed checkout C:/Users/Augustus Rex/.codex/worktrees/ari-global-android/Ari,
branch codex/ari-launch-dec03 / draftPR17. Backend D:/Codex/Worktrees/ari-backend-p0-review,
branch codex/ari-native-release-contracts / draftPR36. Web D:/Codex/Worktrees/ari-web-auth-review
PR8. Independent repositories; preserve canonical unrelated work.

NEW source: accepted3970b61 automatically attempted provider parsing600ms after
unmatched description edits. Current candidate removes automatic provider work:
typing/transcription use local matching; Suggest with AI, shared-text parsing and
Tomo ask explicit permission per request. Six-language data/Google Gemini/DeepSeek/
Cancel disclosures; account-revision/stale-input guards; declined chat restores
unsent draft. No stored opt-in or permission for background processing. Adapters
send X-Ari-AI-Permission:interactive-v1 after approval. Backend candidate returns
428 before quota/context/provider without this header; bearer auth mandatory.
Manual entries and deterministic periodic reports do not require AI permission.
Terms EN/HI now match free access and four financial markets; privacy notices
reflect interactive permission and actual mobile Sentry scrubber.

36 focused mobile tests/5suites, TypeScript and changed-file lint pass;85focused
backend tests pass. Full global-Python run798pass/1failure because installed
google-genai1.2.0 differs from pinned2.19.0. Matching isolated environment installing
D:/Codex/Environments/ari-release-dec03. Rerun with its Scripts/python.exe, then exact
cloudCI/native acceptance. Neither these changes nor an OTA/native build published.
Prior mobileb18c097 CI47147415140all4PASS; backend839d4be CI47141395493all5PASS.
Those checks do not validate this later source. Full previous pack archived under
.ai/archive/2026-12-03-before-ai-permission-*.

## Native evidence and live production

Accepted application3970b61b6b06ba269f6fe00195a2e20c0105ba8e / mobilePR16 merged:
825tests/84suites/all4CI46876748853 pass. Play1.3.0(73) EASac78dff3-214c-45ef-b47d-ae85afedf5e5,
INTERNALrelease4; publicproduction57. Androidruntimeb57bf2f555828903246a01d8177ab9bbe7476b30,
OTAproduction. AAB SHA25677b8f1e94f6e6082cfcc9946e7b48659a7cd0c7e10a25be42bc1faad25a1536f.
Owner-authorized testerlist2; OnePlus Play57→73 update in place, explicit Sign Out/
fresh native Google sign-in/Home/same history, weekly/monthly/prior-month reports,
Back from Home/Accountant and privacy/accessibility masking PASS. Original privacy
preference restored; no financial mutation/uninstall/data clear/deletion. Controller closed.

Codemagic6b11003a05cdf6a951f7e925 uploaded iOS1.3.0(7)/source3970b61, Approved for
AritesterINTERNALgroup3. Runtime6c334e7946ea720e8c97c752e0661aaea6f38ffa, OTAproduction;
IPA SHA256bbdc9f219d5f0916a9661f53cb869f8122b80cae36f273e1c5d804d7e6a01a45.
Main/share versions, entitlements and profileCMS checked; full device/code-directory
trust separate. Owner confirms iPhone login works; exact successful provider unspecified.
iOS stagingQA c3d42b4a/sourcea89890d (same3970JS) passed email/US-USD/cents/period/back/
Home masking. Session01a23a8e STOPPED; fixtureAdmin404/45owner columns0, credentials
removed/dotenv reset. Screenshot1206x2622 is acceptance evidence, not productionIPA.
Earlier Android offline/isolation/widget/deletion canaries cleaned and stopped.

ProductionAPI8338784b2f44891ad9a442a0f299550e1fecbc6e / mergedPR35,
Railwayf47614ea SUCCESS. Fixed missing countrySetupRequired breaking provider login.
735tests/2CIpass/12hostedchecks; disposablecanaryAdmin404/41columns0/allprefixesabsent.
Two additive profile migrations preserved92country/currency values. Provider-only
Before User Created hook live, email signup/spoof403, Google/Apple allowed. Existing
email auth/confirmation retained; legacy password-reset delivery unverified.

Staging7fd2f2b/8ed3715dSUCCESS/71hostedchecks/fixturecleanup45columns0each. Integrated
839d4be runtime matched staged7fd, preserved production auth;785tests/all5CI/PGbridge
pinnedstore3970pass. Current AI guard changes require fresh CI. Production contribution-
contract/changefeed GET405 and missing goalcurrency are native blockers. Coordinate
strictwrites/AIheader with available updated clients; public57 is not compatible.
Apply only genuinely missing additive/hardeningDDL, preserve all money/currencies.
No production API/schema/worker change from current preparation.

Webb184c741/PR8 unpromoted,146unit/7Chromium/CI46501348307PASS. Public support/privacy/
deletion200, Vercel/assetlinks verified, no DNS change. Web notices/AI/client need coordination.

WorkerPR29 runtime37a08b0/docs3e102a6,709tests/audit0/all3CI46849646487PASS; synthetic
GeminiJSON/STOP pass, December1cause not proven. Productionworker711ed73, cron30 3 1 * *,
restartNEVER, no stagedchanges/replay/deployment. Actual Postgres/slow-provider/scheduled
acceptance remains. Background AI has no verified durable per-account permission;
resolve separately before launch; interactive prompt is not a batch grant. NEVER
use worker baseline as API. Backendissue16OPEN,19CLOSED48receipts; mobilePR16merged.
Daily/outbox sends disabled. Public57runtime84cc285... differs from preparedOTA168bd2...;
never force compatibility. Later OTA must match exact platform/runtime/channel. No OTA published.

## Account and store gates

Google dev verification DONE; dev and previously verified admin both IAM-denied
for ari-app-db12a/884760562268. All-project searchAri returned Noresources; local
google-services.json confirmsproject/number. No access-request/IAM/OAuth change.
Do not ask either account to verify again. Basic identity-only ExternalTesting
exception applies; actual Play73 nativeGoogle login passed. Project ownership,
branding and Google AI billing/tier configuration remain unknown.

Apple OAuth saved BOTH Supabase,302/exactcallbacks/web+nativeclient verified.
Ari-onlykeyR49NMQ85NA; secret outsideGit expires2027-05-31T09:27:10Z. App Store draft
selects7; EnglishUK free/6UI/4financialmarket copy, privacyURL/contact/testusername/
notes saved. Password empty, checked only as boolean; private owner pastefile
D:/Codex/Secrets/Ari/app-review/password.txt. One approved persistent normal-user
fixture has8fictionalentries/budget/goal, confirmedUS-USD/login/readback; pushfalse.
NoSMTP/signupchange. Nativecontractacceptance pending; do not reseed after sharing.
Temporarycopyhelper stopped/portclosed. No activeQAcanary/simulator/phonecontroller.

Age18+ override/calculated4+ saved, Terms suitabilityURL. ContentRights question
inspected/cancelled without guessing rights. AppPrivacy inspected/cancelled before
saving categories; no privacy declaration published. Required Medium Dynamic Island
screenshot, rights/privacy/native/backend acceptance remain. China security/AIGC
filings unresolved. Tab3 versiondraft/privatepassword prepared; no takeover yet.
No public review submission/store rollout/web/worker/OTA promotion.

Financial profilesIN/US/GB/AU; UIEN/HI/ES/FR/PT-BR/AR. ReportAPIEN/HI; other UI locales
mapAPIEN and localize client prose. Fluent/legal/market/providerretention/pilot review
pending. Logical production recovery60tables/counts/indexes/constraints passed on
isolatedPG17; container removed. App/PITR/ACL/offsite/provider recovery unproven.
Expo/GitHub billing resolved; no new billing action needed.

Evidence: docs/audits/2026-12-03/release-preparation.md and ai-sharing-and-store-privacy.md.
Private artifacts D:/Codex/Artifacts/Ari/2026-12-03. Full earlier details in archive.

Latest validation: isolated pinnedSDK2.19.0 full backend799PASS/4existingwarnings. No provider code/dependency change needed. Obsolete mobile paid-trial assertion updated; targeted rerun/currentCI pending. Native dialogs/OTA remain unverified. No deployment.

Final validated code: mobile3a30d233653afd7422ee76ead2ba553c35e3e347, all4CI47158477935SUCCESS. Backend3d7f02eef0bd722093c9dd4e3a218600299492d5, CI47158604378SUCCESS including pinnedmobilebridge3a30.799localbackendtests pass with pinnedSDK; final mobileCI fulltests/types/lint/audit pass. Legal and approved-language fixtures updated and targeted3+21tests pass; manualamountregression6screen tests pass. Code committed/pushed with author+committerdev@pinegrass.in, draftPR17/36 descriptions rewritten. No source publication/deployment. Private reviewpassword handoff is next; Google owneraccount question pending, not another verification request.
