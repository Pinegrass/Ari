# Savings-goal client safety candidate

Contributions verify goal-contribution-v1 before any mutation, so an older API
cannot ignore operation IDs and apply a lost-response retry twice. The immutable
pending request is saved in platform SecureStore before sending, read back before
mutation, and retained across lost replies, conflicts and account/session changes.
A different pending contribution requires explicit retry of the original request.
Corrupt or failed storage blocks sending; financial payloads are not added to
AsyncStorage. Successful receipts reload current goals rather than replacing a
later balance with the original replay snapshot. Refresh failure offers reload,
not an ambiguous retry of an already accepted contribution.

Historical goal currencies require explicit confirmation. Different currencies
are labelled with their own ISO currency, never converted or combined into the
account's totals. Unknown currencies are excluded and labelled unconfirmed.
Safety copy covers EN/HI/ES/FR/PT-BR/AR; fluent review remains required.

Validation: five API failure/retry/session/vault tests, four financial UI tests,
existing locale checks, TypeScript and lint pass. Backend PR26 must be coordinated
with web and this client before strict contributions are deployed. Two goal migrations and54 hosted checks are accepted only in isolated staging;
no production DDL, public OTA or store release. The signed iOS1.3.0(7) artifact
uses c61d12b before these goal changes and is not native acceptance of this client.

Explicit recovery actions carry the original operation ID even after another action
cleared the journal. Synchronous tap coalescing prevents a second credit before
React renders the busy state. Full CI46461935915 at a9612b0 passes757 tests/79suites and all four jobs,
including the explicit-retry regression.
