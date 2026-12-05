# Durable Decisions
## DEC-001 — Independent mobile, web and backend repositories
Status: ACCEPTED
Date: unknown

Decision: Mobile, web and backend retain independent Git histories and deployments.

Reason: Current workspace/remotes implement this split.

Consequences: Cross-surface releases require three checkpoints and contract verification.

Do not revisit unless: migration preserves deployability and history.

## DEC-002 — Razorpay is the web payment rail
Status: ACCEPTED
Date: 2026-09-02

Decision: Web subscriptions use Razorpay; entitlement reconciliation remains server-controlled.

Reason: Current web/backend code and handoff commits.

Consequences: Never trust client-only payment success.

Do not revisit unless: billing migration includes webhook and entitlement transitions.

##5December2026: finite public57 bridge
Use exact4b native/dependency/config inputs; no receipt/AI-permission emulation or ledger/auth rewrite. Unsupported legacy calls fail before network and explain upgrade; missing historical goal denomination is not guessed. Natural runtime proof is necessary but not a security or delivery approval. See latest handoff; no public OTA published.
