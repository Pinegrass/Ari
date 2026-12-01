# Latest checkpoint — Report fixes verified; builds and credentials pending

Read docs/audits/2026-12-02/release-checkpoint.md for the latest bounded state.
Backend 7fd2f2bbddf13c296d87b1cdb12e0f9859692c61: cents, month budget windows,
recorded-net labels and explicit goal denominations fixed. 785 tests and all five
CI46736885022 jobs pass (one Docker startup retry). PR28 updated. Staging APIc7f778f,
productionfdd03c4, web b184c74 unchanged. Do not deploy the full auth/schema branch
to monthly worker711ed73; prepare a separate compatible hotfix after provider proof.

Apple Services ID scope SAVED and enabled/Ari association verified after reopening.
Exact previously approved four domains/two callbacks were reviewed before Save.
No Ari private key exists; manual key creation/download remains. Google tab8 verification is complete; dev@pinegrass.in lacks access to Ari project
884760562268. Asked which account owns it; do not request password again or broad IAM.
Railway smoke tab7 still has original key reference, deployment e0e4005e CRASHED,
no staged changes. Needs private existing key entry on isolated staging service.
Request documented takeover before credential steps; never expose secrets in chat.

Latest security sources: main139f58d2b57c5c86d99d627d7af685ee7631a1d0 and
OTA9c1b5058170fb199b570d3aefe69432078c05780. Main audit0, types/lint/config8 pass;
local UI timeout passed on isolated rerun. CI46739193369 all four jobs pass. OTA retains
XML findings/runtime/canary gate; all517 post-ws tests pass.

iOS6b0f2c967db6af2a27663e95 failed npm audit on sourcea3817b4 after new advisories;
Android71/acceptance EAS673978a1/a9fa2430 canceled. Replacement builds started: Android72f700e05b, staging APK7319a8c5, iOS6b0f3029
on source061f3cc. iOS source/audit/prebuild/profiles passed; final artifacts pending. No store/TestFlight/OTA. Old signed70/7 historical.

Next: complete credential handoff, synthetic provider comparison, compatible worker
hotfix, native reports/RTL/export/deletion/provider acceptance, backup/recovery and
fluent/privacy/store/market review. Financial countriesIN/US/GB/AU, UIlanguages6.
Keep existing email accounts; reset delivery unverified. Issue16open, issue19closed.
Preserve canonical dirty repos. Author+committerdev@pinegrass.in, GitHubdev-pinegrass.
Cloud fixture cleanup remains zero and sessions stopped; personal phones untouched.

Apple key draft is at Register, Ari-only primary association reviewed; user must
register/download .p8 privately. Railway tab7 is the isolated smoke Variables page;
working existing Gemini key must be entered there, not chat. Request documented
manual takeover. Google owner question remains pending. Final OTA lock9c1b505 has
valid npm ls graph, types/lint/517 tests pass; CI46741021989 unit/types/lint pass; XML audit fails (eight high advisories).

New iOS build6b0f3029 FINISHED; signed1.3.0(7) artifact is Downloads/Ari (4).ipa,
SHA2a00bfa8d8469145a92ad08f9581ce5f682940659db83c55fa068f2f8a92302b,
runtime6450c23e5c42758e053e02ad198e2c0fabeaa324. App/share profiles/entitlements and
six languages inspected. Supersedes old iOS7 artifact; never upload the old file.
No TestFlight/store submission. Android72f700e05b still building; verify on resume.
