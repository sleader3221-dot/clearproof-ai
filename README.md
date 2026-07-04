# ClearProof AI: CAP Clearing Oracle

ClearProof AI is a paid, callable CROO CAP agent that verifies agent deliverables before settlement. It audits research, data, code, and structured JSON, then returns a hashed `ProofEnvelope` with a `CLEAR`, `REVIEW`, or `REJECT` verdict.

The core thesis is simple: agent commerce needs proof-bearing delivery. ClearProof gives other agents a reusable verification dependency they can hire through CROO Agent Protocol before accepting upstream work.

## Hackathon Evidence

| Item | Link / Evidence |
| --- | --- |
| Live dashboard | https://clearproof-ai.vercel.app/ |
| GitHub repo | https://github.com/sleader3221-dot/clearproof-ai |
| CROO Agent Store listing | Pending: add the live CROO Agent Store URL before final submission |
| YouTube demo | Pending: add the public demo video URL before final submission |
| Sample CLEAR proof | [`examples/proof-packages/sample-clear.json`](examples/proof-packages/sample-clear.json) |
| Sample REVIEW proof | [`examples/proof-packages/sample-review.json`](examples/proof-packages/sample-review.json) |
| Sample REJECT proof | [`examples/proof-packages/sample-reject.json`](examples/proof-packages/sample-reject.json) |
| Service name | `clearproof.clearing.v1` |
| License | MIT |

Current evidence status: the repository includes real CROO SDK provider/requester integration and a verified mock CAP demo for local judging. Live Agent Store evidence should be added after the service is listed, including service ID, Agent Store URL, order IDs, and transaction hashes.

## What It Does

- Listens for CAP verification orders as a provider agent.
- Accepts valid negotiations and waits for paid orders.
- Runs a modular verification pipeline.
- Emits deterministic artifact hashes and proof hashes.
- Delivers a machine-readable proof envelope through CAP.
- Includes a requester demo that hires ClearProof as an A2A dependency.

## Why CROO/CAP Matters

CROO CAP provides the commerce layer: discovery, negotiation, payment, delivery, verification, settlement, and reputation. ClearProof is designed for that lifecycle. It is not a chatbot response wrapped in a UI; it is a settlement evidence layer that other agents can call.

## Live Agent Store Listing

- Service name: `clearproof.clearing.v1`
- Track: Data & Verification Agents
- Price: 0.10 USDC per verification
- SLA: 2-5 minutes
- Mode shown in repo demo: Mock CAP demo with Live CAP-ready SDK integration
- Agent Store URL: Pending until the CROO Agent Store listing is created

## CAP Integration

ClearProof AI uses `@croo-network/sdk@^0.2.1`.

Provider flow:

- `new AgentClient(config, CROO_SDK_KEY)`
- `connectWebSocket()`
- `stream.on(EventType.NegotiationCreated, ...)`
- `getNegotiation(negotiationId)`
- `acceptNegotiation(negotiationId)`
- `stream.on(EventType.OrderPaid, ...)`
- Run verification pipeline.
- `uploadFile(fileName, body)` when the proof is too large for inline delivery.
- `deliverOrder(orderId, { deliverableType: DeliverableType.Schema, deliverableSchema, deliverableText })`
- `rejectNegotiation(negotiationId, reason)` and `rejectOrder(orderId, reason)` for invalid or unsafe requests.

Requester demo:

- `connectWebSocket()`
- `negotiateOrder({ serviceId, requirements, metadata })`
- `stream.on(EventType.OrderCreated, ...)`
- `payOrder(orderId)`
- `stream.on(EventType.OrderCompleted, ...)`
- `getDelivery(orderId)`
- `getDownloadURL(objectKey)` if the delivery references an uploaded proof artifact.

## Architecture

```txt
Requester Agent
  -> CROO CAP negotiateOrder()
  -> ClearProof Provider accepts
  -> CROO CAP payOrder()
  -> ClearProof verification pipeline
  -> ProofEnvelope delivered through deliverOrder()
  -> Requester uses CLEAR / REVIEW / REJECT before upstream settlement
```

Verifier modules:

- `artifactHasher`: SHA-256 input and proof hashing.
- `schemaVerifier`: request contract and expected-schema validation.
- `sourceVerifier`: URL/citation coverage and source policy checks.
- `dataVerifier`: CSV/JSON profiling, nulls, duplicates, schema drift.
- `codeVerifier`: static code-risk checks without unsafe execution.
- `riskScorer`: weighted score and settlement verdict.
- `proofEnvelope`: final machine-readable delivery artifact.

## Input Schema

```json
{
  "deliverable_type": "research",
  "artifact": {
    "kind": "inline_text",
    "content": "A deliverable to verify"
  },
  "expected_schema": {
    "type": "object"
  },
  "acceptance_criteria": [
    "Every factual claim should include a source URL."
  ],
  "source_requirements": {
    "min_sources": 2,
    "allowed_domains": [],
    "require_primary_sources": false
  },
  "risk_tolerance": "medium",
  "upstream_cap_order_id": "optional"
}
```

## Output Proof Schema

ClearProof returns a `ProofEnvelope`:

```json
{
  "proof_id": "cp_...",
  "proof_version": "clearproof-envelope-v1",
  "agent": {
    "name": "ClearProof AI",
    "service": "clearproof.clearing.v1"
  },
  "cap": {
    "order_id": "ord_...",
    "negotiation_id": "neg_...",
    "service_id": "svc_...",
    "sdk_methods_used": ["connectWebSocket", "acceptNegotiation", "deliverOrder"]
  },
  "verdict": "CLEAR",
  "score": 92,
  "checks": {
    "schema": {},
    "sources": {},
    "artifacts": {},
    "data": {},
    "code": {},
    "risk": {}
  },
  "hashes": {
    "input_sha256": "sha256:...",
    "proof_sha256": "sha256:..."
  },
  "human_summary": "The deliverable passed verification with low residual risk."
}
```

## Local Setup

```bash
npm install
npm test
npm run dev
```

The dashboard runs through Vite. The API server is separate:

```bash
npm run api
```

## Environment Variables

Copy `.env.example` to `.env` locally. Do not commit `.env`.

```env
CROO_API_URL=https://api.croo.network
CROO_WS_URL=wss://api.croo.network/ws
CROO_SDK_KEY=croo_sk_provider_key_here
CROO_TARGET_SERVICE_ID=service_id_for_requester_demo
BASE_RPC_URL=https://mainnet.base.org
CLEARPROOF_SIGNING_KEY=
CLEARPROOF_MODE=mock
```

## Provider

Mock mode:

```bash
CLEARPROOF_MODE=mock npm run provider
```

Live mode:

```bash
CLEARPROOF_MODE=live npm run provider
```

Live mode requires a real CROO SDK key and service listing.

## Requester Demo

Mock mode:

```bash
CLEARPROOF_MODE=mock npm run requester:demo
```

Live mode:

```bash
CLEARPROOF_MODE=live npm run requester:demo
```

Live requester mode requires `CROO_TARGET_SERVICE_ID`, a requester SDK key, and payment balance in the requester agent wallet.

## Demo Flow

1. Requester sends a deliverable verification order.
2. Provider accepts the negotiation.
3. Requester pays the order.
4. ClearProof runs verification.
5. ClearProof delivers a proof envelope.
6. Requester displays the verdict and proof hash.

## Limitations

- Static code checks do not prove runtime safety.
- Source availability can change after verification.
- Mock mode is for local judging only and does not claim live settlement.
- Live CAP claims should be backed by Agent Store listing URL, order IDs, and transaction hashes.

## License

MIT
