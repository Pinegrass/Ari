# Public Android57 finite compatibility bridge

Prepared5December2026 in existing D:/Codex/Worktrees/ari-android-product-20260911, NEW branch codex/ari-v57-upgrade-bridge at exact public57 source4b4ae8e0a5139e3cfb3b61d80d9e4124f6cdb15c. Existing dfdaec15 and managed b46c1d2 refs/worktrees preserved. Root review is complete; this source is committed for CI and remains unpublished.

## Before / after

- Old contributions sent only {amount}; direct currentAmount edits could use the generic goal updater. Both now fail before network with upgrade guidance. Compatible goal reads, creation and name/target edits remain; goals whose recorded currency is missing/mismatched are masked and cannot be relabeled/edited. Matching confirmed legacy currency uses that locale's formatter and Private Mode. No denomination confirmation or receipt protocol is invented.
- Typing an unmatched description previously scheduled an AI request after600ms; shared text parsed with AI on mount. Neither can send now. Local merchant/category parsing and manual entry remain; shared text is retained in full through manual navigation. The direct parser/chat adapters independently fail before provider/network access.
- Tomo previously cleared the input and optimistically appended chat before its network reply. The send surface is paused; the unsent draft/history remain. No new sharing header/consent is fabricated.
- Explicit countrySetupRequired=true now shows setup guidance with user-triggered raw server export. Missing/false cached flags keep the old navigator behavior. Export validates owner, ignores a late response after owner/component change, and never clears local records. The old full App/auth/sync lifecycle is not rewritten or certified by this new screen test.
- Obsolete new email registration is replaced by Google/Apple/newer-version guidance. Existing email/provider login code remains unchanged. Help/privacy/terms contacts move from old aliases to support@pinegrass.in. Links are ordinary user-tapped store/web/support links with no tokens; copy says check store availability, not that the new binary is already public.

## Boundaries and evidence

No package, lockfile, native folder, app config, EAS profile, runtime policy, auth/session store, ledger store/sync engine, DataContext, ordinary transaction adapter or existing exporter change. The14protected-file hash comparisons are in D:/Codex/Artifacts/Ari/2026-12-05/legacy57-bridge/preserved-boundaries.json. No backend changes, cloud mutations, native build, channel mapping, Git push or OTA publication.

Exact locked npm ci completed using D-drive npm cache/temp. Final39tests across5suites PASS, including actual adapters making zero unsupported requests, compatible original request bodies, six rendered screen cases, setup/export cases with wrong/late-owner checks, unchanged five pending/failed/delete fixture payloads, and the existing localStore suite. Full TypeScript PASS; scoped ESLint PASS; git diff --check PASS. These are mocked/local tests, not hosted sign-in or physical upgrade proof.

Official read-only `eas fingerprint:generate --build-profile internal-release --platform android --json --non-interactive` selected the original profile's production environment and exited0. Natural hash **84cc28590bb0a1fffcf4a346d97bd40e18faac45** matches the actual public57 runtime. Official structural comparison with retained22November baseline shows128sources on each side and **zero differences**. No override, ignore or config adjustment. Raw native/config details are ACL-restricted under D:/Codex/Secrets/Ari/legacy57-fingerprint; sanitized summary is in the artifact directory above. The subsequent small export-owner/disabled-send JavaScript changes do not change the protected native inputs.

## Remaining gates / limits

This is a bounded mitigation, not the final worldwide native or a security-green build. Exact old baseline audit reports56advisories:37moderate,17high,2critical. No audit fix/force/override was applied. Historical installed toolchain includes known native/config and JS dependency issues; assess them explicitly rather than pretending fingerprint equality resolves security.

Production-environment Hermes export, bundle dependency inspection, genuine installed57 canary/delivery and cold-launch/account-switch/pre/post queue acceptance are NOT performed. Existing old mutable-outbox conflict/account storage behavior is preserved, not claimed repaired. A private unreferenced update branch alone cannot prove delivery; original57 has no channel surfing. No public channel change or runtime forcing is allowed by this checkpoint. Root must review exact source, retained advisory scope, accepted native availability and finite API cutover order before authorizing publication. Current production API/store state remains root-owned.

At final checks C: free space was about260MB while D: had22.8GB. All task npm/cache/temp/output paths were on D; no cleanup was attempted. Avoid assuming a C-heavy export/build is safe until storage is addressed.
