# Cloud export inspection — 5 December 2026

This is tooling branch codex/ari-legacy57-export-checks, based on reviewed finite Android57 bridge a9253815778b47cc33cf986db9024c1d2c2c59e4. The app is checked out separately at that exact immutable commit in the cloud job. Existing bridge branch and other refs remain intact.

Root reviewed the manual export-only workflow and helpers;37 combined Node guard tests pass. This branch deliberately replaces the already-registered .github/workflows/ci.yml with that manual workflow. Dispatch it by the registered path and this tooling branch. No default/master registration, tag push, app-master merge, EAS build, update publication or channel change is part of this tooling. Never merge this CI replacement into the app release branch.

The workflow reuses the existing EXPO_TOKEN secret only for official EAS production environment/fingerprint commands, strips private/provider credentials before Metro, verifies natural84cc runtime and production bindings, and uploads only scanned payload plus sanitized review receipt. Raw logs/config/env/maps/audit/fingerprint stay private and are removed. Source app/data/native/dependency files are unchanged by tooling.

After dispatch, follow actual exit status and sanitized receipt. The finite bridge has511 full cloud unit tests plus typecheck/lint PASS; its dependency audit fails with47 advisories on Linux (31moderate/14high/2critical), versus56 locally on Windows. Reachability is not exploitability or security approval. Exact-native delivery/queue/account acceptance remains pending while owner pauses the phone. No OTA or production backend/store release here.
