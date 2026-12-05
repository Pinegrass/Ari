# Finite public57 bridge — export-only cloud preparation

This manual GitHub Actions workflow exists only on the dedicated tooling branch. Its prior a925 export run47504856868 succeeded; the hardened c222 update described here is **prepared, not dispatched**. It does not publish an update, edit a channel, create an EAS build, submit to a store, change dependency metadata or add credentials. Root reviews, commits and decides whether to dispatch it.

## Existing access and immutable inputs

Read-only GitHub CLI checks used the active `dev-pinegrass` actor. Repository secret **names only** confirmed `EXPO_TOKEN`; no repository variable names were listed. Previous actual run47504856868 verified production environment/fingerprint/export access with this existing credential. No secret value was retrieved and no new credential is required by this update.

- Application checkout is fixed to reviewed `c222dd16b42ee9764aa85a584571fa86985aaa5f`, separately from the workflow/inspection checkout. It contains the application-owned URI hardening script/vendor based on preserved a925; dispatch inputs cannot select unreviewed application code.
- Official EAS CLI is pinned to **23.2.0** in runner-private storage. Application install uses the existing lockfile; no audit fix or override is introduced.
- Expected Android runtime is the naturally generated **84cc28590bb0a1fffcf4a346d97bd40e18faac45**, via `fingerprint:generate --build-profile internal-release --platform android --json --non-interactive`. A mismatch fails; nothing forces/rewrites a runtime.
- `env:exec production` is the official read path for existing EAS production environment values. `APP_VARIANT=production` and the existing internal-release profile are explicit.
- Its shell command starts with literal `exec ` followed by individually quoted arguments. This preserves argument escaping through EAS23.2.0's outer-quote sanitizer, which otherwise strips quotes from the first and last argv tokens. A synthetic regression uses that exact sanitizer logic.

## Credential and output boundaries

Both package installations and dependency audit run before, and without, `EXPO_TOKEN`. The token exists only on the official env/fingerprint/export inspection step. Before Metro/app export executes, its environment is reduced to OS/public client variables and required client-config path; Expo, Sentry/provider and GitHub credentials are omitted. Dotenv loading is disabled and Sentry automatic upload is disabled.

After the locked application install and before fingerprint or Metro, a separate credential-free step explicitly runs **the application's own** `app/scripts/patch-legacy57-uri-decoder.mjs --app ABSOLUTE_APP_ROOT`, followed by its check-only mode. There is no tooling copy of the installer/vendor. The wrapper checks the applied state again before fingerprint; no lifecycle hook, package/lock change or runtime override is introduced.

Failures expose only numeric exit status, allowlisted spawn error codes and fixed inner-stage/scanner categories. Raw child stdout/stderr, exception messages, environment values, private paths, config and credentials are never surfaced. The first cloud run that reached this step (`47504047792`) failed before the command-quoting correction; subsequent run47504856868 passed for a925. A new root-approved run is required for c222 and the new patched-source gate.

The command is ordinary Android `expo export --source-maps external --max-workers 1`, with the default Hermes bytecode mode. No `--no-bytecode`, update, build, submit or channel command exists. The locked `hermes-compiler/hermesc/linux64-bin/hermesc` disassembles the actual output directly into private file descriptors, avoiding Node's buffered stdout size limit. The inspector checks bytecode, external Metro map contents, production client bindings, anon JWT metadata, private-secret patterns, export paths and natural runtime. Raw environment/config/fingerprint/audit/export/disassembly output stays in runner-private files and is never printed/uploaded. No provider call or customer data is needed.

Only a structural PASS creates the allowlisted safe export and sanitized `inspection-summary.json` for a three-day GitHub artifact. Maps/logs/raw fingerprint/audit are excluded. Retained old dependency advisories are classified against actual Metro source-map package reachability. A high/critical package present in the bundle requires explicit security review; absence from one map does not prove universal safety. The old baseline is **not security green**, even when structural export succeeds, and artifact upload is not publication approval.

The actual bundle-paired composed map must contain exactly one `node_modules/decode-uri-component/index.js` entry with UTF-8 source SHA256 **c9b602f467672f91b22b6a297031067889f119ac7096c25cce25e283ad777ba6**. Missing or duplicate entries, any modified/unpatched content, and conflicting decoder content in additional maps fail before copying artifacts. A fixed decoder in an unrelated map cannot satisfy the composed-map gate. `uriDecoderBackport` records this source evidence separately; package metadata remains0.2.2, so its unchanged audit finding is not silently removed or relabeled.

## Operator gates

No default-branch registration or master change is part of this plan. The existing `codex/ari-legacy57-export-checks` tooling branch (created from a925) uses the **already registered** `.github/workflows/ci.yml` as an export-only workflow on this branch alone. Root reviews and commits the updated tooling, then can dispatch `ci.yml --ref codex/ari-legacy57-export-checks`. The branch is neither master nor a version tag; the existing master/tag EAS build workflow is not triggered by its push. The baseline `codex/ari-v57-upgrade-bridge` stays at a925 and the separate reviewed application branch stays at c222. The job checks out exact application c222; the tooling workflow revision does not enter its fingerprint. **Never merge this CI replacement into application master.** This update performs no commit, push or dispatch.

After a root-approved dispatch, inspect the sanitized receipt, exact source/runtime and reachable advisory findings. A successful artifact still does not establish a genuine exact-native canary, installed public57 OTA delivery, before/after queued-record correctness, account switching or consent-safe server cutover. All remain separate gates. No scheduled AI or release activation is performed by this workflow.

Local preparation/testing uses D-drive files and lightweight Node-core synthetic fixtures only; no local package installation or Hermes export. Although root reports local free space has recovered, this remains the cloud-only export plan. GitHub Ubuntu uses its own isolated `RUNNER_TEMP`. The runner-owned nonce directory is removed after the safe artifact step, including on failure.
