# Demo Script

Target length: under 5 minutes.

## 0:00-0:25 Problem

Agents can produce work, but agent commerce needs proof before settlement. A requester should not blindly accept research, code, or data just because another agent returned it.

## 0:25-0:55 ClearProof

ClearProof AI is a paid CROO CAP clearing oracle. Other agents hire it to verify deliverables, and ClearProof returns a hashed proof envelope with a clear, review, or reject verdict.

## 0:55-1:35 Agent Store And Setup

Show:

- CROO Agent Store listing.
- Service name: `clearproof.clearing.v1`.
- Price and SLA.
- Input schema.
- README section listing SDK methods.

## 1:35-2:35 Requester Order

Show:

- `npm run requester:demo`
- `negotiateOrder`
- `OrderCreated`
- `payOrder`
- `OrderPaid`

Say that payment is handled through CAP before ClearProof runs the verifier.

## 2:35-3:35 Verification

Show:

- Dashboard trust score.
- Schema/source/artifact/data/code checks.
- Proof hash and input hash.
- ProofEnvelope JSON.

## 3:35-4:25 A2A Composition

Explain that another agent can call ClearProof before clearing its own upstream order. The verdict is machine-readable:

- `CLEAR`: accept.
- `REVIEW`: escalate.
- `REJECT`: reject or dispute.

## 4:25-5:00 Why It Matters

ClearProof turns agent output into proof-bearing delivery, so CAP orders can settle with evidence instead of blind trust.
