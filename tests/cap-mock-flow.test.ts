import { describe, expect, it } from 'vitest';
import sampleInput from '../examples/sample-research-input.json';
import { createMockEventLog } from '../src/cap/events';
import { runVerificationPipeline } from '../src/verifier/proofEnvelope';
import { parseVerificationRequest } from '../src/verifier/schemaVerifier';

describe('mock CAP flow', () => {
  it('contains the provider and requester lifecycle events judges expect', () => {
    const events = createMockEventLog();
    const eventTypes = events.map((event) => event.type);

    expect(eventTypes).toContain('connectWebSocket');
    expect(eventTypes).toContain('NegotiationCreated');
    expect(eventTypes).toContain('acceptNegotiation');
    expect(eventTypes).toContain('payOrder');
    expect(eventTypes).toContain('deliverOrder');
    expect(eventTypes).toContain('OrderCompleted');
  });

  it('delivers a proof envelope after mock payment', () => {
    const request = parseVerificationRequest(sampleInput);
    const proof = runVerificationPipeline(
      request,
      {
        order_id: 'mock_order_clearproof_001',
        negotiation_id: 'mock_neg_clearproof_001',
        service_id: 'clearproof.clearing.v1',
        sdk_methods_used: ['connectWebSocket', 'negotiateOrder', 'payOrder', 'getDelivery', 'deliverOrder']
      },
      { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_mock_flow' }
    );

    expect(proof.proof_version).toBe('clearproof-envelope-v1');
    expect(proof.hashes.proof_sha256).toMatch(/^sha256:/);
    expect(proof.cap.order_id).toBe('mock_order_clearproof_001');
  });
});
