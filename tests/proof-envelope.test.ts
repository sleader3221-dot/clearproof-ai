import { describe, expect, it } from 'vitest';
import researchInput from '../examples/sample-research-input.json';
import { runVerificationPipeline } from '../src/verifier/proofEnvelope';
import { parseVerificationRequest } from '../src/verifier/schemaVerifier';

describe('proof envelope', () => {
  it('creates deterministic proof hashes when timestamp and proof id are fixed', () => {
    const request = parseVerificationRequest(researchInput);
    const first = runVerificationPipeline(request, { order_id: 'order_1' }, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_fixed' });
    const second = runVerificationPipeline(request, { order_id: 'order_1' }, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_fixed' });

    expect(first.hashes.proof_sha256).toBe(second.hashes.proof_sha256);
    expect(first.hashes.input_sha256).toBe(second.hashes.input_sha256);
  });

  it('changes the input hash when the deliverable changes', () => {
    const original = parseVerificationRequest(researchInput);
    const changed = parseVerificationRequest({
      ...researchInput,
      artifact: {
        ...researchInput.artifact,
        content: `${researchInput.artifact.content} Changed.`
      }
    });
    const first = runVerificationPipeline(original, {}, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_a' });
    const second = runVerificationPipeline(changed, {}, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_b' });

    expect(first.hashes.input_sha256).not.toBe(second.hashes.input_sha256);
  });

  it('returns a machine-readable settlement verdict', () => {
    const request = parseVerificationRequest(researchInput);
    const proof = runVerificationPipeline(request, {}, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_verdict' });

    expect(['CLEAR', 'REVIEW', 'REJECT']).toContain(proof.verdict);
    expect(proof.cap.sdk_methods_used).toContain('deliverOrder');
  });
});
