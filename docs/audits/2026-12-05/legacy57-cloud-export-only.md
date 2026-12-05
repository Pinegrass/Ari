# Finite public57 bridge — export-only cloud preparation

This manual GitHub Actions workflow is **prepared, not dispatched**. It does not publish an update, edit a channel, create an EAS build, submit to a store, update dependencies or add credentials. Root reviews, commits and decides whether/how to dispatch it.

## Existing access and immutable inputs

Read-only GitHub CLI checks used the active `dev-pinegrass` actor. Repository secret **names only** confirmed `EXPO_TOKEN`; no repository variable names were listed. Its presence and prior use in the existing EAS workflow do not prove that the token remains valid or has the required project access. No secret value was retrieved.

- Application checkout is fixed to reviewed `a9253815778b47cc33cf986db9024c1d2c2c59e4`, separately from the workflow/inspection checkout. Dispatch inputs cannot select unreviewed application code.
- Official EAS CLI is pinned to **23.2.0** in runner-private storage. Application install uses the existing lockfile; no audit fix or override is introduced.
- Expected Android runtime is the naturally generated **84cc28590bb0a1fffcf4a346d97bd40e18faac45**, via `fingerprint:generate --build-profile internal-release --platform android --json --non-interactive`. A mismatch fails; nothing forces/rewrites a runtime.
- `env:exec production` is the official read path for existing EAS production environment values. `APP_VARIANT=production` and the existing internal-release profile are explicit.
- Its shell command starts with literal `exec ` followed by individually quoted arguments. This preserves argument escaping through EAS23.2.0's outer-quote sanitizer, which otherwise strips quotes from the first and last argv tokens. A synthetic regression uses that exact sanitizer logic.

## Credential and output boundaries

Both package installations and dependency audit run before, and without, `EXPO_TOKEN`. The token exists only on the official env/fingerprint/export inspection step. Before Metro/app export executes, its environment is reduced to OS/public client variables and required client-config path; Expo, Sentry/provider and GitHub credentials are omitted. Dotenv loading is disabled and Sentry automatic upload is disabled.

Failures expose only numeric exit status, allowlisted spawn error codes and fixed inner-stage/scanner categories. Raw child stdout/stderr, exception messages, environment values, private paths, config and credentials are never surfaced. The first cloud run that reached this step (`47504047792`) failed with the deliberately generic outer error before this quoting correction; it did not produce or upload a safe export. Only another root-approved run can verify the corrected integration.

The command is ordinary Android `expo export --source-maps external --max-workers 1`, with the default Hermes bytecode mode. No `--no-bytecode`, update, build, submit or channel command exists. The locked `hermes-compiler/hermesc/linux64-bin/hermesc` disassembles the actual output directly into private file descriptors, avoiding Node's buffered stdout size limit. The inspector checks bytecode, external Metro map contents, production client bindings, anon JWT metadata, private-secret patterns, export paths and natural runtime. Raw environment/config/fingerprint/audit/export/disassembly output stays in runner-private files and is never printed/uploaded. No provider call or customer data is needed.

Only a structural PASS creates the allowlisted safe export and sanitized `inspection-summary.json` for a three-day GitHub artifact. Maps/logs/raw fingerprint/audit are excluded. Retained old dependency advisories are classified against actual Metro source-map package reachability. A high/critical package present in the bundle requires explicit security review; absence from one map does not prove universal safety. The old baseline is **not security green**, even when structural export succeeds, and artifact upload is not publication approval.

## Operator gates

No default-branch registration or master change is part of this plan. After reviewing the frozen files, root creates a dedicated `codex/ari-legacy57-export-checks` tooling branch from exact `a9253815778b47cc33cf986db9024c1d2c2c59e4` in this existing checkout, copies `.github/workflows/legacy57-export-only.yml` into the **already registered** `.github/workflows/ci.yml` on that tooling branch only, and commits the workflow/helpers/tests/docs with the authorized dev identity. Root can then dispatch the registered `ci.yml` with `--ref codex/ari-legacy57-export-checks`. The branch is neither master nor a version tag; the existing master/tag EAS build workflow is not triggered by that branch push. The baseline `codex/ari-v57-upgrade-bridge` ref stays at a925 unchanged. Application checkout inside the job remains exact a925; the tooling workflow revision does not enter its fingerprint. This preparation performs no branch creation, commit, push or dispatch.

After a root-approved dispatch, inspect the sanitized receipt, exact source/runtime and reachable advisory findings. A successful artifact still does not establish a genuine exact-native canary, installed public57 OTA delivery, before/after queued-record correctness, account switching or consent-safe server cutover. All remain separate gates. No scheduled AI or release activation is performed by this workflow.

Local preparation/testing uses D-drive files and lightweight Node-core synthetic fixtures only; no local package installation or Hermes export. Although root reports local free space has recovered, this remains the cloud-only export plan. GitHub Ubuntu uses its own isolated `RUNNER_TEMP`. The runner-owned nonce directory is removed after the safe artifact step, including on failure.
