# Tomo language forwarding candidate

The UI supports six languages, but chat requests previously reduced every choice
other than Hindi to English. Preserve the validated selected EN/HI/ES/FR/PT-BR/AR
tag, with English fallback for unsupported/unreadable settings. Existing financial
PII scrubbing and bounded chat history are unchanged.

Seven focused tests pass for all six tags, card-number scrubbing and storage/error
fallback. TypeScript and targeted ESLint pass. Matching backend coaching-language
candidate negotiates these tags, localizes exact recorded-spending answers and
keeps historical goal denominations intact. No native dependency was added.

Android69 build6533fa3a-5d97-478e-8c67-8b51dd8f1c54 and Codemagic iOS build
6b0da88fae3def2365e72de5 were started on a4269a1 before this JavaScript-only change.
Their compile results do not establish native acceptance of this newer source.
Keep OTA runtime compatibility and coordinated backend/client rollout explicit.


The voice recognizer also previously used the financial-country locale for every
non-Hindi choice. It now uses the selected display-language tag; English retains
the country-specific English locale. Five added cases verify ES/FR/PT-BR/AR and
that English behavior; original Hindi permission/error/transcript tests remain.
No on-device-only recognition guarantee is introduced. The device service may
use a provider network, as the current in-app privacy policy already states.
