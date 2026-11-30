# Provider signup release candidate

Owner chose Google/Apple for new accounts and preserved existing email/password
accounts. Both Login/Register routes now open the provider entry point; existing
email sign-in is an explicit disclosure. Retired email registration is rejected
locally. Old navigation routes remain valid. Six-language signup/setup/deletion copy.

New provider sessions require the updated server country contract. First-run country
selection precedes money screens and is explicit; an old cached profile is gated
until the new service validates it. Existing currencies are never relabelled.
A failed setup retains its draft. Account deletion is available before country setup.

Google browser/Apple browser sign-in uses a CSPRNG/S256 PKCE verifier kept only in
the active flow. Expo native cryptography avoids auth-js's React Native plain-PKCE
fallback. Apple native ID-token exchange includes a fresh hashed nonce. Provider
reauthentication uses a separate client/flow and verifies the original account before
returning proof; it never overwrites the active account or persists its proof token.
Deletion retains owner-bound local bill cleanup and a single non-replayed request.
Rapid credential/provider taps coalesce synchronously.

The next Android native build removes unused SYSTEM_ALERT_WINDOW through manifest
merge removal. Generated introspection confirms the removal directive; final AAB
permission absence still needs verification. Existing storage permissions are capped
at SDK32, and no SMS permission was found in the previous artifact. Paid paths remain
disabled. This native configuration change needs a new build/runtime, never a forced
public57 OTA fingerprint. Source/types/lint and seven release-config checks pass;
775 unit tests/82 suites pass (one pre-existing skip), plus focused S256 flow cases.

Backend provider policy/country schema and compatible clients must be coordinated.
Apple is configured for native iOS; Apple browser OAuth needs an associated Services
ID and server-side secret before the Android/web Apple option is accepted. Preserve
com.pinegrass.ari in Supabase when adding the Services ID. Associate it with the same
primary App ID so Apple identities remain grouped. No Apple key belongs in Git/mobile.

Existing password login is preserved; email reset delivery remains unverified.
No SMTP purchase/configuration, public OTA, native upload or store submission here.
Exact provider/native/report/RTL/export/deletion acceptance, backup/recovery,
financial-country coverage and fluent/privacy/store reviews remain release gates.
Physical personal-phone tests remain paused; cloud simulator checks are allowed.

The release-acceptance profile creates internal APKs/unsigned iOS simulator builds
against isolated staging services. Its anon JWT is deliberately public, limited to
the staging project's anon role and subject to RLS; no service credential is embedded.
It inherits existing production Google/Firebase public configuration for provider
bindings, but overrides both data endpoints, disables Sentry and disables OTA loading.
The pre-install guard rejects production endpoints, privileged/wrong-project keys,
paid mode and test entitlement overrides. Production/native artifact workflows are
unchanged. Record the exact acceptance commit separately from production build70.
