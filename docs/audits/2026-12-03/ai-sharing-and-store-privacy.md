# Interactive AI sharing and store privacy — 3 December 2026

## Finding and correction

The accepted3970b61 native builds automatically attempted AI expense parsing600ms
after a description missed the local merchant/keyword matcher. Share capture also
parsed on mount; Tomo sent text and financial context without a distinct provider-
sharing prompt. A privacy-policy link and measurement consent do not replace
explicit AI permission under [Apple5.1.2(i)](https://developer.apple.com/app-store/review/guidelines/#data-use-and-sharing),
checked in the in-app browser onDecember3.

This candidate removes automatic provider calls from typing/transcription. Local
merchant and keyword matching remain. A separate Suggest with AI action asks
permission; shared-text parsing and Tomo also ask for each request. All six UI
languages name Google Gemini/DeepSeek, explain the data and provide Cancel. Decline
preserves manual entry/reports and restores an unsent Tomo draft. No remembered
opt-in, permission inferred from measurement, or permission for background work.

The API adapters enforce the prompt before networking and attach
`X-Ari-AI-Permission: interactive-v1` only after approval. Revision/account guards
reject an approval after account changes; parse guards reject edited/unmounted
inputs. BackendPR36 adds a matching428 boundary before quota, context or provider
work. This is a client permission protocol, not authentication or a malicious-
client security boundary. Normal bearer authentication remains mandatory.

Focused evidence:36 mobile tests/5 suites, TypeScript and changed-file lint pass;
85 focused backend tests and799 full tests with pinned dependencies pass. A global
Python run used incompatible google-genai1.2.0; isolated2.19.0 passed. The mobile
full run caught the obsolete paid-trial assertion, updated to the owner's free
release choice. Delayed AI suggestions preserve a newer manually entered amount.
Native permission-dialog acceptance remains required. Neither these source changes
nor a matching update is published.

Final cloud validation: mobile3a30d233653afd7422ee76ead2ba553c35e3e347 passed all4
CI47158477935 checks; backend3d7f02eef0bd722093c9dd4e3a218600299492d5 passed
CI47158604378, including PostgreSQL bridge pinned to that mobile candidate.
Mobile842tests/85suites passed, one existing skip; backend799tests passed.
The old local full-suite run caught paid-trial and unapproved-language test fixtures;
both were corrected, targeted3+21tests passed and final cloud suite passed. Native
dialog acceptance and rollout gates still apply. DraftPR17/36 updated, no deployment.

## Boundaries before rollout

- Installed Play73 and iOS7 still embed3970b61 and lack the new prompt. Preserve
  their acceptance evidence; do not claim it validates this later source.
- Verify native runtime/channel compatibility before any OTA publication. The
  historical public57 runtime mismatch remains; never force a compatibility hash.
- Coordinate the backend permission boundary with an available updated client.
  Older clients' unapproved AI requests will return428; manual transactions and
  deterministic periodic reports remain available.
- Weekly/monthly scheduled AI generators are separate. They have no verified
  durable per-account AI-sharing grant. Do not enable/replay/promote automated AI
  batches based on this interactive prompt. Existing worker711ed73 still has its
  recorded monthly schedule; this work does not change that live configuration.
  Resolve that deployment/consent gate before public release. Periodic recorded-
  activity reports and bounded habits do not require provider generation.
- Backend Sentry can collect server diagnostics/performance independently of the
  mobile scrubber. Do not describe all diagnostics as the mobile implementation.
- Public website notices still need coordinated updates. Mobile Terms now match
  the free release and four supported financial profiles; English/Hindi privacy
  copy describes the interactive boundary and actual mobile diagnostic scrubber.

## App Privacy working inventory — not a submitted declaration

The in-app App Privacy questionnaire was inspected, then cancelled before saving
data categories. Privacy URL remains saved. No privacy declaration was published.
Apple's definition includes third-party SDK/provider retention beyond the request.

| Data | Source and purpose to verify in the final artifact |
|---|---|
| Name/email/account ID | Provider or legacy login, account functionality; AI context can include name. |
| Phone/payment identifiers | Legacy profile phone; editable UPI VPA and optional bank connection. No new subscription checkout in this free build. |
| Other financial info | Entered transactions, income, budgets, goals and tax inputs; reports/personalization and permitted AI context. |
| Other user content | Notes/descriptions, shared text, AI conversation and feedback. Shared bank messages may also belong in Emails or Text Messages. |
| Customer support | Submitted feedback and explicitly reported AI responses. |
| Product interaction | First-party allowlisted, consented measurement; account-linked,90-day history. No PostHog initialization/session replay in this flow. |
| User/device identifiers | Account identity, hashed mobile diagnostic account ID, push token and provider SDK identifiers; identify actual retention before final labels. |
| Crash/performance/other diagnostics | Mobile Sentry traces/profiling/screenshots off; backend10% traces and hosting logs are separate. |
| Other data | Country/language/timezone and legacy age/income/goal preferences; country selection is not GPS collection. |
| Audio | Ari voice hook receives text and does not upload audio to Ari; OS recognition may use network processing. Provider retention must be assessed before final categorization. |

RevenueCat initialization is gated by paid-plan enablement and is off in this free
candidate even if an SDK key exists. A bundled package alone is not proof of live
collection. AI-provider retention/training terms, actual account tier and all SDK
purposes/linking still need verification. Do not answer No Collection or infer
No Sharing from the absence of advertising.

## Account checks

Google dev verification succeeded, but dev and previously verified admin both
lack project884760562268/ari-app-db12a IAM access. All-project search for Ari
returned No resources. Local google-services.json confirms that project/number.
No access request, IAM grant, password change or OAuth setting change was made.
Basic email/profile Sign in with Google has the documented External Testing
exception; actual Play73 native Google login passed. Do not repeat password
verification or treat Testing status alone as a launch blocker. Operational
ownership and Google AI provider/billing settings remain distinct unknowns.

Apple review password remains empty, confirmed as a nonempty boolean only;
username/notes saved. Content Rights asks whether third-party content is displayed
and necessary rights are held. It was inspected and cancelled without guessing.
Age18+ remains saved. Required screenshot, content rights, App Privacy and native/
backend cutover acceptance remain; no public submission or release occurred.
