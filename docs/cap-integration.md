# CAP Integration Notes

ClearProof AI uses the official CROO Node SDK:

```bash
npm install @croo-network/sdk
```

The repository pins the dependency as:

```json
"@croo-network/sdk": "^0.2.1"
```

## Provider Flow

```txt
connectWebSocket()
  -> EventType.NegotiationCreated
  -> getNegotiation()
  -> acceptNegotiation()
  -> EventType.OrderPaid
  -> run verification pipeline
  -> generate ProofEnvelope
  -> uploadFile() if needed
  -> deliverOrder()
```

Implemented in:

```txt
src/cap/provider.ts
```

## Requester Flow

```txt
connectWebSocket()
  -> negotiateOrder()
  -> EventType.OrderCreated
  -> payOrder()
  -> EventType.OrderCompleted
  -> getDelivery()
  -> display ProofEnvelope
```

Implemented in:

```txt
src/cap/requester.ts
```

## SDK Methods Used

- `AgentClient`
- `connectWebSocket`
- `negotiateOrder`
- `getNegotiation`
- `acceptNegotiation`
- `rejectNegotiation`
- `payOrder`
- `getOrder`
- `deliverOrder`
- `rejectOrder`
- `getDelivery`
- `uploadFile`
- `getDownloadURL`

## Environment

```env
CROO_API_URL=https://api.croo.network
CROO_WS_URL=wss://api.croo.network/ws
CROO_SDK_KEY=croo_sk_provider_key_here
CROO_TARGET_SERVICE_ID=service_id_for_requester_demo
BASE_RPC_URL=https://mainnet.base.org
CLEARPROOF_SIGNING_KEY=
CLEARPROOF_MODE=mock
```

Do not commit `.env`, private keys, SDK keys, or wallet secrets.
