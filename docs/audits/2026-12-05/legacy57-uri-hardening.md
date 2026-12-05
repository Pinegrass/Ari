# Bounded public57 URI decoder hardening

Actual cloud export47504856868 included `decode-uri-component0.2.2` through `query-string`, with high advisory GHSA-qr28-fpjm-wq7f. The reviewed fix backports the verified official0.5.1 linear decoder into the existing CommonJS function API. Legacy `+` handling is preserved. No native/config/package/lock/auth/ledger source is changed, no version is relabeled and no automatic install hook is added.

## Integrity and explicit application

The owner verified the upstream npm0.5.1 tarball SHA512 integrity and supplied its source/license. Exact source, full MIT license, provenance and CJS derivative are under `vendor/decode-uri-component-0.5.1/`. The patch script verifies installed package name/version0.2.2 and original index SHA256 **3b8ba0a765e1089d11bba9a919d0d8789ecd9a6833ea078d8d9114e1db093863** before an atomic write. It accepts idempotent state only at replacement SHA256 **c9b602f467672f91b22b6a297031067889f119ac7096c25cce25e283ad777ba6**. Unknown original/vendor/package bytes fail before replacement. Package metadata is untouched.

After locked `npm ci`, invoke the owned script explicitly:

```text
node inspection/scripts/patch-legacy57-uri-decoder.mjs --app ABSOLUTE_APP_CHECKOUT
```

The tooling checkout owns the script/vendor files; the exact application checkout remains separate. Invoke before official `eas fingerprint:generate --build-profile internal-release --platform android --json --non-interactive` and the production-environment Hermes export. Never override/ignore a fingerprint difference. The root-owned cloud scanner must verify the actual composed Metro source for `node_modules/decode-uri-component/index.js` hashes to the replacement SHA above; npm package metadata alone cannot establish remediation. Only a newly verified export is eligible for later canary/release review.

## Local verification

Node-core tests compare the CJS backport with the exact fixed ESM upstream after legacy plus normalization across Unicode, every byte, malformed sequences and mixed inputs. Tests cover the old TypeError contract, original-source/vendor/version guards, idempotence, unchanged package metadata, real `query-string` parse/stringify/callback semantics and a separate child with the advisory's224KB malformed shape bounded by a5-second timeout. The old vulnerable decoder is never run on that payload.

The explicit installed-JS patch and official natural fingerprint result are recorded privately in D-drive release evidence; no raw fingerprint/config/environment is printed or added here. No full Hermes re-export, OTA update, channel change, build, store or provider request is performed by these local tests. Other retained audit findings and exact-native/queue/account-switch canary gates remain separate.

## Verified local result

All **10 focused Node tests passed**, plus Node syntax checks and actual installed `query-string` binding/parse assertions after applying the owned installer. The separate malformed224KB child completed inside its5-second bound; no vulnerable old-code hang was executed. Vendor, original fixture and MIT hashes match the pinned provenance. Package metadata remains0.2.2; audit counts are not relabeled or waived.

Official read-only internal-release Android fingerprint generation after the installed-JS patch exited0 and naturally remained **84cc28590bb0a1fffcf4a346d97bd40e18faac45**. All14protected files still match public57. Sanitized proof: `D:/Codex/Artifacts/Ari/2026-12-05/legacy57-uri-hardening/fingerprint-and-boundaries.json`; raw output remains in the existing protected `D:/Codex/Secrets/Ari/legacy57-fingerprint/uri-hardening.*` files. This is a local uncommitted-candidate measurement; root's next exact-source cloud export must independently reproduce the runtime and replacement map SHA before any release review.
