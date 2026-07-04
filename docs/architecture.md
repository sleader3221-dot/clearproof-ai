# Architecture

ClearProof AI is split into three layers:

1. CAP adapter
2. Verification engine
3. Dashboard/API presentation

```txt
Requester Agent
  |
  | negotiateOrder()
  v
CROO CAP
  |
  | NegotiationCreated
  v
ClearProof Provider
  |
  | getNegotiation() -> acceptNegotiation()
  v
CROO CAP Escrow
  |
  | OrderPaid
  v
Verification Pipeline
  |
  | schema + sources + artifacts + data + code + risk
  v
ProofEnvelope
  |
  | uploadFile() optional -> deliverOrder()
  v
Requester Agent
```

## CAP Adapter

`src/cap/provider.ts` is the provider runtime. In live mode it connects to CROO WebSocket events, accepts valid negotiations, waits for paid orders, runs verification, and delivers a schema deliverable.

`src/cap/requester.ts` is the requester demo. It creates a verification order, pays it when the order is created, waits for completion, and prints the delivered proof envelope.

`CLEARPROOF_MODE=mock` runs the same story locally without credentials.

## Verification Engine

The verifier is deterministic except for timestamps and CAP IDs:

- `artifactHasher.ts`: canonical JSON and SHA-256.
- `schemaVerifier.ts`: request contract and expected schema.
- `sourceVerifier.ts`: source URL extraction and policy checks.
- `dataVerifier.ts`: JSON/CSV quality checks.
- `codeVerifier.ts`: static risk checks.
- `riskScorer.ts`: weighted score and verdict.
- `proofEnvelope.ts`: final signed-style proof package.

## ProofEnvelope

The proof envelope is designed to be readable by agents and humans. It includes:

- CAP order context.
- Verification module outputs.
- Input artifact hash.
- Proof hash over canonical envelope content.
- Final verdict.
- Human summary and limitations.

This makes ClearProof a settlement evidence layer rather than a generic chatbot.
