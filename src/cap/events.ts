export interface ClearProofEvent {
  type: string;
  at: string;
  detail: string;
  order_id?: string;
  negotiation_id?: string;
}

export function recordEvent(type: string, detail: string, ids: Partial<Pick<ClearProofEvent, 'order_id' | 'negotiation_id'>> = {}): ClearProofEvent {
  return {
    type,
    at: new Date().toISOString(),
    detail,
    ...ids
  };
}

export function createMockEventLog(orderId = 'mock_order_clearproof_001', negotiationId = 'mock_neg_clearproof_001'): ClearProofEvent[] {
  return [
    recordEvent('connectWebSocket', 'Mock requester and provider connected to CAP event stream.'),
    recordEvent('NegotiationCreated', 'Requester submitted ClearProof verification requirements.', { negotiation_id: negotiationId }),
    recordEvent('getNegotiation', 'Provider fetched negotiation requirements.', { negotiation_id: negotiationId }),
    recordEvent('acceptNegotiation', 'Provider accepted and created order.', { negotiation_id: negotiationId, order_id: orderId }),
    recordEvent('OrderCreated', 'Requester observed order creation.', { order_id: orderId }),
    recordEvent('payOrder', 'Requester paid mock order.', { order_id: orderId }),
    recordEvent('OrderPaid', 'Provider observed paid order and started verification.', { order_id: orderId }),
    recordEvent('deliverOrder', 'Provider delivered ProofEnvelope.', { order_id: orderId }),
    recordEvent('OrderCompleted', 'Requester fetched delivered ProofEnvelope.', { order_id: orderId })
  ];
}
