# Ari iOS metadata —1.3.0 release draft

Bundlecom.pinegrass.ari; extensioncom.pinegrass.ari.share-extension; App Store Connect
app6789322260. Current six-language name/subtitle/description drafts are in
[store-listings-2026-11-30.json](store-listings-2026-11-30.json). Drafts need fluent
review and have not been uploaded. Ari remains free; no subscription purchase is
required. Review category/age rating through the current Apple questionnaire.

Supporthttps://aritomo.in/support; privacyhttps://aritomo.in/privacy;
marketinghttps://aritomo.in; account deletionhttps://aritomo.in/account-deletion.
Owner reviewer contact/phone and a privately provisioned review account remain
required. Never publish a test password in metadata or reuse obsolete demo access
without verifying it against the submitted source.

Codemagic signing now succeeds. Build6b0da88fae3def2365e72de5 exports a signed
1.3.0(7) IPA on a4269a1, with the main app and ShareExtension. This is newer than
the previous c61d12b artifact but predates the later chat/voice language change.
It has not been uploaded to TestFlight and is not exact-source native acceptance.
The owner selected Codemagic; no Apple password workaround or EAS signing reset.

Capture actual accepted-build screenshots. Use the current device slots and
[Apple screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications),
not the archived6.7/6.5/5.5-inch requirement list. The app is iPhone-only
(supportsTabletfalse). Check the final archive's privacy manifests, entitlement
matching, universal links and notification/auth flows in native acceptance.

[STORE_LISTING.md](../STORE_LISTING.md) records factual Data Safety/App Privacy
review notes. Do not claim all speech processing is on-device, legal compliance
is certified, or no provider receives data. Reviews reflect recorded entries,
not known bank balances or actual savings; financial profiles remain IN/US/GB/AU.

Follow the repository release workflow with an exact accepted source and artifact.
Compilation, a queued submission and an old TestFlight build are distinct from
Apple processing, tester availability and public release.
