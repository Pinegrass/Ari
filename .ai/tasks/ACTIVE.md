# Active release task

Keep Ari free; Google/Apple new accounts and legacy email preserved. No SMTP purchase.
1. Verify staging APKd1be9161/source3c7c160 syncs the three owned fixture records,
   persists across restart and exports CSV/JSON. New cloud session required; clean up.
2. CI46823130432 on copy/accessibilityc96b159 passes all4 jobs. Final artifacts must include
   both this commit and the Android ledger fix;061 artifacts are historical only.
3. Finish pending private Apple/Gemini setup and Google project access, then actual
   provider login/deletion and synthetic structured-report acceptance.
4. Prepare a schema-compatible worker hotfix from711ed73; do not deploy PR28 wholesale.
5. Complete backup/isolated restore, iOS native, fluent/legal/store/market/pilot gates.
OTAba19d21 audit0/tests/export pass; fingerprint differs from public57, so no publish
or runtime override. Production/daily/outbox unchanged. See20-CURRENT-STATE.md.
