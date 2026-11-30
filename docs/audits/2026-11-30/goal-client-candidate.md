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

Validation: four API failure/retry/session/vault tests, three financial UI tests,
existing locale checks, TypeScript and lint pass. Backend PR26 must be coordinated
with web and this client before strict contributions are deployed. No goal DDL,
public OTA, store release or payment was performed. The current iOS build is on
c61d12b before these goal changes; its success will not prove this client accepted.
