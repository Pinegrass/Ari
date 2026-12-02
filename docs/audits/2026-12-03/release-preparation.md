# Release preparation — 3 December 2026 IST

MobilePR16 was merged at2026-12-02T18:38:30Z as
3970b61b6b06ba269f6fe00195a2e20c0105ba8e into codex/ari-store-metadata.
Its tree exactly matches accepted d78bd08/application58a2053. Reused managed mobile
checkout on codex/ari-launch-dec03; no product source was changed. Existing native
and825-test evidence remains in the December2 account-isolation/widget audit.
The merge was the owner's GitHub action; new agent-authored commits continue to
use dev@pinegrass.in for author and committer/GitHubdev-pinegrass.

## Build candidates

Production Android1.3.0(73), EASac78dff3-214c-45ef-b47d-ae85afedf5e5, started
from merged3970b61 using the existing production profile. FINISHED and inspected:
88836621 bytes, SHA256
77b8f1e94f6e6082cfcc9946e7b48659a7cd0c7e10a25be42bc1faad25a1536f,
runtimeb57bf2f555828903246a01d8177ab9bbe7476b30. ZIP CRC, bundletool validation and
JAR signature pass; upload certificate matches historical72. Packagecom.pinegrass.ari,
minSDK24/targetSDK36, all4 ABIs (arm64-v8a/armeabi-v7a/x86/x86_64), no overlay/SMS.
Embedded Hermes uses production API/Supabase bindings and public production anon
key scope; no staging bindings or service-role JWT. OTA enabled/production channel.
Google public redirects302 toaccounts.google.com in both projects; the production
Google Web client ID matches the native bundle. This is configuration consistency,
not actual login or Play App Signing certificate acceptance. Store submission was
not performed. Private AAB and inspection receipts under Dec3 artifacts.

Codemagic6b1067ad7db6af2a2766c32c started from codex/ari-store-metadata, selecting
Ari - iOS signed build (no upload), workflowari-ios-build-only, defaultmacOSM2,
SSH/VNC off and priority override off. The UI reached Preparing build machine /
Fetching app sources. No TestFlight/App Store upload was requested. Exact source,
terminal success, archive inspection and native iOS acceptance remain unverified.
Browser checks paused while private credential handoff is pending.

## Staging backend accepted

Railway pinned only release API source.commitSha fromc7f778f to
7fd2f2bbddf13c296d87b1cdb12e0f9859692c61 in staging environment
491faae0-506a-45e1-bf29-84e3652c2634. No unrelated pending patch existed.
Deployment8ed3715d-7de2-45e4-a096-2d84ec19f7ee SUCCESS, one healthy replica;
/api/health200 reports the exact revision. Models/auth/migrations/entrypoint match
previous staging, and785 tests/all5CI46736885022 already passed.

All71 hosted auth/onboarding/ledger/goal/currency/deterministic-Tomo/quota/deletion
checks pass. A first November-dated current-month fixture expectation was corrected
to December; both discarded and passing identities independently have0 records
across45 owner columns. No email/provider AI/push sent. Private receipts are under
D:/Codex/Artifacts/Ari/2026-12-03. Backend docsccbc1ee record the rollout separately;
runtime remains pinned7fd2f2b. Production APIfdd03c4 and production schema/hook unchanged.

## Private authentication handoff

User explicitly returned browser control; both Supabase Apple forms were reopened.
Persisted Client IDs were onlycom.pinegrass.ari and OAuth secrets absent. Forms are
prepared withcom.pinegrass.ari.web,com.pinegrass.ari, preserving enabled/native/email
settings; no Save by agent. Public OAuth checks still400/missing OAuth secret on
both projects. Existing private derived secret expires2027-05-31T09:27:10Z.
Owner must paste and Save in both forms under browser credential-entry policy.

Googledev@pinegrass.in still lacks project884760562268 permissions. Existing
admin@pinegrass.in account selection reached Verify that it’s you; owner must
complete that private verification before access/configuration can be inspected.
No IAM grant, access-request message or password entry was performed.

Takeover requested on the production Apple tab; staging Apple and Google admin tabs
marked handoff. User replied that help was needed, not that control was returned.
NO CUA calls while that manual step remains pending. Supplied simpler local secret
file copy guidance and asked which step is blocking. No secret printed/committed.

## Remaining public launch gates

Native provider and Play-signed flows, latest signed iOS acceptance, compatible web
deployment, coordinated schema/API/client rollout, legacy recovery-email delivery,
financial market expansion/review, fluent/legal/store review and elapsed pilot
evidence are not complete. Four financial countries remainIN/US/GB/AU; six UI
languages do not make country coverage worldwide. Legacy goal contributions need
new identified-operation clients before strict backend rollout. Public57 fingerprint
mismatch still requires new native; never override runtime. WorkerPR29 is separate
and must never run as API. MobilePR16 is merged; backend issue16 is a different,
still-open item. No production API/schema/worker/store/TestFlight/OTA publication.
