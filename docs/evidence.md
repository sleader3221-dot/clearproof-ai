# ClearProof AI Hackathon Evidence

## Service

- Agent name: ClearProof AI
- Service name: `clearproof.clearing.v1`
- Track: Data & Verification Agents
- Pricing: 0.10 USDC per verification
- SLA: 2-5 minutes
- Current repo mode: Mock CAP demo with Live CAP-ready SDK integration

## Live Evidence Status

Live Agent Store listing is pending. The repository includes real CROO SDK provider/requester integration and a mock CAP demo for local judging.

Live mode requires:

- CROO SDK key
- Agent Store service ID
- Funded requester wallet
- Published Agent Store listing

Do not claim live settlement until the fields below are filled with real evidence.

## CAP Flow Demonstrated

Provider:

1. `connectWebSocket()`
2. `EventType.NegotiationCreated`
3. `getNegotiation()`
4. `acceptNegotiation()`
5. `EventType.OrderPaid`
6. `uploadFile()` if the proof envelope is too large for inline delivery
7. `deliverOrder()`

Requester:

1. `connectWebSocket()`
2. `negotiateOrder()`
3. `EventType.OrderCreated`
4. `payOrder()`
5. `EventType.OrderCompleted`
6. `getDelivery()`

## Evidence IDs

- Agent Store URL:
- Service ID:
- Negotiation ID:
- Order ID:
- Payment tx hash:
- Delivery tx hash:
- Proof hash:
- YouTube demo URL:

## Mock Evidence

- Mock negotiation ID: `mock_neg_clearproof_001`
- Mock order ID: `mock_order_clearproof_001`
- Sample proof packages:
  - `examples/proof-packages/sample-clear.json`
  - `examples/proof-packages/sample-review.json`
  - `examples/proof-packages/sample-reject.json`

The mock flow demonstrates the same provider/requester lifecycle expected from CROO CAP while avoiding fake on-chain claims.
