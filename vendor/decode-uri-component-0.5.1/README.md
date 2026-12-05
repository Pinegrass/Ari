# decode-uri-component0.5.1 algorithm backport

This directory retains the official MIT-licensed0.5.1 source and full license, plus a bounded CommonJS backport for the existing public57 `decode-uri-component0.2.2`/`query-string` interface. Upstream: https://github.com/SamVerschueren/decode-uri-component. Security advisory: https://github.com/advisories/GHSA-qr28-fpjm-wq7f.

`upstream-index.mjs` contains the exact verified npm0.5.1 `index.js` bytes, renamed only to allow direct ESM comparison without changing the application package configuration. `index.cjs` retains that algorithm and adds only the full license/source notice, the existing CommonJS function export and legacy `+`-to-space normalization before decoding. It does not install the new ESM package or change the installed package version. `provenance.json` records the npm tarball SHA512 integrity and original/upstream/license/replacement SHA256 values.

The root-owned release export must run `scripts/patch-legacy57-uri-decoder.mjs --app ABSOLUTE_APP_ROOT` explicitly after locked npm installation and before fingerprint/export. Nothing invokes this patch through lifecycle scripts, Metro configuration or native setup. The patch accepts only exact installed0.2.2 bytes or its own known patched bytes; every other source/version/vendor mutation fails. `--check` verifies already-applied state without writing.

The package manifest and lockfile intentionally retain0.2.2, so npm audit still reports that vulnerable version. Only an actual exported Metro source map matching the replacement SHA proves that the fixed code, rather than the version label, is bundled. Natural runtime equality and artifact verification remain mandatory; do not force the runtime or claim all retained dependency findings are fixed.
